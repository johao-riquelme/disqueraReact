// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { CarritoProvider, useCarrito } from '../../context/CarritoContext.jsx';

const ComponentePruebaCarrito = () => {
  const {
    carrito,
    agregarAlCarrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    obtenerTotalItems,
    obtenerTotalPrecio,
  } = useCarrito();

  return (
    <div>
      <p>Items totales: {obtenerTotalItems()}</p>
      <p>Precio total: {obtenerTotalPrecio()}</p>
      <p>Filas distintas: {carrito.length}</p>

      <button
        type="button"
        onClick={() =>
          agregarAlCarrito(
            { id: 1, nombre: 'Micrófono', precio: 100000, tipo: 'producto', stock: 10 },
            1
          )
        }
      >
        Agregar Producto
      </button>

      <button
        type="button"
        onClick={() =>
          agregarAlCarrito({ id: 1, nombre: 'Plan Pro', precio: 50000, tipo: 'plan' }, 1)
        }
      >
        Agregar Plan
      </button>

      <button type="button" onClick={() => actualizarCantidad(1, 3, 'producto')}>
        Subir Producto a 3
      </button>

      <button type="button" onClick={() => eliminarDelCarrito(1, 'plan')}>
        Eliminar Plan
      </button>

      <button type="button" onClick={vaciarCarrito}>
        Vaciar Carrito
      </button>
    </div>
  );
};

describe('CarritoContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('debe diferenciar productos y planes con mismo ID, sumar cantidades y calcular totales', () => {
    render(
      <CarritoProvider>
        <ComponentePruebaCarrito />
      </CarritoProvider>
    );

    expect(screen.getByText('Items totales: 0')).toBeInTheDocument();
    expect(screen.getByText('Precio total: 0')).toBeInTheDocument();

    // Agregamos producto id=1 dos veces y plan id=1 una vez
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Producto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Producto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Plan' }));

    expect(screen.getByText('Filas distintas: 2')).toBeInTheDocument();
    expect(screen.getByText('Items totales: 3')).toBeInTheDocument();
    expect(screen.getByText('Precio total: 250000')).toBeInTheDocument();
  });

  it('debe actualizar cantidades, eliminar por tipo y vaciar el carrito', () => {
    render(
      <CarritoProvider>
        <ComponentePruebaCarrito />
      </CarritoProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Agregar Producto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Plan' }));

    // Subir producto a 3 unidades -> 3 * 100.000 + 50.000 = 350.000
    fireEvent.click(screen.getByRole('button', { name: 'Subir Producto a 3' }));
    expect(screen.getByText('Items totales: 4')).toBeInTheDocument();
    expect(screen.getByText('Precio total: 350000')).toBeInTheDocument();

    // Eliminar solo el plan -> quedan 3 productos = 300.000
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Plan' }));
    expect(screen.getByText('Filas distintas: 1')).toBeInTheDocument();
    expect(screen.getByText('Precio total: 300000')).toBeInTheDocument();

    // Vaciar carrito completo
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar Carrito' }));
    expect(screen.getByText('Items totales: 0')).toBeInTheDocument();
    expect(screen.getByText('Precio total: 0')).toBeInTheDocument();
  });
});