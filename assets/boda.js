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
  var STYLE_LABEL = { foto: 'Foto', papel: 'Papel', luca: 'Luca', tinta: 'Tinta' };
  var ATTEND_SPLIT = [['todo', '¡A todo!'], ['ceremonia', 'Solo ceremonia'], ['banquete', 'Solo banquete'], ['no', 'No podré ir']];
  var ATTEND_SIMPLE = [['todo', '¡Sí, allí estaré!'], ['no', 'No podré ir']];
  var MAX_COMPANIONS = 20;   // sin invitación personal casi no hay límite (el servidor tiene el mismo tope)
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

  /* ---------- Estilo «tinta»: utilidades ---------- */
  var ART = '/assets/tinta/';
  // Ilustraciones que pueden no existir todavía: se comprueban antes de pintar
  var ART_OPTIONAL = ['retrato-familia', 'mapa-masia', 'azahar', 'esquina', 'icono-fiesta'];
  var art = {};
  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var SVGNS = 'http://www.w3.org/2000/svg', XLINK = 'http://www.w3.org/1999/xlink';
  var FX = [], observers = [], fxRaf = 0, heroBuilt = false, heroInk = null;

  function pickStyle() {
    var s = (PREVIEW && B.hashParam('v')) || site.style || 'papel';
    return STYLE_LABEL[s] ? s : 'papel';
  }
  function isTinta() { return document.body.dataset.style === 'tinta'; }
  function probeArt() {
    return Promise.all(ART_OPTIONAL.map(function (n) {
      return new Promise(function (res) {
        var im = new Image();
        im.onload = function () { art[n] = true; res(); };
        im.onerror = function () { art[n] = false; res(); };
        im.src = ART + n + '.webp';
        setTimeout(res, 4000);
      });
    }));
  }
  // Ilustración a tinta: se oculta sola si el fichero no existe
  function artImg(name, cls, lazy) {
    var im = el('img', 'ink' + (cls ? ' ' + cls : ''));
    im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async';
    if (lazy) im.loading = 'lazy';
    im.addEventListener('error', function () { im.hidden = true; });
    im.src = ART + name + '.webp';
    return im;
  }
  // Foto de galería por palabras de su nombre original o pie; si no hay, la de la posición indicada
  function pickPhoto(re, fallbackIdx) {
    var g = byRole('galeria');
    var hit = g.filter(function (p) { return re.test((p.original || '') + ' ' + (p.caption || '')); })[0];
    return hit || g[fallbackIdx] || g[0] || byRole('portada')[0] || null;
  }
  function setHref(node, u) { node.setAttribute('href', u); node.setAttributeNS(XLINK, 'href', u); }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function fxSchedule() {
    if (fxRaf) return;
    fxRaf = requestAnimationFrame(function () { fxRaf = 0; for (var i = 0; i < FX.length; i++) FX[i](); });
  }
  function fxCleanup() {
    FX = []; observers.forEach(function (o) { o.disconnect(); }); observers = [];
    var ol = $('program'); if (ol) { ol.classList.remove('fx'); ol.style.removeProperty('--tl'); }
  }
  function watch(nodes, opts, cb) {
    if (!('IntersectionObserver' in window)) { nodes.forEach(function (n) { cb(n, true, null); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.target, e.isIntersecting, io); }); }, opts);
    nodes.forEach(function (n) { io.observe(n); });
    observers.push(io);
  }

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
    var h = $('inicio'); h.textContent = ''; h.classList.remove('still'); heroInk = null;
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
    } else if (style === 'tinta') {
      renderHeroTinta(h, forLine, tag, sub, d, cta);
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

  // Portada «tinta»: ramas que crecen, mancha de tinta con la foto y título que sangra letra a letra
  function renderHeroTinta(h, forLine, tag, sub, date, cta) {
    var still = heroBuilt; heroBuilt = true;   // en re-renders (p. ej. tras confirmar) no se repite la animación
    h.classList.toggle('still', still);
    var i = 0;
    function ch(c) { var s = el('span', 'ch', c); s.style.setProperty('--i', i++); return s; }
    function word(t) { var w = el('span', 'w'); w.setAttribute('aria-hidden', 'true'); t.split('').forEach(function (c) { w.append(ch(c)); }); return w; }
    var title = el('h1', 'tt-title'); title.setAttribute('aria-label', 'Fran & Bea');
    var amp = el('span', 'amp'); amp.setAttribute('aria-hidden', 'true'); amp.append(ch('&'));
    title.append(word('Fran'), ' ', amp, ' ', word('Bea'));
    var rule = el('div', 'tt-rule'); rule.setAttribute('aria-hidden', 'true');
    var content = el('div', 'tt-content');
    content.append.apply(content, [forLine, tag, inkFigure(still), title, rule, date, sub, cta].filter(Boolean));
    var cue = el('a', 'tt-cue'); cue.href = '#cuando'; cue.setAttribute('aria-label', 'Bajar');
    h.append(artImg('rama-pino', 'branch pine'), artImg('rama-olivo', 'branch olive'), content, cue);
  }
  // Foto dentro de una mancha de tinta (máscara SVG con turbulencia). Devuelve null si no hay nada que mostrar.
  function inkFigure(still) {
    var cover = byRole('portada')[0], sketch = art['retrato-familia'];
    if (!cover && !sketch) return null;
    var instant = still || REDUCED;
    // [cx, cy, radio final, retraso relativo]: varios círculos solapados dan una mancha orgánica
    var C = [[300, 200, 190, 0], [190, 200, 185, .12], [410, 200, 185, .12], [120, 115, 105, .3], [480, 115, 105, .3], [120, 285, 105, .3], [480, 285, 105, .3]];
    var circles = C.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + (instant ? c[2] : 0) + '"/>'; }).join('');
    var sk = ART + 'retrato-familia.webp';
    var fig = el('figure', 'tt-fig');
    fig.innerHTML = '<svg class="tt-photo' + (sketch ? ' has-sketch' : '') + (instant ? ' color' : '') + '" viewBox="-30 -30 660 440" role="img" aria-label="Fran, Bea y Luca">' +
      '<defs><filter id="tt-ink" filterUnits="userSpaceOnUse" x="-60" y="-60" width="720" height="520" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.011 0.015" numOctaves="3" seed="7" result="n1"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n1" scale="46" xChannelSelector="R" yChannelSelector="G" result="d1"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="3" result="n2"/>' +
      '<feDisplacementMap in="d1" in2="n2" scale="9" xChannelSelector="G" yChannelSelector="R"/></filter>' +
      '<mask id="tt-mask" maskUnits="userSpaceOnUse" x="-30" y="-30" width="660" height="440"><g fill="#fff" filter="url(#tt-ink)">' + circles + '</g></mask></defs>' +
      '<g mask="url(#tt-mask)">' +
      (sketch ? '<image class="sk" x="-30" y="-30" width="660" height="440" preserveAspectRatio="xMidYMid slice" href="' + sk + '" xlink:href="' + sk + '"/>' : '') +
      (cover ? '<image class="ph" x="-30" y="-30" width="660" height="440" preserveAspectRatio="xMidYMid slice"/>' : '') +
      '</g></svg>';
    var svg = fig.firstChild, cs = svg.querySelectorAll('mask circle'), ph = svg.querySelector('.ph');
    if (cover && ph) src.photoUrl(cover).then(function (u) { setHref(ph, u); }).catch(function () {});
    heroInk = { run: function () {
      if (instant) return;
      var t0 = null, DUR = 1800, DELAY = 350;
      function frame(now) {
        if (!svg.isConnected) return;
        if (t0 === null) t0 = now + DELAY;
        var p = clamp01((now - t0) / DUR);
        for (var k = 0; k < C.length; k++) {
          var t = clamp01((p - C[k][3]) / (1 - C[k][3]));
          cs[k].setAttribute('r', (C[k][2] * (1 - Math.pow(1 - t, 3))).toFixed(1));
        }
        if (p < 1) requestAnimationFrame(frame);
        else setTimeout(function () { svg.classList.add('color'); }, 800);   // la foto pasa a color tras la mancha
      }
      requestAnimationFrame(frame);
    } };
    return fig;
  }

  /* ---------- Cuenta atrás ---------- */
  var timer;
  // En «tinta» las cifras se crean una vez y solo se actualiza (con animación) la que cambia
  function renderCountdownTinta() {
    var box = $('countdown'), cells = null, nodes = [];
    box.textContent = '';
    function tick() {
      var w = weddingDay(), diff = w ? w - Date.now() : NaN;
      if (!(diff > 0)) { cells = null; box.textContent = ''; box.append(el('p', 'pending-note', w ? '¡Ha llegado el día!' : 'Muy pronto anunciaremos la fecha')); return; }
      var pad = function (n) { return n < 10 ? '0' + n : String(n); };
      var vals = [String(Math.floor(diff / 864e5)), pad(Math.floor(diff % 864e5 / 36e5)), pad(Math.floor(diff % 36e5 / 6e4)), pad(Math.floor(diff % 6e4 / 1e3))];
      if (!cells) {
        box.textContent = ''; nodes = [];
        cells = el('div', 'cells');
        ['días', 'horas', 'minutos', 'segundos'].forEach(function (l, k) { var d = el('div'), b = el('b', null, vals[k]); nodes.push(b); d.append(b, el('small', null, l)); cells.append(d); });
        box.append(cells); return;
      }
      vals.forEach(function (v, k) {
        if (nodes[k].textContent === v) return;
        nodes[k].textContent = v;
        nodes[k].classList.remove('flip'); void nodes[k].offsetWidth; nodes[k].classList.add('flip');
      });
    }
    clearInterval(timer); tick(); timer = setInterval(tick, 1000);
  }
  function renderCountdown() {
    if (isTinta()) return renderCountdownTinta();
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
  function programIcon(what) {
    what = what || '';
    if (/llegada|recep/i.test(what)) return 'icono-llegada';
    if (/ceremon/i.test(what)) return 'icono-ceremonia';
    if (/c[oó]ctel|aperitivo/i.test(what)) return 'icono-coctel';
    if (/banquete|comida|cena/i.test(what)) return 'icono-banquete';
    if (/fiesta|baile|barra|disco/i.test(what)) return art['icono-fiesta'] ? 'icono-fiesta' : '';
    return '';
  }
  function renderContent() {
    var story = f('story') || 'Mis papás construyeron un hogar conmigo en el centro. Años de risas, viajes cortos, mañanas lentas y la certeza de que esto era para siempre.\nAhora quieren decirlo delante de las personas que más quieren. Esta web es mi invitación: mis papás se casan, y os queremos ahí.';
    var st = $('story-text'); st.textContent = '';
    story.split(/\n+/).forEach(function (p) { if (p.trim()) st.append(el('p', null, p.trim())); });
    if (!isTinta()) setImg($('story-pic'), '--story-img', byRole('galeria')[0] || byRole('portada')[0]);

    var prog = $('program'); prog.textContent = '';
    $('programa').hidden = !site.program.length;
    site.program.forEach(function (r) {
      var li = el('li');
      if (isTinta()) {
        // Hito de la línea de tiempo: punto de tinta + icono ilustrado + hora + texto
        var card = el('div', 'tl-card'), icon = programIcon(r.what);
        li.className = 'tl-item';
        if (icon) card.append(artImg(icon, 'tl-icon', true));
        card.append(el('time', null, r.time || ''), el('span', 'tl-what', r.what || ''));
        li.append(el('span', 'tl-dot'), card);
      } else li.append(el('time', null, r.time || ''), el('span', null, r.what || ''));
      prog.append(li);
    });

    var places = $('places'); places.textContent = '';
    var cer = f('ceremony'), par = f('party'), ct = ceremonyTime(), pt = partyTime();
    var same = cer && par && (norm(par).indexOf(norm(cer)) === 0 || norm(cer).indexOf(norm(par)) === 0);
    if (isTinta()) {
      // Sin «lugar y hora de ceremonia»: directamente el sitio, su dirección y el enlace a Maps
      var venue = el('div', 'venue'), vname = cer || par, vaddr = par || cer;
      venue.append(el('h3', 'venue-name', vname || 'Por confirmar'));
      if (vaddr && vaddr !== vname) venue.append(el('p', 'venue-addr', vaddr));
      if (vaddr || vname) {
        var vb = el('a', 'btn', 'Abrir en Google Maps'); vb.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(vaddr || vname); vb.target = '_blank'; vb.rel = 'noopener';
        venue.append(vb);
      }
      places.append(venue);
    }
    var list = isTinta() ? [] : same ? [['Ceremonia y celebración', ct, norm(par).length >= norm(cer).length ? par : cer]] : [['Ceremonia', ct, cer], ['Celebración', pt, par]];
    list.forEach(function (p) {
      if (!p[2] && !p[1]) return;
      var d = el('div', 'place');
      if (p[1]) d.append(el('p', 'when', p[1]));
      d.append(el('h3', null, p[0]), el('p', null, p[2] || 'Por confirmar'));
      if (p[2]) d.append(mapsLink(p[2]));
      places.append(d);
    });
    var map = byRole('mapa')[0], mapFig = $('map'), mapImg = mapFig.querySelector('img');
    mapFig.classList.remove('art'); mapImg.classList.remove('ink');
    if (isTinta() && art['mapa-masia']) {
      mapFig.hidden = false; mapFig.classList.add('art'); mapImg.classList.add('ink'); mapImg.src = ART + 'mapa-masia.webp';
    } else {
      mapFig.hidden = !map;
      if (map) src.photoUrl(map).then(function (u) { mapImg.src = u; });
    }

    var infos = $('infos'); infos.textContent = '';
    var items = [];
    if (site.rsvp.bus) items.push(['Autobús', site.rsvp.busText || 'Habrá autobús. Indícanos en la confirmación si lo vas a usar.']);
    if (f('parking')) items.push(['Aparcamiento', f('parking')]);
    if (f('dress')) items.push(['Dress code', f('dress')]);
    items.forEach(function (i) {
      var d = el('div', 'info'); d.append(el('h3', null, i[0]), el('p', null, i[1]));
      if (isTinta() && i[0] === 'Autobús') d.prepend(artImg('icono-bus', 'info-icon', true));
      infos.append(d);
    });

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
      if (isTinta()) {
        // Mosaico: la imagen conserva su proporción natural
        var gi = el('img'); gi.alt = ''; gi.loading = 'lazy'; gi.decoding = 'async';
        if (p.width && p.height) { gi.width = p.width; gi.height = p.height; }
        src.photoUrl(p).then(function (u) { gi.src = u; }).catch(function () {});
        b.append(gi);
      } else setImg(b, 'background-image', p);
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

    $('foot-date').textContent = isTinta() ? longDate(f('date')) : f('date') ? longDate(f('date')) + ' · con Luca' : 'y Luca';
    $('foot-date').hidden = isTinta() && !f('date');
    $('rsvp-lead').textContent = deadlinePassed() ? 'El plazo para confirmar terminó el ' + dl + ', pero si necesitas cambiar algo, aún puedes hacerlo aquí.'
      : (dl ? 'Por favor, ' + (invite ? 'confirmadnos' : 'confírmanos') + ' antes del ' + dl + '. ' : '') + 'Nos ayuda muchísimo para organizarlo todo.';
    $('rsvp-title').textContent = invite ? '¿Nos acompañáis?' : '¿Nos acompañas?';
    $('testnote').hidden = !PREVIEW;
  }

  /* ---------- Estilo «tinta»: decoración y efectos ---------- */
  function cleanupTinta() {
    fxCleanup();
    Array.prototype.forEach.call(document.querySelectorAll('.tx'), function (n) { n.remove(); });
  }
  function sepBranch(flip) { var d = el('div', 'tx sep'); d.setAttribute('aria-hidden', 'true'); var im = artImg('rama-olivo', 'ink-r', true); if (flip) im.classList.add('flip'); d.append(im); return d; }
  function decorateTinta() {
    // Cuenta atrás: foto del anillo de fondo con velo
    var ring = pickPhoto(/anillo|dijo que s/i, 1);
    var cbg = el('div', 'tx count-bg'); cbg.setAttribute('aria-hidden', 'true');
    if (ring) setImg(cbg, '--cnt-img', ring);
    var veil = el('div', 'tx count-veil'); veil.setAttribute('aria-hidden', 'true');
    $('cuando').prepend(cbg, veil);

    // Historia: ilustración en lugar de foto
    $('historia').querySelector('.story').prepend(artImg(art['azahar'] ? 'azahar' : 'rama-olivo', 'tx story-art ink-r', true));

    // Banda de foto «los tres caminando» entre historia y programa
    var walk = pickPhoto(/paseo|pinar|camin/i, 0), band = null;
    if (walk) {
      band = el('figure', 'tx band');
      var bi = el('img'); bi.alt = walk.caption || 'Fran, Bea y Luca'; bi.loading = 'lazy'; bi.decoding = 'async';
      src.photoUrl(walk).then(function (u) { bi.src = u; }).catch(function () {});
      band.append(bi);
      if (walk.caption) band.append(el('figcaption', null, walk.caption));
      $('historia').after(band);
    }

    // Separadores: una ramita entre secciones
    var k = 0;
    ['programa', 'donde', 'confirmar', 'regalos', 'fotos', 'dudas'].forEach(function (id) { var s = $(id); if (s && !s.hidden) s.before(sepBranch(k++ % 2)); });

    // Confirmar: rama de olivo asomando por una esquina
    $('confirmar').append(artImg('rama-olivo', 'tx rsvp-art', true));

    // Pie: esquinas botánicas y «con Luca»
    var foot = document.querySelector('footer.foot');
    if (art['esquina']) {
      foot.append(artImg('esquina', 'tx foot-corner left', true), artImg('esquina', 'tx foot-corner right', true));
    }
    foot.querySelector('.inner').append(el('p', 'tx tt-luca', 'con Luca'));
  }
  function parallax(box, layer, amp, scale) {
    return function () {
      var r = box.getBoundingClientRect(), vh = innerHeight;
      if (r.bottom < -80 || r.top > vh + 80) return;
      var p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2)));
      layer.style.transform = 'translate3d(0,' + (-p * amp * r.height).toFixed(1) + 'px,0)' + (scale ? ' scale(' + scale + ')' : '');
    };
  }
  // Línea de tiempo: el «frente» baja con el scroll y NUNCA retrocede (coordenadas de documento), así cada hito
  // aparece una sola vez al entrar en pantalla. Si con un scroll rápido ya quedó por encima de la pantalla,
  // se muestra al instante (clase snap, sin transición) para que no se quede a medias ni oculto.
  function timelineFx(ol) {
    var items = Array.prototype.slice.call(ol.children), best = 0;
    return function () {
      var first = items[0] && items[0].querySelector('.tl-dot');
      if (!first) return;
      var r = ol.getBoundingClientRect(), sy = window.pageYOffset || 0;
      best = Math.max(best, sy + innerHeight * .85);
      var firstY = first.getBoundingClientRect().top + 7.5 + sy, endY = r.bottom + sy, all = true;
      items.forEach(function (li) {
        if (li.classList.contains('in')) return;
        var d = li.querySelector('.tl-dot').getBoundingClientRect();
        if (d.top + 7.5 + sy <= best) {
          if (li.getBoundingClientRect().bottom < 0) li.classList.add('snap');
          li.classList.add('in');
        } else all = false;
      });
      ol.style.setProperty('--tl', (all ? 1 : clamp01((best - firstY) / Math.max(1, endY - firstY))).toFixed(3));
    };
  }
  function effectsTinta() {
    var band = document.querySelector('.band');
    // Parallax suave (solo con movimiento permitido)
    if (!REDUCED) {
      var cnt = $('cuando'), cbg = cnt.querySelector('.count-bg');
      if (cbg) FX.push(parallax(cnt, cbg, .13));
      if (band) FX.push(parallax(band, band.querySelector('img'), .07, 1.15));
      var ol = $('program');
      if (ol.children.length) { ol.classList.add('fx'); FX.push(timelineFx(ol)); }
      var inks = Array.prototype.slice.call(document.querySelectorAll('.ink-r')).filter(function (n) { var t = n.getBoundingClientRect().top; if (t > innerHeight * .95) { n.classList.add('ink-pending'); return true; } return false; });
      watch(inks, { threshold: .15 }, function (n, on, io) { if (on) { n.classList.remove('ink-pending'); if (io) io.unobserve(n); } });
    }
    // De blanco y negro a color al entrar en pantalla (banda y mosaico)
    if (band) watch([band], { threshold: .5 }, function (n, on, io) { if (on) { n.classList.add('on'); if (io) io.unobserve(n); } });
    watch(Array.prototype.slice.call(document.querySelectorAll('.gallery button')), { threshold: .5 }, function (n, on, io) { if (on) { n.classList.add('in'); if (io) io.unobserve(n); } });
    fxSchedule();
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

  /* ---------- Formulario por pasos ----------
     Modelo: la persona invitada («titular») confirma por todo su grupo. Solo escribe su nombre; los acompañantes,
     los menús infantiles y el autobús (ida / vuelta) son números con botones − / +. */
  var W = null;
  function splitName(full) { var p = String(full || '').trim().split(/\s+/); return { nombre: p.shift() || '', apellido: p.join(' ') }; }
  function maxCompanions() { return invite ? Math.max(0, invite.max - 1) : MAX_COMPANIONS; }
  function initWizard() {
    var t, r = response && response.titular ? response : null;
    if (r) t = { nombre: r.titular.nombre || '', apellido: r.titular.apellido || '' };
    else if (invite && invite.names.length) t = splitName(invite.names[0]);
    else t = { nombre: '', apellido: '' };
    t.fixed = !!invite && !!t.nombre; t.editName = false;
    // Con invitación personal, si trae varios nombres se propone ese número de acompañantes
    var acomp = r ? (+r.acompanantes || 0) : (invite ? Math.max(0, invite.names.length - 1) : 0);
    W = {
      step: 0, titular: t, asistencia: r ? r.asistencia : '', acomp: Math.min(acomp, maxCompanions()),
      infantil: r ? (+r.infantil || 0) : 0, dieta: r ? r.dieta || '' : '', busIda: r ? (+r.bus_ida || 0) : 0, busVuelta: r ? (+r.bus_vuelta || 0) : 0,
      cancion: (r && r.cancion) || '', comentarios: (r && r.comentarios) || '', errors: {}, sending: false
    };
  }
  function coming() { return !!W.asistencia && W.asistencia !== 'no'; }
  function total() { return 1 + W.acomp; }
  function clampParty() { W.infantil = Math.min(W.infantil, total()); W.busIda = Math.min(W.busIda, total()); W.busVuelta = Math.min(W.busVuelta, total()); }
  function steps() {
    var s = ['quien', 'asist'];
    if (coming()) { s.push('comida'); if (site.rsvp.bus) s.push('bus'); }
    s.push('extra', 'revisar');
    return s;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function chips(name, options, value, onChange, label) {
    var box = el('div', 'chips'); box.setAttribute('role', 'radiogroup');
    if (label) box.setAttribute('aria-label', label);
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
  // Contador con botones − / +: spinbutton accesible (flechas, Inicio/Fin) y objetivos táctiles grandes.
  // Se actualiza en su sitio (sin repintar el formulario) para no perder el foco al pulsar.
  var stepperSeq = 0;
  function stepper(label, value, min, max, onChange, hint) {
    var id = 'st' + (++stepperSeq), w = el('div', 'stepper-field');
    var lab = el('span', 'lbl', label); lab.id = id; w.append(lab);
    if (hint) w.append(el('span', 'hint', hint));
    var row = el('div', 'stepper'), minus = el('button', 'step-btn', '−'), plus = el('button', 'step-btn', '+'), val = el('div', 'step-val');
    minus.type = plus.type = 'button';
    minus.setAttribute('aria-label', 'Uno menos: ' + label); plus.setAttribute('aria-label', 'Uno más: ' + label);
    val.setAttribute('role', 'spinbutton'); val.tabIndex = 0; val.setAttribute('aria-labelledby', id);
    val.setAttribute('aria-valuemin', min); val.setAttribute('aria-valuemax', max);
    var cur = value;
    function set(v, silent) {
      cur = Math.max(min, Math.min(max, v));
      val.textContent = cur; val.setAttribute('aria-valuenow', cur);
      minus.disabled = cur <= min; plus.disabled = cur >= max;
      if (!silent) onChange(cur);
    }
    minus.addEventListener('click', function () { set(cur - 1); });
    plus.addEventListener('click', function () { set(cur + 1); });
    val.addEventListener('keydown', function (e) {
      var d = { ArrowUp: cur + 1, ArrowRight: cur + 1, ArrowDown: cur - 1, ArrowLeft: cur - 1, Home: min, End: max }[e.key];
      if (d === undefined) return;
      e.preventDefault(); set(d);
    });
    row.append(minus, val, plus); w.append(row);
    set(value, true);
    return { node: w, set: set };
  }

  function stepQuien(body) {
    var t = W.titular, card = el('div', 'person'), head = el('div', 'person-head');
    var showInputs = !t.fixed || t.editName;
    if (!showInputs) {   // con invitación personal se muestra el nombre (el título del paso ya dice «Tus datos»)
      head.append(el('span', 'person-name', (t.nombre + ' ' + t.apellido).trim()));
      var en = el('button', null, 'Corregir nombre'); en.type = 'button';
      en.addEventListener('click', function () { t.editName = true; renderWizard(); });
      head.append(en);
      card.append(head);
    }
    if (showInputs) {
      var two = el('div', 'two');
      two.append(textField('Nombre', t.nombre, function (v) { t.nombre = v; }, { auto: 'given-name', max: 60, err: W.errors.n }),
        textField(invite ? 'Apellidos (opcional)' : 'Apellidos', t.apellido, function (v) { t.apellido = v; }, { auto: 'family-name', max: 80, err: W.errors.a }));
      card.append(two);
    }
    body.append(card);
  }
  function stepAsist(body) {
    var opts = site.rsvp.split ? ATTEND_SPLIT : ATTEND_SIMPLE;
    var card = el('div', 'person');
    card.append(chips('asistencia', opts, W.asistencia, function (v) {
      W.asistencia = v; delete W.errors.s; clampParty(); renderWizard();
      var chk = $('rsvp-box').querySelector('.chips input:checked'); if (chk) chk.focus({ preventScroll: true });
    }, '¿Vendréis?'));
    if (W.errors.s) card.append(el('span', 'err', W.errors.s));
    body.append(card);
    if (coming() && maxCompanions() > 0) {
      var c2 = el('div', 'person');
      c2.append(stepper('Acompañantes (sin contarte a ti)', W.acomp, 0, maxCompanions(), function (v) { W.acomp = v; clampParty(); }).node);
      body.append(c2);
    }
  }
  function stepComida(body) {
    var card = el('div', 'person');
    card.append(stepper('¿Cuántos menús infantiles?', W.infantil, 0, total(), function (v) { W.infantil = v; }, total() === 1 ? 'Solo vienes tú' : 'De ' + total() + ' personas').node);
    card.append(textField('Alergias, intolerancias o dietas (opcional)', W.dieta, function (v) { W.dieta = v; }, { placeholder: 'Por ejemplo: 1 celíaco, 1 vegetariano', max: 300 }));
    body.append(card);
  }
  // Autobús: cuántos van a la ida y cuántos a la vuelta (así uno puede ir y no volver)
  function stepBus(body) {
    var t = total();
    if (site.rsvp.busText) body.append(el('p', 'wiz-hint', site.rsvp.busText));
    var card = el('div', 'person');
    var hint = t === 1 ? 'Solo vienes tú' : 'De ' + t + ' personas';
    var ida = stepper('¿Cuántos a la IDA?', W.busIda, 0, t, function (v) { W.busIda = v; }, hint);
    var vuelta = stepper('¿Cuántos a la VUELTA?', W.busVuelta, 0, t, function (v) { W.busVuelta = v; }, hint);
    var quick = el('div', 'quick');
    var all = el('button', 'btn ghost', t === 1 ? 'Ida y vuelta' : 'Todos ida y vuelta'), none = el('button', 'btn ghost', t === 1 ? 'No lo usaré' : 'Nadie lo usará');
    all.type = none.type = 'button';
    all.addEventListener('click', function () { W.busIda = W.busVuelta = t; ida.set(t, true); vuelta.set(t, true); });
    none.addEventListener('click', function () { W.busIda = W.busVuelta = 0; ida.set(0, true); vuelta.set(0, true); });
    quick.append(all, none);
    card.append(ida.node, vuelta.node);
    body.append(card, quick);
  }
  function stepExtra(body) {
    if (site.rsvp.song && coming()) body.append(textField('¿Qué canción no puede faltar en la fiesta?', W.cancion, function (v) { W.cancion = v; }, { placeholder: 'Canción y artista', max: 160 }));
    body.append(textField(coming() ? 'Un mensaje para Fran y Bea (opcional)' : 'Os echaremos de menos. ¿Queréis dejarles un mensaje? (opcional)', W.comentarios, function (v) { W.comentarios = v; }, { area: true, max: 1500 }));
  }
  function attendLabel(v) { var l = {}; (site.rsvp.split ? ATTEND_SPLIT : ATTEND_SIMPLE).forEach(function (o) { l[o[0]] = o[1]; }); return l[v] || ''; }
  function whoLine(t, acomp) { return (t.nombre + ' ' + t.apellido).trim() + (acomp > 0 ? ' + ' + plural(acomp, 'acompañante', 'acompañantes') : ''); }
  function busLine(ida, vuelta) { return ida || vuelta ? ida + ' ida, ' + vuelta + ' vuelta' : 'Nadie'; }
  function stepRevisar(body) {
    var ul = el('ul', 'summary');
    function row(a, b) { var li = el('li'); li.append(el('span', null, a), el('span', null, b)); ul.append(li); }
    row(whoLine(W.titular, coming() ? W.acomp : 0), attendLabel(W.asistencia));
    if (coming()) {
      if (W.infantil) row('Menús infantiles', String(W.infantil));
      if (W.dieta.trim()) row('Alergias o dietas', W.dieta.trim());
      if (site.rsvp.bus) row('Autobús', busLine(W.busIda, W.busVuelta));
      if (W.cancion) row('Canción', W.cancion);
    }
    body.append(ul);
  }
  var STEP_TITLES = {
    quien: function () { return 'Tus datos'; },
    asist: function () { return '¿Vendréis?'; },
    comida: function () { return 'La comida'; },
    bus: function () { return 'Autobús'; },
    extra: function () { return 'Para terminar'; },
    revisar: function () { return '¿Está todo bien?'; }
  };
  var STEP_HINTS = {
    quien: function () { return invite ? 'Vuestra invitación es para ' + invite.max + (invite.max === 1 ? ' persona' : ' personas') + '.' : 'Tú confirmas por todos los que vengáis juntos.'; },
    asist: function () { return 'Contesta por todo el grupo.'; },
    comida: function () { return 'Así se lo contamos al catering.'; },
    bus: function () { return 'Dinos cuántos lo usaréis para ir y cuántos para volver.'; },
    extra: function () { return ''; },
    revisar: function () { return 'Revisadlo y enviadlo. Podréis cambiarlo más adelante.'; }
  };
  function validate(step) {
    W.errors = {};
    if (step === 'quien') {
      if (!W.titular.nombre.trim()) W.errors.n = 'Falta el nombre';
      if (!invite && !W.titular.apellido.trim()) W.errors.a = 'Faltan los apellidos';
    }
    if (step === 'asist' && !W.asistencia) W.errors.s = 'Elige una opción';
    return !Object.keys(W.errors).length;
  }

  function renderWizard() {
    var box = $('rsvp-box'); box.textContent = '';
    clampParty();
    var s = steps(); if (W.step >= s.length) W.step = s.length - 1;
    var step = s[W.step];
    var wiz = el('div', 'wiz'); wiz.id = 'wiz';
    var bar = el('div', 'wiz-steps'); s.forEach(function (_, i) { bar.append(el('i', i <= W.step ? 'on' : '')); }); bar.setAttribute('aria-hidden', 'true');
    wiz.append(bar, el('h3', 'wiz-title', STEP_TITLES[step]()));
    var hint = STEP_HINTS[step](); if (hint) wiz.append(el('p', 'wiz-hint', hint));
    var body = el('div', 'wiz-body');
    ({ quien: stepQuien, asist: stepAsist, comida: stepComida, bus: stepBus, extra: stepExtra, revisar: stepRevisar })[step](body);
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
  // Al cambiar de paso se vuelve al inicio del formulario (justo bajo la barra superior) y el foco va al título
  function focusWizard() {
    var w = $('wiz'); if (!w) return;
    var r = w.getBoundingClientRect();
    if (r.top < 56 || r.top > 120) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var t = w.querySelector('.wiz-title'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }
  function submit() {
    var c = coming(), bus = site.rsvp.bus && c;
    clampParty();
    var payload = {
      code: invite ? invite.code : '',
      edit: invite ? '' : getToken(),
      titular: { nombre: W.titular.nombre.trim(), apellido: W.titular.apellido.trim() },
      asistencia: W.asistencia,
      acompanantes: c ? W.acomp : 0,
      infantil: c ? W.infantil : 0,
      dieta: c ? W.dieta.trim() : '',
      bus_ida: bus ? W.busIda : 0,
      bus_vuelta: bus ? W.busVuelta : 0,
      cancion: c && site.rsvp.song ? W.cancion.trim() : '',
      comentarios: W.comentarios.trim(),
      website: ($('website') || {}).value || ''
    };
    W.sending = true; W.serverError = ''; renderWizard();
    src.submit(payload).then(function (d) {
      if (!invite && d && d.edit) setToken(d.edit);
      response = { titular: payload.titular, asistencia: payload.asistencia, acompanantes: payload.acompanantes, infantil: payload.infantil, dieta: payload.dieta,
        bus_ida: payload.bus_ida, bus_vuelta: payload.bus_vuelta, cancion: payload.cancion, comentarios: payload.comentarios, updatedAt: new Date().toISOString() };
      renderDone();
    }).catch(function (e) {
      W.sending = false;
      W.serverError = e.fields ? 'Revisa los datos: ' + Object.keys(e.fields).map(function (k) { return e.fields[k]; }).join(' · ') : (e.message || 'No se pudo enviar. Inténtalo de nuevo.');
      renderWizard();
    });
  }
  function renderDone() {
    var box = $('rsvp-box'); box.textContent = '';
    var who = invite ? invite.label : response.titular.nombre;
    var yes = response.asistencia !== 'no';
    var wiz = el('div', 'wiz done');
    wiz.append(el('p', 'big', yes ? '¡Qué ilusión, ' + who + '!' : '¡Gracias por avisar, ' + who + '!'),
      el('p', 'lead', yes ? (f('date') ? 'Nos vemos el ' + longDate(f('date')) + '. Guardadlo en el calendario:' : '¡Qué ganas de veros!') : 'Os echaremos de menos. ¡Brindaremos por vosotros!'));
    if (yes) { var cal = calButtons(); if (cal) wiz.append(cal); }
    var again = el('button', 'btn link', canEdit() ? 'Cambiar mi respuesta' : 'Enviar otra confirmación'); again.type = 'button';
    again.addEventListener('click', function () { if (!canEdit()) response = null; initWizard(); renderWizard(); focusWizard(); });
    wiz.append(again, otherPersonButton());
    box.append(wiz);
    wiz.scrollIntoView({ behavior: 'smooth', block: 'center' });
    renderHero(document.body.dataset.style);
  }
  function renderAnswered() {
    var box = $('rsvp-box'); box.textContent = '';
    var wiz = el('div', 'wiz'), r = response, yes = r.asistencia !== 'no';
    var when = r.updatedAt ? new Date(r.updatedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : '';
    wiz.append(el('h3', 'wiz-title', yes ? '¡Ya contamos con vosotros!' : 'Ya nos avisasteis'));
    var a = el('div', 'answered');
    a.append(el('p', null, 'Respuesta' + (when ? ' del ' + when : '') + ':'));
    var what = { todo: 'a todo', ceremonia: 'solo ceremonia', banquete: 'solo banquete' };
    a.append(el('p', null, '· ' + whoLine(r.titular, yes ? r.acompanantes : 0) + ' — ' + (yes ? what[r.asistencia] || '' : 'no podrá ir')));
    if (yes && r.infantil) a.append(el('p', null, '· ' + plural(r.infantil, 'menú infantil', 'menús infantiles')));
    if (yes && r.dieta) a.append(el('p', null, '· Alergias o dietas: ' + r.dieta));
    if (yes && site.rsvp.bus) a.append(el('p', null, '· Autobús: ' + busLine(r.bus_ida, r.bus_vuelta)));
    wiz.append(a);
    if (yes) { var cal = calButtons(); if (cal) wiz.append(cal); }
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
    ['foto', 'papel', 'luca', 'tinta'].forEach(function (s) {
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
    var style = pickStyle();
    cleanupTinta(); heroBuilt = false; heroInk = null; document.body.classList.remove('ready');
    document.body.dataset.style = style;
    var th = B.applyTheme(document.documentElement, (PREVIEW && B.hashParam('p')) || site.palette, (PREVIEW && B.hashParam('t')) || site.type);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = style === 'tinta' ? '#ffffff' : th.pal.t.moss;
    renderHero(style); renderCountdown(); renderContent(); renderRsvp(); renderGuestPhotos(); renderTestbar(style);
    if (style === 'tinta') decorateTinta();
    onScroll();
  }

  /* ---------- Arranque ---------- */
  document.documentElement.classList.add('js');
  var app = document.getElementById('app') || document.body;
  app.innerHTML = SKELETON;
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('scroll', fxSchedule, { passive: true });
  addEventListener('resize', fxSchedule, { passive: true });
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
      // En «tinta» se comprueba antes qué ilustraciones opcionales existen
      return (pickStyle() === 'tinta' ? probeArt() : Promise.resolve()).then(function () { return res; });
    }).then(function (res) {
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
        document.body.classList.add('ready');
        if (isTinta()) { effectsTinta(); if (heroInk) heroInk.run(); }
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
