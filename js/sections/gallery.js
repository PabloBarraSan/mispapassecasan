import { styles } from '../styles.js';
import { apply } from './hero.js';

export function createGallery(config) {
  const outer = document.createElement('section');
  outer.id = 'galeria';
  Object.assign(outer.style, { padding: '5rem 0 3rem' });

  const head = document.createElement('div');
  apply(head, styles.section);
  head.style.paddingBottom = '2rem';
  head.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = 'Recuerdos';

  const title = document.createElement('h2');
  apply(title, styles.sectionTitle);
  title.textContent = config.gallery.title;

  head.append(label, title);

  const grid = document.createElement('div');
  apply(grid, styles.galleryGrid);
  grid.className = 'gallery-grid reveal';

  const accents = ['#5f7a68', '#3e5a4a', '#1e3a2f', '#6b8f7a'];

  config.gallery.images.forEach((img, i) => {
    const figure = document.createElement('figure');
    apply(figure, styles.galleryItem);
    figure.style.margin = '0';

    if (img.src) {
      const el = document.createElement('img');
      el.src = img.src;
      el.alt = img.alt || '';
      el.loading = 'lazy';
      apply(el, styles.galleryImg);
      figure.appendChild(el);
      figure.addEventListener('mouseenter', () => {
        el.style.transform = 'scale(1.04)';
      });
      figure.addEventListener('mouseleave', () => {
        el.style.transform = 'scale(1)';
      });
    } else {
      const ph = document.createElement('div');
      apply(ph, styles.galleryPlaceholder);
      ph.style.background = `linear-gradient(160deg, ${accents[i % accents.length]} 0%, #14221c 100%)`;
      ph.textContent = img.caption || img.alt || '';
      figure.appendChild(ph);
    }

    grid.appendChild(figure);
  });

  outer.append(head, grid);
  return outer;
}
