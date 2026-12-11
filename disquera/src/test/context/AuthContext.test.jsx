// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuth } from '../../context/AuthContext.jsx';

const mocks = vi.hoisted(() => ({
  obtenerSesionAPI: vi.fn(),
  cerrarSesionAPI: vi.fn(),
}));

vi.mock('../../services/api.js', () => ({
  obtenerSesionAPI: mocks.obtenerSesionAPI,
  cerrarSesionAPI: mocks.cerrarSesionAPI,
}));

const ComponentePruebaAuth = () => {
  const {
    usuario,
    isLogged,
    isAdmin,
    cargandoSesion,
    loginUsuario,
    logoutUsuario,
  } = useAuth();

  return (
    <div>
      <p>Cargando: {cargandoSesion ? 'si' : 'no'}</p>
      <p>Logueado: {isLogged ? 'si' : 'no'}</p>
      <p>Es Admin: {isAdmin ? 'si' : 'no'}</p>
      <p>Usuario: {usuario ? usuario.nombre : 'Invitado'}</p>
      <p>Tiene Token Expuesto: {usuario?.accessToken ? 'si' : 'no'}</p>

      <button
        type="button"
        onClick={() =>
          loginUsuario({
            id: 5,
            nombre: 'Admin Matías',
            rol: 'admin',
            accessToken: 'jwt-secreto',
            refreshToken: 'refresh-secreto',
          })
        }
      >
        Iniciar Sesión Admin
      </button>

      <button type="button" onClick={logoutUsuario}>
        Cerrar Sesión
      </button>
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    mocks.obtenerSesionAPI.mockReset();
    mocks.cerrarSesionAPI.mockReset();
  });

  it('debe iniciar sesión, detectar rol admin sin exponer tokens y cerrar sesión', async () => {
    mocks.obtenerSesionAPI.mockResolvedValue(null);
    mocks.cerrarSesionAPI.mockResolvedValue({ ok: true });

    render(
      <AuthProvider>
        <ComponentePruebaAuth />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Cargando: no')).toBeInTheDocument();
    });

    expect(screen.getByText('Logueado: no')).toBeInTheDocument();
    expect(screen.getByText('Usuario: Invitado')).toBeInTheDocument();

    // Iniciar sesión como admin
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión Admin' }));

    expect(screen.getByText('Logueado: si')).toBeInTheDocument();
    expect(screen.getByText('Es Admin: si')).toBeInTheDocument();
    expect(screen.getByText('Usuario: Admin Matías')).toBeInTheDocument();
    expect(screen.getByText('Tiene Token Expuesto: no')).toBeInTheDocument();

    // Cerrar sesión
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar Sesión' }));

    await waitFor(() => {
      expect(mocks.cerrarSesionAPI).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByText('Logueado: no')).toBeInTheDocument();
    expect(screen.getByText('Usuario: Invitado')).toBeInTheDocument();
  });

  it('debe limpiar la sesión automáticamente cuando se dispara el evento disquera:sesion-expirada', async () => {
    mocks.obtenerSesionAPI.mockResolvedValue({
      id: 2,
      nombre: 'Cliente Activo',
      rol: 'cliente',
    });

    render(
      <AuthProvider>
        <ComponentePruebaAuth />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Usuario: Cliente Activo')).toBeInTheDocument();
    });

    expect(screen.getByText('Es Admin: no')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('disquera:sesion-expirada'));
    });

    expect(screen.getByText('Logueado: no')).toBeInTheDocument();
    expect(screen.getByText('Usuario: Invitado')).toBeInTheDocument();
  });
});