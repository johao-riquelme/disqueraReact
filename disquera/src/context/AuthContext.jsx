import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react';

import {
  obtenerSesionAPI,
  cerrarSesionAPI
} from '../services/api.js';

const AuthContext = createContext();

// Hook para utilizar la autenticación

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth debe ser utilizado dentro de un AuthProvider'
    );
  }

  return context;
};

// Proveedor de autenticación

export const AuthProvider = ({ children }) => {

  const [usuario, setUsuario] = useState(null);

  const [cargandoSesion, setCargandoSesion] =
    useState(true);

  const [cerrandoSesion, setCerrandoSesion] =
    useState(false);

  const revisionSesion = useRef(0);

  // Recuperar sesión cuando se carga la aplicación

  useEffect(() => {

    let activo = true;

    const revisionActual = ++revisionSesion.current;

    const recuperarSesion = async () => {

      try {

        const datosUsuario =
          await obtenerSesionAPI();

        if (
          activo &&
          revisionActual === revisionSesion.current
        ) {
          setUsuario(datosUsuario || null);
        }

      } catch (error) {

        console.error(
          'No se pudo recuperar la sesión:',
          error.message
        );

        if (
          activo &&
          revisionActual === revisionSesion.current
        ) {
          setUsuario(null);
        }

      } finally {

        if (
          activo &&
          revisionActual === revisionSesion.current
        ) {
          setCargandoSesion(false);
        }

      }

    };

    // Cerrar la sesión local cuando el refresh
    // token deja de ser válido.

    const alExpirarSesion = () => {

      revisionSesion.current += 1;

      setUsuario(null);

      setCargandoSesion(false);

    };

    window.addEventListener(
      'disquera:sesion-expirada',
      alExpirarSesion
    );

    recuperarSesion();

    return () => {

      activo = false;

      window.removeEventListener(
        'disquera:sesion-expirada',
        alExpirarSesion
      );

    };

  }, []);

  // Establecer usuario autenticado

  const loginUsuario = (datosUsuario) => {

    revisionSesion.current += 1;

    if (datosUsuario) {

      const perfil = { ...datosUsuario };

      // No conservar tokens en el contexto de React.

      delete perfil.accessToken;
      delete perfil.refreshToken;
      delete perfil.tokenType;
      delete perfil.expiresIn;

      setUsuario(perfil);

    } else {

      setUsuario(null);

    }

    setCargandoSesion(false);

  };

  // Cerrar sesión y revocar refresh token

  const logoutUsuario = async () => {

    if (cerrandoSesion) {
      return;
    }

    setCerrandoSesion(true);

    try {

      await cerrarSesionAPI();

      revisionSesion.current += 1;

      setUsuario(null);

      setCargandoSesion(false);

    } catch (error) {

      console.error(
        'Error al cerrar sesión:',
        error.message
      );

      throw error;

    } finally {

      setCerrandoSesion(false);

    }

  };

  // Estado de autenticación

  const isLogged = !!usuario;
  const isAdmin =
    String(
      usuario?.rol ?? usuario?.role ?? ''
    ).toLowerCase() === 'admin';

  return (

    <AuthContext.Provider
      value={{

        usuario,

        isLogged,

        isAdmin,

        cargandoSesion,

        cerrandoSesion,

        loginUsuario,

        logoutUsuario

      }}
    >
      {children}

    </AuthContext.Provider>
  );

};