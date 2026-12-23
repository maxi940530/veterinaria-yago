(function () {
    const script = document.currentScript;
    const paginaProtegida = script !== null && script.hasAttribute('data-protegida');
    const token = sessionStorage.getItem('token');

    if (paginaProtegida && !token) {
        window.location.replace('login.html');
        return;
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-solo-admin]').forEach((elemento) => {
            elemento.classList.toggle('d-none', !token);
        });

        document.querySelectorAll('[data-solo-visitante]').forEach((elemento) => {
            elemento.classList.toggle('d-none', Boolean(token));
        });

        const botonCerrarSesion = document.getElementById('cerrar-sesion');
        if (botonCerrarSesion) {
            botonCerrarSesion.addEventListener('click', (evento) => {
                evento.preventDefault();
                sessionStorage.removeItem('token');
                sessionStorage.removeItem('usuario');
                window.location.replace('index.html');
            });
        }
    });
})();
