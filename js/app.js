(function($) {
    'use strict';

    const DEFAULT_USER = {
        email: 'user@alkewallet.com',
        password: 'password123',
        name: 'Matias Alfaro',
        balance: 500000
    };

    const DEFAULT_CONTACTS = [
        { name: 'Sofia Rodriguez', email: 'sofia@mail.com', bank: 'Banco de Chile', account: '123456789' },
        { name: 'Lucas Silva', email: 'lucas@mail.com', bank: 'Banco Santander', account: '987654321' },
        { name: 'Emilia Fuentes', email: 'emilia@mail.com', bank: 'Banco Estado', account: '456123789' },
        { name: 'Mateo Gomez', email: 'mateo@mail.com', bank: 'BCI', account: '789456123' }
    ];

    const DEFAULT_TRANSACTIONS = [
        { date: '2026-06-24 14:32', type: 'deposito', description: 'Depósito de fondos', amount: 50000, status: 'Completado' },
        { date: '2026-06-23 09:15', type: 'transferencia', description: 'Transferencia a Sofia Rodriguez', amount: 20000, status: 'Completado' }
    ];

    function initDatabase() {
        if (!localStorage.getItem('alke_user')) {
            localStorage.setItem('alke_user', JSON.stringify(DEFAULT_USER));
        }
        if (!localStorage.getItem('alke_contacts')) {
            localStorage.setItem('alke_contacts', JSON.stringify(DEFAULT_CONTACTS));
        }
        if (!localStorage.getItem('alke_transactions')) {
            localStorage.setItem('alke_transactions', JSON.stringify(DEFAULT_TRANSACTIONS));
        }
    }

    initDatabase();

    function checkAuth() {
        const session = localStorage.getItem('alke_session');
        const currentPage = window.location.pathname.split('/').pop();
        if (!session && currentPage !== 'login.html' && currentPage !== 'index.html' && currentPage !== '') {
            window.location.href = 'login.html';
        }
    }

    checkAuth();

    function formatCurrency(value) {
        return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(value);
    }

    $(document).ready(function() {
        const user = JSON.parse(localStorage.getItem('alke_user'));
        const contacts = JSON.parse(localStorage.getItem('alke_contacts')) || [];
        const transactions = JSON.parse(localStorage.getItem('alke_transactions')) || [];

        if ($('#login-form').length) {
            $('#login-form').on('submit', function(e) {
                e.preventDefault();
                const emailInput = $('#email').val();
                const passwordInput = $('#password').val();

                if (emailInput === user.email && passwordInput === user.password) {
                    localStorage.setItem('alke_session', JSON.stringify({ email: user.email, name: user.name }));
                    window.location.href = 'menu.html';
                } else {
                    $('#login-error').removeClass('d-none').hide().fadeIn(300);
                }
            });
        }

        if ($('#logout-btn').length) {
            $('#logout-btn').on('click', function(e) {
                e.preventDefault();
                localStorage.removeItem('alke_session');
                window.location.href = 'login.html';
            });
        }

        if ($('#user-name').length) {
            const session = JSON.parse(localStorage.getItem('alke_session'));
            if (session) {
                $('#user-name').text(session.name);
            }
        }

        if ($('#balance-amount').length) {
            $('#balance-amount').text(formatCurrency(user.balance));
        }

        if ($('#recent-transactions-list').length) {
            const recent = transactions.slice(0, 3);
            renderTransactionsList($('#recent-transactions-list'), recent);
        }

        if ($('#full-transactions-list').length) {
            renderTransactionsList($('#full-transactions-list'), transactions);
        }

        if ($('#deposit-form').length) {
            $('#deposit-form').on('submit', function(e) {
                e.preventDefault();
                const amount = parseFloat($('#deposit-amount').val());
                if (isNaN(amount) || amount <= 0) {
                    alert('Por favor ingrese un monto válido.');
                    return;
                }

                user.balance += amount;
                localStorage.setItem('alke_user', JSON.stringify(user));

                const newTx = {
                    date: new Date().toISOString().slice(0, 16).replace('T', ' '),
                    type: 'deposito',
                    description: 'Depósito de fondos',
                    amount: amount,
                    status: 'Completado'
                };
                transactions.unshift(newTx);
                localStorage.setItem('alke_transactions', JSON.stringify(transactions));

                $('#balance-amount').text(formatCurrency(user.balance));
                $('#deposit-amount').val('');

                const successModal = new bootstrap.Modal(document.getElementById('successModal'));
                $('#modal-msg').text(`Se ha depositado con éxito ${formatCurrency(amount)} en tu cuenta.`);
                successModal.show();
            });
        }

        if ($('#contact-search').length) {
            const contactSources = contacts.map(c => ({
                label: `${c.name} (${c.email})`,
                value: c.name,
                email: c.email,
                bank: c.bank,
                account: c.account
            }));

            $('#contact-search').autocomplete({
                source: contactSources,
                select: function(event, ui) {
                    $('#selected-contact-name').val(ui.item.value);
                    $('#selected-contact-email').val(ui.item.email);
                    $('#selected-contact-bank').val(ui.item.bank);
                    $('#selected-contact-account').val(ui.item.account);
                    $('#contact-details-card').removeClass('d-none').hide().slideDown(300);
                }
            });
        }

        if ($('#add-contact-form').length) {
            $('#add-contact-form').on('submit', function(e) {
                e.preventDefault();
                const name = $('#new-name').val().trim();
                const email = $('#new-email').val().trim();
                const bank = $('#new-bank').val().trim();
                const account = $('#new-account').val().trim();

                if (!name || !email || !bank || !account) {
                    alert('Todos los campos son obligatorios.');
                    return;
                }

                const newContact = { name, email, bank, account };
                contacts.push(newContact);
                localStorage.setItem('alke_contacts', JSON.stringify(contacts));

                const addContactModal = bootstrap.Modal.getInstance(document.getElementById('addContactModal'));
                addContactModal.hide();
                $('#add-contact-form')[0].reset();

                const contactSources = contacts.map(c => ({
                    label: `${c.name} (${c.email})`,
                    value: c.name,
                    email: c.email,
                    bank: c.bank,
                    account: c.account
                }));
                $('#contact-search').autocomplete('option', 'source', contactSources);

                alert('Contacto agregado con éxito.');
            });
        }

        if ($('#send-money-form').length) {
            $('#send-money-form').on('submit', function(e) {
                e.preventDefault();
                const name = $('#selected-contact-name').val();
                const amount = parseFloat($('#send-amount').val());

                if (!name) {
                    alert('Por favor, selecciona un contacto utilizando la búsqueda.');
                    return;
                }

                if (isNaN(amount) || amount <= 0) {
                    alert('Por favor ingrese un monto válido.');
                    return;
                }

                if (amount > user.balance) {
                    alert('Saldo insuficiente para realizar esta transferencia.');
                    return;
                }

                user.balance -= amount;
                localStorage.setItem('alke_user', JSON.stringify(user));

                const newTx = {
                    date: new Date().toISOString().slice(0, 16).replace('T', ' '),
                    type: 'transferencia',
                    description: `Transferencia a ${name}`,
                    amount: amount,
                    status: 'Completado'
                };
                transactions.unshift(newTx);
                localStorage.setItem('alke_transactions', JSON.stringify(transactions));

                $('#balance-amount').text(formatCurrency(user.balance));
                $('#send-amount').val('');
                $('#contact-search').val('');
                $('#contact-details-card').slideUp(300);

                const successModal = new bootstrap.Modal(document.getElementById('successModal'));
                $('#modal-msg').text(`Se han transferido con éxito ${formatCurrency(amount)} a ${name}.`);
                successModal.show();
            });
        }

        function renderTransactionsList(container, list) {
            container.empty();
            if (list.length === 0) {
                container.append('<div class="text-center py-4 text-secondary">No hay transacciones registradas</div>');
                return;
            }

            list.forEach(tx => {
                const isDeposit = tx.type === 'deposito';
                const sign = isDeposit ? '+' : '-';
                const badgeClass = isDeposit ? 'badge-deposit' : 'badge-transfer';
                const typeText = isDeposit ? 'Depósito' : 'Envío';
                const itemHtml = `
                    <div class="transaction-item d-flex align-items-center justify-content-between">
                        <div>
                            <div class="d-flex align-items-center gap-2">
                                <h6 class="mb-0 text-white">${tx.description}</h6>
                                <span class="badge ${badgeClass} rounded-pill">${typeText}</span>
                            </div>
                            <small class="text-secondary">${tx.date}</small>
                        </div>
                        <div class="text-end">
                            <span class="fw-bold ${isDeposit ? 'text-success' : 'text-danger'}">
                                ${sign} ${formatCurrency(tx.amount)}
                            </span>
                            <div class="text-secondary small">${tx.status}</div>
                        </div>
                    </div>
                `;
                container.append(itemHtml);
            });
        }
    });
})(jQuery);
