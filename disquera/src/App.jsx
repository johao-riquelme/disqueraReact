import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { AdminConsultas } from './view/AdminConsultas.jsx';

import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation
} from 'react-router-dom';

// Componentes principales
import { Navbar } from './components/Navbar.jsx';
import { Footer } from './components/Footer.jsx';
import { ModalCarrito } from './components/ModalCarrito.jsx';

// Vistas públicas
import { Home } from './view/Home.jsx';
import { Login } from './view/Login.jsx';
import { Productos } from './view/Productos.jsx';
import { DetalleProducto } from './view/DetalleProducto.jsx';
import { Registro } from './view/Registros.jsx';
import { Servicios } from './view/Servicios.jsx';
import { Contacto } from './view/Contacto.jsx';
import { Albunes } from './view/Albunes.jsx';
import { Nosotros } from './view/Nosotros.jsx';
import { DetalleBlog } from './view/DetalleBlog.jsx';
import { Blog } from './view/Blog.jsx';

// Vistas del flujo de compras
import { Checkout } from './view/Checkout.jsx';
import { PagoExitoso } from './view/PagoExitoso.jsx';
import { WebpayRetorno } from './view/WebpayRetorno.jsx';

// Vistas del cliente
import { MisCompras } from './view/MisCompras.jsx';
import { MiPerfil } from './view/MiPerfil.jsx';

// Vistas administrativas
import { AdminHome } from './view/AdminHome.jsx';
import { AdminUsuarios } from './view/AdminUsuarios.jsx';
import { AdminProductos } from './view/AdminProductos.jsx';
import { AdminNuevoProducto } from './view/AdminNuevoProducto.jsx';
import { AdminEditarProducto } from './view/AdminEditarProducto.jsx';

function AppContent() {

  const [showCart, setShowCart] = useState(false);

  const location = useLocation();

  const handleCloseCart = () => {
    setShowCart(false);
  };

  const handleShowCart = () => {
    setShowCart(true);
  };

  // Detectar las rutas administrativas
      const esAdmin = location.pathname.startsWith('/admin');

    const {
        usuario,
        isLogged,
        isAdmin,
        cargandoSesion
    } = useAuth();

    const esVendedor = String(
        usuario?.rol ?? usuario?.role ?? ''
    ).toLowerCase() === 'vendedor';

    const rutasVendedor = [
        '/admin/productos',
        '/admin/pedidos'
    ];

    if (cargandoSesion) {

        return (
            <main className="bg-dark text-light min-vh-100 d-flex align-items-center justify-content-center">
                Cargando sesión...
            </main>
        );

    }

    if (esVendedor && !rutasVendedor.includes(location.pathname)) {

        return <Navigate to="/admin/productos" replace />;

    }

    if (esAdmin && !isLogged) {

        return <Navigate to="/login" replace />;

    }

    if (esAdmin && !isAdmin && !esVendedor) {

        return <Navigate to="/" replace />;

    }

  return (
    <>

      {/* NAVBAR */}

      {!esAdmin && (
        <Navbar handleShowCart={handleShowCart} />
      )}

      <Routes>

        {/* VISTAS PUBLICAS */}

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/registro"
          element={<Registro />}
        />

        <Route
          path="/productos"
          element={<Productos />}
        />
        <Route path="/ofertas" element={<Productos soloOfertas />} />

        <Route
          path="/productos/:id"
          element={<DetalleProducto />}
        />

        <Route
          path="/servicios"
          element={<Servicios />}
        />

        <Route
          path="/contacto"
          element={<Contacto />}
        />

        <Route
          path="/albunes"
          element={<Albunes />}
        />

        <Route
          path="/nosotros"
          element={<Nosotros />}
        />

        {/* BLOG */}

        <Route
          path="/blog"
          element={<Blog />}
        />

        <Route
          path="/blog/:id"
          element={<DetalleBlog />}
        />

        {/* FLUJO DE COMPRA */}

        <Route
          path="/checkout"
          element={<Checkout />}
        />

        <Route
          path="/pago-exitoso"
          element={<PagoExitoso />}
        />

        <Route
          path="/webpay/retorno"
          element={<WebpayRetorno />}
        />

        {/* PERFIL DEL CLIENTE */}

        <Route
          path="/mi-perfil"
          element={<MiPerfil />}
        />

        {/* HISTORIAL DE COMPRAS */}

        <Route
          path="/mis-compras"
          element={<MisCompras />}
        />

                <Route
          path="/admin/pedidos"
          element={<AdminConsultas tipo="pedidos" />}
        />

        {/* VISTAS ADMINISTRATIVAS */}

        <Route
          path="/admin"
          element={<AdminHome />}
        />

        <Route
          path="/admin/usuarios"
          element={<AdminUsuarios />}
        />

        <Route
          path="/admin/productos"
          element={esVendedor ? <AdminConsultas tipo="productos" /> : <AdminProductos />}
        />

        <Route
          path="/admin/productos/nuevo"
          element={<AdminNuevoProducto />}
        />

        <Route
          path="/admin/productos/editar/:id"
          element={<AdminEditarProducto />}
        />

      </Routes>

      {/* FOOTER */}

      {!esAdmin && <Footer />}

      {/* CARRITO DE COMPRAS */}

      {!esAdmin && (
        <ModalCarrito
          show={showCart}
          handleClose={handleCloseCart}
        />
      )}

    </>
  );
}

function App() {

  return (
    <Router>
      <AppContent />
    </Router>
  );

}

export default App; 