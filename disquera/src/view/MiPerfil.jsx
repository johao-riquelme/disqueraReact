import { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';

import {
    obtenerPerfilAPI,
    actualizarPerfilAPI
} from '../services/api.js';

import {
    SelectorZona,
    normalizarZona,
    zonaValida
} from '../components/SelectorZona.jsx';

import {
    normalizarRun,
    validarRun,
    fechaActualLocal
} from '../utils/rut.js';

const prepararPerfil = (datos) => {

    const zona = normalizarZona(datos);

    return {
        ...datos,
        run: datos.run || '',
        nombre: datos.nombre || '',
        apellido: datos.apellido || '',
        correo: datos.correo || '',
        fechaNacimiento: datos.fechaNacimiento || '',
        telefono: datos.telefono || '',
        direccion: datos.direccion || '',
        region: zona.region || '',
        comuna: zona.comuna || ''
    };

};

export const MiPerfil = () => {

    const {
        usuario,
        isLogged,
        cargandoSesion
    } = useAuth();

    const [perfil, setPerfil] = useState(null);
    const [runRegistrado, setRunRegistrado] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');

    const correo = usuario?.correo;
    const hoy = fechaActualLocal();

    // Recuperar los datos desde Spring Boot.

    useEffect(() => {

        if (cargandoSesion || !isLogged) {
            return;
        }

        let activo = true;

        setPerfil(null);
        setRunRegistrado('');
        setError('');
        setMensaje('');

        obtenerPerfilAPI()

            .then(datos => {

                if (!activo) return;

                setPerfil(prepararPerfil(datos));

                setRunRegistrado(datos.run || '');

            })

            .catch(err => {

                if (activo) {

                    setError(
                        err.message ||
                        'No se pudo cargar el perfil.'
                    );

                }

            });

        return () => {
            activo = false;
        };

    }, [isLogged, cargandoSesion, correo]);

    // Actualizar los campos editables.

    const handleChange = (e) => {

        const { name, value } = e.target;

        if (name === 'run' && runRegistrado) {
            return;
        }

        setPerfil(anterior => ({

            ...anterior,

            [name]: name === 'run'
                ? value.toUpperCase()
                : value,

            ...(name === 'region'
                ? { comuna: '' }
                : {})

        }));

        setMensaje('');
        setError('');

    };

    // Validar y guardar el perfil.

    const guardarPerfil = async (e) => {

        e.preventDefault();

        if (guardando || !perfil) {
            return;
        }

        setMensaje('');
        setError('');

        const run = normalizarRun(perfil.run);

        if (run && !validarRun(run)) {

            setError(
                'Ingresa un RUN válido, sin puntos ni guion.'
            );

            return;
        }

        if (
            perfil.fechaNacimiento &&
            perfil.fechaNacimiento > hoy
        ) {

            setError(
                'La fecha de nacimiento no puede ser futura.'
            );

            return;
        }

        if (
            !perfil.nombre.trim() ||
            !perfil.apellido.trim()
        ) {

            setError(
                'Debes ingresar tu nombre y apellido.'
            );

            return;
        }

        if (
            !/^\+?[0-9]{8,15}$/.test(
                perfil.telefono.trim()
            )
        ) {

            setError(
                'Ingresa un número de teléfono válido.'
            );

            return;
        }

        if (!zonaValida(perfil.region, perfil.comuna)) {

            setError(
                'Selecciona una región y comuna válidas.'
            );

            return;
        }

        if (!perfil.direccion.trim()) {

            setError(
                'Debes ingresar tu dirección.'
            );

            return;
        }

        if (
            run &&
            !runRegistrado &&
            !window.confirm(
                'Verifica que el RUN sea correcto. Una vez guardado, no podrás modificarlo directamente.'
            )
        ) {
            return;
        }

        setGuardando(true);

        try {

            const datos = {

                run: run || null,

                nombre: perfil.nombre.trim(),

                apellido: perfil.apellido.trim(),

                fechaNacimiento:
                    perfil.fechaNacimiento || null,

                telefono: perfil.telefono.trim(),

                direccion: perfil.direccion.trim(),

                region: perfil.region,

                comuna: perfil.comuna

            };

            const actualizado =
                await actualizarPerfilAPI(datos);

            setPerfil(prepararPerfil(actualizado));

            setRunRegistrado(actualizado.run || '');

            setMensaje(
                'Tus datos se actualizaron correctamente.'
            );

        } catch (err) {

            setError(
                err.message ||
                'No se pudo actualizar el perfil.'
            );

        } finally {

            setGuardando(false);

        }

    };

    if (cargandoSesion) {

        return (
            <main className="fondo-hero min-vh-100 py-5 text-light">

                <div className="container pt-5 text-center">

                    Cargando sesión...

                </div>

            </main>
        );

    }

    if (!isLogged) {

        return <Navigate to="/login" replace />;

    }

    const campos = [

        {
            nombre: 'nombre',
            label: 'Nombre',
            max: 50,
            autocomplete: 'given-name'
        },

        {
            nombre: 'apellido',
            label: 'Apellido',
            max: 100,
            autocomplete: 'family-name'
        },

        {
            nombre: 'telefono',
            label: 'Número de teléfono',
            tipo: 'tel',
            max: 16,
            autocomplete: 'tel'
        },

        {
            nombre: 'region',
            label: 'Región'
        },

        {
            nombre: 'comuna',
            label: 'Comuna'
        },

        {
            nombre: 'direccion',
            label: 'Dirección',
            max: 300,
            autocomplete: 'street-address'
        }

    ];

    return (

        <main className="fondo-hero min-vh-100 py-5 text-light">

            <div className="container pt-5">

                <h1 className="gold-title text-center fw-bold mb-4">

                    Mi Perfil

                </h1>

                <div
                    className="rr text-light border-gold p-4 rounded-4 shadow-lg mx-auto"
                    style={{ maxWidth: '850px' }}
                >

                    <div className="text-center mb-4">

                        <i
                            className="bi bi-person-circle text-warning"
                            style={{ fontSize: '70px' }}
                        ></i>

                        <h3 className="text-warning mt-2">

                            {perfil?.nombre || usuario?.nombre || 'Mi cuenta'}

                        </h3>

                        <p className="text-light mb-0">

                            Administra tus datos personales

                        </p>

                    </div>

                    {error && (

                        <div
                            className="alert alert-danger"
                            role="alert"
                        >

                            {error}

                        </div>

                    )}

                    {mensaje && (

                        <div
                            className="alert alert-success"
                            role="alert"
                        >

                            {mensaje}

                        </div>

                    )}

                    {!perfil && !error && (

                        <p className="text-center">

                            Cargando perfil...

                        </p>

                    )}

                    {perfil && (

                        <form onSubmit={guardarPerfil}>

                            <fieldset disabled={guardando}>

                                <div className="row g-3">

                                    <div className="col-md-6">

                                        <label
                                            htmlFor="runPerfil"
                                            className="form-label text-warning"
                                        >

                                            RUN

                                        </label>

                                        <input
                                            id="runPerfil"
                                            name="run"
                                            type="text"
                                            className="form-control bg-dark text-light border-secondary"
                                            value={perfil.run}
                                            onChange={handleChange}
                                            readOnly={Boolean(runRegistrado)}
                                            minLength={7}
                                            maxLength={9}
                                            autoComplete="off"
                                            placeholder="123456785"
                                        />

                                        <small className="text-light">

                                            {runRegistrado
                                                ? 'RUN registrado. Contacta con administración para solicitar una corrección.'
                                                : 'Sin puntos ni guion. Verifica tu RUN antes de guardarlo.'}

                                        </small>

                                        {!runRegistrado &&
                                         perfil.run.length >= 7 && (

                                            <div
                                                className={`small mt-1 ${
                                                    validarRun(perfil.run)
                                                        ? 'text-success'
                                                        : 'text-danger'
                                                }`}
                                            >

                                                {validarRun(perfil.run)
                                                    ? 'RUN válido'
                                                    : 'RUN inválido'}

                                            </div>

                                        )}

                                    </div>

                                    <div className="col-md-6">

                                        <label
                                            htmlFor="fechaNacimientoPerfil"
                                            className="form-label text-warning"
                                        >

                                            Fecha de nacimiento

                                        </label>

                                        <input
                                            type="date"
                                            id="fechaNacimientoPerfil"
                                            name="fechaNacimiento"
                                            className="form-control bg-dark text-light border-secondary"
                                            data-bs-theme="dark"
                                            value={perfil.fechaNacimiento}
                                            onChange={handleChange}
                                            max={hoy}
                                            autoComplete="bday"
                                        />

                                        <small className="text-light">

                                            Campo opcional.

                                        </small>

                                    </div>

                                    <div className="col-12">

                                        <label
                                            htmlFor="correoPerfil"
                                            className="form-label text-warning"
                                        >

                                            Correo electrónico

                                        </label>

                                        <input
                                            id="correoPerfil"
                                            type="email"
                                            className="form-control bg-dark text-light border-secondary"
                                            value={perfil.correo}
                                            readOnly
                                        />

                                        <small className="text-light">

                                            El correo de la cuenta no se puede modificar desde esta vista.

                                        </small>

                                    </div>

                                    {campos.map(campo => (

                                        <div
                                            key={campo.nombre}
                                            className={
                                                campo.nombre === 'direccion'
                                                    ? 'col-12'
                                                    : 'col-md-6'
                                            }
                                        >

                                            <label
                                                htmlFor={`${campo.nombre}Perfil`}
                                                className="form-label text-warning"
                                            >

                                                {campo.label}

                                            </label>

                                            {campo.nombre === 'region' ||
                                             campo.nombre === 'comuna' ? (

                                                <SelectorZona
                                                    campo={campo.nombre}
                                                    id={`${campo.nombre}Perfil`}
                                                    region={perfil.region}
                                                    comuna={perfil.comuna}
                                                    onChange={handleChange}
                                                />

                                            ) : (

                                                <input
                                                    id={`${campo.nombre}Perfil`}
                                                    name={campo.nombre}
                                                    type={campo.tipo || 'text'}
                                                    className="form-control bg-dark text-light border-secondary"
                                                    value={perfil[campo.nombre]}
                                                    onChange={handleChange}
                                                    maxLength={campo.max}
                                                    autoComplete={campo.autocomplete}
                                                    required
                                                />

                                            )}

                                        </div>

                                    ))}

                                    <div className="col-12 mt-4">

                                        <button
                                            type="submit"
                                            className="btn btn-warning w-100 fw-bold py-2"
                                            disabled={guardando}
                                        >

                                            <i className="bi bi-floppy me-2"></i>

                                            {guardando
                                                ? 'GUARDANDO...'
                                                : 'GUARDAR CAMBIOS'}

                                        </button>

                                    </div>

                                </div>

                            </fieldset>

                        </form>

                    )}

                    <div className="row g-3 mt-3">

                        <div className="col-md-6">

                            <Link
                                to="/mis-compras"
                                className="btn btn-outline-warning w-100"
                            >

                                Mis Compras

                            </Link>

                        </div>

                        <div className="col-md-6">

                            <Link
                                to="/"
                                className="btn btn-outline-light w-100"
                            >

                                Volver al Inicio

                            </Link>

                        </div>

                    </div>

                </div>

            </div>

        </main>

    );

};