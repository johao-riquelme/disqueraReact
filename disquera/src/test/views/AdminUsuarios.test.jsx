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
    expect(screen.getByText('Administrador')).toBeInTheDocument();
    expect(screen.getByText('Carlos Torres')).toBeInTheDocument();
    expect(screen.getByText('Cliente')).toBeInTheDocument();
  });
});