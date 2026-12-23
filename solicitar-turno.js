(() => {
    const modal = document.getElementById('turnoModal');
    const formulario = document.getElementById('solicitudTurnoForm');
    if (!modal || !formulario) return;

    const campoNombre = document.getElementById('turnoNombre');
    const campoMascota = document.getElementById('turnoMascota');
    const campoVeterinario = document.getElementById('turnoVeterinario');
    const campoFecha = document.getElementById('turnoFecha');
    const campoHora = document.getElementById('turnoHora');
    const mensaje = document.getElementById('solicitudTurnoMensaje');
    const botonConfirmar = formulario.querySelector('button[type="submit"]');
    function obtenerVeterinarios() {
        try {
            const datos = JSON.parse(localStorage.getItem('veterinarios') || '[]');
            return Array.isArray(datos) ? datos : [];
        } catch {
            return [];
        }
    }

    function cargarVeterinarios(preseleccion = '') {
        const veterinarios = obtenerVeterinarios();
        campoVeterinario.innerHTML = '<option value="">A asignar por la veterinaria</option>';
        veterinarios.forEach((veterinario) => {
            const opcion = document.createElement('option');
            opcion.value = veterinario.idVeterinario;
            opcion.textContent = `${veterinario.nombre} - ${veterinario.especializacion}`;
            opcion.dataset.nombre = veterinario.nombre;
            campoVeterinario.appendChild(opcion);
        });

        if (preseleccion) {
            const encontrado = veterinarios.find((v) => v.nombre.toLocaleLowerCase() === preseleccion.toLocaleLowerCase());
            if (encontrado) {
                campoVeterinario.value = encontrado.idVeterinario;
            } else {
                const opcion = document.createElement('option');
                opcion.value = `preferencia:${preseleccion}`;
                opcion.textContent = `${preseleccion} (preferencia)`;
                opcion.dataset.nombre = preseleccion;
                campoVeterinario.appendChild(opcion);
                campoVeterinario.value = opcion.value;
            }
        }
    }

    function mostrarMensaje(texto, tipo = 'danger') {
        mensaje.textContent = texto;
        mensaje.className = `alert alert-${tipo}`;
    }

    function ocultarMensaje() {
        mensaje.textContent = '';
        mensaje.className = 'alert d-none';
    }

    function fechaHoraValida(valor) {
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) return false;
        const [fecha, hora] = valor.split('T');
        const [anio, mes, dia] = fecha.split('-').map(Number);
        const [horas, minutos] = hora.split(':').map(Number);
        const diasMes = new Date(anio, mes, 0).getDate();
        if (mes < 1 || mes > 12 || dia < 1 || dia > diasMes || horas > 23 || minutos > 59) return false;
        return new Date(anio, mes - 1, dia, horas, minutos) > new Date();
    }

    modal.addEventListener('show.bs.modal', (evento) => {
        const disparador = evento.relatedTarget;
        const veterinarioNombre = disparador?.dataset?.veterinarioNombre || '';
        cargarVeterinarios(veterinarioNombre);
        ocultarMensaje();
        const hoy = new Date();
        const yyyy = hoy.getFullYear();
        const mm = String(hoy.getMonth() + 1).padStart(2, '0');
        const dd = String(hoy.getDate()).padStart(2, '0');
        campoFecha.min = `${yyyy}-${mm}-${dd}`;
    });

    formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        ocultarMensaje();

        const duenio = campoNombre.value.trim();
        const mascotaNombre = campoMascota.value.trim();
        const opcionVeterinario = campoVeterinario.selectedOptions[0];
        const veterinarioValor = campoVeterinario.value;
        const veterinarioId = veterinarioValor && !veterinarioValor.startsWith('preferencia:') ? veterinarioValor : '';
        const veterinarioNombre = opcionVeterinario?.dataset?.nombre || (veterinarioValor.startsWith('preferencia:') ? veterinarioValor.slice(12) : 'A asignar');
        const fechaHora = `${campoFecha.value}T${campoHora.value}`;

        if (!duenio || !mascotaNombre || !campoFecha.value || !campoHora.value) {
            mostrarMensaje('Completá todos los campos para solicitar el turno.');
            return;
        }
        if (!fechaHoraValida(fechaHora)) {
            mostrarMensaje('Elegí una fecha y un horario válidos, posteriores al momento actual.');
            return;
        }

        let turnos = [];
        try {
            const guardados = JSON.parse(localStorage.getItem('turnos') || '[]');
            turnos = Array.isArray(guardados) ? guardados : [];
        } catch {
            mostrarMensaje('No se pudieron leer los turnos guardados.');
            return;
        }

        const ocupado = veterinarioId && turnos.some((turno) => turno.veterinario === veterinarioId && turno.fechaHora === fechaHora);
        if (ocupado) {
            mostrarMensaje('Ese veterinario ya tiene un turno registrado en ese horario. Elegí otro horario.');
            return;
        }

        turnos.push({
            idTurno: (globalThis.crypto?.randomUUID?.() || `turno-${Date.now()}-${Math.random().toString(16).slice(2)}`),
            fechaHora,
            mascota: '',
            veterinario: veterinarioId,
            duenioNombre: duenio,
            mascotaNombre,
            veterinarioNombre,
            estado: 'Pendiente',
            origen: 'Solicitud web'
        });

        try {
            localStorage.setItem('turnos', JSON.stringify(turnos));
        } catch {
            mostrarMensaje('No se pudo guardar la solicitud. Revisá el espacio disponible del navegador.');
            return;
        }

        formulario.reset();
        ocultarMensaje();
        mostrarMensaje('¡Solicitud enviada! La veterinaria se comunicará para confirmar el turno.', 'success');
        botonConfirmar.disabled = true;
        window.setTimeout(() => {
            const instancia = bootstrap.Modal.getInstance(modal);
            instancia?.hide();
            botonConfirmar.disabled = false;
        }, 1600);
    });
})();
