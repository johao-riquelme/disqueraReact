import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';

import { useAuth } from '../context/AuthContext.jsx';

import {
  loginAPI,
  loginConGoogleAPI
} from '../services/api.js';

export const Login = () => {

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [vinculando, setVinculando] = useState(false);

  const procesando = useRef(false);
  const credencialGoogle = useRef(null);

  const navigate = useNavigate();
  const { loginUsuario } = useAuth();

  // Finalizar inicio de sesion y redireccionar.

  const finalizarLogin = (usuario) => {

    loginUsuario(usuario);

    credencialGoogle.current = null;

    setPassword('');
    setVinculando(false);

    const rol = String(
      usuario?.rol ?? usuario?.role ?? ''
    ).toLowerCase();

    if (rol === 'admin') {

      navigate('/admin', { replace: true });

    } else {

      navigate('/', { replace: true });

    }

  };

  // Login tradicional y vinculacion de cuentas.

  const handleLogin = async (e) => {

    e.preventDefault();

    if (procesando.current) {
      return;
    }

    procesando.current = true;

    setMensaje(null);
    setCargando(true);

    try {

      let usuario;

      if (vinculando) {

        if (!credencialGoogle.current) {

          throw new Error(
            'Selecciona nuevamente tu cuenta de Google.'
          );

        }

        usuario = await loginConGoogleAPI(
          credencialGoogle.current,
          {
            correo: email.trim(),
            contrasena: password
          }
        );

      } else {

        usuario = await loginAPI({
          correo: email.trim(),
          contrasena: password
        });

      }

      finalizarLogin(usuario);

    } catch (error) {

      if (
        vinculando &&
        error.status === 401 &&
        /token de google/i.test(error.message)
      ) {

        credencialGoogle.current = null;
        setVinculando(false);

        setMensaje({
          texto:
            'La credencial de Google expiró. Selecciona nuevamente tu cuenta.',
          tipo: 'warning'
        });

      } else {

        setMensaje({
          texto:
            error.message ||
            'No se pudo iniciar sesión.',
          tipo: 'danger'
        });

      }

      setPassword('');

    } finally {

      procesando.current = false;
      setCargando(false);

    }

  };

  // Inicio de sesion mediante Google.

  const handleGoogleSuccess = async (
    credentialResponse
  ) => {

    if (procesando.current) {
      return;
    }

    procesando.current = true;

    credencialGoogle.current = null;

    setVinculando(false);
    setMensaje(null);
    setCargando(true);

    try {

      if (!credentialResponse?.credential) {

        throw new Error(
          'Google no entregó una credencial válida.'
        );

      }

      const usuario = await loginConGoogleAPI(
        credentialResponse.credential
      );

      finalizarLogin(usuario);

    } catch (error) {

      // Si existe una cuenta local sin vincular,
      // solicitar la contrasena habitual una sola vez.

      if (
        error.status === 409 &&
        /cuenta existente/i.test(error.message)
      ) {

        credencialGoogle.current =
          credentialResponse.credential;

        setVinculando(true);
        setPassword('');

        setMensaje({
          texto:
            'Tu cuenta ya está registrada. Ingresa tu correo y contraseña habitual para vincular Google. Solo debes realizar este proceso una vez.',
          tipo: 'warning'
        });

      } else {

        credencialGoogle.current = null;

        setMensaje({
          texto:
            error.message ||
            'No se pudo iniciar sesión con Google.',
          tipo: 'danger'
        });

      }

    } finally {

      procesando.current = false;
      setCargando(false);

    }

  };

  // Cancelar la vinculacion de Google.

  const cancelarVinculacion = () => {

    credencialGoogle.current = null;

    setVinculando(false);
    setPassword('');
    setMensaje(null);

  };

  return (

    <div className="fondo-hero d-flex align-items-center justify-content-center text-center py-5 min-vh-100">

      <div className="container pt-5 my-4">

        <div className="row justify-content-center">

          <div className="col-12 col-md-6 col-lg-5">

            <div className="card rr text-light border-gold p-4 shadow-lg">

              <div className="card-body">

                <h2 className="gold-title fw-bold mb-3">

                  {vinculando
                    ? 'Vincular cuenta con Google'
                    : 'Iniciar Sesión'}

                </h2>

                <p className="subtitle mb-4">
                  Accede a tu cuenta de The Reyes Records
                </p>

                {mensaje && (

                  <div
                    className={`alert alert-${mensaje.tipo} py-2 mb-3`}
                    role="alert"
                  >

                    {mensaje.texto}

                  </div>

                )}

                <form onSubmit={handleLogin}>

                  <div className="mb-3 text-start">

                    <label
                      htmlFor="emailLogin"
                      className="form-label text-warning"
                    >
                      Correo Electrónico
                    </label>

                    <input
                      type="email"
                      id="emailLogin"
                      className="form-control bg-dark text-light border-secondary"
                      placeholder="tu@correo.com (o admin@...)"
                      autoComplete="username"
                      required
                      disabled={cargando}
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                    />

                  </div>

                  <div className="mb-4 text-start">

                    <label
                      htmlFor="passLogin"
                      className="form-label text-warning"
                    >
                      Contraseña
                    </label>

                    <input
                      type="password"
                      id="passLogin"
                      className="form-control bg-dark text-light border-secondary"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      required
                      disabled={cargando}
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                    />

                  </div>

                  <button
                    type="submit"
                    className="btn btn-warning w-100 fw-bold py-2 mb-3 text-dark"
                    disabled={cargando}
                  >

                    {cargando
                      ? 'PROCESANDO...'
                      : vinculando
                        ? 'VINCULAR Y ENTRAR'
                        : 'INGRESAR'}

                  </button>

                </form>

                {vinculando && (

                  <button
                    type="button"
                    className="btn btn-outline-secondary w-100 mb-3"
                    onClick={cancelarVinculacion}
                    disabled={cargando}
                  >

                    Cancelar vinculación

                  </button>

                )}

                {!vinculando && (

                  <>

                    <div className="my-3 d-flex align-items-center justify-content-center">

                      <hr className="w-100 border-secondary me-2" />

                      <span className="text-light small text-nowrap">
                        O continúa con
                      </span>

                      <hr className="w-100 border-secondary ms-2" />

                    </div>

                    <div
                      className="d-flex justify-content-center mb-4"
                      style={{
                        pointerEvents: cargando
                          ? 'none'
                          : 'auto',

                        opacity: cargando
                          ? 0.6
                          : 1
                      }}
                    >

                      <GoogleLogin

                        onSuccess={handleGoogleSuccess}

                        onError={() => {

                          if (!procesando.current) {

                            setMensaje({
                              texto:
                                'Error al conectar con la cuenta de Google.',
                              tipo: 'danger'
                            });

                          }

                        }}

                        theme="filled_black"
                        shape="pill"
                        text="signin_with"

                      />

                    </div>

                  </>

                )}

                <p className="mb-0 text-light small">

                  ¿No tienes cuenta?{' '}

                  <Link
                    to="/registro"
                    className="text-warning fw-bold text-decoration-none"
                  >
                    Regístrate aquí

                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
