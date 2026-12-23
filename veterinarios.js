const veterinarios = JSON.parse(localStorage.getItem('veterinarios')) || [];

const listadoVeterinarios = document.getElementById('listado-veterinarios');
const total = document.getElementById('total');
const formulario = document.getElementById('form-veterinario');
const tituloForm = document.getElementById('titulo-form');
const mensaje = document.getElementById('mensaje');
const botonGuardar = document.getElementById('botonGuardar');
const botonCancelar = document.getElementById('botonCancelar');

let idEditando = null;

const formatoMoneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS'
});

function guardarEnLocalStorage() {
    localStorage.setItem('veterinarios', JSON.stringify(veterinarios));
}

let temporizador = null;

function mostrarMensaje(texto, tipo) {
    clearTimeout(temporizador);
    mensaje.textContent = texto;
    mensaje.className = `alert alert-${tipo} mb-0`;

    if (tipo === 'success') {
        temporizador = setTimeout(ocultarMensaje, 3000);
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

function render() {
    listadoVeterinarios.innerHTML = '';

    if (veterinarios.length === 0) {
        listadoVeterinarios.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    Todavía no hay veterinarios registrados.
                </td>
            </tr>
        `;
    }

    veterinarios.forEach((veterinario) => {
        listadoVeterinarios.innerHTML += `
            <tr>
                <td>${veterinario.matricula}</td>
                <td>${escaparHTML(veterinario.nombre)}</td>
                <td>${escaparHTML(veterinario.especializacion)}</td>
                <td>${formatoMoneda.format(veterinario.valorConsulta)}</td>
                <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-secondary" type="button"
                        data-accion="editar" data-id="${veterinario.idVeterinario}">Editar</button>
                    <button class="btn btn-sm btn-outline-danger" type="button"
                        data-accion="eliminar" data-id="${veterinario.idVeterinario}">Eliminar</button>
                </td>
            </tr>
        `;
    });

    total.textContent = veterinarios.length;
}

function validar(veterinario) {
    if (!Number.isSafeInteger(veterinario.matricula) || veterinario.matricula <= 0) {
        return 'La matrícula tiene que ser un número entero mayor a 0.';
    }
    if (!veterinario.nombre) {
        return 'Completá el nombre del veterinario.';
    }
    if (!veterinario.especializacion) {
        return 'Elegí una especialización.';
    }
    if (!Number.isFinite(veterinario.valorConsulta) || veterinario.valorConsulta <= 0) {
        return 'El valor de la consulta tiene que ser un número mayor a 0 (por ejemplo 15000.50).';
    }
    return null;
}

function salirDeEdicion() {
    idEditando = null;
    formulario.reset();
    tituloForm.textContent = 'Nuevo veterinario';
    botonGuardar.textContent = 'Agregar veterinario';
    botonCancelar.classList.add('d-none');
}

formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const datos = new FormData(formulario);

    const datosVeterinario = {
        matricula: datos.get('matricula').trim() === '' ? NaN : Number(datos.get('matricula')),
        nombre: datos.get('nombre').trim(),
        especializacion: datos.get('especializacion').trim(),
        valorConsulta: parseFloat(datos.get('valorConsulta'))
    };

    const error = validar(datosVeterinario);
    if (error) {
        mostrarMensaje(error, 'danger');
        return;
    }

    if (idEditando === null) {
        veterinarios.push({ idVeterinario: crypto.randomUUID(), ...datosVeterinario });
        mostrarMensaje('Veterinario agregado correctamente.', 'success');
    } else {
        const veterinario = veterinarios.find((v) => v.idVeterinario === idEditando);
        Object.assign(veterinario, datosVeterinario);
        mostrarMensaje('Cambios guardados correctamente.', 'success');
    }

    guardarEnLocalStorage();
    render();
    salirDeEdicion();
});

listadoVeterinarios.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;

    const id = boton.dataset.id;
    const veterinario = veterinarios.find((v) => v.idVeterinario === id);
    if (!veterinario) return;

    if (boton.dataset.accion === 'editar') {
        formulario.elements.matricula.value = veterinario.matricula;
        formulario.elements.nombre.value = veterinario.nombre;
        formulario.elements.especializacion.value = veterinario.especializacion;
        formulario.elements.valorConsulta.value = veterinario.valorConsulta;

        idEditando = id;
        tituloForm.textContent = 'Editar veterinario';
        botonGuardar.textContent = 'Guardar cambios';
        botonCancelar.classList.remove('d-none');
        ocultarMensaje();
        formulario.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (boton.dataset.accion === 'eliminar') {
        const confirmado = confirm(`¿Seguro que querés eliminar a ${veterinario.nombre}?`);
        if (!confirmado) return;

        const posicion = veterinarios.findIndex((v) => v.idVeterinario === id);
        veterinarios.splice(posicion, 1);

        if (idEditando === id) salirDeEdicion();

        guardarEnLocalStorage();
        render();
        mostrarMensaje('Veterinario eliminado.', 'success');
    }
});

botonCancelar.addEventListener('click', () => {
    salirDeEdicion();
    ocultarMensaje();
});

render();
