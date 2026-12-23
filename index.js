const catalogo = document.getElementById('catalogo-profesionales');
const veterinarios = JSON.parse(localStorage.getItem('veterinarios')) || [];

const FOTOS = [
    './assets/images/01.jpg',
    './assets/images/03.jpg',
    './assets/images/02.jpg'
];

const formatoMoneda = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS'
});

function escaparHTML(texto) {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function crearTarjeta(veterinario, posicion) {
    const foto = FOTOS[posicion % FOTOS.length];
    const nombre = escaparHTML(veterinario.nombre);
    const valor = Number.isFinite(veterinario.valorConsulta)
        ? formatoMoneda.format(veterinario.valorConsulta)
        : 'A consultar';

    return `
        <div class="col">
            <div class="card h-100">
                <img src="${foto}" class="card-img-top" alt="${nombre}">
                <div class="card-body">
                    <h5 class="card-title">${nombre}</h5>
                    <p class="card-text">${escaparHTML(veterinario.especializacion)}</p>
                    <p class="card-text fw-semibold">Consulta: ${valor}</p>
                    <button type="button" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#turnoModal" data-veterinario-nombre="${nombre}">Solicitar un turno</button>
                </div>
            </div>
        </div>
    `;
}

function render() {
    if (veterinarios.length === 0) {
        catalogo.innerHTML = `
            <div class="col-12">
                <div class="alert alert-light border mb-0">
                    Todavía no hay profesionales cargados. Los administradores pueden registrarlos desde Administración, en Veterinarios.
                </div>
            </div>
        `;
        return;
    }

    catalogo.innerHTML = veterinarios.map(crearTarjeta).join('');
}

render();
