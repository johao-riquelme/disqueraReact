// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import {
  SelectorZona,
  buscarRegion,
  obtenerComunas,
  normalizarZona,
  zonaValida,
} from '../../components/SelectorZona.jsx';

describe('SelectorZona Component & Helpers', () => {
  it('debe normalizar regiones, validar comunas pertenecientes y rechazar combinaciones inválidas', () => {
    const rm = buscarRegion('rm');
    expect(rm?.nombre).toBe('Región Metropolitana de Santiago');

    const comunasRM = obtenerComunas('Región Metropolitana de Santiago');
    expect(comunasRM.some((c) => c.nombre === 'La Florida')).toBe(true);

    expect(zonaValida('Región Metropolitana de Santiago', 'La Florida')).toBe(true);
    expect(zonaValida('Región Metropolitana de Santiago', 'Valparaíso')).toBe(false);

    const normalizado = normalizarZona({
      region: 'metropolitana',
      comuna: 'la florida',
    });
    expect(normalizado.region).toBe('Región Metropolitana de Santiago');
    expect(normalizado.comuna).toBe('La Florida');
  });

  it('debe deshabilitar el selector de comuna si no hay región seleccionada y habilitarlo al elegir una', () => {
    const onChangeMock = vi.fn();

    const { rerender } = render(
      <SelectorZona
        campo="comuna"
        id="comunaSelect"
        region=""
        comuna=""
        onChange={onChangeMock}
      />
    );

    const selectComuna = screen.getByRole('combobox');
    expect(selectComuna).toBeDisabled();
    expect(screen.getByText('Selecciona primero una región')).toBeInTheDocument();

    rerender(
      <SelectorZona
        campo="comuna"
        id="comunaSelect"
        region="Región Metropolitana de Santiago"
        comuna=""
        onChange={onChangeMock}
      />
    );

    expect(selectComuna).not.toBeDisabled();
    fireEvent.change(selectComuna, { target: { value: 'La Florida' } });
    expect(onChangeMock).toHaveBeenCalledTimes(1);
  });
});