// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminConsultas } from '../../view/AdminConsultas.jsx';

const mocks = vi.hoisted(() => ({
  obtenerProductosAPI: vi.fn(),
  obtenerPedidosAdminAPI: vi.fn(),
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    usuario: { id: 1, nombre: 'Admin', rol: 'admin' },
    isLogged: true,
    isAdmin: true,
    logoutUsuario: vi.fn(),
  }),
}));

vi.mock('../../services/api.js', () => ({
  obtenerProductosAPI: mocks.obtenerProductosAPI,
  obtenerPedidosAdminAPI: mocks.obtenerPedidosAdminAPI,
}));

describe('AdminConsultas View', () => {
  beforeEach(() => {
    mocks.obtenerProductosAPI.mockReset();
    mocks.obtenerPedidosAdminAPI.mockReset();
  });

  it('debe cargar el listado de productos, alertar stock crítico y permitir filtrar', async () => {
    mocks.obtenerProductosAPI.mockResolvedValue([
      {
        id: 1,
        codigo: 'MIC-01',
        nombre: 'Micrófono Condensador',
        precio: 120000,
        stock: 2,
        stockCritico: 5,
      },
      {
        id: 2,
        codigo: 'INT-02',
        nombre: 'Interfaz de Audio',
        precio: 95000,
        stock: 15,
        stockCritico: 3,
      },
    ]);

    render(
      <MemoryRouter>
        <AdminConsultas tipo="productos" />
      </MemoryRouter>
    );

    expect(screen.getByText('Listado de productos')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Registros encontrados: 2')).toBeInTheDocument();
    });

    expect(screen.getByText('Alerta: producto con stock crítico.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Buscar'), {
      target: { value: 'Interfaz' },
    });

    expect(screen.getByText('Registros encontrados: 1')).toBeInTheDocument();
    expect(screen.queryByText(/Micrófono Condensador/)).not.toBeInTheDocument();
  });

  it('debe cargar el listado de pedidos cuando tipo="pedidos"', async () => {
    mocks.obtenerPedidosAdminAPI.mockResolvedValue([
      {
        id: 45,
        nombreCliente: 'Sofía Vergara',
        estado: 'pagado',
        fechaPedido: '2026-12-14T12:00:00',
        metodoEntrega: 'retiro',
        medioPago: 'Webpay Plus',
        total: 180000,
        items: [
          { nombre: 'Monitor Estudio', cantidad: 1, precioUnitario: 180000, subtotal: 180000 },
        ],
      },
    ]);

    render(
      <MemoryRouter>
        <AdminConsultas tipo="pedidos" />
      </MemoryRouter>
    );

    expect(screen.getByText('Listado de pedidos')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Registros encontrados: 1')).toBeInTheDocument();
    });

    expect(screen.getByText(/Pedido #45 — Sofía Vergara/)).toBeInTheDocument();
    expect(screen.getByText('Retiro en tienda')).toBeInTheDocument();
  });
});