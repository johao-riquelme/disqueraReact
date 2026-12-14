import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  normalizarRun,
  validarRun,
  fechaActualLocal,
} from '../../utils/rut.js';

describe('Utilidad rut.js (Módulo 11 y fechas locales)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('debe normalizar el RUN eliminando espacios y pasando a mayúsculas', () => {
    expect(normalizarRun(' 12345678k ')).toBe('12345678K');
    expect(normalizarRun(null)).toBe('');
  });

  it('debe validar correctamente RUN chilenos usando el algoritmo Módulo 11 (dígitos numéricos, 0 y K)', () => {
    // RUN válidos conocidos (sin puntos ni guion)
    expect(validarRun('123456785')).toBe(true);
    expect(validarRun('111111111')).toBe(true);
    expect(validarRun('24965180K')).toBe(true); // Dígito verificador K
    expect(validarRun('11000010')).toBe(true);  // Dígito verificador 0

    // RUN inválidos (dígito adulterado, con guion/puntos, empieza en 0 o muy corto)
    expect(validarRun('123456789')).toBe(false);
    expect(validarRun('12.345.678-5')).toBe(false);
    expect(validarRun('012345678')).toBe(false);
    expect(validarRun('12345')).toBe(false);
  });

  it('debe devolver la fecha actual local en formato YYYY-MM-DD', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 14, 15, 30, 0)); // 14 de diciembre de 2026

    expect(fechaActualLocal()).toBe('2026-12-14');
  });
});