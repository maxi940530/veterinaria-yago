const historias = JSON.parse(localStorage.getItem('historiasClinicas')) || [];
const mascotas = JSON.parse(localStorage.getItem('mascotas')) || [];
const veterinarios = JSON.parse(localStorage.getItem('veterinarios')) || [];

const listadoHistorias = document.getElementById('listado-historias');
const total = document.getElementById('total');
const selectFiltro = document.getElementById('filtro-mascota');
const resumen = document.getElementById('resumen-mascota');
const formulario = document.getElementById('form-historia');
const mensaje = document.getElementById('mensaje');
const avisoDatos = document.getElementById('aviso-datos');
const selectMascota = document.getElementById('mascota');
const selectVeterinario = document.getElementById('veterinario');
const inputFechaHora = document.getElementById('fechaHora');
const botonGuardar = document.getElementById('botonGuardar');

const MAXIMO_OBSERVACIONES = 1000;

function guardarEnLocalStorage() {
    localStorage.setItem('historiasClinicas', JSON.stringify(historias));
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

function formatearFechaHora(valor) {
    const [fecha, hora] = valor.split('T');
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio} ${hora}`;
}

function fechaHoraActual() {
    const ahora = new Date();
    const dos = (numero) => String(numero).padStart(2, '0');
    return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}T${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`;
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

function cargarOpciones() {
    selectFiltro.innerHTML = '';
    agregarOpcion(selectFiltro, '', 'Todas las mascotas');

    selectMascota.innerHTML = '';
    agregarOpcion(selectMascota, '', 'Elegí una mascota');

    mascotas.forEach((mascota) => {
        const texto = `${mascota.nombreMascota} (${mascota.nombreDuenio})`;
        agregarOpcion(selectFiltro, mascota.idMascota, texto);
        agregarOpcion(selectMascota, mascota.idMascota, texto);
    });

    selectVeterinario.innerHTML = '';
    agregarOpcion(selectVeterinario, '', 'Elegí un veterinario');
    veterinarios.forEach((veterinario) => {
        agregarOpcion(selectVeterinario, veterinario.idVeterinario, `${veterinario.nombre} - ${veterinario.especializacion}`);
    });

    const faltanDatos = mascotas.length === 0 || veterinarios.length === 0;
    avisoDatos.classList.toggle('d-none', !faltanDatos);
    botonGuardar.disabled = faltanDatos;
}

function render() {
    const idMascota = selectFiltro.value;
    const mascotaFiltrada = idMascota ? buscarMascota(idMascota) : null;

    const visibles = historias
        .filter((historia) => !idMascota || historia.mascota === idMascota)
        .sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));

    if (mascotaFiltrada) {
        resumen.innerHTML = `
            <strong>Historial de ${escaparHTML(mascotaFiltrada.nombreMascota)}</strong>
            <div class="small text-muted">
                Dueño: ${escaparHTML(mascotaFiltrada.nombreDuenio)} ·
                Color: ${escaparHTML(mascotaFiltrada.color)} ·
                Edad: ${mascotaFiltrada.edad} años ·
                Peso: ${mascotaFiltrada.peso} kg
            </div>
        `;
        resumen.classList.remove('d-none');
    } else {
        resumen.innerHTML = '';
        resumen.classList.add('d-none');
    }

    if (visibles.length === 0) {
        const texto = mascotaFiltrada
            ? `${escaparHTML(mascotaFiltrada.nombreMascota)} todavía no tiene consultas registradas.`
            : 'Todavía no hay consultas registradas.';
        listadoHistorias.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">${texto}</td>
            </tr>
        `;
        total.textContent = 0;
        return;
    }

    let filas = '';

    visibles.forEach((historia) => {
        const mascota = buscarMascota(historia.mascota);
        const veterinario = buscarVeterinario(historia.veterinario);

        const nombreMascota = mascota ? escaparHTML(mascota.nombreMascota) : 'Mascota eliminada';
        const duenio = mascota ? `<div class="small text-muted">${escaparHTML(mascota.nombreDuenio)}</div>` : '';
        const nombreVeterinario = veterinario ? escaparHTML(veterinario.nombre) : 'Veterinario eliminado';
        const especializacion = veterinario ? `<div class="small text-muted">${escaparHTML(veterinario.especializacion)}</div>` : '';
        const deshabilitado = mascota ? '' : 'disabled';

        filas += `
            <tr>
                <td class="text-nowrap">${formatearFechaHora(historia.fechaHora)}</td>
                <td>${nombreMascota}${duenio}</td>
                <td>${nombreVeterinario}${especializacion}</td>
                <td class="observaciones">${escaparHTML(historia.observaciones)}</td>
                <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-secondary" type="button"
                        data-accion="ver-historial" data-mascota="${historia.mascota}" ${deshabilitado}>Ver historial</button>
                </td>
            </tr>
        `;
    });

    listadoHistorias.innerHTML = filas;
    total.textContent = visibles.length;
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

function validar(historia) {
    if (!buscarMascota(historia.mascota)) {
        return 'Elegí una mascota.';
    }
    if (!buscarVeterinario(historia.veterinario)) {
        return 'Elegí el veterinario que atendió.';
    }

    if (!esFechaHoraLocalValida(historia.fechaHora)) {
        return 'La fecha y la hora ingresadas no son válidas.';
    }

    const fecha = new Date(historia.fechaHora);
    if (fecha > new Date()) {
        return 'La fecha y la hora de la atención no pueden ser posteriores a este momento.';
    }

    if (!historia.observaciones) {
        return 'Escribí las observaciones de la consulta.';
    }
    if (historia.observaciones.length > MAXIMO_OBSERVACIONES) {
        return `Las observaciones no pueden superar los ${MAXIMO_OBSERVACIONES} caracteres.`;
    }

    return null;
}

selectFiltro.addEventListener('change', render);

formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const datos = new FormData(formulario);
    const datosHistoria = {
        mascota: datos.get('mascota'),
        veterinario: datos.get('veterinario'),
        fechaHora: datos.get('fechaHora'),
        observaciones: datos.get('observaciones').trim()
    };

    const error = validar(datosHistoria);
    if (error) {
        mostrarMensaje(error, 'danger');
        return;
    }

    historias.push({
        idHistoriaClinica: crypto.randomUUID(),
        mascota: datosHistoria.mascota,
        veterinario: datosHistoria.veterinario,
        fechaHora: datosHistoria.fechaHora,
        observaciones: datosHistoria.observaciones
    });

    guardarEnLocalStorage();
    selectFiltro.value = datosHistoria.mascota;
    render();
    formulario.reset();
    inputFechaHora.value = fechaHoraActual();
    mostrarMensaje(`Consulta registrada en el historial de ${buscarMascota(datosHistoria.mascota).nombreMascota}.`, 'success');
});

listadoHistorias.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-accion="ver-historial"]');
    if (!boton) return;

    selectFiltro.value = boton.dataset.mascota;
    render();
    selectFiltro.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

cargarOpciones();
inputFechaHora.value = fechaHoraActual();
render();
