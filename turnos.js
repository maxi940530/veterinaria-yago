const turnos = JSON.parse(localStorage.getItem('turnos')) || [];
const mascotas = JSON.parse(localStorage.getItem('mascotas')) || [];
const veterinarios = JSON.parse(localStorage.getItem('veterinarios')) || [];

const listadoTurnos = document.getElementById('listado-turnos');
const total = document.getElementById('total');
const formulario = document.getElementById('form-turno');
const mensaje = document.getElementById('mensaje');
const avisoDatos = document.getElementById('aviso-datos');
const selectMascota = document.getElementById('mascota');
const selectVeterinario = document.getElementById('veterinario');
const costoPrevisto = document.getElementById('costo-previsto');
const botonGuardar = document.getElementById('botonGuardar');

const modalAceptar = document.getElementById('modal-aceptar');
const aceptarResumen = document.getElementById('aceptar-resumen');
const aceptarAviso = document.getElementById('aceptar-aviso');
const aceptarMensaje = document.getElementById('aceptar-mensaje');
const aceptarMascota = document.getElementById('aceptar-mascota');
const aceptarVeterinario = document.getElementById('aceptar-veterinario');
const aceptarCosto = document.getElementById('aceptar-costo');
const aceptarConfirmar = document.getElementById('aceptar-confirmar');

let idSolicitudAceptando = null;

const formatoMoneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS'
});

function guardarEnLocalStorage() {
    localStorage.setItem('turnos', JSON.stringify(turnos));
}

let temporizador = null;

function mostrarMensaje(texto, tipo) {
    clearTimeout(temporizador);
    mensaje.textContent = texto;
    mensaje.className = `alert alert-${tipo} mb-0`;

    if (tipo === 'success') {
        temporizador = setTimeout(ocultarMensaje, 4000);
    }
}

function ocultarMensaje() {
    clearTimeout(temporizador);
    mensaje.className = 'alert d-none mb-0';
    mensaje.textContent = '';
}

function escaparHTML(texto) {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizar(texto) {
    return String(texto || '').trim().toLocaleLowerCase('es');
}

function formatearFechaHora(valor) {
    const [fecha, hora] = valor.split('T');
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio} ${hora}`;
}

function buscarMascota(id) {
    return mascotas.find((mascota) => mascota.idMascota === id);
}

function buscarVeterinario(id) {
    return veterinarios.find((veterinario) => veterinario.idVeterinario === id);
}

function agregarOpcion(select, valor, texto) {
    const opcion = document.createElement('option');
    opcion.value = valor;
    opcion.textContent = texto;
    select.appendChild(opcion);
}

function llenarSelects(selectDeMascotas, selectDeVeterinarios) {
    selectDeMascotas.innerHTML = '';
    agregarOpcion(selectDeMascotas, '', 'Elegí una mascota');
    mascotas.forEach((mascota) => {
        agregarOpcion(selectDeMascotas, mascota.idMascota, `${mascota.nombreMascota} (${mascota.nombreDuenio})`);
    });

    selectDeVeterinarios.innerHTML = '';
    agregarOpcion(selectDeVeterinarios, '', 'Elegí un veterinario');
    veterinarios.forEach((veterinario) => {
        agregarOpcion(selectDeVeterinarios, veterinario.idVeterinario, `${veterinario.nombre} - ${veterinario.especializacion}`);
    });
}

function cargarOpciones() {
    llenarSelects(selectMascota, selectVeterinario);

    const faltanDatos = mascotas.length === 0 || veterinarios.length === 0;
    avisoDatos.classList.toggle('d-none', !faltanDatos);
    botonGuardar.disabled = faltanDatos;
}

function actualizarCosto() {
    const veterinario = buscarVeterinario(selectVeterinario.value);
    costoPrevisto.textContent = veterinario
        ? `Costo del turno: ${formatoMoneda.format(veterinario.valorConsulta)}`
        : 'Elegí un veterinario para ver el costo del turno.';
}

function render() {
    if (turnos.length === 0) {
        listadoTurnos.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    Todavía no hay turnos agendados.
                </td>
            </tr>
        `;
        total.textContent = 0;
        return;
    }

    const ordenados = [...turnos].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
    let filas = '';

    ordenados.forEach((turno) => {
        const pendiente = turno.estado === 'Pendiente';
        const mascota = buscarMascota(turno.mascota);
        const veterinario = buscarVeterinario(turno.veterinario);

        const nombreMascota = mascota ? escaparHTML(mascota.nombreMascota) : (turno.mascotaNombre ? escaparHTML(turno.mascotaNombre) : 'Mascota eliminada');
        const nombreDuenio = mascota ? mascota.nombreDuenio : turno.duenioNombre;
        const duenio = nombreDuenio ? `<div class="small text-muted">${escaparHTML(nombreDuenio)}</div>` : '';
        const nombreVeterinario = veterinario
            ? escaparHTML(veterinario.nombre)
            : (pendiente ? escaparHTML(turno.veterinarioNombre || 'A asignar') : 'Veterinario eliminado');
        const costo = veterinario ? formatoMoneda.format(veterinario.valorConsulta) : '-';
        const estado = pendiente
            ? '<div class="small text-warning fw-semibold">Solicitud pendiente</div>'
            : (turno.estado === 'Confirmado' ? '<div class="small text-success fw-semibold">Turno confirmado</div>' : '');
        const botonAceptar = pendiente
            ? `<button class="btn btn-sm btn-success me-1" type="button" data-accion="aceptar" data-id="${escaparHTML(turno.idTurno)}">Aceptar</button>`
            : '';

        filas += `
            <tr>
                <td class="text-nowrap">${formatearFechaHora(turno.fechaHora)}</td>
                <td>${nombreMascota}${duenio}</td>
                <td>${nombreVeterinario}${estado}</td>
                <td>${costo}</td>
                <td class="text-end text-nowrap">
                    ${botonAceptar}
                    <button class="btn btn-sm btn-outline-danger" type="button"
                        data-accion="eliminar" data-id="${escaparHTML(turno.idTurno)}">Eliminar</button>
                </td>
            </tr>
        `;
    });

    listadoTurnos.innerHTML = filas;
    total.textContent = turnos.length;
}

