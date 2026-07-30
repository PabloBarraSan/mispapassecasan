import { config } from './config.js';
import { styles } from './styles.js';
import { createHero, createNav, apply } from './sections/hero.js';
import { createCountdown } from './sections/countdown.js';
import {
  createStory,
  createVenue,
  createGifts,
  createFaq,
  createFooter,
} from './sections/info.js';
import { createGallery } from './sections/gallery.js';
import { createRsvp } from './sections/rsvp.js';
import { createGuestPhotos } from './sections/guest-photos.js';

function setupReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => {
      apply(el, { ...styles.reveal, ...styles.revealIn });
    });
    return;
  }
  els.forEach((el) => apply(el, styles.reveal));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          apply(entry.target, { ...styles.reveal, ...styles.revealIn });
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );
  els.forEach((el) => io.observe(el));
}

function boot() {
  document.title = config.meta.title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = config.meta.description;

  apply(document.body, styles.root);

  const app = document.getElementById('app');
  if (!app) return;

  const skip = document.createElement('a');
  skip.href = '#cuando';
  skip.textContent = 'Saltar al contenido';
  apply(skip, styles.skipLink);
  skip.addEventListener('focus', () => {
    skip.style.left = '1rem';
    skip.style.top = '1rem';
  });
  skip.addEventListener('blur', () => {
    skip.style.left = '-9999px';
  });

  app.append(
    skip,
    createNav(config),
    createHero(config),
    createCountdown(config),
    createStory(config),
    createVenue(config),
    createRsvp(config),
    createGifts(config),
    createGallery(config),
    createGuestPhotos(config),
    createFaq(config),
    createFooter(config)
  );

  requestAnimationFrame(() => setupReveal());
}

boot();
