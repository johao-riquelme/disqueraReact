// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminUsuarios } from '../../view/AdminUsuarios';

const mocks = vi.hoisted(() => ({
  obtenerUsuariosAPI: vi.fn(),
}));

vi.mock('../../services/api', () => ({
  obtenerUsuariosAPI: mocks.obtenerUsuariosAPI,
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    usuario: { nombre: 'Admin', rol: 'ADMIN' },
    isAdmin: true,
    logoutUsuario: vi.fn(),
    cerrandoSesion: false,
  }),
}));

describe('AdminUsuarios Component', () => {
  beforeEach(() => {
    mocks.obtenerUsuariosAPI.mockResolvedValue([
      {
        id: 1,
        nombre: 'Johao',
        apellido: 'Riquelme',
        correo: 'admin@thereyesrecords.cl',
        rol: 'admin',
        activo: true,
      },
      {
        id: 2,
        nombre: 'Carlos',
        apellido: 'Torres',
        correo: 'carlos@test.cl',
        rol: 'cliente',
        activo: true,
      },
    ]);
  });

  it('debe renderizar los usuarios y el distintivo del Administrador', async () => {
    render(
      <MemoryRouter>
        <AdminUsuarios />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Johao Riquelme')).toBeInTheDocument();
    });

    expect(screen.getByText('admin@thereyesrecords.cl')).toBeInTheDocument();
    expect(screen.getAllByText('Administrador').length).toBeGreaterThan(0);
    expect(screen.getByText('Carlos Torres')).toBeInTheDocument();
    expect(screen.getAllByText('Cliente').length).toBeGreaterThan(0);
  });
});