function esFechaHoraLocalValida(valor) {
    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) {
        return false;
    }

    const [fecha, hora] = valor.split('T');
    const [anio, mes, dia] = fecha.split('-').map(Number);
    const [horas, minutos] = hora.split(':').map(Number);
    const diasDelMes = new Date(anio, mes, 0).getDate();

    return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDelMes
        && horas >= 0 && horas <= 23 && minutos >= 0 && minutos <= 59;
}

function validar(turno) {
    if (!buscarMascota(turno.mascota)) {
        return 'Elegí una mascota.';
    }
    if (!buscarVeterinario(turno.veterinario)) {
        return 'Elegí un veterinario.';
    }

    if (!esFechaHoraLocalValida(turno.fechaHora)) {
        return 'La fecha y la hora ingresadas no son válidas.';
    }

    const fecha = new Date(turno.fechaHora);
    if (fecha <= new Date()) {
        return 'La fecha y la hora tienen que ser posteriores a este momento.';
    }

    const ocupado = turnos.some((t) => t.veterinario === turno.veterinario && t.fechaHora === turno.fechaHora);
    if (ocupado) {
        return 'Ese veterinario ya tiene un turno en ese horario.';
    }

    return null;
}

function mostrarMensajeAceptar(texto) {
    aceptarMensaje.textContent = texto;
    aceptarMensaje.className = 'alert alert-danger mb-0';
}

function ocultarMensajeAceptar() {
    aceptarMensaje.textContent = '';
    aceptarMensaje.className = 'alert d-none mb-0';
}

function actualizarCostoAceptar() {
    const veterinario = buscarVeterinario(aceptarVeterinario.value);
    aceptarCosto.textContent = veterinario
        ? `Costo del turno: ${formatoMoneda.format(veterinario.valorConsulta)}`
        : 'Elegí un veterinario para ver el costo del turno.';
}

function abrirModalAceptar(solicitud) {
    idSolicitudAceptando = solicitud.idTurno;

    aceptarResumen.innerHTML = `
        <strong>Solicitud recibida desde la web</strong>
        <div class="small text-muted">
            Dueño: ${escaparHTML(solicitud.duenioNombre || '-')} ·
            Mascota: ${escaparHTML(solicitud.mascotaNombre || '-')} ·
            Fecha y hora: ${formatearFechaHora(solicitud.fechaHora)} ·
            Veterinario pedido: ${escaparHTML(solicitud.veterinarioNombre || 'A asignar')}
        </div>
    `;

    llenarSelects(aceptarMascota, aceptarVeterinario);

    const mascotaCoincidente = mascotas.find((mascota) =>
        normalizar(mascota.nombreMascota) === normalizar(solicitud.mascotaNombre) &&
        normalizar(mascota.nombreDuenio) === normalizar(solicitud.duenioNombre)
    );
    aceptarMascota.value = mascotaCoincidente ? mascotaCoincidente.idMascota : '';

    const veterinarioPedido = buscarVeterinario(solicitud.veterinario)
        || veterinarios.find((veterinario) => normalizar(veterinario.nombre) === normalizar(solicitud.veterinarioNombre));
    aceptarVeterinario.value = veterinarioPedido ? veterinarioPedido.idVeterinario : '';

    const faltanDatos = mascotas.length === 0 || veterinarios.length === 0;
    aceptarAviso.classList.toggle('d-none', !faltanDatos);
    aceptarConfirmar.disabled = faltanDatos;

    ocultarMensajeAceptar();
    actualizarCostoAceptar();
    bootstrap.Modal.getOrCreateInstance(modalAceptar).show();
}

