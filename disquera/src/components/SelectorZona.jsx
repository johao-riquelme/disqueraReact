
import { regiones, comunas } from '../data/zonas.js';
const normalizarTexto = (valor) =>
  String(valor || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const claveRegion = (valor) =>
  normalizarTexto(valor).replace(
    /^region\s+(?:(?:de la|de los|de las|del|de)\s+)?/,
    ''
  );

// Buscar la región por su nombre.

export const buscarRegion = (nombre) => {

  const clave = claveRegion(nombre);

  if ([
    'rm',
    'metropolitana',
    'metropolitana de santiago'
  ].includes(clave)) {

    return regiones.find(region => region.id === 1000);

  }

  return regiones.find(
    region => claveRegion(region.nombre) === clave
  );

};

// Obtener únicamente las comunas de una región.

export const obtenerComunas = (nombreRegion) => {

  const region = buscarRegion(nombreRegion);

  if (!region) {
    return [];
  }

  return comunas
    .filter(comuna => comuna.id_region === region.id)
    .sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es-CL')
    );

};

// Adaptar los datos recuperados desde MySQL.

export const normalizarZona = (datos) => {

  const region = buscarRegion(datos.region);

  const comuna = obtenerComunas(region?.nombre)
    .find(item =>
      normalizarTexto(item.nombre) ===
      normalizarTexto(datos.comuna)
    );

  return {
    ...datos,
    region: region?.nombre || '',
    comuna: comuna?.nombre || ''
  };

};

// Verificar que la comuna pertenece a la región.

export const zonaValida = (region, comuna) => {

  return Boolean(buscarRegion(region)) &&
    obtenerComunas(region).some(
      item => item.nombre === comuna
    );

};

// Componente reutilizable para ambos selectores.

export const SelectorZona = ({
  campo,
  id,
  region,
  comuna,
  onChange
}) => {

  const esRegion = campo === 'region';

  const opciones = esRegion
    ? regiones
    : obtenerComunas(region);

  return (

    <select
      id={id}
      name={campo}
      value={esRegion ? region : comuna}
      onChange={onChange}
      className="form-select bg-dark text-light border-secondary"
      data-bs-theme="dark"
      autoComplete={
        esRegion ? 'address-level1' : 'address-level2'
      }
      disabled={!esRegion && !region}
      required
    >

      <option value="">

        {esRegion

          ? 'Selecciona una región'

          : !region

            ? 'Selecciona primero una región'

            : 'Selecciona una comuna'}
      </option>
      {opciones.map(opcion => (
        <option
          key={opcion.id}
          value={opcion.nombre}
        >
          {opcion.nombre}
        </option>
      ))}
    </select>
  );
};