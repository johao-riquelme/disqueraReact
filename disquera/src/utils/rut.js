export const normalizarRun = (run) =>
  String(run || '').trim().toUpperCase();

export const validarRun = (run) => {

  const valor = normalizarRun(run);

  if (!/^[1-9][0-9]{5,7}[0-9K]$/.test(valor)) {
    return false;
  }

  const cuerpo = valor.slice(0, -1);
  const digitoIngresado = valor.slice(-1);

  let suma = 0;
  let multiplicador = 2;

  for (let i = cuerpo.length - 1; i >= 0; i--) {

    suma += Number(cuerpo[i]) * multiplicador;

    multiplicador++;

    if (multiplicador > 7) {
      multiplicador = 2;
    }

  }

  const resultado = 11 - (suma % 11);

  const digitoCalculado =
    resultado === 11
      ? '0'
      : resultado === 10
        ? 'K'
        : String(resultado);

  return digitoCalculado === digitoIngresado;

};

export const fechaActualLocal = () => {

  const hoy = new Date();

  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;

};
