import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  obtenerProductosAPI,
  obtenerProductoPorIdAPI,
  loginAPI,
  iniciarPagoWebpayAPI,
  cerrarSesionAPI,
} from '../../services/api.js';

const crearRespuestaFetch = (datos, ok = true, status = 200) => ({
  ok,
  status,
  text: async () => (datos !== null ? JSON.stringify(datos) : ''),
});

describe('Servicios API (api.js)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('obtenerProductosAPI debe consultar /productos y devolver la lista', async () => {
    const listaMock = [
      { id: 1, nombre: 'Micrófono Neumann', precio: 250000 },
      { id: 2, nombre: 'Interfaz Focusrite', precio: 180000 },
    ];

    global.fetch.mockResolvedValueOnce(crearRespuestaFetch(listaMock));

    const resultado = await obtenerProductosAPI();

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/productos'),
      expect.objectContaining({
        credentials: 'include',
      })
    );
    expect(resultado).toEqual(listaMock);
  });

  it('obtenerProductoPorIdAPI debe lanzar error con mensaje del backend si el producto no existe (404)', async () => {
    global.fetch.mockResolvedValueOnce(
      crearRespuestaFetch({ mensaje: 'Producto no encontrado' }, false, 404)
    );

    await expect(obtenerProductoPorIdAPI(999)).rejects.toThrow('Producto no encontrado');
  });

  it('loginAPI debe obtener el token CSRF, autenticar al usuario y habilitar peticiones protegidas con Bearer token', async () => {
    // 1. Respuesta de GET /csrf
    global.fetch.mockResolvedValueOnce(
      crearRespuestaFetch({
        token: 'csrf-token-abc',
        headerName: 'X-CSRF-TOKEN',
      })
    );

    // 2. Respuesta de POST /usuarios/login
    global.fetch.mockResolvedValueOnce(
      crearRespuestaFetch({
        id: 1,
        nombre: 'Matías',
        correo: 'matias@test.cl',
        rol: 'cliente',
        accessToken: 'jwt-token-valido-123',
      })
    );

    const usuario = await loginAPI({
      email: 'matias@test.cl',
      password: 'Password123!',
    });

    expect(usuario).toEqual({
      id: 1,
      nombre: 'Matías',
      correo: 'matias@test.cl',
      rol: 'cliente',
    });

    // Verificar que el POST de login envió el header CSRF
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('/usuarios/login'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'X-CSRF-TOKEN': 'csrf-token-abc',
        }),
      })
    );

    // 3. Probar una ruta protegida (iniciarPagoWebpayAPI) usando el JWT guardado en memoria
    global.fetch.mockResolvedValueOnce(
      crearRespuestaFetch({
        url: 'https://webpay.transbank.cl/init',
        token: 'tbk-token-555',
      })
    );

    const respWebpay = await iniciarPagoWebpayAPI({ total: 50000, items: [] });

    expect(respWebpay.token).toBe('tbk-token-555');
    expect(global.fetch).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('/webpay/iniciar'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-token-valido-123',
        }),
      })
    );

    // 4. Limpiar sesión al final del test (CSRF + logout)
    global.fetch.mockResolvedValueOnce(
      crearRespuestaFetch({ token: 'csrf-logout', headerName: 'X-CSRF-TOKEN' })
    );
    global.fetch.mockResolvedValueOnce(crearRespuestaFetch({ ok: true }));
    await cerrarSesionAPI();
  });

  it('debe lanzar un error descriptivo cuando no hay conexión con Spring Boot', async () => {
    global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(obtenerProductosAPI()).rejects.toThrow(
      'No se pudo conectar con Spring Boot. Revisa la URL del backend y su disponibilidad.'
    );
  });
});