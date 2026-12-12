
import { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { useCarrito } from '../context/CarritoContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

import {
  iniciarPagoWebpayAPI,
  obtenerPerfilAPI
} from '../services/api.js';

import {
  SelectorZona,
  normalizarZona,
  zonaValida
} from '../components/SelectorZona.jsx';

export const Checkout = () => {

  const {
    carrito,
    obtenerTotalPrecio
  } = useCarrito();

  const {
    usuario,
    cargandoSesion
  } = useAuth();

  const [formData, setFormData] = useState({

    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
    direccion: '',
    comuna: '',
    region: '',
    metodoPago: 'webpay'

  });

  const [metodoEntrega, setMetodoEntrega] = useState('domicilio');

  const [cargando, setCargando] = useState(false);
  const [cargandoPerfil, setCargandoPerfil] = useState(true);
  const [perfilCargado, setPerfilCargado] = useState(null);
  const [errorPerfil, setErrorPerfil] = useState('');
  const [error, setError] = useState(null);

  const correoUsuario =
    usuario?.correo || usuario?.email;

  // Recuperar automáticamente los datos del perfil.

  useEffect(() => {

    if (cargandoSesion || !correoUsuario) {
      return;
    }

    let activo = true;

    setCargandoPerfil(true);
    setPerfilCargado(null);
    setErrorPerfil('');

    obtenerPerfilAPI()

      .then(perfil => {

        if (!activo) return;

        setFormData(normalizarZona({

          nombre: perfil.nombre || '',
          apellido: perfil.apellido || '',
          email: perfil.correo || '',
          telefono: perfil.telefono || '',
          direccion: perfil.direccion || '',
          comuna: perfil.comuna || '',
          region: perfil.region || '',
          metodoPago: 'webpay'

        }));

        setPerfilCargado(correoUsuario);

      })

      .catch(err => {

        if (activo) {

          setErrorPerfil(
            err.message ||
            'No se pudieron recuperar tus datos personales.'
          );

        }

      })

      .finally(() => {

        if (activo) {
          setCargandoPerfil(false);
        }

      });

    return () => {
      activo = false;
    };

  }, [correoUsuario, cargandoSesion]);

  // Identificar productos y planes.

  const obtenerTipoArticulo = (item) => {

    return item.tipo === 'plan'
      ? 'plan'
      : 'producto';

  };

  const obtenerClaveArticulo = (item) => {

    return item.claveCarrito ||
      `${obtenerTipoArticulo(item)}-${item.id}`;

  };

  // Actualizar los datos del formulario.

  const handleChange = (e) => {

    const { name, value } = e.target;

    setFormData(anterior => ({

      ...anterior,

      [name]: value,

      ...(name === 'region'
        ? { comuna: '' }
        : {})

    }));

    setError(null);

  };

  // Procesar el pedido mediante Webpay.

  const handleProcesarPago = async (e) => {

    e.preventDefault();

    if (
      carrito.length === 0 ||
      cargando ||
      cargandoPerfil ||
      !usuario ||
      perfilCargado !== correoUsuario
    ) {
      return;
    }

    if (
      metodoEntrega === 'domicilio' &&
      !zonaValida(formData.region, formData.comuna)
    ) {

      setError(
        'Selecciona una región y una comuna válidas.'
      );

      return;

    }

    setCargando(true);
    setError(null);

    try {

      const itemsPedido = carrito.map(item => ({

        id: item.id,
        cantidad: item.cantidad,
        tipo: obtenerTipoArticulo(item)

      }));

      const totalPago = Math.round(obtenerTotalPrecio());

      if (!Number.isSafeInteger(totalPago) || totalPago <= 0) {

        throw new Error(
          'El monto total no es valido para Webpay.'
        );

      }

      const ordenData = {

        cliente: {

          nombre: formData.nombre.trim(),
          apellido: formData.apellido.trim(),
          email: formData.email.trim(),
          telefono: formData.telefono.trim(),
          direccion: metodoEntrega === 'domicilio'
            ? formData.direccion.trim()
            : '',

          comuna: metodoEntrega === 'domicilio'
            ? formData.comuna.trim()
            : '',

          region: metodoEntrega === 'domicilio'
            ? formData.region.trim()
            : '',

          metodoEntrega,
          metodoPago: 'webpay'

        },

        items: itemsPedido,

        total: Math.round(obtenerTotalPrecio())

      };

      const respuestaWebpay =
        await iniciarPagoWebpayAPI(ordenData);

      if (
        !respuestaWebpay?.url ||
        !respuestaWebpay?.token
      ) {

        throw new Error(
          'Transbank no devolvió una URL de pago válida.'
        );

      }

      sessionStorage.setItem(
        'clienteWebpay',
        JSON.stringify({
          ...ordenData.cliente,
          direccion: metodoEntrega === 'retiro'
            ? 'Retiro en tienda'
            : ordenData.cliente.direccion
        })
      );

      const form = document.createElement('form');

      form.method = 'POST';
      form.action = respuestaWebpay.url;

      const inputToken =
        document.createElement('input');

      inputToken.type = 'hidden';
      inputToken.name = 'token_ws';
      inputToken.value = respuestaWebpay.token;

      form.appendChild(inputToken);

      document.body.appendChild(form);

      form.submit();

    } catch (err) {

      console.error(
        'Error al procesar el pago con Webpay:',
        err
      );

      setError(
        err.message ||
        'No se pudo conectar con Webpay.'
      );

      setCargando(false);

    }

  };

  // Verificar sesión del cliente.

  if (cargandoSesion) {

    return (

      <main className="fondo-hero min-vh-100 py-5 text-light">

        <div className="container pt-5 text-center">

          Cargando sesión...

        </div>

      </main>

    );

  }

  if (!usuario) {

    return <Navigate to="/login" replace />;

  }

  // Verificar que existan artículos en el carrito.

  if (carrito.length === 0) {

    return (

      <main className="fondo-hero min-vh-100 py-5 text-center text-light d-flex align-items-center justify-content-center">

        <div className="container pt-5">

          <i
            className="bi bi-cart-x text-warning"
            style={{ fontSize: '65px' }}
          />

          <h2 className="gold-title mb-3 mt-3">

            Tu carrito está vacío

          </h2>

          <p className="text-light">

            Agrega productos o planes desde la tienda
            antes de realizar el pago.

          </p>

          <Link
            to="/productos"
            className="btn btn-warning fw-bold"
          >

            Ver productos

          </Link>

        </div>

      </main>

    );

  }

  if (errorPerfil) {

    return (

      <main className="fondo-hero min-vh-100 py-5 text-light">

        <div className="container pt-5">

          <div className="alert alert-danger">

            {errorPerfil}

          </div>

          <Link
            to="/mi-perfil"
            className="btn btn-warning"
          >

            Revisar mi perfil

          </Link>

        </div>

      </main>

    );

  }

  if (
    cargandoPerfil ||
    perfilCargado !== correoUsuario
  ) {

    return (

      <main className="fondo-hero min-vh-100 py-5 text-light">

        <div className="container pt-5 text-center">

          <div
            className="spinner-border text-warning mb-3"
            role="status"
          />

          <p>

            Recuperando tus datos personales...

          </p>

        </div>

      </main>

    );

  }

  const campos = [

    {
      nombre: 'nombre',
      label: 'Nombre',
      max: 50,
      autocomplete: 'given-name'
    },

    {
      nombre: 'apellido',
      label: 'Apellido',
      max: 100,
      autocomplete: 'family-name'
    },

    {
      nombre: 'email',
      label: 'Correo Electrónico',
      tipo: 'email',
      max: 255,
      autocomplete: 'email',
      completo: true
    },

    {
      nombre: 'telefono',
      label: 'Número de teléfono',
      tipo: 'tel',
      max: 16,
      autocomplete: 'tel',
      completo: true
    },

    {
      nombre: 'direccion',
      label: 'Dirección',
      max: 300,
      autocomplete: 'street-address',
      completo: true
    },

    {
      nombre: 'region',
      label: 'Región'
    },

    {
      nombre: 'comuna',
      label: 'Comuna'
    }

  ];

  return (

    <main
      className="fondo-hero min-vh-100 pb-5 text-light"
      style={{ paddingTop: '110px' }}
    >

      <div className="container">

        <h2 className="gold-title fw-bold text-center mb-4">

          Finalizar Compra

        </h2>

        {error && (

          <div
            className="alert alert-danger mb-4"
            role="alert"
          >

            {error}

          </div>

        )}

        <div className="row g-4">

          {/* DATOS DEL CLIENTE */}

          <div className="col-lg-7">

            <div className="rr text-light border-gold p-4 rounded-4 shadow-lg">

              <h4 className="gold-title mb-3">

                Datos del cliente y entrega

              </h4>

              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">

                <small className="text-warning">

                  <i className="bi bi-person-check me-2"/>

                  Datos recuperados desde tu perfil

                </small>

                <Link
                  to="/mi-perfil"
                  className="btn btn-outline-warning btn-sm"
                >

                  <i className="bi bi-pencil-square me-2"/>

                  Editar mi perfil

                </Link>

              </div>

              <form onSubmit={handleProcesarPago}>

                <fieldset disabled={cargando}>

                  <div className="mb-4">

                    <h5 className="gold-title mb-3">
                      Método de entrega
                    </h5>

                    <div className="form-check border border-secondary rounded-3 p-3 mb-2">

                      <input
                        className="form-check-input ms-0 me-2"
                        type="radio"
                        name="metodoEntrega"
                        id="entrega-domicilio"
                        value="domicilio"
                        checked={metodoEntrega === 'domicilio'}
                        onChange={e => {
                          setMetodoEntrega(e.target.value);
                          setError(null);
                        }}
                      />

                      <label
                        className="form-check-label"
                        htmlFor="entrega-domicilio"
                      >
                        <i className="bi bi-truck text-warning me-2"/>
                        Despacho a domicilio
                      </label>

                    </div>

                    <div className="form-check border border-secondary rounded-3 p-3">

                      <input
                        className="form-check-input ms-0 me-2"
                        type="radio"
                        name="metodoEntrega"
                        id="entrega-retiro"
                        value="retiro"
                        checked={metodoEntrega === 'retiro'}
                        onChange={e => {
                          setMetodoEntrega(e.target.value);
                          setError(null);
                        }}
                      />

                      <label
                        className="form-check-label"
                        htmlFor="entrega-retiro"
                      >
                        <i className="bi bi-shop text-warning me-2"/>
                        Retiro en tienda
                      </label>

                    </div>



                  </div>

                  <div className="row g-3">

                    {campos
                      .filter(campo =>
                        metodoEntrega === 'domicilio' ||
                        !['direccion', 'region', 'comuna']
                          .includes(campo.nombre)
                      )
                      .map(campo => (

                      <div
                        key={campo.nombre}
                        className={
                          campo.completo
                            ? 'col-12 text-start'
                            : 'col-md-6 text-start'
                        }
                      >

                        <label
                          htmlFor={`checkout-${campo.nombre}`}
                          className="form-label"
                        >

                          {campo.label}

                        </label>

                        {['region', 'comuna'].includes(
                          campo.nombre
                        ) ? (

                          <SelectorZona
                            campo={campo.nombre}
                            id={`checkout-${campo.nombre}`}
                            region={formData.region}
                            comuna={formData.comuna}
                            onChange={handleChange}
                          />

                        ) : (

                          <input
                            id={`checkout-${campo.nombre}`}
                            type={campo.tipo || 'text'}
                            name={campo.nombre}
                            className="form-control bg-dark text-light border-secondary"
                            value={formData[campo.nombre]}
                            onChange={handleChange}
                            autoComplete={campo.autocomplete}
                            maxLength={campo.max}
                            pattern={
                              campo.nombre === 'telefono'
                                ? '[+]?[0-9]{8,15}'
                                : undefined
                            }
                            placeholder={
                              campo.nombre === 'telefono'
                                ? '+56912345678'
                                : ''
                            }
                            required
                          />

                        )}

                      </div>

                    ))}

                  </div>

                  <button
                    type="submit"
                    className="btn btn-warning w-100 fw-bold py-2 mt-4 text-dark"
                    disabled={cargando}
                  >

                    <i className="bi bi-credit-card me-2"/>

                    {cargando

                      ? 'Conectando con Webpay...'

                      : 'Pagar con Webpay Plus'}

                  </button>

                </fieldset>

              </form>

            </div>

          </div>

          {/* RESUMEN DEL PEDIDO */}

          <div className="col-lg-5">

            <div className="rr text-light border-gold p-4 rounded-4 shadow-lg">

              <h4 className="gold-title mb-3">

                Resumen del Pedido

              </h4>

              <ul className="list-group list-group-flush mb-3">

                  <li className="list-group-item bg-transparent text-light px-0 border-secondary">

                    <strong>Método de entrega:</strong>{' '}

                    <span className="text-warning">

                      {metodoEntrega === 'domicilio'
                        ? 'Despacho a domicilio'
                        : 'Retiro en tienda'}

                    </span>

                  </li>

                {carrito.map(item => (

                  <li
                    key={obtenerClaveArticulo(item)}
                    className="list-group-item bg-transparent text-light d-flex justify-content-between align-items-center px-0 border-secondary"
                  >

                    <div>

                      <p className="mb-0 fw-bold">

                        {item.nombre || item.titulo}

                      </p>

                      <small className="text-light">

                        Cantidad: {item.cantidad}

                      </small>

                      {item.tipo === 'plan' && (

                        <div>

                          <small className="text-warning">

                            Plan de servicio

                          </small>

                        </div>

                      )}

                    </div>

                    <span className="gold-title fw-bold">

                      ${(Number(item.precio) * item.cantidad)
                        .toLocaleString('es-CL')}

                    </span>

                  </li>

                ))}

              </ul>

              <div className="d-flex justify-content-between align-items-center fs-5 fw-bold border-top border-secondary pt-3">

                <span>
                  Total a pagar:

                  {obtenerTotalPrecio() !==
                    Math.round(obtenerTotalPrecio()) && (

                    <small className="d-block text-light fw-normal">

                      Subtotal: $
                      {obtenerTotalPrecio().toLocaleString(
                        'es-CL',
                        {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        }
                      )}

                      <br />

                      Ajuste de redondeo: $
                      {(Math.round(obtenerTotalPrecio()) -
                        obtenerTotalPrecio()).toLocaleString(
                          'es-CL',
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                          }
                        )}

                    </small>

                  )}

                </span>

                <span className="gold-title">

                  ${Math.round(obtenerTotalPrecio())
                    .toLocaleString('es-CL')} CLP

                </span>

              </div>

              <Link
                to="/productos"
                className="btn btn-outline-warning w-100 mt-4"
              >
                Seguir comprando
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};