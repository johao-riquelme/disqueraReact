// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Checkout } from '../../view/Checkout.jsx';

const mocks = vi.hoisted(() => ({
  iniciarPagoWebpayAPI: vi.fn(),
  obtenerPerfilAPI: vi.fn(),
  vaciarCarrito: vi.fn(),
}));

vi.mock('../../context/CarritoContext.jsx', () => ({
  useCarrito: () => ({
    carrito: [
      {
        id: 1,
        tipo: 'producto',
        claveCarrito: 'producto-1',
        nombre: 'Micrófono de prueba',
        precio: 159990,
        cantidad: 1,
      },
      {
        id: 1,
        tipo: 'plan',
        claveCarrito: 'plan-1',
        nombre: 'PLAN BÁSICO',
        precio: 50000,
        cantidad: 1,
      },
    ],
    obtenerTotalPrecio: () => 209990,
    vaciarCarrito: mocks.vaciarCarrito,
  }),
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    usuario: {
      nombre: 'Cliente',
      apellido: 'Prueba',
      correo: 'cliente@ejemplo.com',
      direccion: 'Dirección de prueba',
    },
  }),
}));

vi.mock('../../services/api.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    iniciarPagoWebpayAPI: mocks.iniciarPagoWebpayAPI,
    obtenerPerfilAPI: mocks.obtenerPerfilAPI,
  };
});

describe('Checkout View', () => {
  beforeEach(() => {
    mocks.iniciarPagoWebpayAPI.mockReset();
    mocks.obtenerPerfilAPI.mockResolvedValue({
      nombre: 'Cliente',
      apellido: 'Prueba',
      correo: 'cliente@ejemplo.com',
      telefono: '+56912345678',
      direccion: 'Dirección de prueba 123',
      region: 'Metropolitana de Santiago',
      comuna: 'La Florida',
    });
    sessionStorage.clear();
    vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {});
  });

  it('debe iniciar el pago con Webpay Plus diferenciando productos y planes', async () => {
    mocks.iniciarPagoWebpayAPI.mockResolvedValue({
      url: 'https://webpay3gint.transbank.cl/webpayserver/initTransaction',
      token: 'token-simulado-123',
    });

    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <Checkout />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Micrófono de prueba')).toBeInTheDocument();
    });

    expect(screen.getByText('PLAN BÁSICO')).toBeInTheDocument();
    expect(screen.getByText('$209.990 CLP')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Pagar con Webpay Plus/i })
    );

    await waitFor(() => {
      expect(mocks.iniciarPagoWebpayAPI).toHaveBeenCalledTimes(1);
    });

    expect(mocks.iniciarPagoWebpayAPI).toHaveBeenCalledWith(
      expect.objectContaining({
        total: 209990,
        items: [
          { id: 1, cantidad: 1, tipo: 'producto' },
          { id: 1, cantidad: 1, tipo: 'plan' },
        ],
      })
    );

    expect(sessionStorage.getItem('clienteWebpay')).toContain('cliente@ejemplo.com');
  });
});