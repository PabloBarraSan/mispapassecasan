import { styles } from '../styles.js';
import { apply } from './hero.js';

function pad(n) {
  return String(n).padStart(2, '0');
}

export function createCountdown(config) {
  const wrap = document.createElement('section');
  wrap.id = 'countdown';
  wrap.setAttribute('aria-label', 'Cuenta atrás');
  Object.assign(wrap.style, {
    padding: '3.5rem 1.5rem',
    background: styles.sectionAlt?.background || '#ebe4d6',
  });
  wrap.style.background = '#ebe4d6';

  const inner = document.createElement('div');
  Object.assign(inner.style, {
    maxWidth: '1100px',
    margin: '0 auto',
    textAlign: 'center',
  });
  inner.className = 'reveal';

  const label = document.createElement('p');
  apply(label, styles.sectionLabel);
  label.textContent = 'Faltan';

  const grid = document.createElement('div');
  apply(grid, styles.countdownWrap);
  grid.className = 'countdown-grid';

  const units = [
    { key: 'days', label: 'Días' },
    { key: 'hours', label: 'Horas' },
    { key: 'mins', label: 'Min' },
    { key: 'secs', label: 'Seg' },
  ];

  const nodes = {};
  units.forEach((u) => {
    const cell = document.createElement('div');
    apply(cell, styles.countdownCell);
    const num = document.createElement('span');
    apply(num, styles.countdownNum);
    num.textContent = '00';
    num.dataset.unit = u.key;
    const lab = document.createElement('span');
    apply(lab, styles.countdownLabel);
    lab.textContent = u.label;
    cell.append(num, lab);
    grid.appendChild(cell);
    nodes[u.key] = num;
  });

  const done = document.createElement('p');
  apply(done, styles.lead);
  done.style.margin = '1.5rem auto 0';
  done.style.display = 'none';
  done.textContent = '¡Hoy es el gran día!';

  const target = new Date(config.weddingDate).getTime();

  const tick = () => {
    const diff = target - Date.now();
    if (diff <= 0) {
      grid.style.display = 'none';
      done.style.display = 'block';
      return;
    }
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    nodes.days.textContent = pad(days);
    nodes.hours.textContent = pad(hours);
    nodes.mins.textContent = pad(mins);
    nodes.secs.textContent = pad(secs);
  };

  tick();
  setInterval(tick, 1000);

  inner.append(label, grid, done);
  wrap.appendChild(inner);
  return wrap;
}
