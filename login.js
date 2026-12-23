const URL_LOGIN = 'https://dummyjson.com/auth/login';

const formulario = document.getElementById('form-login');
const mensaje = document.getElementById('mensaje');
const botonIngresar = document.getElementById('botonIngresar');

if (sessionStorage.getItem('token')) {
    window.location.replace('mascotas.html');
}

function mostrarError(texto) {
    mensaje.textContent = texto;
    mensaje.className = 'alert alert-danger mb-0';
}

function ocultarError() {
    mensaje.textContent = '';
    mensaje.className = 'alert d-none mb-0';
}

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    ocultarError();

    const datos = new FormData(formulario);
    const username = datos.get('usuario').trim();
    const password = datos.get('contrasenia');

    if (!username || !password) {
        mostrarError('Completá el usuario y la contraseña.');
        return;
    }

    botonIngresar.disabled = true;
    botonIngresar.textContent = 'Ingresando...';

    try {
        const respuesta = await fetch(URL_LOGIN, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (respuesta.status === 400) {
            mostrarError('Usuario o contraseña incorrectos.');
            return;
        }

        if (!respuesta.ok) {
            mostrarError('El servicio no respondió correctamente. Intentá de nuevo más tarde.');
            return;
        }

        const resultado = await respuesta.json();
        if (!resultado.accessToken) {
            mostrarError('El servicio de autenticación no devolvió un token válido. Intentá nuevamente.');
            return;
        }

        sessionStorage.setItem('token', resultado.accessToken);
        sessionStorage.setItem('usuario', resultado.username || username);
        window.location.replace('mascotas.html');
    } catch (error) {
        mostrarError('No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.');
    } finally {
        botonIngresar.disabled = false;
        botonIngresar.textContent = 'Ingresar';
    }
});
