(function () {
  var SB_BASE = 'https://qzmhvuctgjvvqtybxmzo.supabase.co/rest/v1/';
  var SB_KEY = 'sb_publishable_DDJ4rscV8KgwsdYVGFJ2RQ_z1Y_ta2Y';

  function leggi(query, tabella) {
    return fetch(SB_BASE + (tabella || 'links') + '?' + query, { headers: { apikey: SB_KEY } }).then(function (r) {
      if (!r.ok) { throw new Error('HTTP ' + r.status); }
      return r.json();
    });
  }
  function compatta(s) {
    return String(s || '').replace(/[\s\u00a0]+/g, ' ').replace(/^ | $/g, '');
  }
  function ottimizzaImmagine(url, w) {
    if (!url) { return ''; }
    if (url.indexOf('res.cloudinary.com') >= 0 && url.indexOf('/upload/') >= 0) {
      // Cloudinary fa tutto in CDN: nessun proxy, molto più veloce
      return url.replace('/upload/', '/upload/w_' + w + ',c_limit,f_auto,q_auto/');
    }
    return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=' + w + '&output=webp&q=80&default=' + encodeURIComponent(url);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== null && text !== undefined) { e.textContent = text; }
    return e;
  }

  var NO_IMG = 'https://res.cloudinary.com/diqe1lbox/image/upload/v1784743885/paese-montagna-placeholder_re7c5k.svg';
  var LOC_LABELS = {
    province: { nome: 'Nome', sigla: 'Sigla', regione: 'Regione' },
    comuni: { nome: 'Nome', provincia: 'Provincia', provincia_id: 'Provincia (ID)', regione: 'Regione', altitudine: 'Altitudine' },
    frazioni: { nome: 'Nome', comune: 'Comune', comune_id: 'Comune (ID)', provincia: 'Provincia', regione: 'Regione' }
  };
  var LOC_SKIP = { nome: 1, testo: 1, html: 1, url: 1, detail_url: 1, id: 1 };
  var locCache = {};
  var locBd = null;
  var locLb = null;

  function locHas(v) { return v !== null && v !== undefined && v !== ''; }
  function locImg(url, w) {
    if (!url || String(url).indexOf('data:') === 0) { return url; }
    return ottimizzaImmagine(url, w);
  }
  function chiudiLocalita() {
    if (locBd) { locBd.classList.remove('bslg-open'); }
  }
  function lightboxLoc(url) {
    if (window.apriLightbox) { window.apriLightbox(url); }
  }
  function xLoc() {
    var x = el('button', 'bslg-loc-x', '\u00d7');
    x.type = 'button';
    x.setAttribute('aria-label', 'Chiudi');
    x.addEventListener('click', chiudiLocalita);
    return x;
  }
  function assicuraLightbox() {
    if (locLb) { return locLb; }
    locLb = el('div');
    locLb.id = 'bslg-loc-lb';
    locLb.appendChild(document.createElement('img'));
    locLb.appendChild(el('div', 'bslg-lb-spinner'));
    locLb.addEventListener('click', function () { locLb.classList.remove('bslg-open'); });
    document.body.appendChild(locLb);
    return locLb;
  }
  window.apriLightbox = function (url) {
    if (!url) { return; }
    var lb = assicuraLightbox();
    var img = lb.firstChild;
    // Larghezza reale del viewport, non 1600 fisso (più veloce su mobile)
    var vw = window.innerWidth || 1200;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.min(2400, Math.max(1200, Math.round(vw * dpr)));
    var target = locImg(url, w);

    lb.classList.add('bslg-open');

    // Già caricata e mostrata prima? Riapri senza ri-scaricare
    if (img.getAttribute('data-loaded') === target) { return; }

    img.removeAttribute('data-loaded');
    img.removeAttribute('src');
    img.alt = '';
    lb.classList.add('bslg-loading');

    var pre = new Image();
    pre.onload = function () {
      img.src = target;
      img.setAttribute('data-loaded', target);
      lb.classList.remove('bslg-loading');
    };
    pre.onerror = function () {
      // Fallback: se il proxy/CDN fallisce, prova l'originale
      img.src = url;
      img.setAttribute('data-loaded', url);
      lb.classList.remove('bslg-loading');
    };
    pre.src = target;
  };
  document.addEventListener('keydown', function (e) {
    if (e.keyCode !== 27) { return; }
    if (locLb && locLb.classList.contains('bslg-open')) { locLb.classList.remove('bslg-open'); return; }
    if (locBd && locBd.classList.contains('bslg-open')) { chiudiLocalita(); }
  });
  function guscioLoc() {
    if (locBd) { return; }
    locBd = el('div');
    locBd.id = 'bslg-loc-bd';
    var mod = el('div');
    mod.id = 'bslg-loc-modal';
    locBd.appendChild(mod);
    locBd.addEventListener('click', function (e) { if (e.target === locBd) { chiudiLocalita(); } });
    document.body.appendChild(locBd);
    assicuraLightbox();
  }
  function messaggioLoc(testo) {
    var mod = locBd.firstChild;
    mod.innerHTML = '';
    mod.appendChild(xLoc());
    mod.appendChild(el('div', 'bslg-loc-empty', testo));
  }
  function renderLoc(tab, row, imgs) {
    var mod = locBd.firstChild;
    var labels = LOC_LABELS[tab] || {};
    var foto = imgs.filter(function (r) { return r.tipo !== 'pdf'; });
    mod.innerHTML = '';
    var hero = el('div', 'bslg-loc-hero');
    var him = document.createElement('img');
    him.src = locImg(foto.length ? foto[0].url : NO_IMG, 700);
    him.alt = '';
    if (foto.length) { him.addEventListener('click', function () { lightboxLoc(foto[0].url); }); }
    hero.appendChild(him);
    hero.appendChild(xLoc());
    mod.appendChild(hero);
    var body = el('div', 'bslg-loc-body');
    body.appendChild(el('h2', null, String(row.nome || 'Dettaglio')));
    var keys = Object.keys(row), rid = {}, cols = [];
    keys.forEach(function (k) {
      if (k.length > 3 && k.substring(k.length - 3) === '_id') {
        var base = k.substring(0, k.length - 3);
        if (locHas(row[base]) || String(row[base]) === String(row[k])) { rid[k] = true; }
      }
    });
    keys.forEach(function (k) {
      if (LOC_SKIP[k] || rid[k] || !locHas(row[k])) { return; }
      var lbl = labels[k] || k;
      if (k.length > 3 && k.substring(k.length - 3) === '_id' && !locHas(row[k.substring(0, k.length - 3)])) {
        lbl = lbl.split(' (ID)').join('');
      }
      cols.push({ label: lbl, v: row[k] });
    });
    if (cols.length) {
      var meta = el('div', 'bslg-loc-meta');
      cols.forEach(function (c) {
        var it = el('div');
        it.appendChild(el('div', 'bslg-loc-lbl', c.label));
        it.appendChild(el('div', 'bslg-loc-val', String(c.v)));
        meta.appendChild(it);
      });
      body.appendChild(meta);
    }
    if (row.testo) {
      var tt = String(row.testo);
      var tHtml = tt.indexOf('<') !== -1 && tt.indexOf('>') !== -1;
      var tb = el('div', tHtml ? 'bslg-loc-html' : 'bslg-loc-long');
      if (tHtml) {
        tb.innerHTML = tt;
        var vuoti = tb.querySelectorAll('p'), vi;
        for (vi = 0; vi < vuoti.length; vi++) {
          if (!compatta(vuoti[vi].textContent) && !vuoti[vi].querySelector('img')) { vuoti[vi].parentNode.removeChild(vuoti[vi]); }
        }
      } else { tb.textContent = tt; }
      body.appendChild(tb);
    }
    if (row.html) {
      var h = el('div', 'bslg-loc-html');
      h.innerHTML = String(row.html);
      body.appendChild(h);
    }
    if (foto.length > 1) {
      var gal = el('div', 'bslg-loc-gal');
      foto.slice(1).forEach(function (r) {
        var im = document.createElement('img');
        im.src = locImg(r.url, 300);
        im.alt = r.didascalia || '';
        im.loading = 'lazy';
        im.addEventListener('click', function () { lightboxLoc(r.url); });
        gal.appendChild(im);
      });
      body.appendChild(gal);
    }
    mod.appendChild(body);
  }
  function apriLocalita(tipo, id) {
    if (!tipo || !id) { return; }
    var tab = tipo === 'comune' ? 'comuni' : (tipo === 'frazione' ? 'frazioni' : (tipo === 'provincia' ? 'province' : tipo));
    if (!LOC_LABELS[tab]) { console.warn('[BSLG] tipo localita sconosciuto:', tipo); return; }
    guscioLoc();
    messaggioLoc('Caricamento...');
    locBd.classList.add('bslg-open');
    var chiave = tab + ':' + id;
    if (locCache[chiave]) { renderLoc(tab, locCache[chiave].row, locCache[chiave].imgs); return; }
    var eid = encodeURIComponent(id);
    Promise.all([
      leggi('select=*&id=eq.' + eid, tab),
      leggi('select=*&ref_collection=eq.' + tab + '&ref_id=eq.' + eid + '&order=ordine.asc', 'immagini').catch(function () { return []; })
    ]).then(function (res) {
      if (!res[0].length) { messaggioLoc('Localita non trovata.'); return; }
      locCache[chiave] = { row: res[0][0], imgs: res[1] };
      renderLoc(tab, res[0][0], res[1]);
    }).catch(function (e) {
      console.error('[BSLG] localita', e);
      messaggioLoc('Errore nel caricamento: ' + e.message);
    });
  }
  window.apriModaleLocalita = apriLocalita;
})();

