import { styles, tokens } from '../styles.js';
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

export function createGuestPhotos(config) {
  const outer = document.createElement('section');
  outer.id = 'fotos-invitados';
  Object.assign(outer.style, { background: '#ebe4d6', padding: '5rem 0' });

  const section = document.createElement('div');
  apply(section, styles.section);
  section.style.paddingTop = '0';
  section.style.paddingBottom = '0';
  section.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = 'Participa';

  const title = document.createElement('h2');
  apply(title, styles.sectionTitle);
  title.textContent = config.guestPhotos?.title || 'Comparte tus fotos';

  const sub = document.createElement('p');
  apply(sub, styles.lead);
  sub.textContent =
    config.guestPhotos?.subtitle ||
    'Sube un recuerdo del día. Fran y Bea las revisan antes de publicarlas.';

  const form = document.createElement('form');
  apply(form, styles.form);
  form.enctype = 'multipart/form-data';

  const hp = document.createElement('input');
  hp.type = 'text';
  hp.name = 'website';
  hp.tabIndex = -1;
  hp.autocomplete = 'off';
  apply(hp, styles.honeypot);

  const name = document.createElement('input');
  apply(name, styles.input);
  name.id = 'photo-name';
  name.name = 'guest_name';
  name.required = true;
  name.maxLength = 80;

  const caption = document.createElement('input');
  apply(caption, styles.input);
  caption.id = 'photo-caption';
  caption.name = 'caption';
  caption.maxLength = 200;
  caption.placeholder = 'Opcional';

  const file = document.createElement('input');
  apply(file, styles.input);
  file.id = 'photo-file';
  file.name = 'photo';
  file.type = 'file';
  file.accept = 'image/jpeg,image/png,image/webp';
  file.required = true;

  const hint = document.createElement('p');
  Object.assign(hint.style, {
    margin: '0 0 0.5rem',
    fontSize: '0.85rem',
    color: tokens.inkSoft,
  });
  hint.textContent = 'JPG, PNG o WebP · máximo 5 MB';

  const submit = document.createElement('button');
  apply(submit, styles.btnPrimary);
  submit.type = 'submit';
  submit.textContent = 'Subir foto';
  submit.style.alignSelf = 'start';

  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.hidden = true;

  form.append(
    hp,
    field('Tu nombre', name),
    field('Pie de foto', caption),
    field('Foto', file),
    hint,
    submit,
    status
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.hidden = true;
    submit.disabled = true;
    submit.textContent = 'Subiendo…';

    const fd = new FormData();
    fd.append('guest_name', name.value.trim());
    fd.append('caption', caption.value.trim());
    fd.append('website', hp.value);
    if (file.files?.[0]) fd.append('photo', file.files[0]);

    try {
      const res = await fetch('/api/upload.php', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'No se pudo subir.');
      }
      apply(status, { ...styles.formMsg, ...styles.formOk });
      status.hidden = false;
      status.textContent =
        data.message || '¡Gracias! La publicaremos cuando la revisemos.';
      form.reset();
    } catch (err) {
      apply(status, { ...styles.formMsg, ...styles.formErr });
      status.hidden = false;
      status.textContent = err.message || 'Error al subir.';
    } finally {
      submit.disabled = false;
      submit.textContent = 'Subir foto';
    }
  });

  const galleryTitle = document.createElement('h3');
  Object.assign(galleryTitle.style, {
    fontFamily: tokens.fontDisplay,
    fontSize: '1.5rem',
    color: tokens.moss,
    margin: '2.5rem 0 1rem',
    fontWeight: '400',
  });
  galleryTitle.textContent = 'Fotos de los invitados';

  const grid = document.createElement('div');
  apply(grid, styles.galleryGrid);
  grid.className = 'gallery-grid';
  grid.style.padding = '0';
  grid.style.maxWidth = 'none';

  const empty = document.createElement('p');
  apply(empty, styles.lead);
  empty.textContent = 'Todavía no hay fotos publicadas. ¡Sé el primero!';

  section.append(label, title, sub, form, galleryTitle, empty, grid);
  outer.appendChild(section);

  loadApproved(grid, empty);
  return outer;
}

async function loadApproved(grid, empty) {
  try {
    const res = await fetch('/api/photos.php');
    const data = await res.json();
    const photos = data.photos || [];
    if (!photos.length) return;
    empty.hidden = true;
    photos.forEach((p) => {
      const fig = document.createElement('figure');
      apply(fig, styles.galleryItem);
      fig.style.margin = '0';
      const img = document.createElement('img');
      img.src = p.url;
      img.alt = p.caption || p.guest_name || 'Foto de invitado';
      img.loading = 'lazy';
      apply(img, styles.galleryImg);
      const cap = document.createElement('figcaption');
      Object.assign(cap.style, {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: '0.75rem',
        background: 'linear-gradient(transparent, rgba(20,34,28,0.75))',
        color: '#fff',
        fontSize: '0.85rem',
      });
      cap.textContent = [p.guest_name, p.caption].filter(Boolean).join(' · ');
      fig.style.position = 'relative';
      fig.append(img, cap);
      grid.appendChild(fig);
    });
  } catch (_) {
    // silencioso
  }
}
