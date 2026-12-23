const mascotas = JSON.parse(localStorage.getItem('mascotas')) || [];

const listadoMascotas = document.getElementById('listado-mascotas');
const total = document.getElementById('total');
const formulario = document.getElementById('form-mascota');
const tituloForm = document.getElementById('titulo-form');
const mensaje = document.getElementById('mensaje');
const botonGuardar = document.getElementById('botonGuardar');
const botonCancelar = document.getElementById('botonCancelar');
const inputImagen = document.getElementById('imagenMascota');
const vistaPrevia = document.getElementById('vista-previa');
const vistaPreviaImg = document.getElementById('vista-previa-img');
const botonQuitarImagen = document.getElementById('botonQuitarImagen');

const LADO_MAXIMO = 320;
const PESO_MAXIMO_ARCHIVO = 10 * 1024 * 1024;
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

let idEditando = null;
let imagenActual = '';

function guardarEnLocalStorage() {
    localStorage.setItem('mascotas', JSON.stringify(mascotas));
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

function leerArchivo(archivo) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result);
        lector.onerror = () => reject(new Error('No se pudo leer el archivo.'));
        lector.readAsDataURL(archivo);
    });
}

function cargarImagen(origen) {
    return new Promise((resolve, reject) => {
        const imagen = new Image();
        imagen.onload = () => resolve(imagen);
        imagen.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
        imagen.src = origen;
    });
}

async function reducirImagen(archivo) {
    const imagen = await cargarImagen(await leerArchivo(archivo));
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
    const ancho = Math.max(1, Math.round(imagen.width * escala));
    const alto = Math.max(1, Math.round(imagen.height * escala));

    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;

    const contexto = lienzo.getContext('2d');
    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, ancho, alto);
    contexto.drawImage(imagen, 0, 0, ancho, alto);

    return lienzo.toDataURL('image/jpeg', 0.8);
}

function mostrarVistaPrevia() {
    if (imagenActual) {
        vistaPreviaImg.src = imagenActual;
        vistaPrevia.classList.remove('d-none');
    } else {
        vistaPreviaImg.removeAttribute('src');
        vistaPrevia.classList.add('d-none');
    }
}

function limpiarImagen() {
    imagenActual = '';
    inputImagen.value = '';
    mostrarVistaPrevia();
}

