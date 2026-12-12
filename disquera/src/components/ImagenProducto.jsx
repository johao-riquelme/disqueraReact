import { useState } from 'react';

const imagenPredeterminada =
    import.meta.env.BASE_URL + 'extras/producto-sin-imagen.svg';

const ImagenConRespaldo = ({
    src,
    alt,
    ...props
}) => {

    const [fallo, setFallo] = useState(false);

    const imagen = !fallo && src
        ? src
        : imagenPredeterminada;

    return (
        <img
            {...props}
            src={imagen}
            alt={alt || 'Imagen del producto'}
            onError={() => {
                if (!fallo && src) {
                    setFallo(true);
                }
            }}
        />
    );
};

export const ImagenProducto = ({
    src,
    ...props
}) => {

    const origen = typeof src === 'string'
        ? src.trim()
        : '';

    return (
        <ImagenConRespaldo
            key={origen}
            src={origen}
            {...props}
        />
    );
};