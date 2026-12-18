(() => {
  'use strict';
  const TOKEN_KEY = 'metraco-admin-token';
  const loginPanel = document.querySelector('#login-panel');
  const configPanel = document.querySelector('#config-panel');
  const loginForm = document.querySelector('#login-form');
  const configForm = document.querySelector('#config-form');
  const rows = document.querySelector('#rows');
  const template = document.querySelector('#row-template');
  const logout = document.querySelector('#logout');

  function say(id, message, error = false) {
    const el = document.querySelector(id);
    el.textContent = message;
    el.classList.toggle('error', error);
  }
  function show(loggedIn) {
    loginPanel.hidden = loggedIn;
    configPanel.hidden = !loggedIn;
    logout.hidden = !loggedIn;
  }
  function refreshTest(row) {
    const url = row.querySelector('.row-url').value.trim();
    const link = row.querySelector('.row-test');
    if (/^https:\/\//.test(url)) link.href = url; else link.removeAttribute('href');
  }
  function addRow(item = { label: '', url: '' }) {
    const row = template.content.firstElementChild.cloneNode(true);
    row.querySelector('.row-label').value = item.label;
    row.querySelector('.row-url').value = item.url || '';
    refreshTest(row);
    rows.append(row);
    return row;
  }
  rows.addEventListener('input', event => refreshTest(event.target.closest('.address-row')));
  rows.addEventListener('click', event => {
    const row = event.target.closest('.address-row');
    if (event.target.matches('.row-remove')) row.remove();
    if (event.target.matches('.row-up') && row.previousElementSibling) row.previousElementSibling.before(row);
    if (event.target.matches('.row-down') && row.nextElementSibling) row.nextElementSibling.after(row);
  });
  document.querySelector('#add-row').addEventListener('click', () => addRow().querySelector('input').focus());

  async function loadList() {
    say('#config-status', 'Chargement…');
    try {
      const response = await fetch('/api/addresses', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      rows.replaceChildren();
      (await response.json()).forEach(addRow);
      say('#config-status', '');
    } catch {
      say('#config-status', 'Impossible de charger les adresses.', true);
    }
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    say('#login-status', 'Connexion…');
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user: document.querySelector('#login-user').value, password: document.querySelector('#login-password').value }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Connexion impossible.');
      sessionStorage.setItem(TOKEN_KEY, data.token);
      loginForm.reset();
      say('#login-status', '');
      show(true);
      loadList();
    } catch (error) {
      say('#login-status', error.message, true);
    }
  });

  configForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!configForm.reportValidity()) return;
    const list = [...rows.children].map(row => ({
      label: row.querySelector('.row-label').value.trim(),
      url: row.querySelector('.row-url').value.trim(),
    }));
    if (!list.length) return say('#config-status', 'Ajoutez au moins une adresse.', true);
    const button = document.querySelector('#save');
    button.disabled = true;
    try {
      const response = await fetch('/api/addresses', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + sessionStorage.getItem(TOKEN_KEY) },
        body: JSON.stringify(list),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        show(false);
        return say('#login-status', data.error || 'Session expirée. Reconnectez-vous.', true);
      }
      if (!response.ok) throw new Error(data.error || 'Enregistrement impossible.');
      say('#config-status', 'Adresses enregistrées. Elles sont maintenant proposées aux employés.');
    } catch (error) {
      say('#config-status', error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  logout.addEventListener('click', () => {
    sessionStorage.removeItem(TOKEN_KEY);
    show(false);
  });

  if (sessionStorage.getItem(TOKEN_KEY)) { show(true); loadList(); } else show(false);
})();
