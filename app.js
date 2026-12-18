(() => {
  'use strict';
  const signatureScale = .55;
  const form = document.querySelector('form');
  const signature = document.querySelector('.signature');
  const stage = document.querySelector('#signature-stage');
  const status = document.querySelector('#status');
  const first = document.querySelector('#first-name');
  const last = document.querySelector('#last-name');
  const job = document.querySelector('#job');
  const phone = document.querySelector('#phone');
  const address = document.querySelector('#address');
  const defaultAddress = { label: '413 Route El Jadida, 3ème étage, Casablanca', url: '' };
  // Fallback when the API is unreachable (e.g. local file preview). The live list is managed on admin.html.
  const fallbackAddresses = [
    '27 Avenue Ibn Khatib, Hay Bouramana',
    '27 Avenue Ibn Khatib, Hay Bouramana, Fès',
    '413 Route El Jadida, 3ème étage, Casablanca',
    'Angle Rue Libourne et Route Ouled Ziane',
    'Angle Rue Libourne et Route Ouled Ziane casablanca',
    'Metraco C5PF+462, Had Soualem',
    'N°209 Av. Al Madariss, Inezgane',
    'Showroom : 27-B Av Ibn Khatib, Hay Bouramana, Fès ; Bureau : 35 Av Zohor, Sidi Brahim, Fès',
    'Siège Fès : 27 Avenue Ibn Khatib, Hay Bouramana',
  ].map(label => ({ label, url: '' }));
  let addresses = [];
  function setAddresses(list) {
    addresses = list;
    address.length = 1;
    list.forEach((item, index) => address.add(new Option(item.label, String(index))));
    address.selectedIndex = 0;
    update();
  }
  async function loadAddresses() {
    try {
      const response = await fetch('/api/addresses', { cache: 'no-store' });
      if (!response.ok) throw new Error(response.statusText);
      const list = await response.json();
      if (!Array.isArray(list) || !list.length) throw new Error('empty');
      setAddresses(list);
    } catch {
      setAddresses(fallbackAddresses);
    }
  }
  const clean = value => value.trim().replace(/\s+/g, ' ');
  function formatField(field) {
    const normalize = text => (field === job ? text : text.replace(/\p{N}/gu, '')).toLocaleLowerCase('fr')
      .replace(/(^|[\s’'\/\p{Pd}])(\p{L})/gu, (_, separator, letter) => separator + letter.toLocaleUpperCase('fr'));
    const caret = normalize(field.value.slice(0, field.selectionStart)).length;
    const formatted = normalize(field.value);
    if (formatted !== field.value) {
      field.value = formatted;
      field.setSelectionRange(caret, caret);
    }
  }
  for (const field of [first, last, job]) {
    field.addEventListener('compositionend', () => { formatField(field); update(); });
  }
  function normalizePhone(value) {
    if (!/^[+\d\s().-]*$/.test(value)) return null;
    let digits = value.replace(/\D/g, '');
    if (digits.startsWith('00212')) digits = digits.slice(5);
    else if (digits.startsWith('212')) digits = digits.slice(3);
    else if (value.trim().startsWith('+') || digits.startsWith('00')) return null;
    if (digits.startsWith('0')) digits = digits.slice(1);
    return digits;
  }
  function formatPhone() {
    const raw = phone.value;
    const digits = normalizePhone(raw);
    if (digits === null) return; // Keep invalid characters visible for correction.
    let countBefore = raw.slice(0, phone.selectionStart ?? raw.length).replace(/\D/g, '').length;
    const removed = raw.replace(/\D/g, '').length - digits.length;
    countBefore = Math.max(0, countBefore - removed);
    phone.value = digits.match(/.{1,3}/g)?.join(' ') || '';
    let caret = 0, seen = 0;
    while (caret < phone.value.length && seen < countBefore) {
      if (/\d/.test(phone.value[caret])) seen++;
      caret++;
    }
    phone.setSelectionRange(caret, caret);
  }
  phone.addEventListener('keydown', event => {
    if (event.key !== 'Backspace' || phone.selectionStart !== phone.selectionEnd) return;
    const caret = phone.selectionStart;
    if (caret > 0 && phone.value[caret - 1] === ' ') {
      event.preventDefault();
      phone.value = phone.value.slice(0, caret - 2) + phone.value.slice(caret);
      phone.setSelectionRange(caret - 2, caret - 2);
      formatPhone(); update();
    }
  });
  const magnify = document.querySelector('#magnify');
  const frame = stage.closest('.signature-frame');
  function fit() {
    const scale = Math.min(signatureScale, (stage.clientWidth - 3) / signature.offsetWidth);
    magnify.hidden = scale >= signatureScale;
    if (magnify.hidden) frame.classList.remove('expanded');
    const expanded = frame.classList.contains('expanded');
    signature.style.setProperty('--signature-scale', expanded ? signatureScale : scale);
    magnify.setAttribute('aria-pressed', String(expanded));
    magnify.textContent = expanded ? 'Revenir à la vue complète' : 'Agrandir la signature';
    if (!expanded) frame.scrollLeft = 0;
  }
  magnify.addEventListener('click', () => {
    frame.classList.toggle('expanded');
    fit();
  });
  function update() {
    signature.querySelector('.name').textContent = [clean(first.value), clean(last.value)].filter(Boolean).join(' ') || 'Prénom Nom';
    signature.querySelector('.job').textContent = clean(job.value) || 'Votre poste';
    const telephone = signature.querySelector('a[href^="tel:"]');
    telephone.textContent = phone.value ? '+212 ' + phone.value : '+212 6XX XXX XXX';
    telephone.href = phone.value ? 'tel:+212' + phone.value.replace(/\D/g, '') : 'tel:';
    const chosen = addresses[address.value] || defaultAddress;
    const addressCell = signature.querySelector('.address');
    let target = addressCell;
    addressCell.replaceChildren();
    if (chosen.url) {
      target = document.createElement('a');
      target.href = chosen.url;
      target.style.cssText = 'color:#000; text-decoration:none;';
      addressCell.append(target);
    }
    chosen.label.split(' ; ').forEach((part, index) => {
      if (index) target.append(document.createElement('br'));
      target.append(part);
    });
    phone.setCustomValidity('');
    status.textContent = '';
    fit();
  }
  function valid() {
    for (const input of [first, last, job]) input.setCustomValidity(clean(input.value) ? '' : 'Veuillez compléter ce champ.');
    for (const field of [first, last]) {
      if (!/^\p{L}[\p{L}\p{M}]*(?:[ ’'\p{Pd}]\p{L}[\p{L}\p{M}]*)*$/u.test(clean(field.value)))
        field.setCustomValidity('Utilisez uniquement des lettres, espaces, traits d’union ou apostrophes.');
    }
    const digits = phone.value.replace(/\D/g, '');
    phone.setCustomValidity(/^[5-7]\d{8}$/.test(digits) && /^[\d\s]+$/.test(phone.value) ? '' : 'Saisissez 9 chiffres commençant par 5, 6 ou 7 après +212.');
    address.setCustomValidity(address.value ? '' : 'Choisissez votre adresse dans la liste.');
    return form.reportValidity();
  }
  function notice(message, error = false) {
    status.textContent = message;
    status.classList.toggle('error', error);
  }
  function exportSignature() {
    const clone = signature.cloneNode(true);
    // Put typography on each text run, not only on parent tables.
    // Rich-text editors may remove table-level font declarations on paste.
    const sourceElements = [signature, ...signature.querySelectorAll('*')];
    const clonedElements = [clone, ...clone.querySelectorAll('*')];
    sourceElements.forEach((source, index) => {
      const target = clonedElements[index];
      const textNodes = [...target.childNodes].filter(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      if (!textNodes.length) return;
      const style = getComputedStyle(source);
      for (const node of textNodes) {
        const span = document.createElement('span');
        for (const prop of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'color']) span.style[prop] = style[prop];
        if (source.classList.contains('slogan')) {
          span.style.whiteSpace = 'nowrap';
          span.style.webkitTextSizeAdjust = '100%';
        }
        span.textContent = node.textContent.trim();
        node.replaceWith(span);
      }
    });
    clone.removeAttribute('class');
    clone.style.removeProperty('--signature-scale');
    clone.style.removeProperty('zoom');
    clone.style.margin = '0';
    clone.removeAttribute('align');
    for (const cell of clone.querySelectorAll('.name, .job')) {
      cell.style.overflowWrap = 'anywhere';
    }
    // Use explicit email dimensions; CSS zoom is only for the browser preview.
    for (const el of [clone, ...clone.querySelectorAll('*')]) {
      if (el.hasAttribute('style')) el.setAttribute('style', el.getAttribute('style').replace(/(\d+(?:\.\d+)?)px/g, (_, n) => `${+(Number(n) * signatureScale).toFixed(2)}px`));
      for (const attr of ['width', 'height']) if (/^\d+$/.test(el.getAttribute(attr) || '')) el.setAttribute(attr, Math.round(Number(el.getAttribute(attr)) * signatureScale));
    }
    for (const img of clone.querySelectorAll('img')) img.src = new URL(img.getAttribute('src'), document.baseURI).href;
    return clone;
  }
  function hosted() {
    if (location.protocol === 'file:') {
      notice('Ouvrez le formulaire depuis son adresse Netlify pour copier une signature avec des images accessibles dans votre messagerie.', true);
      return false;
    }
    return true;
  }
  function legacyCopy(node) {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-10000px;top:0;background:white;';
    box.append(node); document.body.append(box);
    const selection = window.getSelection(); const range = document.createRange();
    range.selectNodeContents(box); selection.removeAllRanges(); selection.addRange(range);
    let copied = false;
    const listener = event => {
      if (!event.clipboardData) return;
      event.clipboardData.setData('text/html', node.outerHTML);
      event.clipboardData.setData('text/plain', node.innerText);
      event.preventDefault(); copied = true;
    };
    document.addEventListener('copy', listener);
    try { document.execCommand('copy'); } finally {
      document.removeEventListener('copy', listener); selection.removeAllRanges(); box.remove();
    }
    return copied;
  }
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    if (!event.isComposing && (event.target === first || event.target === last || event.target === job)) formatField(event.target);
    if (event.target === phone) formatPhone();
    update();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    formatField(first); formatField(last); formatField(job); update();
    if (!valid() || !hosted()) return;
    const node = exportSignature(); const button = document.querySelector('#copy');
    button.disabled = true;
    try {
      if (!navigator.clipboard?.write || !window.ClipboardItem) throw new Error('fallback');
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([node.outerHTML], {type:'text/html'}),
        'text/plain': new Blob([signature.innerText], {type:'text/plain'})
      })]);
      notice('Signature copiée avec le logo et les icônes. Collez-la dans les paramètres de votre messagerie.');
    } catch {
      if (legacyCopy(node)) notice('Signature copiée avec le logo et les icônes. Vous pouvez la coller dans votre messagerie.');
      else notice('La copie est bloquée par ce navigateur. Autorisez l’accès au presse-papiers ou essayez depuis Chrome ou Edge sur le site HTTPS.', true);
    } finally { button.disabled = false; }
  });
  new ResizeObserver(fit).observe(stage);
  function clearForm() {
    form.reset();
    address.selectedIndex = 0;
    address.setCustomValidity('');
    for (const field of [first, last, job, phone]) {
      field.value = '';
      field.setCustomValidity('');
    }
    update();
  }
  document.querySelector('#clear').addEventListener('click', clearForm);
  window.addEventListener('pageshow', clearForm);
  window.addEventListener('load', fit);
  document.fonts.ready.then(fit);
  clearForm();
  loadAddresses();
})();
