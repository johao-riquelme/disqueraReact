const formatoMoneda = valor =>
    new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(Number(valor ?? 0));

export const PrecioProducto = ({
    producto,
    formatear = formatoMoneda
}) => {

    if (!producto) return null;

    const descuento = Number(producto.descuento ?? 0);

    const precioOriginal = producto.precio;

    const precioFinal =
        producto.precioFinal ?? precioOriginal;

    return (

        <>

            {descuento > 0 && (

                <>

                    <del className="text-white-50 fw-normal me-2">
                        {formatear(precioOriginal)}
                    </del>

                    <span className="badge bg-danger me-2">
                        -{descuento}%
                    </span>

                </>

            )}

            <span className="text-warning fw-bold">

                {formatear(precioFinal)}

            </span>

        </>

    );
};