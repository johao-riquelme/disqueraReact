
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export const PagoExitoso = () => {

  const location = useLocation();
  const orden = location.state?.orden;

  const pagoAprobado =
    orden?.estado === 'pagado_webpay' ||
    orden?.estado === 'aprobado_simulado';

  const esWebpay =
    orden?.estado === 'pagado_webpay';

  const formatearPrecio = (precio) => {

    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(Number(precio || 0));

  };

  const direccionCompleta = [

    orden?.cliente?.direccion,
    orden?.cliente?.comuna,
    orden?.cliente?.region

  ].filter(Boolean).join(', ');

  return (

    <main
      className="fondo-hero min-vh-100 pb-5 text-light d-flex align-items-center justify-content-center"
      style={{ paddingTop: '110px' }}
    >

      <div className="container text-center">

        <div
          className="rr text-light border-gold p-4 p-md-5 rounded-4 shadow-lg d-inline-block text-start"
          style={{
            maxWidth: '700px',
            width: '100%'
          }}
        >

          <div className="text-center mb-4">

            <i
              className={`bi ${
                pagoAprobado
                  ? 'bi-check-circle-fill text-success'
                  : 'bi-receipt text-warning'
              } display-1 mb-3`}
            ></i>

            <h2 className="gold-title fw-bold">

              {pagoAprobado
                ? '¡Compra Exitosa!'
                : 'Comprobante de Compra'}

            </h2>

            <p className="text-light mb-2">

              {pagoAprobado

                ? 'Tu pedido ha sido registrado correctamente en The Reyes Records.'

                : 'No hay un comprobante de pago aprobado disponible.'}

            </p>

            {pagoAprobado && (

              <span className="badge bg-success px-3 py-2">

                <i className="bi bi-check-circle me-2"></i>

                Pago aprobado

              </span>

            )}

          </div>

          {orden ? (

            <div className="bg-dark p-3 p-md-4 rounded-3 mb-4 border border-secondary">

              <p className="mb-3">

                <b>N° de Orden:</b>{' '}

                <span className="gold-title fw-bold">

                  {orden.idOrden}

                </span>

              </p>

              <p className="mb-3">

                <b>Fecha:</b>{' '}

                {orden.fecha || 'No disponible'}

              </p>

              <hr className="border-secondary" />

              <h5 className="gold-title fw-bold mb-3">

                <i className="bi bi-person-circle me-2"></i>

                Datos del cliente

              </h5>

              <p className="mb-2">

                <b>Cliente:</b>{' '}

                {orden.cliente?.nombre}{' '}
                {orden.cliente?.apellido}

              </p>

              <p className="mb-2 text-break">

                <b>Correo:</b>{' '}

                {orden.cliente?.email || 'No disponible'}

              </p>

              <p className="mb-2">

                <b>Teléfono:</b>{' '}

                {orden.cliente?.telefono || 'No registrado'}

              </p>

              <p className="mb-2">
                <b>Método de entrega:</b>{' '}

                {(orden.metodoEntrega ??
                    orden.cliente?.metodoEntrega) === 'retiro'
                    ? 'Retiro en tienda'
                    : 'Despacho a domicilio'}
              </p>

              {(orden.metodoEntrega ??
                orden.cliente?.metodoEntrega) !== 'retiro' && (

                <p className="mb-2">
                  <b>Dirección de despacho:</b>{' '}

                  {orden.direccionEnvio ||
                    [
                      orden.cliente?.direccion,
                      orden.cliente?.comuna,
                      orden.cliente?.region
                    ].filter(Boolean).join(', ')}
                </p>

              )}

              <hr className="border-secondary" />

              <h5 className="gold-title fw-bold mb-3">

                <i className="bi bi-credit-card me-2"></i>

                Información del pago

              </h5>

              <p className="mb-2">

                <b>Estado:</b>{' '}

                <span
                  className={
                    pagoAprobado
                      ? 'text-success fw-bold'
                      : 'text-warning fw-bold'
                  }
                >

                  {pagoAprobado
                    ? 'Aprobado'
                    : orden.estado || 'No disponible'}

                </span>

              </p>

              <p className="mb-2">

                <b>Método de pago:</b>{' '}

                {esWebpay
                  ? 'Webpay Plus'
                  : orden.medioPago || 'No disponible'}

              </p>

              {esWebpay && (

                <p className="mb-2">

                  <b>Código de autorización:</b>{' '}

                  <span className="text-warning fw-bold">

                    {orden.codigoAutorizacion || 'No disponible'}

                  </span>

                </p>

              )}

              <hr className="border-secondary my-3" />

              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">

                <span className="fs-5 fw-bold">

                  Total de la compra:

                </span>

                <span className="gold-title fs-4 fw-bold">

                  {formatearPrecio(orden.total)} CLP

                </span>

              </div>

              <div className="border border-secondary rounded-3 p-3 mt-4">

                <p className="text-light small mb-0">

                  <i className="bi bi-info-circle text-warning me-2"></i>

                  Esta transacción corresponde al ambiente
                  de pruebas del proyecto.
                  No se ha realizado ningún cobro real.

                </p>

              </div>

            </div>

          ) : (

            <div className="alert alert-info text-center">

              Puedes consultar tus pedidos desde
              la sección Mis Compras.

            </div>

          )}

          <div className="d-flex justify-content-center flex-wrap gap-3 mt-4">

            <Link
              to="/productos"
              className="btn btn-warning fw-bold px-4 text-dark"
            >

              <i className="bi bi-shop me-2"></i>

              Volver al Catálogo

            </Link>

            <Link
              to="/mis-compras"
              className="btn btn-outline-warning fw-bold px-4"
            >
              <i className="bi bi-bag-check me-2"></i>
              Mis Compras
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};
