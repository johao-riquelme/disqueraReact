// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminHome } from '../../view/AdminHome';

const mocks = vi.hoisted(() => ({
  obtenerVentasAPI: vi.fn(),
  obtenerProductosAPI: vi.fn(),
  obtenerUsuariosAPI: vi.fn(),
  obtenerOrdenesPendientesAPI: vi.fn(),
}));

vi.mock('../../services/api', () => ({
  obtenerVentasAPI: mocks.obtenerVentasAPI,
  obtenerProductosAPI: mocks.obtenerProductosAPI,
  obtenerUsuariosAPI: mocks.obtenerUsuariosAPI,
  obtenerOrdenesPendientesAPI: mocks.obtenerOrdenesPendientesAPI,
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    usuario: { nombre: 'Admin', rol: 'ADMIN' },
    isAdmin: true,
    logoutUsuario: vi.fn(),
    cerrandoSesion: false,
  }),
}));

describe('AdminHome Component', () => {
  beforeEach(() => {
    mocks.obtenerVentasAPI.mockResolvedValue([
      {
        id: 1,
        nombreCliente: 'Matías',
        correoCliente: 'matias@test.cl',
        fechaPedido: '2026-12-10T15:00:00',
        estado: 'pagado_webpay',
        total: 150000,
        items: [{ cantidad: 1, nombre: 'Micrófono', subtotal: 150000 }],
      },
    ]);
    mocks.obtenerProductosAPI.mockResolvedValue([{ id: 1, nombre: 'Micrófono' }]);
    mocks.obtenerUsuariosAPI.mockResolvedValue([{ id: 1, nombre: 'Admin' }]);
    mocks.obtenerOrdenesPendientesAPI.mockResolvedValue([]);
  });

  it('debe mostrar el mensaje de bienvenida y los KPIs calculados desde la API', async () => {
    render(
      <MemoryRouter>
        <AdminHome />
      </MemoryRouter>
    );

    expect(screen.getByText('¡Bienvenido, Administrador!')).toBeInTheDocument();
    expect(screen.getByText('Pagos aprobados Webpay')).toBeInTheDocument();
    expect(screen.getByText('Admin Online')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('$150.000')[0]).toBeInTheDocument();
    });

    expect(screen.getByText('1 pagos aprobados')).toBeInTheDocument();
  });
});