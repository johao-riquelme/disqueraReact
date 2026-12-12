import { useState, useEffect } from 'react';

import { AdminSidebar } from '../components/AdminSidebar.jsx';

import {
    obtenerProductosAPI,
    obtenerPedidosAdminAPI
} from '../services/api.js';

const moneda = valor =>
    Number(valor ?? 0).toLocaleString('es-CL', {
        style: 'currency',
        currency: 'CLP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

const fecha = valor => {

    if (!valor) return 'Sin fecha';

    const resultado = new Date(valor);

    return Number.isNaN(resultado.getTime())
        ? String(valor)
        : resultado.toLocaleString('es-CL');

};

export const AdminConsultas = ({ tipo }) => {

    const esPedidos = tipo === 'pedidos';

    const [registros, setRegistros] = useState([]);
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {

        let activo = true;

        setCargando(true);
        setError('');
        setRegistros([]);
        setBusqueda('');

        const consulta = esPedidos
            ? obtenerPedidosAdminAPI()
            : obtenerProductosAPI();

        consulta

            .then(datos => {

                if (activo) {

                    setRegistros(
                        Array.isArray(datos) ? datos : []
                    );

                }

            })

            .catch(err => {

                if (activo) {
                    setError(err.message || 'Error al cargar los datos.');
                }

            })

            .finally(() => {

                if (activo) {
                    setCargando(false);
                }

            });

        return () => {
            activo = false;
        };

    }, [esPedidos]);

    const filtrados = registros.filter(registro => {

        const texto = esPedidos
            ? `${registro.id} ${registro.nombreCliente ?? ''} ${registro.estado ?? ''}`
            : `${registro.id} ${registro.nombre ?? ''} ${registro.codigo ?? ''}`;

        return texto.toLowerCase().includes(
            busqueda.trim().toLowerCase()
        );

    });

    return (

        <div className="container-fluid bg-dark text-light min-vh-100">

            <div className="row">

                <AdminSidebar />

                <main className="col-md-9 col-lg-10 p-4">

                    <h1 className="gold-title fw-bold mb-2">

                        {esPedidos ? 'Listado de pedidos' : 'Listado de productos'}

                    </h1>

                    <p className="text-light">

                        Consulta de información — Solo lectura

                    </p>

                    <label
                        htmlFor="buscarConsulta"
                        className="form-label text-warning"
                    >
                        Buscar
                    </label>

                    <input
                        id="buscarConsulta"
                        className="form-control bg-black text-light border-secondary mb-4"
                        placeholder={esPedidos
                            ? 'Buscar por ID, cliente o estado...'
                            : 'Buscar por nombre o código...'}
                        value={busqueda}
                        onChange={e => setBusqueda(e.target.value)}
                    />

                    {cargando && <p>Cargando información...</p>}

                    {error && (
                        <div className="alert alert-danger" role="alert">
                            {error}
                        </div>
                    )}

                    {!cargando && !error && (

                        <>

                            <p className="text-light">

                                Registros encontrados: {filtrados.length}

                            </p>

                            {filtrados.length === 0 && (

                                <div className="alert alert-secondary">
                                    No se encontraron registros.
                                </div>

                            )}

                            {filtrados.map(registro => (

                                <details
                                    key={`${tipo}-${registro.id}`}
                                    className="bg-black border border-secondary rounded-3 p-3 mb-3"
                                >

                                    <summary className="text-warning fw-bold">

                                        {esPedidos
                                            ? `Pedido #${registro.id} — ${registro.nombreCliente ?? 'Cliente'} — ${moneda(registro.total)}`
                                            : `${registro.nombre} — ${moneda(registro.precio)} — Stock: ${registro.stock ?? 0}`}

                                        <span className="ms-3 small text-light">

                                            Ver detalle

                                        </span>

                                    </summary>

                                    <hr className="border-secondary" />

                                    {esPedidos ? (

                                        <>

                                            <p><strong>Estado:</strong> {registro.estado}</p>

                                            <p><strong>Fecha:</strong> {fecha(registro.fechaPedido)}</p>

                                            <p><strong>Cliente:</strong> {registro.nombreCliente}</p>

                                            <p>
    <strong>Método de entrega:</strong>{' '}
    {registro.metodoEntrega === 'retiro'
        ? 'Retiro en tienda'
        : 'Despacho a domicilio'}
</p>

{registro.metodoEntrega !== 'retiro' && (
    <p>
        <strong>Dirección:</strong>{' '}
        {registro.direccionEnvio || 'Sin información'}
    </p>
)}

                                            <p><strong>Medio de pago:</strong> {registro.medioPago || 'Sin información'}</p>

                                            <div className="table-responsive">

                                                <table className="table table-dark table-bordered">

                                                    <thead>

                                                        <tr>
                                                            <th>Artículo</th>
                                                            <th>Cantidad</th>
                                                            <th>Precio</th>
                                                            <th>Subtotal</th>
                                                        </tr>

                                                    </thead>

                                                    <tbody>

                                                        {(registro.items ?? []).map((item, i) => (

                                                            <tr key={i}>
                                                                <td>{item.nombre}</td>
                                                                <td>{item.cantidad}</td>
                                                                <td>{moneda(item.precioUnitario)}</td>
                                                                <td>{moneda(item.subtotal)}</td>
                                                            </tr>

                                                        ))}

                                                    </tbody>

                                                </table>

                                            </div>

                                            <h5 className="text-warning">

                                                Total: {moneda(registro.total)}

                                            </h5>

                                        </>

                                    ) : (

                                        <>

                                            <p><strong>ID:</strong> {registro.id}</p>

                                            <p><strong>Nombre:</strong> {registro.nombre}</p>

                                            <p><strong>Descripción:</strong> {registro.descripcion || 'Sin descripción'}</p>

                                            <p><strong>Precio:</strong> {moneda(registro.precio)}</p>

                                            <p><strong>Stock:</strong> {registro.stock ?? 0}</p>

<p>
    <strong>Stock crítico:</strong>{' '}
    {registro.stockCritico ?? 'Sin configurar'}
</p>

{registro.stockCritico != null &&
    registro.stock <= registro.stockCritico && (

        <div className="alert alert-danger">
            Alerta: producto con stock crítico.
        </div>

)}

                                            {registro.codigo && (
                                                <p><strong>Código:</strong> {registro.codigo}</p>
                                            )}

                                        </>

                                    )}

                                </details>

                            ))}

                        </>

                    )}

                </main>

            </div>

        </div>

    );

};