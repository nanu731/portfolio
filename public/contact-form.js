/* Browser-only form behavior. Delivery credentials and recipient stay on the server. */
(() => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const button = form.querySelector('button[type=submit]');
  const label = form.querySelector('[data-contact-submit-label]');
  const status = form.querySelector('#contact-status');
  const fields = ['name', 'email', 'message'].map(name => form.elements.namedItem(name));
  for (const f of fields) {
    const note = document.createElement('span');
    note.id = f.id + '-error';
    note.className = 'j-error';
    note.setAttribute('role', 'status');
    f.after(note);
    f.setAttribute('aria-describedby', ((f.getAttribute('aria-describedby') || '') + ' ' + note.id).trim());
    function check() {
      const message = !f.value.trim()
        ? 'Enter your ' + f.name + '.'
        : f.validity.typeMismatch
          ? 'Use an email address like name@example.com.'
          : '';
      f.setCustomValidity(message);
      note.textContent = message;
      f.setAttribute('aria-invalid', String(!!message));
    }
    f.addEventListener('blur', check);
    f.addEventListener('invalid', check);
    f.addEventListener('input', () => {
      if (f.getAttribute('aria-invalid') === 'true') check();
    });
  }
  let available = false, busy = false, preview = false;
  const select = form.querySelector('.nx-select');
  if (select) {
    const msg = form.elements.namedItem('message');
    const note = form.querySelector('#message-guide');
    select.hidden = false;
    select.onchange = () => {
      if (!select.value) return;
      const title = select.value;
      select.selectedIndex = 0;
      if (msg.value.split('\n').includes(title)) {
        note.textContent = 'Already included.';
        return;
      }
      if (msg.value.length + title.length + 1 > msg.maxLength) {
        note.textContent = 'Shorten the message to fit the title.';
        return;
      }
      msg.setRangeText(title + '\n', 0, 0, 'end');
      msg.dispatchEvent(new Event('input', { bubbles: true }));
      note.textContent = 'Title added. Edit it in the message.';
      msg.focus();
    };
    msg.addEventListener('input', () => note.textContent = '');
    form.addEventListener('reset', () => note.textContent = '');
  }
  const notify = (message, error = false) => {
    status.setAttribute('role', error ? 'alert' : 'status');
    status.textContent = message;
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!available || busy || !form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    busy = true; button.disabled = true; form.setAttribute('aria-busy', 'true');
    fields.forEach(field => { field.readOnly = true; });
    label.textContent = 'Sending…';
    notify(preview ? 'Testing the form locally. No email will be sent.' : 'Sending your message…');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(values), signal: AbortSignal.timeout(12000),
      });
      // Vercel can reject requests before the API runs, using its own JSON or HTML.
      if (response.status === 429) {
        const seconds = Number(response.headers.get('Retry-After'));
        throw Error(Number.isFinite(seconds) && seconds > 0
          ? `Too many attempts. Please wait ${Math.ceil(seconds)} seconds before trying again. Your message is still here.`
          : 'Too many attempts. Please try again shortly. Your message is still here.');
      }
      const result = await response.json();
      if (response.status !== 201 || result.accepted !== true) throw Error(typeof result.message === 'string' ? result.message : 'We could not confirm delivery. Your message is still here. Sending it again may create a duplicate.');
      form.reset();
      notify(result.preview === true ? 'Preview complete. No email was sent.' : 'Your message has been accepted for delivery.');
      status.focus();
    } catch (error) {
      notify(error.name === 'Error' ? error.message : 'We could not confirm delivery. Your message is still here. Sending it again may create a duplicate.', true);
      status.focus();
    } finally {
      busy = false; button.disabled = !available; label.textContent = 'Send message';
      fields.forEach(field => { field.readOnly = false; }); form.removeAttribute('aria-busy');
    }
  });
  fetch('/api/contact', { headers: { Accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(8000) })
    .then(response => { if (!response.ok) throw Error(); return response.json(); })
    .then(result => {
      available = result.available === true;
      preview = result.preview === true; button.disabled = !available;
      notify(!available ? 'Message delivery is unavailable. Please try again later.' : preview ? 'Local preview: messages are not emailed.' : '');
    })
    .catch(() => notify('Message delivery is unavailable. Please try again later.', true));
})();
