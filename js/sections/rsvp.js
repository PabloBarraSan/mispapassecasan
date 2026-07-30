import { styles } from '../styles.js';
import { apply } from './hero.js';

function field(labelText, inputEl) {
  const wrap = document.createElement('div');
  const label = document.createElement('label');
  apply(label, styles.label);
  if (inputEl.id) label.htmlFor = inputEl.id;
  label.textContent = labelText;
  wrap.append(label, inputEl);
  return wrap;
}

export function createRsvp(config) {
  const outer = document.createElement('section');
  outer.id = 'rsvp';
  Object.assign(outer.style, { background: '#f6f3ec', padding: '5rem 0' });

  const section = document.createElement('div');
  apply(section, styles.section);
  section.style.paddingTop = '0';
  section.style.paddingBottom = '0';
  section.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = 'RSVP';

  const title = document.createElement('h2');
  apply(title, styles.sectionTitle);
  title.textContent = config.rsvp.title;

  const sub = document.createElement('p');
  apply(sub, styles.lead);
  sub.textContent = config.rsvp.subtitle;

  const deadline = document.createElement('p');
  Object.assign(deadline.style, {
    fontSize: '0.9rem',
    color: '#5f7a68',
    marginBottom: '1.75rem',
  });
  deadline.textContent = config.rsvp.deadlineNote;

  const form = document.createElement('form');
  apply(form, styles.form);
  form.noValidate = true;

  // Honeypot
  const hp = document.createElement('input');
  hp.type = 'text';
  hp.name = 'website';
  hp.tabIndex = -1;
  hp.autocomplete = 'off';
  hp.setAttribute('aria-hidden', 'true');
  apply(hp, styles.honeypot);

  const name = document.createElement('input');
  apply(name, styles.input);
  name.id = 'rsvp-name';
  name.name = 'name';
  name.required = true;
  name.autocomplete = 'name';

  const email = document.createElement('input');
  apply(email, styles.input);
  email.id = 'rsvp-email';
  email.name = 'email';
  email.type = 'email';
  email.required = true;
  email.autocomplete = 'email';

  const attendWrap = document.createElement('div');
  const attendLabel = document.createElement('p');
  apply(attendLabel, styles.label);
  attendLabel.textContent = '¿Asistirás?';
  const radioRow = document.createElement('div');
  apply(radioRow, styles.radioRow);

  const yesId = 'rsvp-yes';
  const noId = 'rsvp-no';
  [['yes', yesId, 'Sí, ahí estaré'], ['no', noId, 'No podré ir']].forEach(
    ([val, id, text], idx) => {
      const lab = document.createElement('label');
      apply(lab, styles.radioLabel);
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'attending';
      radio.value = val;
      radio.id = id;
      radio.required = true;
      if (idx === 0) radio.checked = true;
      lab.append(radio, document.createTextNode(text));
      radioRow.appendChild(lab);
    }
  );
  attendWrap.append(attendLabel, radioRow);

  const guests = document.createElement('input');
  apply(guests, styles.input);
  guests.id = 'rsvp-guests';
  guests.name = 'guests';
  guests.type = 'number';
  guests.min = '1';
  guests.max = '10';
  guests.value = '1';

  const allergies = document.createElement('input');
  apply(allergies, styles.input);
  allergies.id = 'rsvp-allergies';
  allergies.name = 'allergies';
  allergies.placeholder = 'Ninguna';

  const song = document.createElement('input');
  apply(song, styles.input);
  song.id = 'rsvp-song';
  song.name = 'song';
  song.placeholder = 'Artista — canción';

  const message = document.createElement('textarea');
  apply(message, styles.textarea);
  message.id = 'rsvp-message';
  message.name = 'message';
  message.placeholder = 'Un mensaje para Fran, Bea y Luca…';

  const submit = document.createElement('button');
  apply(submit, styles.btnPrimary);
  submit.type = 'submit';
  submit.textContent = 'Enviar confirmación';

  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.hidden = true;

  form.append(
    hp,
    field('Nombre', name),
    field('Email', email),
    attendWrap,
    field('Nº de personas (incluyéndote)', guests),
    field('Alergias o menú especial', allergies),
    field('Canción que no puede faltar', song),
    field('Mensaje (opcional)', message),
    submit,
    status
  );

  // Focus styles
  [name, email, guests, allergies, song, message].forEach((el) => {
    el.addEventListener('focus', () => {
      el.style.borderColor = '#3e5a4a';
      el.style.boxShadow = '0 0 0 3px rgba(62,90,74,0.15)';
    });
    el.addEventListener('blur', () => {
      el.style.borderColor = 'rgba(20, 34, 28, 0.12)';
      el.style.boxShadow = 'none';
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.hidden = true;
    submit.disabled = true;
    submit.textContent = 'Enviando…';

    const payload = {
      name: name.value.trim(),
      email: email.value.trim(),
      attending: form.attending.value === 'yes',
      guests: Number(guests.value) || 1,
      allergies: allergies.value.trim(),
      song: song.value.trim(),
      message: message.value.trim(),
      website: hp.value, // honeypot
    };

    try {
      const res = await fetch('/api/rsvp.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'No se pudo enviar. Inténtalo de nuevo.');
      }
      apply(status, { ...styles.formMsg, ...styles.formOk });
      status.hidden = false;
      status.textContent =
        payload.attending
          ? '¡Gracias! Hemos recibido tu confirmación. Os esperamos.'
          : 'Gracias por avisarnos. Os echaremos de menos.';
      form.reset();
      form.querySelector('#rsvp-yes').checked = true;
      guests.value = '1';
    } catch (err) {
      apply(status, { ...styles.formMsg, ...styles.formErr });
      status.hidden = false;
      status.textContent = err.message || 'Error al enviar.';
    } finally {
      submit.disabled = false;
      submit.textContent = 'Enviar confirmación';
    }
  });

  section.append(label, title, sub, deadline, form);
  outer.appendChild(section);
  return outer;
}