// Barra di navigazione del footer: menu a tendina su mobile
document.addEventListener('click', function (ev) {
  var nav = document.querySelector('.bsl-nav');
  if (!nav) { return; }
  var t = ev.target, btn = false, link = false;
  while (t && t !== document) {
    if (t.nodeType === 1 && t.classList) {
      if (t.classList.contains('bsl-nav-btn')) { btn = t; break; }
      if (t.tagName === 'A' && nav.contains(t)) { link = true; break; }
    }
    t = t.parentNode;
  }
  if (btn) { var open = nav.classList.toggle('bsl-open'); btn.setAttribute('aria-expanded', String(open)); return; }
  if (link || !nav.contains(ev.target)) { nav.classList.remove('bsl-open'); }
});

// Nomi di localita nelle card dei feed: aprono la modale della localita
document.addEventListener('click', function (ev) {
  var t = ev.target;
  while (t && t !== document) {
    if (t.nodeType === 1 && t.classList && t.classList.contains('mag-card-pin') && t.getAttribute('data-id')) {
      ev.preventDefault();
      if (window.apriModaleLocalita) { window.apriModaleLocalita(t.getAttribute('data-tipo'), t.getAttribute('data-id')); }
      return;
    }
    t = t.parentNode;
  }
});
// Qualsiasi elemento con data-full (hero oppure prima <img> del contenuto):
// click → lightbox a grandezza naturale
document.addEventListener('click', function (ev) {
  var t = ev.target;
  if (!t || t.nodeType !== 1) { return; }
  // se il click è dentro un link "vero" (non un'ancora), lascia passare
  var a = t.closest && t.closest('a[href]');
  if (a) {
    var href = a.getAttribute('href');
    if (href && href.charAt(0) !== '#') { return; }
  }
  // risale fino all'antenato con data-full
  var node = t;
  while (node && node !== document) {
    if (node.nodeType === 1 && node.getAttribute && node.getAttribute('data-full')) {
      ev.preventDefault();
      if (window.apriLightbox) { window.apriLightbox(node.getAttribute('data-full')); }
      return;
    }
    node = node.parentNode;
  }
});