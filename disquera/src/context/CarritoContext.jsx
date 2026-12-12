import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback
} from 'react';
const CarritoContext = createContext();
const STORAGE_KEY = 'disquera_carrito';

export const useCarrito = () => {
  const context = useContext(CarritoContext);
  if (!context) {
    throw new Error(
      'useCarrito debe ser utilizado dentro de un CarritoProvider'
    );
  }
  return context;
};

const obtenerTipoArticulo = (articulo) => {
  return articulo.tipo === 'plan'
    ? 'plan'
    : 'producto';
};
const crearClaveCarrito = (id, tipo = 'producto') => {
  return `${tipo}-${id}`;
};
const recuperarCarrito = () => {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (!guardado) {
      return [];
    }
    const datos = JSON.parse(guardado);
    if (!Array.isArray(datos)) {
      return [];
    }
    return datos.filter(item =>
      item &&
      item.id != null &&
      ['producto', 'plan'].includes(item.tipo) &&
      Number.isFinite(Number(item.precio)) &&
      Number.isInteger(item.cantidad) &&
      item.cantidad > 0 &&
      item.claveCarrito === crearClaveCarrito(
        item.id,
        item.tipo
      )
    );
  } catch (error) {
    console.error(
      'No se pudo recuperar el carrito:',
      error
    );
    return [];
  }
};
export const CarritoProvider = ({ children }) => {
  const [carrito, setCarrito] = useState(
    recuperarCarrito
  );
  useEffect(() => {
    try {
      if (carrito.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(carrito)
        );
      }
    } catch (error) {
      console.error(
        'No se pudo guardar el carrito:',
        error
      );
    }
  }, [carrito]);
  const agregarAlCarrito = (articulo, cantidad = 1) => {
    if (!articulo || articulo.id == null) {
      return;
    }
    const cantidadAgregar = Number(cantidad);
    if (
      !Number.isInteger(cantidadAgregar) ||
      cantidadAgregar <= 0
    ) {
      return;
    }
    const precio = Number(
    articulo.precioFinal ?? articulo.precio
);
    if (
      !Number.isFinite(precio) ||
      precio < 0
    ) {
      return;
    }
    const tipo = obtenerTipoArticulo(articulo);
    const claveCarrito = crearClaveCarrito(
      articulo.id,
      tipo
    );
    setCarrito(prev => {
      const existeIndex = prev.findIndex(
        item => item.claveCarrito === claveCarrito
      );
      if (existeIndex !== -1) {
        return prev.map((item, index) => {
          if (index === existeIndex) {
            return {
              ...item,
              precio,
              cantidad: item.cantidad + cantidadAgregar
            };
          }
          return item;
        });
      }
      return [
        ...prev,
        {
          id: articulo.id,
          nombre: articulo.nombre,
          titulo: articulo.titulo,
          precio,
          imagen: articulo.imagen,
          stock: articulo.stock,
          tipo,
          claveCarrito,
          cantidad: cantidadAgregar
        }
      ];
    });
  };
  const eliminarDelCarrito = (
    id,
    tipo = 'producto'
  ) => {
    const claveCarrito = crearClaveCarrito(
      id,
      tipo
    );
    setCarrito(prev =>
      prev.filter(
        item => item.claveCarrito !== claveCarrito
      )
    );
  };
  const actualizarCantidad = (
    id,
    nuevaCantidad,
    tipo = 'producto'
  ) => {
    const cantidad = Number(nuevaCantidad);
    if (!Number.isInteger(cantidad)) {
      return;
    }
    if (cantidad <= 0) {
      eliminarDelCarrito(id, tipo);
      return;
    }
    const claveCarrito = crearClaveCarrito(
      id,
      tipo
    );
    setCarrito(prev =>
      prev.map(item =>
        item.claveCarrito === claveCarrito
          ? {
              ...item,
              cantidad
            }
          : item
      )
    );
  };
  const vaciarCarrito = useCallback(() => {
    setCarrito([]);
  }, []);
  const obtenerTotalPrecio = () => {

    const centavos = carrito.reduce(

      (total, item) =>

        total +
        Math.round(Number(item.precio) * 100) *
        Number(item.cantidad),

      0

    );

    return Number.isSafeInteger(centavos) && centavos >= 0
      ? centavos / 100
      : NaN;

  };
  const obtenerTotalItems = () => {
    return carrito.reduce(
      (total, item) =>
        total + Number(item.cantidad),

      0
    );
  };
  return (
    <CarritoContext.Provider
      value={{
        carrito,
        agregarAlCarrito,
        eliminarDelCarrito,
        actualizarCantidad,
        vaciarCarrito,
        obtenerTotalPrecio,
        obtenerTotalItems
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
};