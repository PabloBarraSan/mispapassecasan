/* Datos y utilidades compartidas por la propuesta (index.html) y la web completa (version.html). */
(function () {
  'use strict';

  // Cada paleta usa exactamente las claves de `tokens` en js/styles.js
  var PALETTES = [
    { id: 'pinar', name: 'Pinar', desc: 'Sacada de vuestras fotos: marrón, pino y luz de tarde', t: { ink:'#2a2118', inkSoft:'#5c4d3f', paper:'#f8f3ea', paperDeep:'#ece2d2', sage:'#7f8b62', sageDeep:'#5b6844', moss:'#4a3426', coral:'#b4703c', gold:'#d4b06e' } },
    { id: 'actual', name: 'Bosque', desc: 'Verde salvia, crema y coral (la de ahora)', t: { ink:'#14221c', inkSoft:'#3d4f45', paper:'#f6f3ec', paperDeep:'#ebe4d6', sage:'#5f7a68', sageDeep:'#3e5a4a', moss:'#1e3a2f', coral:'#c45c4a', gold:'#c4a35a' } },
    { id: 'olivo', name: 'Olivo y limón', desc: 'Verde oliva con amarillo mostaza', t: { ink:'#24251c', inkSoft:'#545642', paper:'#f8f5e9', paperDeep:'#ece6cf', sage:'#80833f', sageDeep:'#5f6233', moss:'#3b3d1f', coral:'#c58f12', gold:'#e0bd4f' } },
    { id: 'mar', name: 'Mediterráneo', desc: 'Azul mar con toques de teja', t: { ink:'#14233a', inkSoft:'#3f5068', paper:'#f7f4ee', paperDeep:'#e4ebf1', sage:'#4f7ea8', sageDeep:'#2c5a86', moss:'#173a5e', coral:'#c9643c', gold:'#e0b064' } },
    { id: 'rosa', name: 'Rosa y burdeos', desc: 'Rosa empolvado, romántico', t: { ink:'#2e1a1f', inkSoft:'#6a4c53', paper:'#fbf5f2', paperDeep:'#f2e2dc', sage:'#b9808a', sageDeep:'#9c5a64', moss:'#5c1f2c', coral:'#b0405a', gold:'#c9a36a' } },
    { id: 'noche', name: 'Noche y dorado', desc: 'Azul noche elegante con oro', t: { ink:'#1a1d2b', inkSoft:'#4a4f66', paper:'#f5f2ea', paperDeep:'#e8e2d3', sage:'#6b7394', sageDeep:'#3d4466', moss:'#1c2240', coral:'#b8892c', gold:'#d9b45c' } },
    { id: 'lavanda', name: 'Lavanda de campo', desc: 'Lila suave con melocotón', t: { ink:'#2a2433', inkSoft:'#5d556b', paper:'#f7f5f8', paperDeep:'#ebe6ef', sage:'#8f80ab', sageDeep:'#6e5f8c', moss:'#3e3358', coral:'#cf7a5a', gold:'#c7b27a' } }
  ];
  var TYPES = [
    { id: 'clasica', name: 'Clásica y fina', desc: 'Elegante, de toda la vida', display: '"Cormorant Garamond", Georgia, serif', body: '"Jost", "Helvetica Neue", sans-serif' },
    { id: 'actual', name: 'Moderna con carácter', desc: 'La de ahora', display: '"Fraunces", Georgia, serif', body: '"Sora", "Helvetica Neue", sans-serif' },
    { id: 'revista', name: 'De revista', desc: 'Contrastada y con presencia', display: '"DM Serif Display", Georgia, serif', body: '"DM Sans", "Helvetica Neue", sans-serif' },
    { id: 'cercana', name: 'Cercana y redonda', desc: 'Amable y familiar', display: '"Young Serif", Georgia, serif', body: '"Nunito", "Helvetica Neue", sans-serif' },
    { id: 'caligrafia', name: 'Caligrafía', desc: 'Letra de invitación escrita a mano', display: '"Pinyon Script", "Brush Script MT", cursive', body: '"Lora", Georgia, serif' }
  ];
  var STYLES = [
    { id: 'foto', name: 'Foto a pantalla completa', desc: 'Vuestra foto grande de fondo' },
    { id: 'papel', name: 'Invitación de papel', desc: 'Tarjeta clásica con la foto en arco' },
    { id: 'luca', name: 'La invitación de Luca', desc: 'Polaroid, letra a mano y sus dibujos' },
    { id: 'tinta', name: 'Tinta y aguada', desc: 'Blanco y negro con ilustraciones a tinta' }
  ];
  var ATTEND = { todo: '¡Sí, a todo!', ceremonia: 'Solo a la ceremonia', banquete: 'Solo al banquete', no: 'No podré ir' };
  var BUS = { no: 'No', ida: 'Solo ida', vuelta: 'Solo vuelta', ida_vuelta: 'Ida y vuelta' };
  var MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

  var KEY = (location.hash.match(/k=([A-Za-z0-9_-]+)/) || [])[1] || '';
  var API = './api.php';

  function hashParam(name) { var m = location.hash.match(new RegExp('[#&]' + name + '=([^&]+)')); return m ? decodeURIComponent(m[1]) : ''; }

  function api(action, opts) {
    opts = opts || {};
    var headers = { 'X-Propuesta-Key': KEY };
    if (opts.json) headers['Content-Type'] = 'application/json';
    return fetch(API + '?a=' + action + (opts.query || ''), {
      method: opts.json ? 'POST' : 'GET', headers: headers, cache: 'no-store',
      body: opts.json ? JSON.stringify(opts.json) : undefined
    }).then(function (r) {
      if (opts.blob) { if (!r.ok) throw new Error('foto'); return r.blob(); }
      return r.json().catch(function () { return { ok: false, error: 'Respuesta inesperada del servidor' }; }).then(function (d) {
        if (!r.ok || !d.ok) { var e = new Error(d.error || 'Error ' + r.status); e.fields = d.fields; throw e; }
        return d;
      });
    });
  }

  var blobUrls = {};
  function photoUrl(p) {
    if (blobUrls[p.id]) return Promise.resolve(blobUrls[p.id]);
    return api('photo', { query: '&id=' + p.id, blob: true }).then(function (b) { blobUrls[p.id] = URL.createObjectURL(b); return blobUrls[p.id]; });
  }

  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }
  function longDate(v) { if (!v) return ''; var p = v.split('-'); return (+p[2]) + ' de ' + MONTHS[(+p[1]) - 1] + ' de ' + p[0]; }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function applyTheme(node, paletteId, typeId) {
    var pal = find(PALETTES, paletteId), typ = find(TYPES, typeId);
    Object.keys(pal.t).forEach(function (k) { node.style.setProperty('--p-' + k, pal.t[k]); });
    node.style.setProperty('--p-display', typ.display);
    node.style.setProperty('--p-body', typ.body);
    return { pal: pal, typ: typ };
  }
  function versionUrl(v, extra) { return './version.html#k=' + KEY + (v ? '&v=' + v : '') + (extra || ''); }

  window.Boda = {
    PALETTES: PALETTES, TYPES: TYPES, STYLES: STYLES, ATTEND: ATTEND, BUS: BUS,
    KEY: KEY, api: api, photoUrl: photoUrl, blobUrls: blobUrls, find: find, longDate: longDate, el: el,
    applyTheme: applyTheme, hashParam: hashParam, versionUrl: versionUrl
  };
})();