selectVeterinario.addEventListener('change', actualizarCosto);
aceptarVeterinario.addEventListener('change', actualizarCostoAceptar);

aceptarConfirmar.addEventListener('click', () => {
    const posicion = turnos.findIndex((t) => t.idTurno === idSolicitudAceptando);
    if (posicion === -1) return;

    const solicitud = turnos[posicion];
    const mascota = buscarMascota(aceptarMascota.value);
    const veterinario = buscarVeterinario(aceptarVeterinario.value);

    if (!mascota) {
        mostrarMensajeAceptar('Elegí la mascota registrada a la que corresponde el turno.');
        return;
    }
    if (!veterinario) {
        mostrarMensajeAceptar('Elegí el veterinario que va a atender.');
        return;
    }
    if (new Date(solicitud.fechaHora) <= new Date()) {
        mostrarMensajeAceptar('La fecha y la hora de la solicitud ya pasaron. Eliminá la solicitud.');
        return;
    }

    const ocupado = turnos.some((otro) =>
        otro.idTurno !== solicitud.idTurno &&
        otro.veterinario === veterinario.idVeterinario &&
        otro.fechaHora === solicitud.fechaHora
    );
    if (ocupado) {
        mostrarMensajeAceptar('Ese veterinario ya tiene otro turno en ese horario.');
        return;
    }

    turnos[posicion] = {
        idTurno: solicitud.idTurno,
        fechaHora: solicitud.fechaHora,
        mascota: mascota.idMascota,
        veterinario: veterinario.idVeterinario
    };

    guardarEnLocalStorage();
    render();
    bootstrap.Modal.getOrCreateInstance(modalAceptar).hide();
    mostrarMensaje(`Solicitud aceptada. El turno de ${mascota.nombreMascota} quedó confirmado. Costo de la consulta: ${formatoMoneda.format(veterinario.valorConsulta)}.`, 'success');
});

formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const datos = new FormData(formulario);
    const datosTurno = {
        mascota: datos.get('mascota'),
        veterinario: datos.get('veterinario'),
        fechaHora: datos.get('fechaHora')
    };

    const error = validar(datosTurno);
    if (error) {
        mostrarMensaje(error, 'danger');
        return;
    }

    turnos.push({
        idTurno: crypto.randomUUID(),
        fechaHora: datosTurno.fechaHora,
        mascota: datosTurno.mascota,
        veterinario: datosTurno.veterinario
    });

    const costo = formatoMoneda.format(buscarVeterinario(datosTurno.veterinario).valorConsulta);

    guardarEnLocalStorage();
    render();
    formulario.reset();
    actualizarCosto();
    mostrarMensaje(`Turno registrado correctamente. Costo de la consulta: ${costo}.`, 'success');
});

listadoTurnos.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;

    const turno = turnos.find((t) => String(t.idTurno) === boton.dataset.id);
    if (!turno) return;

    if (boton.dataset.accion === 'aceptar') {
        if (turno.estado === 'Pendiente') abrirModalAceptar(turno);
        return;
    }

    if (boton.dataset.accion !== 'eliminar') return;

    const mascota = buscarMascota(turno.mascota);
    const veterinario = buscarVeterinario(turno.veterinario);
    const nombreMascota = mascota ? mascota.nombreMascota : (turno.mascotaNombre || 'mascota eliminada');
    const nombreVeterinario = veterinario
        ? veterinario.nombre
        : (turno.veterinarioNombre || (turno.estado === 'Pendiente' ? 'veterinario a asignar' : 'veterinario eliminado'));
    const detalle = `${nombreMascota} con ${nombreVeterinario} el ${formatearFechaHora(turno.fechaHora)}`;

    const confirmado = confirm(`¿Seguro que querés eliminar el turno de ${detalle}?`);
    if (!confirmado) return;

    const posicion = turnos.findIndex((t) => t.idTurno === turno.idTurno);
    turnos.splice(posicion, 1);

    guardarEnLocalStorage();
    render();
    mostrarMensaje('Turno eliminado.', 'success');
});

cargarOpciones();
actualizarCosto();
render();