function render() {
    listadoMascotas.innerHTML = '';

    if (mascotas.length === 0) {
        listadoMascotas.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted py-4">
                    Todavía no hay mascotas registradas.
                </td>
            </tr>
        `;
    }

    let filas = '';

    mascotas.forEach((mascota) => {
        const foto = mascota.imagenMascota
            ? `<img src="${escaparHTML(mascota.imagenMascota)}" alt="Foto de ${escaparHTML(mascota.nombreMascota)}" class="foto-mascota">`
            : '<div class="foto-mascota foto-mascota-vacia" aria-hidden="true">🐾</div>';

        filas += `
            <tr>
                <td>${foto}</td>
                <td>${escaparHTML(mascota.nombreDuenio)}</td>
                <td>${escaparHTML(mascota.nombreMascota)}</td>
                <td>${escaparHTML(mascota.color)}</td>
                <td>${mascota.edad}</td>
                <td>${mascota.peso}</td>
                <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-secondary" type="button"
                        data-accion="editar" data-id="${mascota.idMascota}">Editar</button>
                    <button class="btn btn-sm btn-outline-danger" type="button"
                        data-accion="eliminar" data-id="${mascota.idMascota}">Eliminar</button>
                </td>
            </tr>
        `;
    });

    listadoMascotas.innerHTML += filas;
    total.textContent = mascotas.length;
}

function validar(mascota) {
    if (!mascota.nombreDuenio || !mascota.nombreMascota || !mascota.color) {
        return 'Completá el dueño, el nombre de la mascota y el color.';
    }
    if (!Number.isInteger(mascota.edad) || mascota.edad < 0 || mascota.edad > 30) {
        return 'La edad tiene que ser un número entero entre 0 y 30.';
    }
    if (!Number.isFinite(mascota.peso) || mascota.peso <= 0) {
        return 'El peso tiene que ser un número mayor a 0 (por ejemplo 4.5).';
    }
    return null;
}

function salirDeEdicion() {
    idEditando = null;
    formulario.reset();
    limpiarImagen();
    tituloForm.textContent = 'Nueva mascota';
    botonGuardar.textContent = 'Agregar mascota';
    botonCancelar.classList.add('d-none');
}

inputImagen.addEventListener('change', async () => {
    const archivo = inputImagen.files[0];
    if (!archivo) return;

    if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
        inputImagen.value = '';
        mostrarMensaje('La foto tiene que ser JPG, PNG, WEBP o GIF.', 'danger');
        return;
    }
    if (archivo.size > PESO_MAXIMO_ARCHIVO) {
        inputImagen.value = '';
        mostrarMensaje('La foto no puede pesar más de 10 MB.', 'danger');
        return;
    }

    botonGuardar.disabled = true;

    try {
        imagenActual = await reducirImagen(archivo);
        mostrarVistaPrevia();
        ocultarMensaje();
    } catch (error) {
        inputImagen.value = '';
        mostrarMensaje(error.message, 'danger');
    } finally {
        botonGuardar.disabled = false;
    }
});

botonQuitarImagen.addEventListener('click', limpiarImagen);

formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const datos = new FormData(formulario);

    const datosMascota = {
        nombreMascota: datos.get('nombreMascota').trim(),
        nombreDuenio: datos.get('nombreDuenio').trim(),
        color: datos.get('color').trim(),
        edad: datos.get('edad').trim() === '' ? NaN : Number(datos.get('edad')),
        peso: parseFloat(datos.get('peso')),
        imagenMascota: imagenActual
    };

    const error = validar(datosMascota);
    if (error) {
        mostrarMensaje(error, 'danger');
        return;
    }

    let mensajeExito;
    let deshacer;

    if (idEditando === null) {
        mascotas.push({ idMascota: crypto.randomUUID(), ...datosMascota });
        deshacer = () => mascotas.pop();
        mensajeExito = 'Mascota agregada correctamente.';
    } else {
        const mascota = mascotas.find((m) => m.idMascota === idEditando);
        const copiaPrevia = { ...mascota };
        Object.assign(mascota, datosMascota);
        deshacer = () => Object.assign(mascota, copiaPrevia);
        mensajeExito = 'Cambios guardados correctamente.';
    }

    try {
        guardarEnLocalStorage();
    } catch (errorAlmacenamiento) {
        deshacer();
        mostrarMensaje('No hay espacio suficiente en el navegador para guardar la mascota. Probá con otra foto o quitá la foto.', 'danger');
        return;
    }

    render();
    salirDeEdicion();
    mostrarMensaje(mensajeExito, 'success');
});

listadoMascotas.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;

    const id = boton.dataset.id;
    const mascota = mascotas.find((m) => m.idMascota === id);
    if (!mascota) return;

    if (boton.dataset.accion === 'editar') {
        formulario.elements.nombreDuenio.value = mascota.nombreDuenio;
        formulario.elements.nombreMascota.value = mascota.nombreMascota;
        formulario.elements.color.value = mascota.color;
        formulario.elements.edad.value = mascota.edad;
        formulario.elements.peso.value = mascota.peso;

        idEditando = id;
        inputImagen.value = '';
        imagenActual = mascota.imagenMascota || '';
        mostrarVistaPrevia();

        tituloForm.textContent = 'Editar mascota';
        botonGuardar.textContent = 'Guardar cambios';
        botonCancelar.classList.remove('d-none');
        ocultarMensaje();
        formulario.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (boton.dataset.accion === 'eliminar') {
        const confirmado = confirm(`¿Seguro que querés eliminar a ${mascota.nombreMascota}?`);
        if (!confirmado) return;

        const posicion = mascotas.findIndex((m) => m.idMascota === id);
        mascotas.splice(posicion, 1);

        if (idEditando === id) salirDeEdicion();

        guardarEnLocalStorage();
        render();
        mostrarMensaje('Mascota eliminada.', 'success');
    }
});

botonCancelar.addEventListener('click', () => {
    salirDeEdicion();
    ocultarMensaje();
});

render();
