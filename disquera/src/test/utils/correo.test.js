import { describe, it, expect } from 'vitest';
import { validarCorreoPermitido } from '../../utils/correo.js';

describe('Utilidad correo.js (validarCorreoPermitido)', () => {
  it('debe aceptar correos con los dominios permitidos (duoc.cl, profesor.duoc.cl, duocuc.cl, gmail.com)', () => {
    expect(validarCorreoPermitido('alumno@duocuc.cl')).toBe(true);
    expect(validarCorreoPermitido('docente@profesor.duoc.cl')).toBe(true);
    expect(validarCorreoPermitido('soporte@duoc.cl')).toBe(true);
    expect(validarCorreoPermitido('CLIENTE@GMAIL.COM')).toBe(true);
  });

  it('debe rechazar otros dominios no autorizados, cadenas vacías o correos que superen 100 caracteres', () => {
    expect(validarCorreoPermitido('usuario@hotmail.com')).toBe(false);
    expect(validarCorreoPermitido('usuario@yahoo.cl')).toBe(false);
    expect(validarCorreoPermitido('')).toBe(false);
    expect(validarCorreoPermitido(null)).toBe(false);

    const correoLargo = `${'a'.repeat(92)}@gmail.com`; // 102 caracteres
    expect(validarCorreoPermitido(correoLargo)).toBe(false);
  });
});