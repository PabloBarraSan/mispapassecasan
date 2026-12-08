/*
 * Web de boda de Fran & Bea: un único renderizador para la web pública (index.html)
 * y para la vista previa de la propuesta (propuesta/version.html, window.BODA_MODE = 'preview').
 * Necesita /assets/shared.js (window.Boda: paletas, tipografías, utilidades).
 */
(function () {
  'use strict';
  var B = window.Boda, el = B.el;
  var PREVIEW = window.BODA_MODE === 'preview';
  var ROLES = ['portada', 'galeria', 'mapa', 'dibujo'];
  var FIELDS = ['date', 'time', 'ceremony', 'party', 'partyTime', 'deadline', 'iban', 'dress', 'parking', 'story', 'gift'];
  var STYLE_LABEL = { foto: 'Foto', papel: 'Papel', luca: 'Luca' };
  var ATTEND_SPLIT = [['todo', '¡A todo!'], ['ceremonia', 'Solo ceremonia'], ['banquete', 'Solo banquete'], ['no', 'No podré ir']];
  var ATTEND_SIMPLE = [['todo', '¡Sí, allí estaré!'], ['no', 'No podré ir']];
  var BUS = [['ida_vuelta', 'Ida y vuelta'], ['ida', 'Solo ida'], ['vuelta', 'Solo vuelta'], ['no', 'No lo usaré']];
  var MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function $(id) { return document.getElementById(id); }
  function json(r) {
    return r.json().catch(function () { return { ok: false, error: 'Respuesta inesperada del servidor' }; }).then(function (d) {
      if (!r.ok || !d.ok) { var e = new Error(d.error || 'Error ' + r.status); e.fields = d.fields; e.status = r.status; throw e; }
      return d;
    });
  }

  /* ---------- Origen de datos: público o vista previa ---------- */
  function siteFromState(s, photos) {
    var fi = s.fields || {}, fields = {};
    FIELDS.forEach(function (k) { if (typeof fi[k] === 'string') fields[k] = fi[k]; });
    var r = s.rsvp || {};
    return {
      palette: s.palette || 'pinar', type: s.type || 'clasica', style: s.style || 'papel', fields: fields,
      program: (s.program || []).filter(function (p) { return p && ((p.time || '').trim() || (p.what || '').trim()); }),
      rsvp: { split: r.split !== false, bus: !!r.bus, busText: r.busText || '', song: r.song !== false },
      photos: photos.filter(function (p) { return ROLES.indexOf(p.role) >= 0; })
    };
  }
  var DEMO_INVITE = { invitation: { code: 'demo', label: 'Familia Ejemplo', max: 3, names: ['Ana Ejemplo', 'Juan Ejemplo'] }, response: null };
  var src = PREVIEW ? {
    load: function () { return B.api('status').then(function (d) { return siteFromState(d.state || {}, d.photos || []); }); },
    photoUrl: function (p) { return B.photoUrl(p); },
    invite: function (code) { return code === 'demo' ? Promise.resolve(DEMO_INVITE) : Promise.reject(new Error('No encontramos esta invitación.')); },
    submit: function (payload) { return B.api('rsvp_test', { json: payload }); }
  } : {
    load: function () { return fetch('/api/site.php', { cache: 'no-cache' }).then(json).then(function (d) { return d.site; }); },
    photoUrl: function (p) { return Promise.resolve('/api/site.php?photo=' + p.id); },
    invite: function (code) { return fetch('/api/invite.php?code=' + encodeURIComponent(code), { cache: 'no-store' }).then(json); },
    mine: function (token) { return fetch('/api/rsvp.php?edit=' + encodeURIComponent(token), { cache: 'no-store' }).then(json); },
    submit: function (payload) { return fetch('/api/rsvp.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then(json); }
  };
  function inviteCode() {
    if (PREVIEW) return B.hashParam('inv') ? 'demo' : '';
    var m = location.pathname.match(/^\/i\/([a-z0-9-]{3,40})\/?$/i);
    return (m ? m[1] : new URLSearchParams(location.search).get('i') || '').toLowerCase();
  }

  /* ---------- Estado ---------- */
  var site = null, invite = null, response = null;
  // Enlace general: el móvil guarda un token para poder ver y cambiar su respuesta sin duplicarla
  var TOKEN_KEY = 'boda-fran-bea-respuesta';
  function getToken() { try { return PREVIEW ? '' : localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (PREVIEW) return; if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {} }
  function canEdit() { return !!invite || !!getToken(); }
  function f(k) { return ((site.fields || {})[k] || '').trim(); }
  function byRole(role) { return site.photos.filter(function (p) { return p.role === role; }); }
  function setImg(node, prop, p) { if (!p) return; src.photoUrl(p).then(function (u) { node.style.setProperty(prop, 'url("' + u + '")'); }).catch(function () {}); }
  function longDate(v) { if (!v) return ''; var p = v.split('-'); return (+p[2]) + ' de ' + MONTHS[(+p[1]) - 1] + ' de ' + p[0]; }
  function shortDate(v) { return longDate(v).replace(/ de \d{4}$/, ''); }
  function programTime(re) { var r = site.program.filter(function (p) { return re.test(p.what || ''); })[0]; return r ? r.time : ''; }
  function ceremonyTime() { return f('time') || programTime(/ceremon/i); }
  function partyTime() { return f('partyTime') || programTime(/banquete|comida|cena|celebra|c[oó]ctel/i); }
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function weddingDay() { var d = f('date'); return d ? new Date(d + 'T' + (ceremonyTime() || '12:00') + ':00') : null; }
  function deadlinePassed() { var d = f('deadline'); return d ? new Date(d + 'T23:59:59') < new Date() : false; }

  /* ---------- Esqueleto ---------- */
  var SKELETON =
    '<div class="loading" id="loading">Fran &amp; Bea</div>' +
    '<nav class="nav" id="nav"><a class="brand" href="#inicio">F &amp; B</a>' +
    '<ul><li><a href="#cuando">Cuándo</a></li><li><a href="#programa">Programa</a></li><li><a href="#donde">Dónde</a></li><li><a href="#confirmar">Confirmar</a></li><li><a href="#fotos">Fotos</a></li></ul>' +
    '<a class="nav-cta" href="#confirmar">Confirmar</a></nav>' +
    '<header class="hero" id="inicio"></header>' +
    '<section class="count alt" id="cuando"><div class="inner"><p class="eyebrow">Cuenta atrás</p><div id="countdown"></div></div></section>' +
    '<section id="historia"><div class="inner story"><div class="story-pic reveal" id="story-pic" role="img" aria-label="Fran, Bea y Luca"></div>' +
    '<div class="reveal"><p class="eyebrow">Nuestra historia</p><h2>Mis papás se casan</h2><div id="story-text"></div><p class="signed">— Luca</p></div></div></section>' +
    '<section class="alt" id="programa"><div class="inner"><p class="eyebrow">El día</p><h2>Programa</h2><ol class="program reveal" id="program"></ol></div></section>' +
    '<section id="donde"><div class="inner"><p class="eyebrow">Dónde</p><h2>Cómo llegar</h2><div class="places reveal" id="places"></div>' +
    '<figure class="mapimg reveal" id="map" hidden><img alt="Mapa de cómo llegar"></figure><div class="infos reveal" id="infos"></div></div></section>' +
    '<section class="alt" id="confirmar"><div class="inner rsvp-wrap"><div><p class="eyebrow">RSVP</p><h2 id="rsvp-title">¿Nos acompañas?</h2>' +
    '<p class="lead" id="rsvp-lead"></p><p class="testnote" id="testnote" hidden>Vista previa: lo que enviéis aquí se guarda solo como prueba y lo veréis en la propuesta.</p></div>' +
    '<div id="rsvp-box"></div></div></section>' +
    '<section id="regalos"><div class="inner narrow reveal"><p class="eyebrow">Regalos</p><h2>Lo mejor es que vengáis</h2>' +
    '<p class="lead" id="gift-text">Lo más importante es que estéis con nosotros. Si además queréis hacernos un detalle, podéis contribuir a nuestra próxima aventura en familia.</p><div id="iban"></div></div></section>' +
    '<section class="alt" id="fotos"><div class="inner"><p class="eyebrow">Momentos</p><h2>Nosotros tres</h2><div class="gallery reveal" id="gallery"></div></div></section>' +
    '<section id="comparte" hidden><div class="inner narrow"><p class="eyebrow">Comparte</p><h2>Sube tus fotos de hoy</h2>' +
    '<p class="lead">Fran y Bea las revisan y salen aquí para que todos las veáis.</p><div id="up"></div><div class="guest-grid" id="guest-grid"></div></div></section>' +
    '<section class="alt" id="dudas"><div class="inner narrow faq reveal"><p class="eyebrow">Dudas</p><h2>Preguntas frecuentes</h2><div id="faq"></div></div></section>' +
    '<footer class="foot"><div class="inner"><p class="big">Fran <span class="amp">&amp;</span> Bea</p><p id="foot-date">y Luca</p></div></footer>' +
    '<dialog class="lightbox" id="lightbox"><button class="close" type="button" aria-label="Cerrar">×</button><img alt=""><p></p></dialog>';

  /* ---------- Portada ---------- */
  function renderHero(style) {
    var h = $('inicio'); h.textContent = '';
    var forLine = invite ? el('p', 'hero-for', (style === 'luca' ? '¡Hola, ' : 'Para ') + invite.label + (style === 'luca' ? '!' : '')) : null;
    var tag = el('p', 'hero-tag', 'Mis papás se casan');
    var title = el('h1'); title.append('Fran', Object.assign(el('span', 'amp'), { textContent: '&' }), 'Bea');
    var sub = el('p', 'hero-sub', invite ? 'Luca os invita a celebrar la boda de sus papás.' : 'Y Luca está emocionado de compartirlo con vosotros.');
    var d = el('p', 'hero-date', longDate(f('date')) || 'Fecha por anunciar');
    var cta = el('div', 'hero-cta');
    var a1 = el('a', 'btn', response ? 'Ver mi respuesta' : 'Confirmar asistencia'); a1.href = '#confirmar';
    var a2 = el('a', 'btn ghost', 'Cómo llegar'); a2.href = '#donde';
    cta.append(a1, a2);
    var parts = [forLine, tag, title].filter(Boolean);
    if (style === 'foto') {
      var bg = el('div', 'hero-bg'); bg.setAttribute('role', 'img'); bg.setAttribute('aria-label', 'Fran, Bea y Luca');
      var c = el('div', 'inner hero-content'); c.append.apply(c, parts.concat([sub, d, cta]));
      h.append(bg, c);
    } else if (style === 'papel') {
      var card = el('div', 'card'), arch = el('div', 'arch'); arch.setAttribute('role', 'img'); arch.setAttribute('aria-label', 'Fran, Bea y Luca');
      card.append.apply(card, [arch].concat(parts, [el('div', 'divider'), sub, d, cta]));
      h.append(card);
    } else {
      var inner = el('div', 'inner'), text = el('div'); text.style.position = 'relative';
      text.append.apply(text, parts.concat([sub, d, cta]));
      var pol = el('div', 'polaroid'); pol.append(el('div', 'tape'), el('div', 'pic'), el('span', null, 'Fran, Bea y yo'));
      inner.append(text, pol);
      h.insertAdjacentHTML('beforeend', '<svg class="doodles" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true"><path d="M60 140 q16 -30 32 0 q16 -30 32 0 q0 22 -32 44 q-32 -22 -32 -44z"/><path d="M900 110 l9 20 l22 3 l-16 15 l4 22 l-19 -10 l-19 10 l4 -22 l-16 -15 l22 -3z"/><circle cx="880" cy="640" r="12"/><circle cx="90" cy="620" r="7"/><path d="M430 660 q30 -22 60 0 t60 0 t60 0"/></svg>');
      h.append(inner);
      var dr = byRole('dibujo')[0];
      if (dr) { var dd = el('div', 'drawing'); inner.append(dd); setImg(dd, 'background-image', dr); }
    }
    setImg(document.body, '--hero-img', byRole('portada')[0]);
  }

  /* ---------- Cuenta atrás ---------- */
  var timer;
  function renderCountdown() {
    var box = $('countdown');
    function tick() {
      box.textContent = '';
      var w = weddingDay(), diff = w ? w - Date.now() : NaN;
      if (!(diff > 0)) { box.append(el('p', 'pending-note', w ? '¡Ha llegado el día!' : 'Muy pronto anunciaremos la fecha')); return; }
      var cells = el('div', 'cells');
      [[Math.floor(diff / 864e5), 'días'], [Math.floor(diff % 864e5 / 36e5), 'horas'], [Math.floor(diff % 36e5 / 6e4), 'minutos'], [Math.floor(diff % 6e4 / 1e3), 'segundos']]
        .forEach(function (c) { var d = el('div'); d.append(el('b', null, String(c[0])), el('small', null, c[1])); cells.append(d); });
      box.append(cells);
    }
    clearInterval(timer); tick(); timer = setInterval(tick, 1000);
  }

  /* ---------- Contenido ---------- */
  function mapsLink(place) { var a = el('a', null, 'Abrir en Google Maps →'); a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place); a.target = '_blank'; a.rel = 'noopener'; return a; }
  function renderContent() {
    var story = f('story') || 'Mis papás construyeron un hogar conmigo en el centro. Años de risas, viajes cortos, mañanas lentas y la certeza de que esto era para siempre.\nAhora quieren decirlo delante de las personas que más quieren. Esta web es mi invitación: mis papás se casan, y os queremos ahí.';
    var st = $('story-text'); st.textContent = '';
    story.split(/\n+/).forEach(function (p) { if (p.trim()) st.append(el('p', null, p.trim())); });
    setImg($('story-pic'), '--story-img', byRole('galeria')[0] || byRole('portada')[0]);

    var prog = $('program'); prog.textContent = '';
    $('programa').hidden = !site.program.length;
    site.program.forEach(function (r) { var li = el('li'); li.append(el('time', null, r.time || ''), el('span', null, r.what || '')); prog.append(li); });

    var places = $('places'); places.textContent = '';
    var cer = f('ceremony'), par = f('party'), ct = ceremonyTime(), pt = partyTime();
    var same = cer && par && (norm(par).indexOf(norm(cer)) === 0 || norm(cer).indexOf(norm(par)) === 0);
    var list = same ? [['Ceremonia y celebración', ct, norm(par).length >= norm(cer).length ? par : cer]] : [['Ceremonia', ct, cer], ['Celebración', pt, par]];
    list.forEach(function (p) {
      if (!p[2] && !p[1]) return;
      var d = el('div', 'place');
      if (p[1]) d.append(el('p', 'when', p[1]));
      d.append(el('h3', null, p[0]), el('p', null, p[2] || 'Por confirmar'));
      if (p[2]) d.append(mapsLink(p[2]));
      places.append(d);
    });
    var map = byRole('mapa')[0];
    $('map').hidden = !map;
    if (map) src.photoUrl(map).then(function (u) { $('map').querySelector('img').src = u; });

    var infos = $('infos'); infos.textContent = '';
    var items = [];
    if (site.rsvp.bus) items.push(['Autobús', site.rsvp.busText || 'Habrá autobús. Indícanos en la confirmación si lo vas a usar.']);
    if (f('parking')) items.push(['Aparcamiento', f('parking')]);
    if (f('dress')) items.push(['Dress code', f('dress')]);
    items.forEach(function (i) { var d = el('div', 'info'); d.append(el('h3', null, i[0]), el('p', null, i[1])); infos.append(d); });

    if (f('gift')) $('gift-text').textContent = f('gift');
    var ib = $('iban'); ib.textContent = '';
    $('regalos').hidden = !f('iban');
    if (f('iban')) {
      var row = el('div', 'iban'), btn = el('button', null, 'Copiar'); btn.type = 'button';
      btn.addEventListener('click', function () {
        var done = function () { btn.textContent = 'Copiado'; setTimeout(function () { btn.textContent = 'Copiar'; }, 1800); };
        try { navigator.clipboard.writeText(f('iban').replace(/\s/g, '')).then(done, function () { btn.textContent = 'Selecciónalo y cópialo'; }); } catch (e) { btn.textContent = 'Selecciónalo y cópialo'; }
      });
      row.append(el('code', null, f('iban')), btn); ib.append(row);
    }

    var gal = $('gallery'); gal.textContent = '';
    var gp = byRole('galeria').concat(byRole('portada'));
    $('fotos').hidden = !gp.length;
    gp.forEach(function (p) {
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', p.caption || 'Ver foto');
      setImg(b, 'background-image', p);
      b.addEventListener('click', function () { src.photoUrl(p).then(function (u) { var lb = $('lightbox'); lb.querySelector('img').src = u; lb.querySelector('p').textContent = p.caption || ''; lb.showModal(); }); });
      gal.append(b);
    });

    var dl = shortDate(f('deadline'));
    var faq = $('faq'); faq.textContent = '';
    var qs = [
      ['¿Hasta cuándo puedo confirmar?', dl ? 'Hasta el ' + dl + '. Si cambian tus planes, entra desde el mismo móvil y cambia tu respuesta.' : 'Cuanto antes mejor. Si cambian tus planes, entra desde el mismo móvil y cambia tu respuesta.'],
      ['¿Puedo llevar acompañante?', invite ? 'Vuestra invitación es para ' + invite.max + (invite.max === 1 ? ' persona' : ' personas') + '. Si tienes cualquier duda, escribe a Fran o a Bea.' : 'En la confirmación puedes añadir a quienes venís juntos. Si tienes dudas, escribe a Fran o a Bea.'],
      ['¿Hay menú infantil o para alergias?', 'Sí. Márcalo en la confirmación de cada persona y lo hablamos con el catering.']
    ];
    if (site.rsvp.bus) qs.push(['¿Cómo funciona el autobús?', (site.rsvp.busText ? site.rsvp.busText + ' ' : '') + 'Indícanos en la confirmación si lo usarás para la ida, la vuelta o las dos.']);
    if (f('parking')) qs.push(['¿Hay aparcamiento?', f('parking') + '.']);
    qs.push(['¿Podré compartir mis fotos?', '¡Claro! El día de la boda se abrirá aquí un apartado para subirlas.']);
    qs.forEach(function (q) { var d = el('details'); d.append(el('summary', null, q[0]), el('p', null, q[1])); faq.append(d); });

    $('foot-date').textContent = f('date') ? longDate(f('date')) + ' · con Luca' : 'y Luca';
    $('rsvp-lead').textContent = deadlinePassed() ? 'El plazo para confirmar terminó el ' + dl + ', pero si necesitas cambiar algo, aún puedes hacerlo aquí.'
      : (dl ? 'Por favor, ' + (invite ? 'confirmadnos' : 'confírmanos') + ' antes del ' + dl + '. ' : '') + 'Nos ayuda muchísimo para organizarlo todo.';
    $('rsvp-title').textContent = invite ? '¿Nos acompañáis?' : '¿Nos acompañas?';
    $('testnote').hidden = !PREVIEW;
  }

  /* ---------- Calendario ---------- */
  function calTimes() {
    var d = f('date').replace(/-/g, ''), start = (ceremonyTime() || (site.program[0] || {}).time || '12:00').replace(':', '');
    var last = (site.program[site.program.length - 1] || {}).time;
    var endH = Math.min(23, parseInt((last || ceremonyTime() || '12:00').split(':')[0], 10) + 5);
    return { start: d + 'T' + start + '00', end: d + 'T' + (endH < 10 ? '0' : '') + endH + '0000' };
  }
  function calButtons() {
    if (!f('date')) return null;
    var t = calTimes(), place = f('party') || f('ceremony');
    var box = el('div', 'cal');
    var g = el('a', 'btn ghost', 'Google Calendar'); g.target = '_blank'; g.rel = 'noopener';
    g.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Boda de Fran y Bea') + '&dates=' + t.start + '/' + t.end + '&ctz=Europe/Madrid&location=' + encodeURIComponent(place) + '&details=' + encodeURIComponent('https://mispapassecasan.es');
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//mispapassecasan.es//ES', 'BEGIN:VEVENT', 'UID:boda-fran-bea@mispapassecasan.es', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART:' + t.start, 'DTEND:' + t.end, 'SUMMARY:Boda de Fran y Bea', 'LOCATION:' + place.replace(/,/g, '\\,'), 'URL:https://mispapassecasan.es', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = el('a', 'btn ghost', 'iPhone / Outlook'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'boda-fran-y-bea.ics';
    box.append(g, a);
    return box;
  }

  /* ---------- Formulario por pasos ---------- */
  var W = null;
  function splitName(full) { var p = String(full || '').trim().split(/\s+/); return { nombre: p.shift() || '', apellido: p.join(' ') }; }
  function newGuest(full, fixed) { var n = splitName(full); return { nombre: n.nombre, apellido: n.apellido, asistencia: '', hasDiet: false, dieta: '', infantil: false, fixed: !!fixed && !!full, editName: false }; }
  function initWizard() {
    var guests;
    if (response && response.guests && response.guests.length) {
      guests = response.guests.map(function (g) { return { nombre: g.nombre, apellido: g.apellido, asistencia: g.asistencia, hasDiet: !!g.dieta, dieta: g.dieta || '', infantil: !!g.infantil, fixed: !!invite, editName: false }; });
    } else if (invite && invite.names.length) {
      guests = invite.names.map(function (n) { return newGuest(n, true); });
    } else {
      guests = [newGuest('', false)];
    }
    W = { step: 0, guests: guests, bus: (response && response.bus) || '', cancion: (response && response.cancion) || '', comentarios: (response && response.comentarios) || '', errors: {}, sending: false, max: invite ? invite.max : 8 };
  }
  function attending() { return W.guests.filter(function (g) { return g.asistencia && g.asistencia !== 'no'; }); }
  function steps() {
    var s = ['quien'];
    if (attending().length) { s.push('comida'); if (site.rsvp.bus) s.push('bus'); }
    s.push('extra', 'revisar');
    return s;
  }
  function chips(name, options, value, onChange) {
    var box = el('div', 'chips'); box.setAttribute('role', 'radiogroup');
    options.forEach(function (o) {
      var l = el('label'), i = el('input'); i.type = 'radio'; i.name = name; i.value = o[0]; i.checked = value === o[0];
      i.addEventListener('change', function () { onChange(o[0]); });
      l.append(i, el('span', null, o[1])); box.append(l);
    });
    return box;
  }
  function textField(label, value, onInput, opts) {
    opts = opts || {};
    var w = el('div', 'f'), id = 'f' + Math.random().toString(36).slice(2, 8);
    var lab = el('label', null, label); lab.htmlFor = id;
    var i = el(opts.area ? 'textarea' : 'input'); i.id = id; if (!opts.area) i.type = 'text';
    i.value = value || ''; if (opts.placeholder) i.placeholder = opts.placeholder; if (opts.auto) i.autocomplete = opts.auto; i.maxLength = opts.max || 120;
    i.addEventListener('input', function () { onInput(i.value); });
    w.append(lab, i);
    if (opts.err) { w.classList.add('bad'); w.append(el('span', 'err', opts.err)); }
    return w;
  }
  function personName(g) { return (g.nombre + ' ' + g.apellido).trim(); }

  function stepQuien(body) {
    var opts = site.rsvp.split ? ATTEND_SPLIT : ATTEND_SIMPLE;
    W.guests.forEach(function (g, i) {
      var card = el('div', 'person'), head = el('div', 'person-head');
      var showInputs = !g.fixed || g.editName;
      head.append(el('span', 'person-name', showInputs ? (i === 0 && !invite ? 'Tú' : 'Persona ' + (i + 1)) : personName(g)));
      if (g.fixed && !g.editName) {
        var en = el('button', null, 'Corregir nombre'); en.type = 'button';
        en.addEventListener('click', function () { g.editName = true; renderWizard(); });
        head.append(en);
      } else if (!g.fixed && i > 0) {
        var rm = el('button', null, 'Quitar'); rm.type = 'button';
        rm.addEventListener('click', function () { W.guests.splice(i, 1); renderWizard(); });
        head.append(rm);
      }
      card.append(head);
      if (showInputs) {
        var two = el('div', 'two');
        two.append(textField('Nombre', g.nombre, function (v) { g.nombre = v; }, { auto: i === 0 ? 'given-name' : 'off', max: 60, err: W.errors['g' + i + 'n'] }),
          textField(invite ? 'Apellidos (opcional)' : 'Apellidos', g.apellido, function (v) { g.apellido = v; }, { auto: i === 0 ? 'family-name' : 'off', max: 80, err: W.errors['g' + i + 'a'] }));
        card.append(two);
      }
      card.append(chips('as' + i, opts, g.asistencia, function (v) { g.asistencia = v; delete W.errors['g' + i + 's']; }));
      if (W.errors['g' + i + 's']) card.append(el('span', 'err', W.errors['g' + i + 's']));
      body.append(card);
    });
    if (W.guests.length < W.max) {
      var add = el('button', 'btn ghost', invite ? '+ Añadir a alguien más (' + (W.max - W.guests.length) + ' plaza' + (W.max - W.guests.length === 1 ? '' : 's') + ')' : '+ Añadir a alguien más');
      add.type = 'button';
      add.addEventListener('click', function () { W.guests.push(newGuest('', false)); renderWizard(); var c = $('rsvp-box').querySelectorAll('.person'); var last = c[c.length - 1]; if (last) { var inp = last.querySelector('input[type=text]'); if (inp) inp.focus(); } });
      body.append(add);
    }
  }
  function stepComida(body) {
    attending().forEach(function (g) {
      var card = el('div', 'person'); card.append(el('span', 'person-name', personName(g)));
      var kid = el('label', 'check'), ki = el('input'); ki.type = 'checkbox'; ki.checked = g.infantil;
      ki.addEventListener('change', function () { g.infantil = ki.checked; });
      kid.append(ki, el('span', null, 'Menú infantil'));
      var diet = el('label', 'check'), di = el('input'); di.type = 'checkbox'; di.checked = g.hasDiet;
      diet.append(di, el('span', null, 'Alergia, intolerancia o dieta especial'));
      var dt = textField('¿Cuál?', g.dieta, function (v) { g.dieta = v; }, { placeholder: 'Por ejemplo: celíaca, vegetariano, alergia al marisco…', max: 200 });
      dt.hidden = !g.hasDiet;
      di.addEventListener('change', function () { g.hasDiet = di.checked; dt.hidden = !di.checked; if (di.checked) dt.querySelector('input').focus(); else g.dieta = ''; });
      card.append(kid, diet, dt); body.append(card);
    });
  }
  function stepBus(body) {
    if (site.rsvp.busText) body.append(el('p', 'wiz-hint', site.rsvp.busText));
    body.append(chips('bus', BUS, W.bus, function (v) { W.bus = v; delete W.errors.bus; }));
    if (W.errors.bus) body.append(el('span', 'err', W.errors.bus));
  }
  function stepExtra(body) {
    if (site.rsvp.song && attending().length) body.append(textField('¿Qué canción no puede faltar en la fiesta?', W.cancion, function (v) { W.cancion = v; }, { placeholder: 'Canción y artista', max: 160 }));
    body.append(textField(attending().length ? 'Un mensaje para Fran y Bea (opcional)' : 'Os echaremos de menos. ¿Queréis dejarles un mensaje? (opcional)', W.comentarios, function (v) { W.comentarios = v; }, { area: true, max: 1500 }));
  }
  function stepRevisar(body) {
    var ul = el('ul', 'summary');
    var lab = {}; ATTEND_SPLIT.concat(ATTEND_SIMPLE).forEach(function (o) { lab[o[0]] = o[1]; });
    W.guests.forEach(function (g) {
      var li = el('li'), extra = [];
      if (g.asistencia !== 'no') { if (g.infantil) extra.push('menú infantil'); if (g.hasDiet && g.dieta) extra.push(g.dieta); }
      li.append(el('span', null, personName(g)), el('span', null, lab[g.asistencia] + (extra.length ? ' · ' + extra.join(' · ') : '')));
      ul.append(li);
    });
    if (site.rsvp.bus && attending().length) { var b = el('li'); b.append(el('span', null, 'Autobús'), el('span', null, (BUS.filter(function (o) { return o[0] === W.bus; })[0] || ['', '—'])[1])); ul.append(b); }
    if (W.cancion) { var c = el('li'); c.append(el('span', null, 'Canción'), el('span', null, W.cancion)); ul.append(c); }
    body.append(ul);
  }
  var STEP_TITLES = {
    quien: function () { return invite ? '¿Quién viene?' : '¿Quién viene?'; },
    comida: function () { return 'La comida'; },
    bus: function () { return 'Autobús'; },
    extra: function () { return 'Para terminar'; },
    revisar: function () { return '¿Está todo bien?'; }
  };
  var STEP_HINTS = {
    quien: function () { return invite ? 'Vuestra invitación es para ' + invite.max + (invite.max === 1 ? ' persona' : ' personas') + '. Marcad qué hará cada uno.' : 'Añade a todas las personas que venís juntas.'; },
    comida: function () { return 'Así se lo contamos al catering.'; },
    bus: function () { return '¿Lo vais a usar?'; },
    extra: function () { return ''; },
    revisar: function () { return 'Revisadlo y enviadlo. Podréis cambiarlo más adelante.'; }
  };
  function validate(step) {
    W.errors = {};
    if (step === 'quien') {
      W.guests.forEach(function (g, i) {
        if (!g.nombre.trim()) W.errors['g' + i + 'n'] = 'Falta el nombre';
        if (!invite && !g.apellido.trim()) W.errors['g' + i + 'a'] = 'Faltan los apellidos';
        if (!g.asistencia) W.errors['g' + i + 's'] = 'Elige una opción';
      });
    }
    if (step === 'bus' && !W.bus) W.errors.bus = 'Elige una opción';
    return !Object.keys(W.errors).length;
  }

  function renderWizard() {
    var box = $('rsvp-box'); box.textContent = '';
    var s = steps(); if (W.step >= s.length) W.step = s.length - 1;
    var step = s[W.step];
    var wiz = el('div', 'wiz'); wiz.id = 'wiz';
    var bar = el('div', 'wiz-steps'); s.forEach(function (_, i) { bar.append(el('i', i <= W.step ? 'on' : '')); }); bar.setAttribute('aria-hidden', 'true');
    wiz.append(bar, el('h3', 'wiz-title', STEP_TITLES[step]()));
    var hint = STEP_HINTS[step](); if (hint) wiz.append(el('p', 'wiz-hint', hint));
    var body = el('div', 'wiz-body');
    ({ quien: stepQuien, comida: stepComida, bus: stepBus, extra: stepExtra, revisar: stepRevisar })[step](body);
    wiz.append(body);
    if (W.serverError) wiz.append(el('div', 'form-msg', W.serverError));
    var nav = el('div', 'wiz-nav');
    if (W.step > 0) {
      var back = el('button', 'btn link', '← Atrás'); back.type = 'button';
      back.addEventListener('click', function () { W.step--; W.errors = {}; W.serverError = ''; renderWizard(); focusWizard(); });
      nav.append(back);
    } else if (response) {
      var cancel = el('button', 'btn link', 'Cancelar'); cancel.type = 'button';
      cancel.addEventListener('click', function () { renderAnswered(); });
      nav.append(cancel);
    }
    var last = step === 'revisar';
    var next = el('button', 'btn', last ? (W.sending ? 'Enviando…' : 'Enviar confirmación') : 'Siguiente');
    next.type = 'button'; next.disabled = W.sending;
    next.addEventListener('click', function () {
      if (!validate(step)) { renderWizard(); var e = $('rsvp-box').querySelector('.err'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (last) return submit();
      W.step++; W.serverError = ''; renderWizard(); focusWizard();
    });
    nav.append(next);
    wiz.append(nav);
    var hp = el('div', 'hp'); hp.setAttribute('aria-hidden', 'true');
    var hpi = el('input'); hpi.type = 'text'; hpi.id = 'website'; hpi.tabIndex = -1; hpi.autocomplete = 'off'; hp.append(hpi);
    wiz.append(hp);
    box.append(wiz);
  }
  function focusWizard() {
    var w = $('wiz'); if (!w) return;
    var r = w.getBoundingClientRect();
    if (r.top < 60 || r.top > innerHeight * .5) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var t = w.querySelector('.wiz-title'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }
  function submit() {
    var coming = attending().length > 0;
    var payload = {
      code: invite ? invite.code : '',
      edit: invite ? '' : getToken(),
      guests: W.guests.map(function (g) { var c = g.asistencia !== 'no'; return { nombre: g.nombre.trim(), apellido: g.apellido.trim(), asistencia: g.asistencia, dieta: c && g.hasDiet ? (g.dieta.trim() || 'Sí (sin especificar)') : '', infantil: c && g.infantil }; }),
      bus: site.rsvp.bus && coming ? W.bus : '',
      cancion: coming && site.rsvp.song ? W.cancion.trim() : '',
      comentarios: W.comentarios.trim(),
      website: ($('website') || {}).value || ''
    };
    W.sending = true; W.serverError = ''; renderWizard();
    src.submit(payload).then(function (d) {
      if (!invite && d && d.edit) setToken(d.edit);
      response = { guests: payload.guests, bus: payload.bus, cancion: payload.cancion, comentarios: payload.comentarios, updatedAt: new Date().toISOString() };
      renderDone();
    }).catch(function (e) {
      W.sending = false;
      W.serverError = e.fields ? 'Revisa los datos: ' + Object.keys(e.fields).map(function (k) { return e.fields[k]; }).join(' · ') : (e.message || 'No se pudo enviar. Inténtalo de nuevo.');
      renderWizard();
    });
  }
  function renderDone() {
    var box = $('rsvp-box'); box.textContent = '';
    var who = invite ? invite.label : (W ? W.guests[0].nombre : '');
    var coming = response.guests.filter(function (g) { return g.asistencia !== 'no'; }).length;
    var wiz = el('div', 'wiz done');
    wiz.append(el('p', 'big', coming ? '¡Qué ilusión, ' + who + '!' : '¡Gracias por avisar, ' + who + '!'),
      el('p', 'lead', coming ? (f('date') ? 'Nos vemos el ' + longDate(f('date')) + '. Guardadlo en el calendario:' : '¡Qué ganas de veros!') : 'Os echaremos de menos. ¡Brindaremos por vosotros!'));
    if (coming) { var cal = calButtons(); if (cal) wiz.append(cal); }
    var again = el('button', 'btn link', canEdit() ? 'Cambiar mi respuesta' : 'Enviar otra confirmación'); again.type = 'button';
    again.addEventListener('click', function () { if (!canEdit()) response = null; initWizard(); renderWizard(); focusWizard(); });
    wiz.append(again, otherPersonButton());
    box.append(wiz);
    wiz.scrollIntoView({ behavior: 'smooth', block: 'center' });
    renderHero(document.body.dataset.style);
  }
  function renderAnswered() {
    var box = $('rsvp-box'); box.textContent = '';
    var wiz = el('div', 'wiz');
    var coming = response.guests.filter(function (g) { return g.asistencia !== 'no'; });
    var when = response.updatedAt ? new Date(response.updatedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : '';
    wiz.append(el('h3', 'wiz-title', coming.length ? '¡Ya contamos con vosotros!' : 'Ya nos avisasteis'));
    var a = el('div', 'answered');
    a.append(el('p', null, 'Respuesta' + (when ? ' del ' + when : '') + ':'));
    response.guests.forEach(function (g) { a.append(el('p', null, '· ' + (g.nombre + ' ' + g.apellido).trim() + ' — ' + (g.asistencia === 'no' ? 'no podrá ir' : { todo: 'a todo', ceremonia: 'solo ceremonia', banquete: 'solo banquete' }[g.asistencia] || ''))); });
    wiz.append(a);
    if (coming.length) { var cal = calButtons(); if (cal) wiz.append(cal); }
    var edit = el('button', 'btn', 'Cambiar respuesta'); edit.type = 'button';
    edit.addEventListener('click', function () { initWizard(); renderWizard(); focusWizard(); });
    var actions = el('div', 'wiz-nav'); actions.append(edit, otherPersonButton());
    wiz.append(actions);
    box.append(wiz);
  }
  // En el enlace general, alguien puede confirmar por otra persona desde el mismo móvil (p. ej. la abuela)
  function otherPersonButton() {
    if (invite) return document.createTextNode('');
    var b = el('button', 'btn link', 'Confirmar por otra persona'); b.type = 'button';
    b.addEventListener('click', function () { setToken(''); response = null; initWizard(); renderWizard(); renderHero(document.body.dataset.style); focusWizard(); });
    return b;
  }
  function renderRsvp() {
    if (response && canEdit()) renderAnswered();
    else { initWizard(); renderWizard(); }
  }

  /* ---------- Fotos de invitados (desde el día de la boda) ---------- */
  function shrink(file, limit) {
    var decode = window.createImageBitmap ? createImageBitmap(file, { imageOrientation: 'from-image' }) : Promise.reject();
    return decode.catch(function () {
      return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error('formato')); }; im.src = URL.createObjectURL(file); });
    }).then(function (bmp) {
      var tries = [[2000, .85], [1600, .8], [1280, .75]];
      function attempt(i) {
        var s = Math.min(1, tries[i][0] / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
        c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
        return new Promise(function (res) { c.toBlob(res, 'image/jpeg', tries[i][1]); }).then(function (b) { return b && b.size <= limit ? b : (i + 1 < tries.length ? attempt(i + 1) : Promise.reject(new Error('grande'))); });
      }
      return attempt(0);
    });
  }
  function renderGuestPhotos() {
    var w = weddingDay();
    var open = w && Date.now() >= new Date(f('date') + 'T00:00:00').getTime();
    $('comparte').hidden = !open || PREVIEW;
    if (!open || PREVIEW) return;
    var up = $('up'); up.textContent = '';
    var form = el('div', 'up');
    var name = textField('Tu nombre', '', function () {}, { auto: 'name', max: 80 });
    var drop = el('label', 'drop'); var fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true;
    drop.append(el('strong', null, 'Elegir fotos'), el('span', null, 'Puedes elegir varias a la vez'), fi);
    var status = el('p', 'wiz-hint'); status.setAttribute('role', 'status');
    form.append(name, drop, status); up.append(form);
    fi.addEventListener('change', function () {
      var n = name.querySelector('input').value.trim();
      if (!n) { status.textContent = 'Pon tu nombre primero, para que sepan de quién son.'; fi.value = ''; return; }
      var files = Array.prototype.slice.call(fi.files || []), ok = 0, fail = 0;
      status.textContent = 'Subiendo ' + files.length + '…';
      files.reduce(function (p, file) {
        return p.then(function () {
          return shrink(file, 1.8 * 1024 * 1024).then(function (blob) {
            var fd = new FormData(); fd.append('guest_name', n); fd.append('caption', ''); fd.append('website', ''); fd.append('photo', blob, 'foto.jpg');
            return fetch('/api/upload.php', { method: 'POST', body: fd }).then(json);
          }).then(function () { ok++; }, function () { fail++; }).then(function () { status.textContent = 'Subidas ' + ok + ' de ' + files.length + (fail ? ' (' + fail + ' no se pudieron)' : '') + '…'; });
        });
      }, Promise.resolve()).then(function () {
        status.textContent = ok ? '¡Gracias! ' + ok + (ok === 1 ? ' foto subida' : ' fotos subidas') + '. Saldrán aquí cuando Fran y Bea las revisen.' : 'No se pudieron subir. Prueba otra vez o con menos fotos.';
        fi.value = '';
      });
    });
    fetch('/api/photos.php').then(json).then(function (d) {
      var g = $('guest-grid'); g.textContent = '';
      (d.photos || []).forEach(function (p) { var i = el('img'); i.src = p.url; i.alt = p.caption || 'Foto de ' + p.guest_name; i.loading = 'lazy'; g.append(i); });
    }).catch(function () {});
  }

  /* ---------- Vista previa: barra de versiones ---------- */
  function renderTestbar(style) {
    if (!PREVIEW) return;
    var bar = $('testbar');
    if (!bar) {
      bar = el('nav', 'testbar'); bar.id = 'testbar'; bar.setAttribute('aria-label', 'Versiones de prueba');
      document.body.append(bar);
    }
    bar.textContent = '';
    var back = el('a', 'back'); back.href = '/propuesta/#k=' + B.KEY; back.append('←', el('span', null, ' Propuesta')); bar.append(back);
    ['foto', 'papel', 'luca'].forEach(function (s) {
      var a = el('a', null, STYLE_LABEL[s]); a.href = B.versionUrl(s, B.hashParam('inv') ? '&inv=1' : '');
      a.setAttribute('aria-current', s === style ? 'true' : 'false'); bar.append(a);
    });
    var inv = el('a', null, B.hashParam('inv') ? 'General' : 'Invitado');
    inv.href = B.versionUrl(style, B.hashParam('inv') ? '' : '&inv=1'); inv.title = 'Ver la web como la ve una invitación personalizada';
    bar.append(inv);
  }

  /* ---------- Aparición suave y navegación ---------- */
  function setupReveal() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.remove('pending'); io.unobserve(en.target); } });
    }, { threshold: .1 });
    document.querySelectorAll('.reveal').forEach(function (n) { if (n.getBoundingClientRect().top > innerHeight) { n.classList.add('pending'); io.observe(n); } });
  }
  function onScroll() { var n = $('nav'); if (n) n.classList.toggle('solid', scrollY > (document.body.dataset.style === 'foto' ? innerHeight * .6 : 40)); }

  function render() {
    var style = (PREVIEW && B.hashParam('v')) || site.style || 'papel';
    if (!STYLE_LABEL[style]) style = 'papel';
    document.body.dataset.style = style;
    var th = B.applyTheme(document.documentElement, (PREVIEW && B.hashParam('p')) || site.palette, (PREVIEW && B.hashParam('t')) || site.type);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = th.pal.t.moss;
    renderHero(style); renderCountdown(); renderContent(); renderRsvp(); renderGuestPhotos(); renderTestbar(style); onScroll();
  }

  /* ---------- Arranque ---------- */
  document.documentElement.classList.add('js');
  var app = document.getElementById('app') || document.body;
  app.innerHTML = SKELETON;
  addEventListener('scroll', onScroll, { passive: true });
  // Enlaces internos: scroll sin tocar la URL (la de la vista previa lleva la clave en el #)
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a || /k=/.test(a.getAttribute('href'))) return;
    var t = document.getElementById(a.getAttribute('href').slice(1));
    ev.preventDefault(); if (t) t.scrollIntoView({ behavior: 'smooth' });
  });
  var lb = $('lightbox');
  lb.querySelector('.close').addEventListener('click', function () { lb.close(); });
  lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  if (PREVIEW) addEventListener('hashchange', function () { if (/k=/.test(location.hash)) { start(); scrollTo(0, 0); } });

  function start() {
    if (PREVIEW && !B.KEY) { $('loading').textContent = 'Abrid el enlace completo que os mandó Pablo'; return; }
    var code = inviteCode();
    var token = getToken();
    var inv = code ? src.invite(code).catch(function (e) { return { error: e }; })
      : token ? src.mine(token).then(function (d) { return { response: d.response }; }, function () { setToken(''); return null; })
      : Promise.resolve(null);
    Promise.all([src.load(), inv]).then(function (res) {
      site = res[0];
      invite = null; response = null;
      if (res[1] && res[1].invitation) { invite = res[1].invitation; response = res[1].response; }
      else if (res[1] && res[1].response) { response = res[1].response; }
      if (invite) document.title = invite.label + ' · Fran & Bea se casan';
      render();
      var cover = byRole('portada')[0];
      var finished = false;
      var done = function () {
        if (finished) return; finished = true;
        $('loading').classList.add('gone'); setupReveal();
        if (res[1] && res[1].error) { var b = $('rsvp-box'); b.prepend(el('div', 'form-msg', res[1].error.message + ' Puedes confirmar igualmente con este formulario.')); }
        var go = (PREVIEW && B.hashParam('go')) || (location.hash === '#confirmar' ? 'confirmar' : '');
        if (go && $(go)) $(go).scrollIntoView();
      };
      if (cover) src.photoUrl(cover).then(function (u) { var im = new Image(); im.onload = im.onerror = done; im.src = u; setTimeout(done, 2500); }, done); else done();
    }).catch(function (e) {
      $('loading').textContent = /no válido/i.test(e.message) ? 'Este enlace no es válido' : 'No se pudo cargar la web. Recarga la página en un momento.';
    });
  }
  start();
})();
