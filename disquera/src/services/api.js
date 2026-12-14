const API_URL = (
  import.meta.env?.VITE_API_URL ||
  "http://localhost:8081/api/v1"
).replace(/\/+$/, "");

// Variables de autenticación

let accessToken = null;
let renovacion = null;
let colaAuth = Promise.resolve();
let revision = 0;
let cambioSesion = false;

function enColaAuth(tarea) {
  const resultado = colaAuth.then(tarea);
  colaAuth = resultado.catch(() => {});
  return resultado;
}

function errorSesion() {
  const error = new Error(
    "No hay una sesión activa o la sesión cambió."
  );

  error.status = 401;

  return error;
}

function notificarSesionExpirada() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event("disquera:sesion-expirada")
    );
  }
}

// Petición HTTP base

async function peticionBase(ruta, opciones = {}) {
  let respuesta;

  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...opciones.headers,
      },
    });
  } catch {
    throw new Error(
      "No se pudo conectar con Spring Boot. Revisa la URL del backend y su disponibilidad."
    );
  }

  const texto = await respuesta.text();

  let datos = null;

  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = texto;
    }
  }

  if (!respuesta.ok) {
    const mensaje =
      datos && typeof datos === "object"
        ? datos.mensaje ||
          datos.detalle ||
          datos.detail ||
          datos.message ||
          datos.error
        : datos;

    const error = new Error(
      mensaje || `Error HTTP ${respuesta.status}`
    );

    error.status = respuesta.status;

    throw error;
  }

  return datos;
}

export async function obtenerCsrfAPI() {
  const datos = await peticionBase("/csrf");

  if (!datos?.token || !datos?.headerName) {
    throw new Error(
      "Spring Boot no entregó un token CSRF válido."
    );
  }

  return datos;
}

async function postConCsrf(ruta, datos) {
  const csrf = await obtenerCsrfAPI();

  return peticionBase(ruta, {
    method: "POST",

    headers: {
      [csrf.headerName]: csrf.token,
    },

    ...(datos === undefined
      ? {}
      : { body: JSON.stringify(datos) }),
  });
}

function guardarSesion(datos) {
  if (
    typeof datos?.accessToken !== "string" ||
    !datos.accessToken
  ) {
    throw new Error(
      "El backend no entregó un access token válido."
    );
  }

  const {
    accessToken: token,
    tokenType,
    expiresIn,
    ...usuario
  } = datos;

  accessToken = token;

  return usuario;
}

async function renovarSesion() {
  if (cambioSesion) {
    throw errorSesion();
  }

  const actual = revision;

  if (renovacion?.revision === actual) {
    return renovacion.promesa;
  }

  const promesa = enColaAuth(async () => {
    if (actual !== revision || cambioSesion) {
      throw errorSesion();
    }

    try {
      const datos = await postConCsrf(
        "/usuarios/refresh"
      );

      if (actual !== revision || cambioSesion) {
        throw errorSesion();
      }

      return guardarSesion(datos);

    } catch (error) {

      if (
        actual === revision &&
        error.status === 401
      ) {
        accessToken = null;

        notificarSesionExpirada();
      }

      throw error;
    }
  });

  renovacion = {
    revision: actual,
    promesa,
  };

  try {
    return await promesa;

  } finally {

    if (renovacion?.promesa === promesa) {
      renovacion = null;
    }

  }
}

async function peticion(
  ruta,
  opciones = {},
  protegida = false
) {
  if (!protegida) {
    return peticionBase(ruta, opciones);
  }

  const actual = revision;

  if (cambioSesion) {
    throw errorSesion();
  }

  if (!accessToken) {
    await renovarSesion();
  }

  if (
    actual !== revision ||
    cambioSesion ||
    !accessToken
  ) {
    throw errorSesion();
  }

  const enviar = (token) =>
    peticionBase(ruta, {
      ...opciones,

      headers: {
        ...opciones.headers,
        Authorization: `Bearer ${token}`,
      },
    });

  const tokenUsado = accessToken;

  try {

    return await enviar(tokenUsado);

  } catch (error) {

    if (
      error.status !== 401 ||
      actual !== revision ||
      cambioSesion
    ) {
      throw error;
    }

    // Reutilizar JWT renovado por otra solicitud.

    if (
      !accessToken ||
      accessToken === tokenUsado
    ) {
      await renovarSesion();
    }

    if (
      actual !== revision ||
      cambioSesion ||
      !accessToken
    ) {
      throw errorSesion();
    }

    const tokenNuevo = accessToken;

    try {

      return await enviar(tokenNuevo);

    } catch (segundoError) {

      if (
        segundoError.status === 401 &&
        actual === revision &&
        accessToken === tokenNuevo
      ) {

        accessToken = null;

        notificarSesionExpirada();
      }
      throw segundoError;

    }
  }
}

function iniciarSesion(ruta, datos) {

  if (cambioSesion) {
    return Promise.reject(
      new Error("Hay un cambio de sesión en curso.")
    );
  }

  cambioSesion = true;
  revision += 1;

  return enColaAuth(async () => {

    try {

      return guardarSesion(
        await postConCsrf(ruta, datos)
      );

    } finally {

      cambioSesion = false;

    }

  });
}

