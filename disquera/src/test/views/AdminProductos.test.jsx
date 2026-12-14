// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { AdminProductos } from '../../view/AdminProductos';

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    usuario: { nombre: 'Admin', rol: 'ADMIN' },
    isAdmin: true,
    logoutUsuario: vi.fn(),
    cerrandoSesion: false,
  }),
}));

vi.mock('../../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    obtenerProductosAPI: vi.fn().mockResolvedValue([]),
  };
});

describe('AdminProductos Component', () => {
  it('debe renderizar el título de la vista y el mensaje de carga o productos', async () => {
    render(
      <MemoryRouter>
        <AdminProductos />
      </MemoryRouter>
    );

    expect(screen.getByText('Catálogo de Productos')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Administra el inventario completo/i)).toBeInTheDocument();
    });
  });

  it('debe comprobar la presencia del botón para crear un nuevo producto', async () => {
    render(
      <MemoryRouter>
        <AdminProductos />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/NUEVO PRODUCTO/i)).toBeInTheDocument();
    });
  });
});