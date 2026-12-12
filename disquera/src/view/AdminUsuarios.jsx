import { useState, useEffect, useRef } from 'react';
import { Table } from 'react-bootstrap';

import { AdminSidebar } from '../components/AdminSidebar.jsx';

import {
    obtenerUsuariosAPI,
    obtenerUsuarioAdminAPI,
    crearUsuarioAdminAPI,
    editarUsuarioAdminAPI, cambiarRolUsuarioAdminAPI,
    desactivarUsuarioAdminAPI,
    activarUsuarioAdminAPI
} from '../services/api.js';

import {
    validarRun,
    normalizarRun,
    fechaActualLocal
} from '../utils/rut.js';

import { regiones, comunas } from '../data/zonas.js';

const formularioVacio = {
    run: '',
    nombre: '',
    apellido: '',
    correo: '',
    contrasena: '',
    fechaNacimiento: '',
    telefono: '',
    direccion: '',
    region: '',
    comuna: '',
    rol: 'cliente'
};

const nombresRoles = {
    admin: 'Administrador',
    cliente: 'Cliente',
    vendedor: 'Vendedor'
};

const normalizarTexto = valor =>
    String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();

const adaptarUsuario = usuario => {

    let region = regiones.find(r =>
        normalizarTexto(r.nombre) ===
        normalizarTexto(usuario.region)
    );

    if (!region &&
        normalizarTexto(usuario.region).includes('metropolitana')) {

        region = regiones.find(r => r.id === 1000);
    }

    const comuna = comunas.find(c =>
        c.id_region === region?.id &&
        normalizarTexto(c.nombre) ===
        normalizarTexto(usuario.comuna)
    );

    return {
        ...formularioVacio,
        ...usuario,
        rolOriginal: usuario.rol,
        run: usuario.run ?? '',
        nombre: usuario.nombre ?? '',
        apellido: usuario.apellido ?? '',
        correo: usuario.correo ?? '',
        telefono: usuario.telefono ?? '',
        direccion: usuario.direccion ?? '',
        fechaNacimiento: usuario.fechaNacimiento ?? '',
        region: region?.nombre ?? '',
        comuna: comuna?.nombre ?? '',
        contrasena: ''
    };
};

