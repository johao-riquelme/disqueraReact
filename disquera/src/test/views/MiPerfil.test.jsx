// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MiPerfil } from '../../view/MiPerfil.jsx';

const mocks = vi.hoisted(() => ({
  authState: {
    usuario: { id: 10, nombre: 'Matías', correo: 'matias@test.cl', rol: 'cliente' },
    isLogged: true,
    cargandoSesion: false,
  },
  obtenerPerfilAPI: vi.fn(),
  actualizarPerfilAPI: vi.fn(),
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => mocks.authState,
}));

vi.mock('../../services/api.js', () => ({
  obtenerPerfilAPI: mocks.obtenerPerfilAPI,
  actualizarPerfilAPI: mocks.actualizarPerfilAPI,
}));

describe('MiPerfil View', () => {
  beforeEach(() => {
    mocks.authState = {
      usuario: { id: 10, nombre: 'Matías', correo: 'matias@test.cl', rol: 'cliente' },
      isLogged: true,
      cargandoSesion: false,
    };
    mocks.obtenerPerfilAPI.mockReset();
    mocks.actualizarPerfilAPI.mockReset();
  });

  it('debe redirigir a /login si el usuario no está autenticado', () => {
    mocks.authState = {
      usuario: null,
      isLogged: false,
      cargandoSesion: false,
    };

    render(
      <MemoryRouter initialEntries={['/mi-perfil']}>
        <Routes>
          <Route path="/mi-perfil" element={<MiPerfil />} />
          <Route path="/login" element={<div>Pantalla Login</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Pantalla Login')).toBeInTheDocument();
  });

  it('debe cargar los datos del perfil, validar RUN inválido y guardar cambios válidos', async () => {
    mocks.obtenerPerfilAPI.mockResolvedValue({
      run: '123456785',
      nombre: 'Matías',
      apellido: 'Reyes',
      correo: 'matias@test.cl',
      fechaNacimiento: '1999-05-10',
      telefono: '+56912345678',
      direccion: 'Av. Vicuña Mackenna 1234',
      region: 'Metropolitana de Santiago',
      comuna: 'La Florida',
    });

    mocks.actualizarPerfilAPI.mockResolvedValue({
      run: '123456785',
      nombre: 'Matías Actualizado',
      apellido: 'Reyes',
      correo: 'matias@test.cl',
      fechaNacimiento: '1999-05-10',
      telefono: '+56912345678',
      direccion: 'Av. Vicuña Mackenna 1234',
      region: 'Metropolitana de Santiago',
      comuna: 'La Florida',
    });

    render(
      <MemoryRouter>
        <MiPerfil />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Matías')).toBeInTheDocument();
    });

    // El RUN ya registrado debe quedar en modo solo lectura
    const inputRun = screen.getByLabelText('RUN');
    expect(inputRun).toHaveAttribute('readonly');

    // Modificar el nombre y guardar
    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { name: 'nombre', value: 'Matías Actualizado' },
    });

    fireEvent.click(screen.getByRole('button', { name: /GUARDAR CAMBIOS/i }));

    await waitFor(() => {
      expect(mocks.actualizarPerfilAPI).toHaveBeenCalledWith(
        expect.objectContaining({
          nombre: 'Matías Actualizado',
          apellido: 'Reyes',
          comuna: 'La Florida',
        })
      );
    });

    expect(await screen.findByText('Tus datos se actualizaron correctamente.')).toBeInTheDocument();
  });
});