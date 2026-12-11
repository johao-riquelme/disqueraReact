// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WebpayRetorno } from '../../view/WebpayRetorno.jsx';

const mocks = vi.hoisted(() => ({
  confirmarPagoWebpayAPI: vi.fn(),
  vaciarCarrito: vi.fn(),
}));

vi.mock('../../context/CarritoContext.jsx', () => ({
  useCarrito: () => ({
    vaciarCarrito: mocks.vaciarCarrito,
  }),
}));

vi.mock('../../services/api.js', () => ({
  confirmarPagoWebpayAPI: mocks.confirmarPagoWebpayAPI,
}));

const PagoExitosoDummy = () => {
  const location = useLocation();
  const orden = location.state?.orden;
  return (
    <div>
      <h2>Pago Confirmado</h2>
      <p>Orden #{orden?.idOrden}</p>
      <p>Autorización: {orden?.codigoAutorizacion}</p>
    </div>
  );
};

describe('WebpayRetorno View', () => {
  beforeEach(() => {
    mocks.confirmarPagoWebpayAPI.mockReset();
    mocks.vaciarCarrito.mockReset();
    sessionStorage.clear();
  });

  it('debe confirmar un pago aprobado, vaciar el carrito y redirigir a /pago-exitoso', async () => {
    sessionStorage.setItem(
      'clienteWebpay',
      JSON.stringify({ nombre: 'Matías', correo: 'matias@test.cl' })
    );

    mocks.confirmarPagoWebpayAPI.mockResolvedValue({
      aprobado: true,
      idOrden: 77,
      total: 159990,
      estado: 'aprobado',
      medioPago: 'Webpay Plus',
      codigoAutorizacion: '1213',
    });

    render(
      <MemoryRouter initialEntries={['/webpay-retorno?token_ws=token_valido_123']}>
        <Routes>
          <Route path="/webpay-retorno" element={<WebpayRetorno />} />
          <Route path="/pago-exitoso" element={<PagoExitosoDummy />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mocks.confirmarPagoWebpayAPI).toHaveBeenCalledWith({
        token_ws: 'token_valido_123',
        TBK_TOKEN: null,
      });
    });

    await waitFor(() => {
      expect(mocks.vaciarCarrito).toHaveBeenCalledTimes(1);
    });

    expect(await screen.findByText('Pago Confirmado')).toBeInTheDocument();
    expect(screen.getByText('Orden #77')).toBeInTheDocument();
    expect(screen.getByText('Autorización: 1213')).toBeInTheDocument();
    expect(sessionStorage.getItem('clienteWebpay')).toBeNull();
  });

  it('debe mostrar mensaje de error cuando Transbank rechaza o anula el pago', async () => {
    mocks.confirmarPagoWebpayAPI.mockResolvedValue({
      aprobado: false,
      mensaje: 'Transacción anulada por el usuario.',
    });

    render(
      <MemoryRouter initialEntries={['/webpay-retorno?TBK_TOKEN=tbk_anulado_999']}>
        <Routes>
          <Route path="/webpay-retorno" element={<WebpayRetorno />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Pago no completado')).toBeInTheDocument();
    expect(screen.getByText('Transacción anulada por el usuario.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver al Checkout/i })).toBeInTheDocument();
    expect(mocks.vaciarCarrito).not.toHaveBeenCalled();
  });
});