import { SelectorZona, zonaValida } from '../components/SelectorZona.jsx';

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { registrarClienteAPI } from '../services/api.js';

import { validarCorreoPermitido } from '../utils/correo.js';

import {
  normalizarRun,
  validarRun,
  fechaActualLocal
} from '../utils/rut.js';

const datosIniciales = {
  run: '',
  nombre: '',
  apellido: '',
  email: '',
  fechaNacimiento: '',
  password: '',
  confirmPassword: '',
  direccion: '',
  region: '',
  comuna: ''
};

export const Registro = () => {

  const navigate = useNavigate();

  const [datos, setDatos] = useState(datosIniciales);
  const [mensaje, setMensaje] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [registrado, setRegistrado] = useState(false);

  const hoy = fechaActualLocal();

  // Redirigir después de registrar correctamente.

  useEffect(() => {

    if (!registrado) return;

    const temporizador = setTimeout(() => {
      navigate('/login');
    }, 1500);

    return () => clearTimeout(temporizador);

  }, [registrado, navigate]);

  const mostrarError = (texto) => {

    setMensaje({
      texto,
      tipo: 'danger'
    });

  };

  // Actualizar los campos del formulario.

  const handleChange = (e) => {

    const { name, value } = e.target;

    setDatos(anterior => ({
      ...anterior,

      ...(name === 'region' ? { comuna: '' } : {}),

      [name]: name === 'run'
        ? value.toUpperCase()
        : value

    }));

    setMensaje(null);

  };

  // Validar y registrar al cliente.

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (cargando || registrado) return;

    setMensaje(null);

    const run = normalizarRun(datos.run);

    if (!validarRun(run)) {

      mostrarError(
        'Ingresa un RUN válido, sin puntos ni guion.'
      );

      return;

    }

    if (
      !datos.nombre.trim() ||
      !datos.apellido.trim()
    ) {

      mostrarError(
        'Debes ingresar tu nombre y apellido.'
      );

      return;

    }

    if (
      datos.fechaNacimiento &&
      datos.fechaNacimiento > hoy
    ) {

      mostrarError(
        'La fecha de nacimiento no puede ser futura.'
      );

      return;

    }

    if (
      datos.nombre.trim().length > 50 ||
      datos.apellido.trim().length > 100
    ) {

      mostrarError(
        'El nombre admite 50 caracteres y el apellido 100.'
      );

      return;
    }

    if (!validarCorreoPermitido(datos.email)) {

      mostrarError(
        'Ingresa un correo Gmail o institucional Duoc válido, de máximo 100 caracteres.'
      );

      return;
    }

    if (new TextEncoder().encode(datos.password).length > 72) {

      mostrarError(
        'La contraseña supera el límite permitido de 72 bytes.'
      );

      return;
    }

    if (!datos.direccion.trim() ||
        datos.direccion.trim().length > 300) {

      mostrarError(
        'Ingresa una dirección válida de máximo 300 caracteres.'
      );

      return;
    }

    if (!zonaValida(datos.region, datos.comuna)) {

      mostrarError(
        'Selecciona una región y una comuna válidas.'
      );

      return;
    }

    if (datos.password.length < 8) {

      mostrarError(
        'La contraseña debe tener al menos 8 caracteres.'
      );

      return;

    }

    if (datos.password !== datos.confirmPassword) {

      mostrarError(
        'Las contraseñas no coinciden.'
      );

      return;

    }

    setCargando(true);

    try {

      await registrarClienteAPI({

        run,

        nombre: datos.nombre.trim(),

        apellido: datos.apellido.trim(),

        correo: datos.email.trim().toLowerCase(),

        contrasena: datos.password,

        fechaNacimiento: datos.fechaNacimiento || null,

        telefono: '',

        direccion: datos.direccion.trim(),

        region: datos.region,

        comuna: datos.comuna

      });

      setMensaje({

        texto: '¡Cuenta registrada con éxito! Ahora puedes iniciar sesión.',

        tipo: 'success'

      });

      setDatos(datosIniciales);

      setRegistrado(true);

    } catch (error) {

      mostrarError(
        error.message ||
        'No se pudo registrar el usuario.'
      );

    } finally {

      setCargando(false);

    }

  };

  const campos = [

    {
      nombre: 'run',
      id: 'runRegistro',
      label: 'RUN',
      tipo: 'text',
      placeholder: '123456785',
      min: 7,
      max: 9,
      autocomplete: 'off',
      requerido: true
    },

    {
      nombre: 'nombre',
      id: 'nombreRegistro',
      label: 'Nombre / Nombre Artístico',
      tipo: 'text',
      placeholder: 'Ej: Pablo',
      max: 50,
      autocomplete: 'given-name',
      requerido: true
    },

    {
      nombre: 'apellido',
      id: 'apellidoRegistro',
      label: 'Apellido',
      tipo: 'text',
      placeholder: 'Ej: Pérez',
      max: 100,
      autocomplete: 'family-name',
      requerido: true
    },

    {
      nombre: 'email',
      id: 'emailRegistro',
      label: 'Correo Electrónico',
      tipo: 'email',
      placeholder: 'tu@correo.com',
      max: 100,
      autocomplete: 'email',
      requerido: true
    },

    {
      nombre: 'fechaNacimiento',
      id: 'fechaNacimientoRegistro',
      label: 'Fecha de nacimiento (opcional)',
      tipo: 'date',
      autocomplete: 'bday',
      requerido: false
    },

    {
      nombre: 'direccion',
      id: 'direccionRegistro',
      label: 'Dirección',
      tipo: 'text',
      placeholder: 'Ej: Avenida Principal 123',
      max: 300,
      autocomplete: 'street-address',
      requerido: true
    },

    {
      nombre: 'region',
      id: 'regionRegistro',
      label: 'Región',
      tipo: 'select',
      requerido: true
    },

    {
      nombre: 'comuna',
      id: 'comunaRegistro',
      label: 'Comuna',
      tipo: 'select',
      requerido: true
    },

    {
      nombre: 'password',
      id: 'passRegistro',
      label: 'Contraseña',
      tipo: 'password',
      placeholder: '••••••••',
      min: 8,
      autocomplete: 'new-password',
      requerido: true
    },

    {
      nombre: 'confirmPassword',
      id: 'confirmPassRegistro',
      label: 'Confirmar Contraseña',
      tipo: 'password',
      placeholder: '••••••••',
      min: 8,
      autocomplete: 'new-password',
      requerido: true
    }

  ];

  return (

    <main
      className="fondo-hero min-vh-100 d-flex align-items-center justify-content-center text-center pb-5"
      style={{ paddingTop: '110px' }}
    >

      <div className="container my-4">

        <div className="row justify-content-center">

          <div className="col-12 col-md-6 col-lg-5">

            <div className="card rr text-light border-gold p-4 shadow-lg">

              <div className="card-body">

                <h2 className="gold-title fw-bold mb-3">

                  Crear Cuenta

                </h2>

                <p className="subtitle mb-4">

                  Únete a la familia de The Reyes Records

                </p>

                <form
                  id="form-registro"
                  onSubmit={handleSubmit}
                >

                  <fieldset disabled={cargando || registrado}>

                    {campos.map(campo => (

                      <div
                        key={campo.nombre}
                        className="mb-3 text-start"
                      >

                        <label
                          htmlFor={campo.id}
                          className="form-label text-warning"
                        >

                          {campo.label}

                        </label>

                        {campo.tipo === 'select' ? (

                          <SelectorZona
                            campo={campo.nombre}
                            id={campo.id}
                            region={datos.region}
                            comuna={datos.comuna}
                            onChange={handleChange}
                          />

                        ) : (
<input

                          id={campo.id}

                          name={campo.nombre}

                          type={campo.tipo}

                          className="form-control bg-dark text-light border-secondary"

                          data-bs-theme="dark"

                          placeholder={campo.placeholder}

                          value={datos[campo.nombre]}

                          onChange={handleChange}

                          required={campo.requerido}

                          minLength={campo.min}

                          maxLength={campo.max}

                          autoComplete={campo.autocomplete}

                          max={
                            campo.tipo === 'date'
                              ? hoy
                              : undefined
                          }

                          pattern={
                            campo.nombre === 'run'
                              ? '[1-9][0-9]{5,7}[0-9Kk]'
                              : undefined
                          }

                        />
                        )}

                        {campo.nombre === 'run' && (

                          <small className="text-light">

                            Sin puntos ni guion.
                            Incluye el dígito verificador.

                          </small>

                        )}

                        {campo.nombre === 'run' &&
                         datos.run.length >= 7 && (

                          <div
                            className={`small mt-1 ${
                              validarRun(datos.run)
                                ? 'text-success'
                                : 'text-danger'
                            }`}
                          >

                            {validarRun(datos.run)
                              ? 'RUN válido'
                              : 'RUN inválido'}

                          </div>

                        )}

                        {campo.nombre === 'password' && (

                          <small className="text-light">

                            Mínimo 8 caracteres.

                          </small>

                        )}

                      </div>

                    ))}

                    <button
                      type="submit"
                      className="btn btn-warning w-100 fw-bold py-2 mt-2 mb-3 text-dark"
                      disabled={cargando || registrado}
                    >

                      {cargando
                        ? 'REGISTRANDO EN BD...'
                        : registrado
                          ? 'CUENTA REGISTRADA'
                          : 'REGISTRARSE'}

                    </button>

                  </fieldset>

                  {mensaje && (

                    <div
                      className={`alert alert-${mensaje.tipo} py-2 mb-3`}
                      role="alert"
                    >

                      {mensaje.texto}

                    </div>

                  )}

                </form>

                <p className="mb-0 text-light small">

                  ¿Ya tienes cuenta?{' '}

                  <Link
                    to="/login"
                    className="text-warning fw-bold text-decoration-none"
                  >

                    Inicia sesión

                  </Link>

                </p>

              </div>

            </div>

          </div>

        </div>

      </div>

    </main>

  );

};
