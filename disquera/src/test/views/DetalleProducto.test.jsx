// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DetalleProducto } from '../../view/DetalleProducto.jsx';

const mocks = vi.hoisted(() => ({
  obtenerProductoPorIdAPI: vi.fn(),
  agregarAlCarrito: vi.fn(),
}));

vi.mock('../../services/api.js', () => ({
  obtenerProductoPorIdAPI: mocks.obtenerProductoPorIdAPI,
}));

vi.mock('../../context/CarritoContext.jsx', () => ({
  useCarrito: () => ({
    agregarAlCarrito: mocks.agregarAlCarrito,
  }),
}));

describe('DetalleProducto View', () => {
  beforeEach(() => {
    mocks.obtenerProductoPorIdAPI.mockResolvedValue({
      id: 1,
      nombre: 'Micrófono Condensador Pro',
      descripcion: 'Micrófono de estudio profesional',
      precio: 159990,
      categoria: 'microfono',
      stock: 5,
      imagen: '/img/mic.png',
    });
  });

  it('debe renderizar el detalle del producto seleccionado', async () => {
    render(
      <MemoryRouter initialEntries={['/productos/1']}>
        <Routes>
          <Route path="/productos/:id" element={<DetalleProducto />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Micrófono Condensador Pro' })
      ).toBeInTheDocument();
    });

    expect(screen.getByText('Micrófono de estudio profesional')).toBeInTheDocument();
  });
});