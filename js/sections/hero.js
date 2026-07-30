import { styles, tokens } from '../styles.js';

function apply(el, styleObj) {
  Object.assign(el.style, styleObj);
  return el;
}

export function createHero(config) {
  const section = document.createElement('header');
  section.id = 'inicio';
  apply(section, styles.hero);

  const bg = document.createElement('div');
  bg.setAttribute('aria-hidden', 'true');
  apply(bg, styles.heroBg);
  if (config.heroImage) {
    bg.style.backgroundImage = `
      linear-gradient(165deg, rgba(20,34,28,0.2) 0%, rgba(30,58,47,0.72) 55%, rgba(20,34,28,0.92) 100%),
      url("${config.heroImage}")
    `;
    bg.style.backgroundSize = 'cover';
    bg.style.backgroundPosition = 'center';
  }

  const grain = document.createElement('div');
  grain.setAttribute('aria-hidden', 'true');
  apply(grain, styles.heroGrain);

  const content = document.createElement('div');
  apply(content, styles.heroContent);
  content.className = 'hero-enter';

  const tag = document.createElement('p');
  apply(tag, styles.heroTag);
  tag.textContent = config.tagline;

  const title = document.createElement('h1');
  apply(title, styles.heroTitle);
  title.textContent = config.couple.displayName;

  const sub = document.createElement('p');
  apply(sub, styles.heroSub);
  sub.textContent = config.heroLine;

  const date = document.createElement('p');
  apply(date, styles.heroDate);
  date.textContent = config.weddingDateLabel;

  const ctas = document.createElement('div');
  apply(ctas, styles.ctaRow);

  const rsvp = document.createElement('a');
  apply(rsvp, styles.btnPrimary);
  rsvp.href = '#rsvp';
  rsvp.textContent = 'Confirmar asistencia';
  rsvp.addEventListener('mouseenter', () => {
    rsvp.style.transform = 'translateY(-2px)';
    rsvp.style.background = '#b04e3e';
  });
  rsvp.addEventListener('mouseleave', () => {
    rsvp.style.transform = 'none';
    rsvp.style.background = tokens.coral;
  });

  const info = document.createElement('a');
  apply(info, styles.btnGhost);
  info.href = '#cuando';
  info.textContent = 'Cuándo y dónde';
  info.addEventListener('mouseenter', () => {
    info.style.background = 'rgba(255,255,255,0.1)';
  });
  info.addEventListener('mouseleave', () => {
    info.style.background = 'transparent';
  });

  ctas.append(rsvp, info);
  content.append(tag, title, sub, date, ctas);
  section.append(bg, grain, content);
  return section;
}

export function createNav(config) {
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Principal');
  apply(nav, styles.nav);

  const brand = document.createElement('a');
  brand.href = '#inicio';
  apply(brand, styles.navBrand);
  brand.textContent = config.couple.displayName;

  const list = document.createElement('ul');
  apply(list, styles.navLinks);
  list.className = 'nav-links';

  const items = [
    { href: '#cuando', label: 'Info' },
    { href: '#rsvp', label: 'RSVP' },
    { href: '#galeria', label: 'Fotos' },
    { href: '#fotos-invitados', label: 'Subir' },
    { href: '#faq', label: 'FAQ' },
  ];

  items.forEach(({ href, label }) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    apply(a, styles.navLink);
    a.dataset.navLink = '1';
    li.appendChild(a);
    list.appendChild(li);
  });

  nav.append(brand, list);

  const onScroll = () => {
    const scrolled = window.scrollY > 48;
    apply(nav, { ...styles.nav, ...(scrolled ? styles.navScrolled : {}) });
    apply(brand, { ...styles.navBrand, ...(scrolled ? styles.navBrandScrolled : {}) });
    nav.querySelectorAll('[data-nav-link]').forEach((a) => {
      apply(a, { ...styles.navLink, ...(scrolled ? styles.navLinkScrolled : {}) });
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  return nav;
}

export { apply, tokens };
