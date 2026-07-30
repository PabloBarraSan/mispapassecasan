import { styles } from '../styles.js';
import { apply } from './hero.js';

export function createStory(config) {
  const section = document.createElement('section');
  section.id = 'historia';
  apply(section, styles.section);
  section.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = `Fran · Bea · ${config.couple.child}`;

  const title = document.createElement('h2');
  apply(title, styles.sectionTitle);
  title.textContent = config.story.title;

  section.append(label, title);

  config.story.paragraphs.forEach((text) => {
    const p = document.createElement('p');
    apply(p, styles.lead);
    p.textContent = text;
    section.appendChild(p);
  });

  return section;
}

export function createVenue(config) {
  const outer = document.createElement('section');
  outer.id = 'cuando';
  Object.assign(outer.style, {
    background: '#ebe4d6',
    padding: '5rem 0',
  });

  const section = document.createElement('div');
  apply(section, styles.section);
  section.style.paddingTop = '0';
  section.style.paddingBottom = '0';
  section.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = 'El día';

  const title = document.createElement('h2');
  apply(title, styles.sectionTitle);
  title.textContent = 'Cuándo y dónde';

  const grid = document.createElement('div');
  apply(grid, styles.venueGrid);
  grid.className = 'venue-grid';

  [config.venue.ceremony, config.venue.celebration].forEach((v) => {
    const block = document.createElement('article');
    apply(block, styles.venueBlock);

    const h = document.createElement('h3');
    Object.assign(h.style, {
      fontSize: '0.75rem',
      letterSpacing: '0.18em',
      textTransform: 'uppercase',
      color: '#5f7a68',
      margin: '0 0 0.5rem',
      fontWeight: '600',
    });
    h.textContent = v.title;

    const time = document.createElement('p');
    apply(time, styles.venueTime);
    time.textContent = v.time;

    const place = document.createElement('p');
    apply(place, styles.venuePlace);
    place.textContent = v.place;

    const addr = document.createElement('p');
    apply(addr, styles.venueAddress);
    addr.textContent = v.address;

    const link = document.createElement('a');
    apply(link, styles.mapLink);
    link.href = v.mapUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Ver en el mapa';

    block.append(h, time, place, addr, link);
    grid.appendChild(block);
  });

  const dress = document.createElement('p');
  apply(dress, styles.dressCode);
  dress.textContent = `Vestimenta: ${config.dressCode}`;

  section.append(label, title, grid, dress);
  outer.appendChild(section);
  return outer;
}

export function createGifts(config) {
  const section = document.createElement('section');
  section.id = 'regalos';
  apply(section, styles.section);
  section.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = 'Detalle';

  const title = document.createElement('h2');
  apply(title, styles.sectionTitle);
  title.textContent = config.gifts.title;

  const msg = document.createElement('p');
  apply(msg, styles.lead);
  msg.textContent = config.gifts.message;

  const iban = document.createElement('div');
  apply(iban, styles.ibanBox);
  iban.innerHTML = `<strong style="font-family:${styles.root.fontFamily};font-size:0.75rem;letter-spacing:0.12em;text-transform:uppercase;display:block;margin-bottom:0.5rem;color:#5f7a68">IBAN · ${config.gifts.ibanHolder}</strong>${config.gifts.iban}`;

  section.append(label, title, msg, iban);

  if (config.gifts.linkUrl) {
    const a = document.createElement('a');
    apply(a, { ...styles.btnPrimary, marginTop: '1.25rem', alignSelf: 'start' });
    a.style.display = 'inline-flex';
    a.href = config.gifts.linkUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = config.gifts.linkLabel || 'Lista de regalos';
    section.appendChild(a);
  }

  return section;
}

export function createFaq(config) {
  const outer = document.createElement('section');
  outer.id = 'faq';
  Object.assign(outer.style, { background: '#ebe4d6', padding: '5rem 0' });

  const section = document.createElement('div');
  apply(section, styles.section);
  section.style.paddingTop = '0';
  section.style.paddingBottom = '0';
  section.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = 'Dudas';

  const title = document.createElement('h2');
  apply(title, styles.sectionTitle);
  title.textContent = 'Preguntas frecuentes';

  const list = document.createElement('ul');
  apply(list, styles.faqList);

  config.faq.forEach((item) => {
    const li = document.createElement('li');
    apply(li, styles.faqItem);
    const q = document.createElement('p');
    apply(q, styles.faqQ);
    q.textContent = item.q;
    const a = document.createElement('p');
    apply(a, styles.faqA);
    a.textContent = item.a;
    li.append(q, a);
    list.appendChild(li);
  });

  section.append(label, title, list);
  outer.appendChild(section);
  return outer;
}

export function createFooter(config) {
  const footer = document.createElement('footer');
  apply(footer, styles.footer);

  const brand = document.createElement('p');
  apply(brand, styles.footerBrand);
  brand.textContent = config.couple.displayName;

  const note = document.createElement('p');
  apply(note, styles.footerNote);
  note.textContent = config.contact.note || `${config.tagline} · Con ${config.couple.child}`;

  const domain = document.createElement('p');
  apply(domain, { ...styles.footerNote, marginTop: '1rem', opacity: '0.55', fontSize: '0.8rem' });
  domain.textContent = 'mispapassecasan.es';

  footer.append(brand, note, domain);
  return footer;
}
