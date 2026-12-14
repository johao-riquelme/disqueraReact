// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { ImagenProducto } from '../../components/ImagenProducto.jsx';

describe('ImagenProducto Component', () => {
  it('debe renderizar la imagen entregada en src con su atributo alt', () => {
    render(<ImagenProducto src="/micro/micro1.jpg" alt="Micrófono Estudio" />);

    const img = screen.getByRole('img', { name: 'Micrófono Estudio' });
    expect(img).toHaveAttribute('src', '/micro/micro1.jpg');
  });

  it('debe usar la imagen predeterminada si src viene vacío o si falla la carga (onError)', () => {
    render(<ImagenProducto src="/ruta/inexistente.jpg" alt="Producto roto" />);

    const img = screen.getByRole('img', { name: 'Producto roto' });
    expect(img).toHaveAttribute('src', '/ruta/inexistente.jpg');

    // Simular fallo de carga de la imagen
    fireEvent.error(img);

    expect(img.getAttribute('src')).toContain('extras/producto-sin-imagen.svg');
  });
});