export const validarCorreoPermitido = correo => {

    const valor = String(correo ?? '').trim();

    if (!valor || valor.length > 100) {
        return false;
    }

    return /^[^\s@]+@(duoc\.cl|profesor\.duoc\.cl|duocuc\.cl|gmail\.com)$/i
        .test(valor);
};