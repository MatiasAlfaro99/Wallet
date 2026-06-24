(function($) {
    'use strict';

    const USUARIO_DEFECTO = {
        correo: 'user@alkewallet.com',
        contrasena: 'password123',
        nombre: 'Matias Alfaro',
        saldo: 500000
    };

    const CONTACTOS_DEFECTO = [
        { nombre: 'Sofia Rodriguez', correo: 'sofia@mail.com', banco: 'Banco de Chile', cuenta: '123456789' },
        { nombre: 'Lucas Silva', correo: 'lucas@mail.com', banco: 'Banco Santander', cuenta: '987654321' },
        { nombre: 'Emilia Fuentes', correo: 'emilia@mail.com', banco: 'Banco Estado', cuenta: '456123789' },
        { nombre: 'Mateo Gomez', correo: 'mateo@mail.com', banco: 'BCI', cuenta: '789456123' }
    ];

    const TRANSACCIONES_DEFECTO = [
        { fecha: '2026-06-24 14:32', tipo: 'deposito', descripcion: 'Depósito de fondos', monto: 50000, estado: 'Completado' },
        { fecha: '2026-06-23 09:15', tipo: 'transferencia', descripcion: 'Transferencia a Sofia Rodriguez', monto: 20000, estado: 'Completado' }
    ];

    function inicializarBaseDatos() {
        try {
            const usuarioGuardado = localStorage.getItem('alke_usuario');
            if (!usuarioGuardado || !JSON.parse(usuarioGuardado).correo) {
                localStorage.setItem('alke_usuario', JSON.stringify(USUARIO_DEFECTO));
            }
        } catch (error) {
            localStorage.setItem('alke_usuario', JSON.stringify(USUARIO_DEFECTO));
        }
        if (!localStorage.getItem('alke_contactos')) {
            localStorage.setItem('alke_contactos', JSON.stringify(CONTACTOS_DEFECTO));
        }
        if (!localStorage.getItem('alke_transacciones')) {
            localStorage.setItem('alke_transacciones', JSON.stringify(TRANSACCIONES_DEFECTO));
        }
    }

    inicializarBaseDatos();

    function verificarAutenticacion() {
        if (window.location.protocol === 'file:') {
            return;
        }
        const sesion = localStorage.getItem('alke_sesion');
        const paginaActual = window.location.pathname.split('/').pop();
        if (!sesion && paginaActual !== 'login.html' && paginaActual !== 'index.html' && paginaActual !== '') {
            window.location.href = 'login.html';
        }
    }

    verificarAutenticacion();

    function formatearMoneda(valor) {
        return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor);
    }

    $(document).ready(function() {
        let usuario = USUARIO_DEFECTO;
        let contactos = CONTACTOS_DEFECTO;
        let transacciones = TRANSACCIONES_DEFECTO;

        try {
            const usuarioGuardado = localStorage.getItem('alke_usuario');
            if (usuarioGuardado) usuario = JSON.parse(usuarioGuardado);
            
            const contactosGuardados = localStorage.getItem('alke_contactos');
            if (contactosGuardados) contactos = JSON.parse(contactosGuardados);
            
            const transaccionesGuardadas = localStorage.getItem('alke_transacciones');
            if (transaccionesGuardadas) transacciones = JSON.parse(transaccionesGuardadas);
        } catch (error) {
            localStorage.setItem('alke_usuario', JSON.stringify(USUARIO_DEFECTO));
            localStorage.setItem('alke_contactos', JSON.stringify(CONTACTOS_DEFECTO));
            localStorage.setItem('alke_transacciones', JSON.stringify(TRANSACCIONES_DEFECTO));
        }

        if ($('#login-form').length) {
            $('#login-form').on('submit', function(evento) {
                evento.preventDefault();
                const entradaEmail = $('#email').val();
                const entradaContrasena = $('#password').val();

                if (entradaEmail === 'user@alkewallet.com' && entradaContrasena === 'password123') {
                    localStorage.setItem('alke_sesion', JSON.stringify({ correo: 'user@alkewallet.com', nombre: 'Matias Alfaro' }));
                    window.location.href = 'menu.html';
                } else {
                    $('#login-error').removeClass('d-none').hide().fadeIn(300);
                }
            });
        }

        if ($('#logout-btn').length) {
            $('#logout-btn').on('click', function(evento) {
                evento.preventDefault();
                localStorage.removeItem('alke_sesion');
                window.location.href = 'login.html';
            });
        }

        if ($('#user-name').length) {
            const sesion = JSON.parse(localStorage.getItem('alke_sesion'));
            if (sesion) {
                $('#user-name').text(sesion.nombre);
            }
        }

        if ($('#balance-amount').length) {
            $('#balance-amount').text(formatearMoneda(usuario.saldo));
        }

        if ($('#recent-transactions-list').length) {
            const recientes = transacciones.slice(0, 3);
            renderizarListaTransacciones($('#recent-transactions-list'), recientes);
        }

        if ($('#full-transactions-list').length) {
            renderizarListaTransacciones($('#full-transactions-list'), transacciones);
        }

        if ($('#deposit-form').length) {
            $('#deposit-form').on('submit', function(evento) {
                evento.preventDefault();
                const monto = parseFloat($('#deposit-amount').val());
                if (isNaN(monto) || monto <= 0) {
                    alert('Por favor ingrese un monto válido.');
                    return;
                }

                usuario.saldo += monto;
                localStorage.setItem('alke_usuario', JSON.stringify(usuario));

                const nuevaTransaccion = {
                    fecha: new Date().toISOString().slice(0, 16).replace('T', ' '),
                    tipo: 'deposito',
                    descripcion: 'Depósito de fondos',
                    monto: monto,
                    estado: 'Completado'
                };
                transacciones.unshift(nuevaTransaccion);
                localStorage.setItem('alke_transacciones', JSON.stringify(transacciones));

                $('#balance-amount').text(formatearMoneda(usuario.saldo));
                $('#deposit-amount').val('');

                const modalExito = new bootstrap.Modal(document.getElementById('successModal'));
                $('#modal-msg').text(`Se ha depositado con éxito ${formatearMoneda(monto)} en tu cuenta.`);
                modalExito.show();
            });
        }

        if ($('#contact-search').length) {
            const fuentesContactos = contactos.map(contacto => ({
                label: `${contacto.nombre} (${contacto.correo})`,
                value: contacto.nombre,
                correo: contacto.correo,
                banco: contacto.banco,
                cuenta: contacto.cuenta
            }));

            $('#contact-search').autocomplete({
                source: fuentesContactos,
                select: function(evento, ui) {
                    $('#selected-contact-name').val(ui.item.value);
                    $('#selected-contact-email').val(ui.item.correo);
                    $('#selected-contact-bank').val(ui.item.banco);
                    $('#selected-contact-account').val(ui.item.cuenta);
                    $('#contact-details-card').removeClass('d-none').hide().slideDown(300);
                }
            });
        }

        if ($('#add-contact-form').length) {
            $('#add-contact-form').on('submit', function(evento) {
                evento.preventDefault();
                const nombre = $('#new-name').val().trim();
                const correo = $('#new-email').val().trim();
                const banco = $('#new-bank').val().trim();
                const cuenta = $('#new-account').val().trim();

                if (!nombre || !correo || !banco || !cuenta) {
                    alert('Todos los campos son obligatorios.');
                    return;
                }

                const nuevoContacto = { nombre, correo, banco, cuenta };
                contactos.push(nuevoContacto);
                localStorage.setItem('alke_contactos', JSON.stringify(contactos));

                const modalAgregarContacto = bootstrap.Modal.getInstance(document.getElementById('addContactModal'));
                modalAgregarContacto.hide();
                $('#add-contact-form')[0].reset();

                const fuentesContactos = contactos.map(contacto => ({
                    label: `${contacto.nombre} (${contacto.correo})`,
                    value: contacto.nombre,
                    correo: contacto.correo,
                    banco: contacto.banco,
                    cuenta: contacto.cuenta
                }));
                $('#contact-search').autocomplete('option', 'source', fuentesContactos);

                alert('Contacto agregado con éxito.');
            });
        }

        if ($('#send-money-form').length) {
            $('#send-money-form').on('submit', function(evento) {
                evento.preventDefault();
                const nombre = $('#selected-contact-name').val();
                const monto = parseFloat($('#send-amount').val());

                if (!nombre) {
                    alert('Por favor, selecciona un contacto utilizando la búsqueda.');
                    return;
                }

                if (isNaN(monto) || monto <= 0) {
                    alert('Por favor ingrese un monto válido.');
                    return;
                }

                if (monto > usuario.saldo) {
                    alert('Saldo insuficiente para realizar esta transferencia.');
                    return;
                }

                usuario.saldo -= monto;
                localStorage.setItem('alke_usuario', JSON.stringify(usuario));

                const nuevaTransaccion = {
                    fecha: new Date().toISOString().slice(0, 16).replace('T', ' '),
                    tipo: 'transferencia',
                    descripcion: `Transferencia a ${nombre}`,
                    monto: monto,
                    estado: 'Completado'
                };
                transacciones.unshift(nuevaTransaccion);
                localStorage.setItem('alke_transacciones', JSON.stringify(transacciones));

                $('#balance-amount').text(formatearMoneda(usuario.saldo));
                $('#send-amount').val('');
                $('#contact-search').val('');
                $('#contact-details-card').slideUp(300);

                const modalExito = new bootstrap.Modal(document.getElementById('successModal'));
                $('#modal-msg').text(`Se han transferido con éxito ${formatearMoneda(monto)} a ${nombre}.`);
                modalExito.show();
            });
        }

        function renderizarListaTransacciones(contenedor, lista) {
            contenedor.empty();
            if (lista.length === 0) {
                contenedor.append('<div class="text-center py-4 text-secondary">No hay transacciones registradas</div>');
                return;
            }

            lista.forEach(transaccion => {
                const esDeposito = transaccion.tipo === 'deposito';
                const signo = esDeposito ? '+' : '-';
                const claseEtiqueta = esDeposito ? 'badge-deposit' : 'badge-transfer';
                const textoTipo = esDeposito ? 'Depósito' : 'Envío';
                const htmlElemento = `
                    <div class="transaction-item d-flex align-items-center justify-content-between">
                        <div>
                            <div class="d-flex align-items-center gap-2">
                                <h6 class="mb-0 text-dark">${transaccion.descripcion}</h6>
                                <span class="badge ${claseEtiqueta} rounded-pill">${textoTipo}</span>
                            </div>
                            <small class="text-secondary">${transaccion.fecha}</small>
                        </div>
                        <div class="text-end">
                            <span class="fw-bold ${esDeposito ? 'text-success' : 'text-danger'}">
                                ${signo} ${formatearMoneda(transaccion.monto)}
                            </span>
                            <div class="text-secondary small">${transaccion.estado}</div>
                        </div>
                    </div>
                `;
                contenedor.append(htmlElemento);
            });
        }
    });
})(jQuery);
