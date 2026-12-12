import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export const AdminSidebar = () => {

    const location = useLocation();
    const navigate = useNavigate();

    const {
        usuario,
        isAdmin,
        logoutUsuario,
        cerrandoSesion
    } = useAuth();

    const esVendedor = String(
        usuario?.rol ?? usuario?.role ?? ''
    ).toLowerCase() === 'vendedor';

    const opciones = [

        ...(isAdmin ? [
            {
                nombre: 'Dashboard',
                ruta: '/admin',
                icono: 'bi-speedometer2'
            }
        ] : []),

        {
            nombre: 'Productos',
            ruta: '/admin/productos',
            icono: 'bi-box-seam'
        },

        {
            nombre: 'Pedidos',
            ruta: '/admin/pedidos',
            icono: 'bi-clipboard-list'
        },

        ...(isAdmin ? [
            {
                nombre: 'Usuarios',
                ruta: '/admin/usuarios',
                icono: 'bi-people'
            }
        ] : [])

    ];

    const cerrarSesion = async () => {

        try {
            await logoutUsuario();
            navigate('/login', { replace: true });
        } catch (error) {
            alert(error.message || 'No se pudo cerrar la sesión.');
        }

    };

    return (

        <nav className="col-md-3 col-lg-2 d-md-block bg-black sidebar border-end border-secondary min-vh-100 p-3 shadow">

            <div className="position-sticky pt-3">

                <div className="text-center py-3 border-bottom border-dark mb-3">

                    <h4 className="gold-title fw-bold m-0">
                        THE REYES
                    </h4>

                    <small className="text-white fw-semibold">
                        {esVendedor ? 'PANEL VENDEDOR' : 'PANEL ADMIN'}
                    </small>

                </div>

                <ul className="nav flex-column gap-2">

                    {opciones.map(opcion => {

                        const activa =
                            location.pathname === opcion.ruta ||
                            (
                                opcion.ruta !== '/admin' &&
                                location.pathname.startsWith(opcion.ruta + '/')
                            );

                        return (

                            <li className="nav-item" key={opcion.ruta}>

                                <Link
                                    to={opcion.ruta}
                                    className={`nav-link rounded-3 px-3 py-2 ${
                                        activa
                                            ? 'bg-warning text-dark fw-bold'
                                            : 'text-white bg-hover-dark'
                                    }`}
                                >

                                    <i className={`bi ${opcion.icono} me-2`}></i>

                                    {opcion.nombre}

                                </Link>

                            </li>

                        );

                    })}

                    <li>
                        <hr className="border-secondary" />
                    </li>

                    {isAdmin && (

                        <li className="nav-item">

                            <Link
                                to="/"
                                className="btn btn-outline-warning w-100 fw-bold"
                            >
                                <i className="bi bi-shop me-2"></i>
                                Ir a Vista Usuario
                            </Link>

                        </li>

                    )}

                    <li className="nav-item">

                        <button
                            type="button"
                            className="btn btn-outline-danger w-100"
                            onClick={cerrarSesion}
                            disabled={cerrandoSesion}
                        >

                            <i className="bi bi-box-arrow-right me-2"></i>

                            {cerrandoSesion ? 'Cerrando...' : 'Cerrar sesión'}

                        </button>

                    </li>

                </ul>

            </div>

        </nav>

    );

};