import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';

import {
  obtenerProductoPorIdAPI,
  actualizarProductoAPI
} from '../services/api.js';

export const AdminEditarProducto = () => {

  const { id } = useParams();
  const navigate = useNavigate();

  const [codigo, setCodigo] = useState('');
  const [stockCritico, setStockCritico] = useState('');

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [descuento, setDescuento] = useState('0');
  const [stock, setStock] = useState('');
  const [categoria, setCategoria] = useState('');
  const [imagen, setImagen] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {

    let activo = true;

    const cargarProducto = async () => {

      try {

        setCargando(true);
        setMensaje(null);

        const producto = await obtenerProductoPorIdAPI(id);

        if (!activo) {
          return;
        }

        setCodigo(producto.codigo ?? '');
        setDescuento(String(producto.descuento ?? 0));
        setStockCritico(String(producto.stockCritico ?? ''));

        setNombre(producto.nombre || '');
        setDescripcion(producto.descripcion || '');
        setPrecio(String(producto.precio ?? ''));
        setStock(String(producto.stock ?? ''));
        setCategoria(producto.categoria || '');
        setImagen(producto.imagen || '');

      } catch (error) {

        if (activo) {
          setMensaje({
            texto: error.message || 'No se pudo cargar el producto.',
            tipo: 'danger'
          });
        }

      } finally {

        if (activo) {
          setCargando(false);
        }

      }

    };

    cargarProducto();

    return () => {
      activo = false;
    };

  }, [id]);


  const handleSubmit = async (e) => {

    e.preventDefault();

    if (guardando || cargando) {
      return;
    }

    setMensaje(null);

    const precioNumero = Number(precio);
    const stockNumero = Number(stock);

    if (!nombre.trim() || nombre.trim().length > 100) {

      setMensaje({
        texto: 'Ingresa un nombre válido.',
        tipo: 'danger'
      });

      return;
    }

    if (
      precio.trim() === '' ||
      !Number.isFinite(precioNumero) ||
      !/^\d+(\.\d{1,2})?$/.test(precio.trim()) ||
      precioNumero < 0 ||
      precioNumero > 2147483647
    ) {

      setMensaje({
        texto: 'El precio debe ser mayor o igual a cero y tener hasta dos decimales.',
        tipo: 'danger'
      });

      return;
    }

    if (
      stock.trim() === '' ||
      !Number.isSafeInteger(stockNumero) ||
      stockNumero < 0 ||
      stockNumero > 2147483647
    ) {

      setMensaje({
        texto: 'El stock debe ser un número entero mayor o igual a cero.',
        tipo: 'danger'
      });

      return;
    }

    if (
      categoria !== 'microfono' &&
      categoria !== 'interfaz'
    ) {

      setMensaje({
        texto: 'Selecciona una categoría válida.',
        tipo: 'danger'
      });

      return;
    }

    if (
      codigo.trim().length < 3 ||
      codigo.trim().length > 50
    ) {

      setMensaje({
        texto: 'El codigo debe tener entre 3 y 50 caracteres.',
        tipo: 'danger'
      });

      return;
    }

    if (descripcion.trim().length > 500) {

      setMensaje({
        texto: 'La descripcion admite hasta 500 caracteres.',
        tipo: 'danger'
      });

      return;
    }

    const criticoNumero = stockCritico.trim() === ''
      ? null
      : Number(stockCritico);

    if (
      criticoNumero !== null &&
      (
        !Number.isSafeInteger(criticoNumero) ||
        criticoNumero < 0 ||
        criticoNumero > 2147483647
      )
    ) {

      setMensaje({
        texto: 'El stock critico debe ser un entero mayor o igual a cero.',
        tipo: 'danger'
      });

      return;
    }

        const descuentoNumero = Number(descuento);

    if (
        descuento.trim() === '' ||
        !Number.isInteger(descuentoNumero) ||
        descuentoNumero < 0 ||
        descuentoNumero > 99
    ) {

        setMensaje({
            texto: 'El descuento debe estar entre 0 y 99.',
            tipo: 'danger'
        });

        return;
    }

    const productoActualizado = {
      descuento: descuentoNumero,

      codigo: codigo.trim().toUpperCase(),

      stockCritico: criticoNumero,
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      categoria,
      precio: precioNumero,
      stock: stockNumero,
      imagen: imagen.trim()
    };

    try {

      setGuardando(true);

      const resultado = await actualizarProductoAPI(
        id,
        productoActualizado
      );

      if (!resultado?.id) {
        throw new Error(
          'Spring Boot no confirmó la actualización.'
        );
      }

      navigate('/admin/productos', {
        replace: true
      });

    } catch (error) {

      setMensaje({
        texto: error.message || 'No se pudo actualizar el producto.',
        tipo: 'danger'
      });

    } finally {

      setGuardando(false);

    }

  };

  return (

    <div className="container-fluid bg-dark text-light min-vh-100">

      <div className="row">

        <AdminSidebar />

        <main className="col-md-9 ms-sm-auto col-lg-10 px-md-4 py-4">

          <div className="d-flex justify-content-between align-items-center pb-3 mb-4 border-bottom border-secondary">

            <h1 className="h3 gold-title fw-bold m-0">
              Editar Producto
            </h1>

            <span className="text-warning fw-bold">
              <i className="bi bi-person-circle"></i>
              {' '}Administrador
            </span>

          </div>

          <div className="row justify-content-center">

            <div className="col-12 col-lg-8">

              <div className="card text-light border-secondary p-4 shadow-lg bg-black rounded-4">

                <div className="card-body">

                  {cargando ? (

                    <div className="text-center py-4">

                      <div
                        className="spinner-border text-warning"
                        role="status"
                      ></div>

                      <p className="mt-3 text-light">
                        Cargando producto...
                      </p>

                    </div>

                  ) : (

                    <form onSubmit={handleSubmit}>
    <div className="mb-3 text-start">

        <label
            htmlFor="descuentoProd"
            className="form-label text-warning"
        >
            Descuento (%)
        </label>

        <input
            id="descuentoProd"
            type="number"
            className="form-control bg-dark text-light border-secondary"
            value={descuento}
            onChange={e => setDescuento(e.target.value)}
            min={0}
            max={99}
            step={1}
            required
        />

        <small className="text-light">
            Ingresa 0 si el producto no tiene oferta.
        </small>

    </div>

    <div className="mb-3 text-start">

        <label
            htmlFor="codigoProd"
            className="form-label text-warning"
        >
            Código del producto
        </label>

        <input
            type="text"
            id="codigoProd"
            className="form-control bg-dark text-light border-secondary"
            value={codigo}
            onChange={e => setCodigo(e.target.value.toUpperCase())}
            minLength={3}
            maxLength={50}
            required
        />

    </div>

    <div className="mb-3 text-start">

        <label
            htmlFor="stockCriticoProd"
            className="form-label text-warning"
        >
            Stock crítico (opcional)
        </label>

        <input
            type="number"
            id="stockCriticoProd"
            className="form-control bg-dark text-light border-secondary"
            value={stockCritico}
            onChange={e => setStockCritico(e.target.value)}
            min={0}
            max={2147483647}
            step={1}
            placeholder="Sin alerta configurada"
        />

        {stockCritico !== '' &&
            stock !== '' &&
            Number(stock) <= Number(stockCritico) && (

                <div className="alert alert-danger mt-2 mb-0">
                    El producto tiene stock crítico.
                </div>

        )}

    </div>

                      <div className="mb-3 text-start">

                        <label className="form-label text-warning">
                          ID del Producto
                        </label>

                        <input
                          type="text"
                          className="form-control bg-dark text-light border-secondary"
                          value={`ID-${String(id).padStart(3, '0')}`}
                          disabled
                          readOnly
                        />

                      </div>

                      <div className="mb-3 text-start">

                        <label
                          htmlFor="nombreProd"
                          className="form-label text-warning"
                        >
                          Nombre del Producto
                        </label>

                        <input
                          type="text"
                          className="form-control bg-dark text-light border-secondary"
                          id="nombreProd"
                          maxLength="100"
                          required
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                        />

                      </div>

                      <div className="mb-3 text-start">

                        <label
                          htmlFor="descProd"
                          className="form-label text-warning"
                        >
                          Descripción
                        </label>

                        <textarea
                          className="form-control bg-dark text-light border-secondary"
                          id="descProd"
                          rows="3"
                          maxLength="500"
                          value={descripcion}
                          onChange={(e) => setDescripcion(e.target.value)}
                        ></textarea>

                      </div>

                      <div className="row">

                        <div className="col-md-6 mb-3 text-start">

                          <label
                            htmlFor="precioProd"
                            className="form-label text-warning"
                          >
                            Precio CLP ($)
                          </label>

                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="2147483647"
                            className="form-control bg-dark text-light border-secondary"
                            id="precioProd"
                            required
                            value={precio}
                            onChange={(e) => setPrecio(e.target.value)}
                          />

                        </div>

                        <div className="col-md-6 mb-3 text-start">

                          <label
                            htmlFor="stockProd"
                            className="form-label text-warning"
                          >
                            Stock (Enteros &gt;= 0)
                          </label>

                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="2147483647"
                            className="form-control bg-dark text-light border-secondary"
                            id="stockProd"
                            required
                            value={stock}
                            onChange={(e) => setStock(e.target.value)}
                          />

                        </div>

                      </div>

                      <div className="mb-3 text-start">

                        <label
                          htmlFor="categoriaProd"
                          className="form-label text-warning"
                        >
                          Categoría
                        </label>

                        <select
                          className="form-select bg-dark text-light border-secondary"
                          id="categoriaProd"
                          required
                          value={categoria}
                          onChange={(e) => setCategoria(e.target.value)}
                        >

                          <option value="">
                            Seleccione categoría...
                          </option>

                          <option value="microfono">
                            Micrófonos
                          </option>

                          <option value="interfaz">
                            Interfaces
                          </option>

                        </select>

                      </div>

                      <div className="mb-4 text-start">

                        <label
                          htmlFor="imagenProd"
                          className="form-label text-warning"
                        >
                          Ruta de Imagen
                        </label>

                        <input
                          type="text"
                          className="form-control bg-dark text-light border-secondary"
                          id="imagenProd"
                          placeholder="/micro/micro1.jpg"
                          value={imagen}
                          onChange={(e) => setImagen(e.target.value)}
                        />

                      </div>

                      {mensaje && (

                        <div
                          className={`alert alert-${mensaje.tipo} py-2 mb-3 text-center`}
                          role="alert"
                        >
                          {mensaje.texto}
                        </div>

                      )}

                      <div className="d-flex gap-3">

                        <button
                          type="submit"
                          className="btn btn-warning w-100 fw-bold py-2 text-dark rounded-3"
                          disabled={guardando}
                        >
                          {guardando
                            ? 'GUARDANDO...'
                            : 'GUARDAR CAMBIOS'}
                        </button>

                        <Link
                          to="/admin/productos"
                          className="btn btn-outline-secondary w-100 fw-bold py-2 text-decoration-none d-flex align-items-center justify-content-center rounded-3"
                        >
                          CANCELAR
                        </Link>

                      </div>

                    </form>

                  )}

                  {!cargando && mensaje?.tipo === 'danger' && (

                    <p className="text-danger text-center mt-3 mb-0">
                      Si el error continúa, revisa la conexión con Spring Boot.
                    </p>

                  )}

                </div>

              </div>

            </div>

          </div>

        </main>

      </div>

    </div>

  );
};