export const obtenerProductosAPI = () =>
  peticion("/productos");

export const obtenerProductoPorIdAPI = (id) =>
  peticion(`/productos/${id}`);

export const loginAPI = (credenciales) =>
  iniciarSesion("/usuarios/login", {

    correo:
      credenciales.correo ?? credenciales.email,

    contrasena:
      credenciales.contrasena ?? credenciales.password,

  });

export const loginConGoogleAPI = (
  idToken,
  vinculacion = null
) =>
  iniciarSesion("/usuarios/google", {

    token: idToken,

    ...(vinculacion
      ? {
          vincular: true,

          correo: vinculacion.correo,

          contrasena: vinculacion.contrasena,
        }
      : {}),

  });

export const registrarClienteAPI = (cliente) =>
  enColaAuth(() =>

    postConCsrf("/usuarios/registro", {

      nombre: cliente.nombre,

      apellido: cliente.apellido,

      correo: cliente.correo ?? cliente.email,

      contrasena:
        cliente.contrasena ?? cliente.password,

      telefono: cliente.telefono ?? "",

      direccion: cliente.direccion ?? "",

      region: cliente.region ?? "",

      comuna: cliente.comuna ?? "",
      run: cliente.run ?? null,
      fechaNacimiento: cliente.fechaNacimiento || null,

    })

  );

export async function obtenerSesionAPI() {

  try {

    return await peticion(
      "/usuarios/sesion",
      {},
      true
    );

  } catch (error) {

    if (error.status === 401) {
      return null;
    }

    throw error;

  }

}

export function cerrarSesionAPI() {

  if (cambioSesion) {

    return Promise.reject(
      new Error("Hay un cambio de sesión en curso.")
    );

  }

  cambioSesion = true;
  revision += 1;

  return enColaAuth(async () => {

    try {

      const datos = await postConCsrf(
        "/usuarios/logout"
      );

      accessToken = null;

      return datos;

    } finally {

      cambioSesion = false;

    }

  });

}

const json = (method, datos) => ({

  method,

  ...(datos === undefined
    ? {}
    : { body: JSON.stringify(datos) }),

});

export const crearPedidoAPI = (ordenData) =>
  peticion(
    "/pedidos",
    json("POST", ordenData),
    true
  );

export const obtenerMisComprasAPI = () =>
  peticion(
    "/pedidos/mis-compras",
    {},
    true
  );

export const iniciarPagoWebpayAPI = (ordenData) =>
  peticion(
    "/webpay/iniciar",
    json("POST", ordenData),
    true
  );

export const confirmarPagoWebpayAPI = (tokens) =>
  peticion(
    "/webpay/confirmar",
    json("POST", tokens),
    true
  );

export const crearProductoAPI = (producto) =>
  peticion(
    "/productos",
    json("POST", producto),
    true
  );

export const actualizarProductoAPI = (id, producto) =>
  peticion(
    `/productos/${id}`,
    json("PUT", producto),
    true
  );

export const desactivarProductoAPI = (id) =>
  peticion(
    `/productos/${id}`,
    json("DELETE"),
    true
  );

export const obtenerVentasAPI = () =>
  peticion(
    "/admin/ventas",
    {},
    true
  );

export const obtenerUsuariosAPI = () =>
  peticion(
    "/admin/usuarios",
    {},
    true
  );

export const obtenerOrdenesPendientesAPI = () =>
  peticion(
    "/admin/pedidos-pendientes",
    {},
    true
  );
  
export const obtenerPerfilAPI = () =>
  peticion(
    "/perfil",
    {},
    true
  );

export async function actualizarPerfilAPI(datos) {

  const csrf = await obtenerCsrfAPI();

  return peticion(
    "/perfil",
    {
      method: "PUT",
      headers: {
        [csrf.headerName]: csrf.token
      },
      body: JSON.stringify(datos)
    },
    true
  );

}

export const obtenerPedidosAdminAPI = () =>
    peticion("/admin/pedidos", {}, true);


export const obtenerUsuarioAdminAPI = (id) =>
    peticion(`/admin/usuarios/${id}`, {}, true);

export const crearUsuarioAdminAPI = (datos) =>
    peticion("/admin/usuarios", json("POST", datos), true);

export const editarUsuarioAdminAPI = (id, datos) =>
    peticion(`/admin/usuarios/${id}`, json("PUT", datos), true);

export const desactivarUsuarioAdminAPI = (id) =>
    peticion(`/admin/usuarios/${id}`, json("DELETE"), true);

export const activarUsuarioAdminAPI = (id) =>
    peticion(`/admin/usuarios/${id}/activar`, json("PATCH"), true);


export const cambiarRolUsuarioAdminAPI = (id, rol) =>
    peticion(
        `/admin/usuarios/${id}/rol`,
        json("PATCH", { rol }),
        true
    );