export const AdminUsuarios = () => {

    const [usuarios, setUsuarios] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [busqueda, setBusqueda] = useState('');
    const [filtroRol, setFiltroRol] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');

    const [modo, setModo] = useState('lista');
    const [formulario, setFormulario] = useState(formularioVacio);

    const ocupado = useRef(false);

    const soloLectura = modo === 'detalle';
    const esNuevo = modo === 'crear';

    const rolPendiente =
        modo === 'editar' &&
        formulario.rol !== formulario.rolOriginal;

    const limpiarMensajes = () => {
        setError('');
        setMensaje('');
    };

    const cargarUsuarios = async () => {

        setCargando(true);

        try {

            const datos = await obtenerUsuariosAPI();

            setUsuarios(
                Array.isArray(datos) ? datos : []
            );

        } catch (err) {

            setError(
                err.message || 'No se pudieron cargar los usuarios.'
            );

        } finally {

            setCargando(false);

        }
    };

    useEffect(() => {

        cargarUsuarios();

    }, []);

    const cambiarCampo = e => {

        const { name, value } = e.target;

        setFormulario(anterior => ({

            ...anterior,

            [name]: name === 'run'
                ? value.toUpperCase()
                : value,

            ...(name === 'region'
                ? { comuna: '' }
                : {})

        }));

        limpiarMensajes();

    };

    const nuevoUsuario = () => {

        if (ocupado.current) return;

        limpiarMensajes();

        setFormulario({ ...formularioVacio });

        setModo('crear');

    };

    const abrirUsuario = async (id, nuevoModo) => {

        if (ocupado.current) return;

        ocupado.current = true;

        limpiarMensajes();

        setGuardando(true);

        try {

            const datos = await obtenerUsuarioAdminAPI(id);

            setFormulario(adaptarUsuario(datos));

            setModo(nuevoModo);

        } catch (err) {

            setError(err.message || 'No se pudo consultar el usuario.');

        } finally {

            ocupado.current = false;
            setGuardando(false);

        }
    };

    const volver = () => {

        if (ocupado.current) return;

        setFormulario({ ...formularioVacio });

        setModo('lista');

        limpiarMensajes();

    };

    const guardarUsuario = async e => {

        e.preventDefault();

        if (ocupado.current || soloLectura) return;

        if (rolPendiente) {
            setError(
                'Aplica primero el cambio de rol con el boton correspondiente.'
            );
            return;
        }

        limpiarMensajes();

        const run = normalizarRun(formulario.run);

        if ((esNuevo || run) && !validarRun(run)) {

            setError('Ingresa un RUN valido, sin puntos ni guion.');

            return;

        }

        if (!formulario.nombre.trim() ||
            !formulario.apellido.trim() ||
            !formulario.direccion.trim()) {

            setError('Completa todos los campos obligatorios.');

            return;

        }

        if (formulario.fechaNacimiento &&
            formulario.fechaNacimiento > fechaActualLocal()) {

            setError('La fecha de nacimiento no puede ser futura.');

            return;

        }

        const regionSeleccionada = regiones.find(r =>
            r.nombre === formulario.region
        );

        const comunaCorrecta = comunas.some(c =>
            c.nombre === formulario.comuna &&
            c.id_region === regionSeleccionada?.id
        );

        if (!regionSeleccionada || !comunaCorrecta) {

            setError('Selecciona una region y comuna validas.');

            return;

        }

        if (formulario.telefono &&
            !/^\+?[0-9]{8,15}$/.test(formulario.telefono.trim())) {

            setError('El telefono debe contener entre 8 y 15 digitos.');

            return;

        }

        if (esNuevo) {

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                formulario.correo.trim()
            )) {

                setError('Ingresa un correo electronico valido.');

                return;

            }

            if (formulario.contrasena.length < 8 ||
                new TextEncoder().encode(formulario.contrasena).length > 72) {

                setError('La contrasena debe tener al menos 8 caracteres y un maximo de 72 bytes.');

                return;

            }
        }

        const datos = {

            run: run || null,

            nombre: formulario.nombre.trim(),

            apellido: formulario.apellido.trim(),

            fechaNacimiento:
                formulario.fechaNacimiento || null,

            telefono: formulario.telefono.trim(),

            direccion: formulario.direccion.trim(),

            region: formulario.region,

            comuna: formulario.comuna

        };

        ocupado.current = true;

        setGuardando(true);

        try {

            if (esNuevo) {

                await crearUsuarioAdminAPI({

                    datos,

                    correo: formulario.correo.trim().toLowerCase(),

                    contrasena: formulario.contrasena,

                    rol: formulario.rol

                });

            } else {

                await editarUsuarioAdminAPI(
                    formulario.id,
                    datos
                );

            }

            setMensaje(
                esNuevo
                    ? 'Usuario creado correctamente.'
                    : 'Usuario actualizado correctamente.'
            );

            setModo('lista');

            setFormulario({ ...formularioVacio });

            await cargarUsuarios();

        } catch (err) {

            setError(
                err.message || 'No se pudo guardar el usuario.'
            );

        } finally {

            ocupado.current = false;

            setGuardando(false);

        }

    };

    const cambiarRol = async () => {

        if (ocupado.current || modo !== 'editar') return;

        if (!['cliente', 'vendedor'].includes(formulario.rolOriginal) ||
            !['cliente', 'vendedor'].includes(formulario.rol)) {
            return;
        }

        if (!rolPendiente) return;

        const confirmado = window.confirm(
            `Deseas cambiar el rol de ${formulario.nombre} a ${nombresRoles[formulario.rol]}? Sus sesiones anteriores seran invalidadas.`
        );

        if (!confirmado) return;

        ocupado.current = true;
        limpiarMensajes();
        setGuardando(true);

        try {

            const actualizado = await cambiarRolUsuarioAdminAPI(
                formulario.id,
                formulario.rol
            );

            setFormulario(anterior => ({
                ...anterior,
                rol: actualizado.rol,
                rolOriginal: actualizado.rol
            }));

            setMensaje(
                'Rol actualizado correctamente. Las sesiones anteriores fueron invalidadas.'
            );

            await cargarUsuarios();

        } catch (err) {

            setError(
                err.message || 'No se pudo cambiar el rol.'
            );

        } finally {

            ocupado.current = false;
            setGuardando(false);

        }
    };

    const cambiarEstado = async usuario => {

        if (ocupado.current || usuario.rol === 'admin') return;

        const accion = usuario.activo
            ? 'desactivar'
            : 'reactivar';

        if (!window.confirm(
            `Deseas ${accion} a ${usuario.nombre} ${usuario.apellido ?? ''}?`
        )) return;

        ocupado.current = true;

        limpiarMensajes();

        setGuardando(true);

        try {

            if (usuario.activo) {

                await desactivarUsuarioAdminAPI(usuario.id);

                setMensaje(
                    'Usuario desactivado. Sus sesiones fueron invalidadas.'
                );

            } else {

                await activarUsuarioAdminAPI(usuario.id);

                setMensaje('Usuario reactivado correctamente.');

            }

            await cargarUsuarios();

        } catch (err) {

            setError(err.message || 'No se pudo cambiar el estado.');

        } finally {

            ocupado.current = false;

            setGuardando(false);

        }

    };

    const usuariosFiltrados = usuarios.filter(usuario => {

        const texto = normalizarTexto(
            `${usuario.nombre} ${usuario.apellido ?? ''}
             ${usuario.correo} ${usuario.run ?? ''}`
        );

        const coincideBusqueda =
            texto.includes(normalizarTexto(busqueda));

        const coincideRol =
            !filtroRol || usuario.rol === filtroRol;

        const coincideEstado =
            !filtroEstado ||
            String(usuario.activo) === filtroEstado;

        return coincideBusqueda &&
            coincideRol &&
            coincideEstado;

    });

    const regionActual = regiones.find(r =>
        r.nombre === formulario.region
    );

    const comunasDisponibles = comunas.filter(c =>
        c.id_region === regionActual?.id
    );

    const claseCampo =
        'form-control bg-dark text-light border-secondary';

    const claseSelect =
        'form-select bg-dark text-light border-secondary';

    const campos = [

        {
            nombre: 'run',
            label: 'RUN',
            max: 9,
            min: 7,
            required: esNuevo,
            placeholder: '123456785'
        },

        {
            nombre: 'nombre',
            label: 'Nombre',
            max: 50,
            required: true,
            autocomplete: 'given-name'
        },

        {
            nombre: 'apellido',
            label: 'Apellidos',
            max: 100,
            required: true,
            autocomplete: 'family-name'
        },

        {
            nombre: 'correo',
            label: 'Correo electronico',
            tipo: 'email',
            max: 100,
            required: true,
            autocomplete: 'email',
            bloqueado: !esNuevo
        },

        {
            nombre: 'fechaNacimiento',
            label: 'Fecha de nacimiento',
            tipo: 'date',
            autocomplete: 'bday'
        },

        {
            nombre: 'telefono',
            label: 'Telefono',
            tipo: 'tel',
            max: 16,
            autocomplete: 'tel'
        },

        {
            nombre: 'direccion',
            label: 'Direccion',
            max: 300,
            required: true,
            autocomplete: 'street-address'
        }

    ];

    return (

        <div className="container-fluid bg-dark text-light min-vh-100 p-0">

            <div className="row g-0">

                <AdminSidebar />

                <main className="col-md-9 col-lg-10 p-4">

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 border-bottom border-secondary pb-3 mb-4">

                        <div>

                            <h1 className="gold-title fw-bold">

                                {modo === 'lista'
                                    ? 'Gestion de usuarios'
                                    : modo === 'crear'
                                        ? 'Nuevo usuario'
                                        : modo === 'editar'
                                            ? 'Editar usuario'
                                            : 'Detalle del usuario'}

                            </h1>

                            <p className="mb-0">

                                Administracion de cuentas y accesos

                            </p>

                        </div>

                        {modo === 'lista' && (

                            <button
                                type="button"
                                className="btn btn-warning fw-bold"
                                onClick={nuevoUsuario}
                                disabled={guardando || cargando}
                            >

                                <i className="bi bi-person-plus me-2"></i>

                                Nuevo usuario

                            </button>

                        )}

                    </div>

                    {error && (

                        <div className="alert alert-danger" role="alert">
                            {error}
                        </div>

                    )}

                    {mensaje && (

                        <div className="alert alert-success" role="status">
                            {mensaje}
                        </div>

                    )}

                    {modo === 'lista' ? (

                        <section className="bg-black border border-secondary rounded-3 p-4 shadow">

                            <div className="row g-3 mb-4">

                                <div className="col-lg-6">

                                    <label htmlFor="buscarUsuario" className="form-label text-warning">
                                        Buscar usuario
                                    </label>

                                    <input
                                        id="buscarUsuario"
                                        className={claseCampo}
                                        placeholder="Nombre, correo o RUN"
                                        value={busqueda}
                                        onChange={e => setBusqueda(e.target.value)}
                                    />

                                </div>

                                <div className="col-md-6 col-lg-3">

                                    <label htmlFor="filtroRol" className="form-label text-warning">
                                        Rol
                                    </label>

                                    <select
                                        id="filtroRol"
                                        className={claseSelect}
                                        value={filtroRol}
                                        onChange={e => setFiltroRol(e.target.value)}
                                    >

                                        <option value="">Todos</option>
                                        <option value="admin">Administrador</option>
                                        <option value="cliente">Cliente</option>
                                        <option value="vendedor">Vendedor</option>

                                    </select>

                                </div>

                                <div className="col-md-6 col-lg-3">

                                    <label htmlFor="filtroEstado" className="form-label text-warning">
                                        Estado
                                    </label>

                                    <select
                                        id="filtroEstado"
                                        className={claseSelect}
                                        value={filtroEstado}
                                        onChange={e => setFiltroEstado(e.target.value)}
                                    >

                                        <option value="">Todos</option>
                                        <option value="true">Activos</option>
                                        <option value="false">Inactivos</option>

                                    </select>

                                </div>

                            </div>

                            {cargando ? (

                                <p>Cargando usuarios...</p>

                            ) : (

                                <>

                                    <p>

                                        Usuarios encontrados: {usuariosFiltrados.length}

                                    </p>

                                    <Table responsive hover variant="dark" align="middle">

                                        <thead>

                                            <tr>
                                                <th>ID</th>
                                                <th>Usuario</th>
                                                <th>Correo</th>
                                                <th>Rol</th>
                                                <th>Estado</th>
                                                <th>Acciones</th>
                                            </tr>

                                        </thead>

                                        <tbody>

                                            {usuariosFiltrados.map(usuario => (

                                                <tr key={usuario.id}>

                                                    <td>{usuario.id}</td>

                                                    <td>

                                                        {usuario.nombre} {usuario.apellido}

                                                    </td>

                                                    <td>{usuario.correo}</td>

                                                    <td>

                                                        <span className={`badge ${
                                                            usuario.rol === 'admin'
                                                                ? 'bg-warning text-dark'
                                                                : usuario.rol === 'vendedor'
                                                                    ? 'bg-info text-dark'
                                                                    : 'bg-secondary'
                                                        }`}>

                                                            {nombresRoles[usuario.rol] ?? usuario.rol}

                                                        </span>

                                                    </td>

                                                    <td>

                                                        <span className={`badge ${
                                                            usuario.activo
                                                                ? 'bg-success'
                                                                : 'bg-danger'
                                                        }`}>

                                                            {usuario.activo
                                                                ? 'Activo'
                                                                : 'Inactivo'}

                                                        </span>

                                                    </td>

                                                    <td>

                                                        <div className="d-flex flex-wrap gap-2">

                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-light"
                                                                disabled={guardando}
                                                                onClick={() => abrirUsuario(usuario.id, 'detalle')}
                                                            >
                                                                Ver
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-warning"
                                                                disabled={guardando}
                                                                onClick={() => abrirUsuario(usuario.id, 'editar')}
                                                            >
                                                                Editar
                                                            </button>

                                                            {usuario.rol !== 'admin' && (

                                                                <button
                                                                    type="button"
                                                                    className={`btn btn-sm ${
                                                                        usuario.activo
                                                                            ? 'btn-outline-danger'
                                                                            : 'btn-outline-success'
                                                                    }`}
                                                                    disabled={guardando}
                                                                    onClick={() => cambiarEstado(usuario)}
                                                                >

                                                                    {usuario.activo
                                                                        ? 'Desactivar'
                                                                        : 'Reactivar'}

                                                                </button>

                                                            )}

                                                        </div>

                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </Table>

                                    {usuariosFiltrados.length === 0 && (

                                        <p className="text-center py-3">

                                            No se encontraron usuarios.

                                        </p>

                                    )}

                                </>

                            )}

                        </section>

                    ) : (

                        <section className="bg-black border border-secondary rounded-3 p-4 shadow">

                            <form onSubmit={guardarUsuario}>

                                <fieldset disabled={soloLectura || guardando}>

                                    <div className="row g-3">

                                        {campos.map(campo => (

                                            <div
                                                key={campo.nombre}
                                                className={campo.nombre === 'direccion'
                                                    ? 'col-12'
                                                    : 'col-md-6'}
                                            >

                                                <label
                                                    htmlFor={`usuario-${campo.nombre}`}
                                                    className="form-label text-warning"
                                                >

                                                    {campo.label}

                                                    {campo.required && ' *'}

                                                </label>

                                                <input
                                                    id={`usuario-${campo.nombre}`}
                                                    name={campo.nombre}
                                                    type={campo.tipo ?? 'text'}
                                                    className={claseCampo}
                                                    value={formulario[campo.nombre] ?? ''}
                                                    onChange={cambiarCampo}
                                                    required={campo.required}
                                                    maxLength={campo.max}
                                                    minLength={campo.min}
                                                    placeholder={campo.placeholder}
                                                    autoComplete={campo.autocomplete}
                                                    readOnly={campo.bloqueado}
                                                    max={campo.tipo === 'date'
                                                        ? fechaActualLocal()
                                                        : undefined}
                                                />

                                            </div>

                                        ))}

                                        <div className="col-md-6">

                                            <label htmlFor="usuario-region" className="form-label text-warning">
                                                Region *
                                            </label>

                                            <select
                                                id="usuario-region"
                                                name="region"
                                                className={claseSelect}
                                                value={formulario.region}
                                                onChange={cambiarCampo}
                                                required
                                            >

                                                <option value="">
                                                    Selecciona una region
                                                </option>

                                                {regiones.map(region => (

                                                    <option
                                                        key={region.id}
                                                        value={region.nombre}
                                                    >

                                                        {region.nombre}

                                                    </option>

                                                ))}

                                            </select>

                                        </div>

                                        <div className="col-md-6">

                                            <label htmlFor="usuario-comuna" className="form-label text-warning">
                                                Comuna *
                                            </label>

                                            <select
                                                id="usuario-comuna"
                                                name="comuna"
                                                className={claseSelect}
                                                value={formulario.comuna}
                                                onChange={cambiarCampo}
                                                disabled={!formulario.region}
                                                required
                                            >

                                                <option value="">
                                                    Selecciona una comuna
                                                </option>

                                                {comunasDisponibles.map(comuna => (

                                                    <option
                                                        key={comuna.id}
                                                        value={comuna.nombre}
                                                    >

                                                        {comuna.nombre}

                                                    </option>

                                                ))}

                                            </select>

                                        </div>

                                        <div className="col-md-6">

                                            <label htmlFor="usuario-rol" className="form-label text-warning">
                                                Tipo de usuario *
                                            </label>

                                            <select
    id="usuario-rol"
    name="rol"
    className={claseSelect}
    value={formulario.rol}
    onChange={cambiarCampo}
    disabled={
        !esNuevo &&
        !['cliente', 'vendedor'].includes(formulario.rolOriginal)
    }
    required
>

    {(esNuevo || formulario.rolOriginal === 'admin') && (
        <option value="admin">Administrador</option>
    )}

    <option value="cliente">Cliente</option>

    <option value="vendedor">Vendedor</option>

</select>

{modo === 'editar' && rolPendiente && (

    <button
        type="button"
        className="btn btn-outline-warning mt-3"
        onClick={cambiarRol}
        disabled={guardando}
    >
        <i className="bi bi-person-gear me-2"></i>
        Aplicar cambio de rol
    </button>

)}

                                        </div>

                                        {esNuevo && (

                                            <div className="col-md-6">

                                                <label htmlFor="usuario-contrasena" className="form-label text-warning">
                                                    Contrasena *
                                                </label>

                                                <input
                                                    id="usuario-contrasena"
                                                    name="contrasena"
                                                    type="password"
                                                    className={claseCampo}
                                                    value={formulario.contrasena}
                                                    onChange={cambiarCampo}
                                                    autoComplete="new-password"
                                                    minLength={8}
                                                    maxLength={72}
                                                    required
                                                />

                                            </div>

                                        )}

                                        {!esNuevo && (

                                            <div className="col-md-6">

                                                <label className="form-label text-warning">
                                                    Estado
                                                </label>

                                                <p>

                                                    {formulario.activo
                                                        ? 'Activo'
                                                        : 'Inactivo'}

                                                </p>

                                            </div>

                                        )}

                                    </div>

                                </fieldset>

                                <div className="d-flex flex-wrap gap-3 mt-4">

                                    {!soloLectura && (

                                        <button
                                            type="submit"
                                            className="btn btn-warning fw-bold"
                                            disabled={guardando}
                                        >

                                            {guardando
                                                ? 'Guardando...'
                                                : 'Guardar usuario'}

                                        </button>

                                    )}

                                    <button
                                        type="button"
                                        className="btn btn-outline-light"
                                        onClick={volver}
                                        disabled={guardando}
                                    >

                                        {soloLectura
                                            ? 'Volver al listado'
                                            : 'Cancelar'}

                                    </button>

                                </div>

                            </form>

                        </section>

                    )}

                </main>

            </div>

        </div>

    );

};