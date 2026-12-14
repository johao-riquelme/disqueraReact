// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { PrecioProducto } from '../../components/PrecioProducto.jsx';

describe('PrecioProducto Component', () => {
  it('debe mostrar solo el precio normal cuando el producto no tiene descuento', () => {
    render(
      <PrecioProducto
        producto={{ precio: 100000, descuento: 0 }}
        formatear={(v) => `$${v}`}
      />
    );

    expect(screen.getByText('$100000')).toBeInTheDocument();
    expect(screen.queryByText(/-\d+%/)).not.toBeInTheDocument();
  });

  it('debe mostrar el precio original tachado, la etiqueta de porcentaje y el precio final cuando hay descuento', () => {
    render(
      <PrecioProducto
        producto={{ precio: 100000, descuento: 20, precioFinal: 80000 }}
        formatear={(v) => `$${v}`}
      />
    );

    const precioTachado = screen.getByText('$100000');
    expect(precioTachado.tagName).toBe('DEL');
    expect(screen.getByText('-20%')).toBeInTheDocument();
    expect(screen.getByText('$80000')).toBeInTheDocument();
  });

  it('no debe renderizar nada si no recibe producto', () => {
    const { container } = render(<PrecioProducto producto={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});