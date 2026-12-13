import { cardFeed } from '/scripts/componenti/card-feed.js';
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
// Sull'osservatorio la modale completa; su blog e articoli solo la scheda della località
      var _apri = document.querySelector('.mag-oss') ? window.apriModaleLocalita : window.apriModaleLocalitaSoloTesti;
      if (_apri) { _apri(t.getAttribute('data-tipo'), t.getAttribute('data-id')); }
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
// =====================================================
// PAGINAZIONE ASINCRONA DEI FEED LATERALI
// =====================================================

// Funzioni di supporto copiate da layout.js per ricreare le card lato client
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function testoPiano(html) { return String(html || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
function dataIso(d) { if (!d) return null; var s = String(d).trim(); var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3]; m = s.match(/^(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})$/); if (m) return m[3] + '-' + m[2] + '-' + m[1]; return null; }
function tipoDa(blog) {
  var k = String(blog || '').trim().toUpperCase();
  var map = {
    "FESTIVAL 2026 L'AQUILA": 'eventi', 'FESTIVAL 2026 TERAMO': 'eventi', 'FESTIVAL 2026 RIETI': 'eventi',
    'FESTIVAL 2026 ASCOLI PICENO': 'eventi', 'FESTIVAL 2026 FUORI ZONA': 'eventi', 'FESTIVAL EVENTI ONLINE': 'eventi',
    'EVENTI': 'eventi', 'FESTIVAL 2026 BLOG': 'articoli', 'CRONACHE DALLA LAGA': 'articoli', 'BLOG': 'articoli', 'PUBBLICAZIONI': 'pubblicazioni'
  };
  return map[k] || 'articoli';
}
function thumbCard(url) {
  if (!url) return '';
  if (url.indexOf('res.cloudinary.com') >= 0 && url.indexOf('/upload/') >= 0 && url.indexOf('w_400,') < 0) {
    return url.replace('/upload/', '/upload/w_400,c_limit,f_auto,q_auto/');
  }
  if (url.indexOf('wsrv.nl') >= 0) return url;
  return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=400&output=webp&q=80&default=' + encodeURIComponent(url);
}
function urlContenuto(a) {
  var u = String(a.url || '').trim();
  if (a.page_slug && (!u || /[?&](page|slug)=/.test(u))) return 'https://magazine.borghiesentieridellalaga.it/' + tipoDa(a.blog) + '/' + a.page_slug;
  if (/^https?:\/\//i.test(u)) return u;
  return 'https://www.borghiesentieridellalaga.it' + (u.charAt(0) === '/' ? u : '/' + u);
}
function localitaCard(articolo) {
  var arr = Array.isArray(articolo.links_localita) ? articolo.links_localita.slice() : [];
  arr.sort(function(a, b) { return (a.ordine || 0) - (b.ordine || 0); });
  var pin = [];
  arr.forEach(function(ll) {
    var t = null, tipo = '', icona = '';
    if (ll.frazioni && ll.frazioni.nome) { t = ll.frazioni; tipo = 'frazione'; icona = '🏠'; }
    else if (ll.comuni && ll.comuni.nome) { t = ll.comuni; tipo = 'comune'; icona = '🏢'; }
    else if (ll.province && ll.province.nome) { t = ll.province; tipo = 'provincia'; icona = '🌐'; }
    if (!t) return;
    var testo = esc(icona + ' ' + t.nome);
    if (t.detail_url) pin.push('<a class="mag-card-pin" href="' + esc(t.detail_url) + '">' + testo + '</a>');
    else if (t.id) pin.push('<a class="mag-card-pin" href="#" data-tipo="' + tipo + '" data-id="' + esc(t.id) + '">' + testo + '</a>');
    else pin.push('<span class="mag-card-pin">' + testo + '</span>');
  });
  if (!pin.length) return '';
  return '<div class="mag-card-loc">' + pin.join('') + '</div>';
}
/*
function htmlCardCompatta(articolo) {
  if (!articolo) return '';
  var d = dataIso(articolo.dataevento);
  let data;
  if (articolo.text_time)
  	data = articolo.text_time;
  else	
  	data = d ? d.split('-').reverse().join('/') : '';
  var titolo = esc(testoPiano(articolo.titolo || ''));
  var eComunicato = /comunicato\s+stampa/i.test(testoPiano(articolo.titolo || '').replace(/\u00a0/g, ' ')) || tipoDa(articolo.blog) === 'pubblicazioni' && /comunicat/i.test(articolo.titolo || '');
  var correlati = Array.isArray(articolo.correlati) ? articolo.correlati.filter(Boolean) : [];
  var img = '', classeImg = 'mag-card-img';
  if (articolo.image) {
    img = '<img src="' + esc(thumbCard(articolo.image)) + '" alt="' + titolo + '" loading="lazy" decoding="async">';
  } else if (correlati.length) {
    classeImg += ' mag-corr n' + Math.min(correlati.length, 4);
    img = correlati.slice(0, 4).map(function(u) { return '<img src="' + esc(thumbCard(u)) + '" alt="" loading="lazy" decoding="async">'; }).join('');
  } else {
    classeImg += ' mag-noimg';
    img = '<span>\uD83C\uDFD4</span>';
  }
  if (eComunicato) img += '<div class="mag-watermark">COMUNICATO STAMPA</div>';
  var url = urlContenuto(articolo);
  // Genera le pillole degli extra (se presenti)
  let extraPills = '';
  const _extra = [];
  if (articolo.testimonianze_html && articolo.testimonianze_html.trim() !== '') _extra.push({ id: 'test', label: 'Testimonianze' });
  if (articolo.rassegna_stampa_html && articolo.rassegna_stampa_html.trim() !== '') _extra.push({ id: 'ras', label: 'Rassegna' });
  if (articolo.galleria_evento_html && articolo.galleria_evento_html.trim() !== '') _extra.push({ id: 'gal', label: 'Galleria' });
  if (articolo.generic_html && articolo.generic_html.trim() !== '') {
    // Per il generico, potremmo estrarre la label da #nomeHtml
    let label = 'Extra';
    try {
      const doc = new DOMParser().parseFromString(articolo.generic_html, 'text/html');
      const el = doc.getElementById('nomeHtml');
      if (el && el.textContent.trim()) label = el.textContent.trim();
    } catch(e) {}
    _extra.push({ id: 'gen', label: label });
  }

  if (_extra.length > 0) {
    extraPills = '<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; justify-content:center;">';
    _extra.forEach(p => {
      extraPills += `<span style="font-size:9px; font-weight:700; text-transform:uppercase; padding:2px 6px; border-radius:10px; background:#e8f4f0; color:#2d6b54; letter-spacing:0.5px;">${p.label}</span>`;
    });
    extraPills += '</div>';
  }  
 
  return '<div class="mag-card">'
    + '<a href="' + esc(url) + '" class="mag-card-link" title="' + titolo + '">'
    + '<div class="' + classeImg + '">' + img + '</div>'
    + '<div class="mag-card-cap">' + (data ? '<b>' + data + '</b><br>' : '') + titolo + '</div>'
    + '</a>' + localitaCard(articolo) 
    + extraPills    
    + '</div>';
}
*/
// =====================================================
// PAGINAZIONE ASINCRONA DEI FEED LATERALI (VERSIONE COMPLETA)
// =====================================================

// 1. Stato della paginazione
var feedState = {
  blog: { offset: 0, limit: 5, loading: false },
  festival: { offset: 0, limit: 5, loading: false }
};

// 2. Funzioni di supporto per ricreare le card lato client
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function testoPiano(html) { return String(html || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
function dataIso(d) { if (!d) return null; var s = String(d).trim(); var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3]; m = s.match(/^(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})$/); if (m) return m[3] + '-' + m[2] + '-' + m[1]; return null; }
function tipoDa(blog) {
  var k = String(blog || '').trim().toUpperCase();
  var map = {
    "FESTIVAL 2026 L'AQUILA": 'eventi', 'FESTIVAL 2026 TERAMO': 'eventi', 'FESTIVAL 2026 RIETI': 'eventi',
    'FESTIVAL 2026 ASCOLI PICENO': 'eventi', 'FESTIVAL 2026 FUORI ZONA': 'eventi', 'FESTIVAL EVENTI ONLINE': 'eventi',
    'EVENTI': 'eventi', 'FESTIVAL 2026 BLOG': 'articoli', 'CRONACHE DALLA LAGA': 'articoli', 'BLOG': 'articoli', 'PUBBLICAZIONI': 'pubblicazioni'
  };
  return map[k] || 'articoli';
}
function thumbCard(url) {
  if (!url) return '';
  if (url.indexOf('res.cloudinary.com') >= 0 && url.indexOf('/upload/') >= 0 && url.indexOf('w_400,') < 0) {
    return url.replace('/upload/', '/upload/w_400,c_limit,f_auto,q_auto/');
  }
  if (url.indexOf('wsrv.nl') >= 0) return url;
  return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=400&output=webp&q=80&default=' + encodeURIComponent(url);
}
function urlContenuto(a) {
  var u = String(a.url || '').trim();
  if (a.page_slug && (!u || /[?&](page|slug)=/.test(u))) return 'https://magazine.borghiesentieridellalaga.it/' + tipoDa(a.blog) + '/' + a.page_slug;
  if (/^https?:\/\//i.test(u)) return u;
  return 'https://www.borghiesentieridellalaga.it' + (u.charAt(0) === '/' ? u : '/' + u);
}
function localitaCard(articolo) {
  var arr = Array.isArray(articolo.links_localita) ? articolo.links_localita.slice() : [];
  arr.sort(function(a, b) { return (a.ordine || 0) - (b.ordine || 0); });
  var pin = [];
  arr.forEach(function(ll) {
    var t = null, tipo = '', icona = '';
    if (ll.frazioni && ll.frazioni.nome) { t = ll.frazioni; tipo = 'frazione'; icona = '🏠'; }
    else if (ll.comuni && ll.comuni.nome) { t = ll.comuni; tipo = 'comune'; icona = '🏢'; }
    else if (ll.province && ll.province.nome) { t = ll.province; tipo = 'provincia'; icona = '🌐'; }
    if (!t) return;
    var testo = esc(icona + ' ' + t.nome);
    if (t.detail_url) pin.push('<a class="mag-card-pin" href="' + esc(t.detail_url) + '">' + testo + '</a>');
    else if (t.id) pin.push('<a class="mag-card-pin" href="#" data-tipo="' + tipo + '" data-id="' + esc(t.id) + '">' + testo + '</a>');
    else pin.push('<span class="mag-card-pin">' + testo + '</span>');
  });
  if (!pin.length) return '';
  return '<div class="mag-card-loc">' + pin.join('') + '</div>';
}

function htmlCardCompatta(articolo) {
	return cardFeed(articolo).toString();		
/*  if (!articolo) return '';
  const d = dataIso(articolo.dataevento);
  let data;
  if (articolo.text_time)
  	data = articolo.text_time;
  else	
  	data = d ? d.split('-').reverse().join('/') : '';
  const titolo = esc(testoPiano(articolo.titolo || ''));
  const eComunicato = /comunicato\s+stampa/i.test(testoPiano(articolo.titolo || '').replace(/\u00a0/g, ' ')) || tipoDa(articolo.blog) === 'pubblicazioni' && /comunicat/i.test(articolo.titolo || '');
  const correlati = Array.isArray(articolo.correlati) ? articolo.correlati.filter(Boolean) : [];
  let img = '', classeImg = 'mag-card-img';
  if (articolo.image) {
    img = '<img src="' + esc(thumbCard(articolo.image)) + '" alt="' + titolo + '" loading="lazy" decoding="async">';
  } else if (correlati.length) {
    classeImg += ' mag-corr n' + Math.min(correlati.length, 4);
    img = correlati.slice(0, 4).map(u => '<img src="' + esc(thumbCard(u)) + '" alt="" loading="lazy" decoding="async">').join('');
  } else {
    classeImg += ' mag-noimg';
    img = '<span>\uD83C\uDFD4</span>';
  }
  if (eComunicato) img += '<div class="mag-watermark">COMUNICATO STAMPA</div>';
  const url = urlContenuto(articolo);
  // Genera le pillole degli extra (se presenti)
  let extraPills = '';
  const _extra = [];
  if (articolo.testimonianze_html && articolo.testimonianze_html.trim() !== '') _extra.push({ id: 'test', label: 'Testimonianze' });
  if (articolo.rassegna_stampa_html && articolo.rassegna_stampa_html.trim() !== '') _extra.push({ id: 'ras', label: 'Rassegna' });
  if (articolo.galleria_evento_html && articolo.galleria_evento_html.trim() !== '') _extra.push({ id: 'gal', label: 'Galleria' });
  if (articolo.generic_html && articolo.generic_html.trim() !== '') {
    // Per il generico, potremmo estrarre la label da #nomeHtml
    let label = 'Extra';
    const mLabel = String(articolo.generic_html).match(/<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i);
    if (mLabel && testoPiano(mLabel[1])) label = testoPiano(mLabel[1]);
    _extra.push({ id: 'gen', label: label });
  }

  if (_extra.length > 0) {
    extraPills = '<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; justify-content:center;">';
    _extra.forEach(p => {
      extraPills += `<a href="#" class="mag-extra-pill" data-id="${esc(articolo.id)}" data-titolo="${esc(articolo.titolo)}" data-tipo="${p.id}" style="font-size:9px; font-weight:700; text-transform:uppercase; padding:2px 6px; border-radius:10px; background:#e8f4f0; color:#2d6b54; letter-spacing:0.5px; cursor:pointer; text-decoration:none;">${esc(p.label)}</a>`;
    });
    extraPills += '</div>';
  }  

  return '<div class="mag-card">'
    + '<a href="' + esc(url) + '" class="mag-card-link" title="' + titolo + '">'
    + '<div class="' + classeImg + '">' + img + '</div>'
    + '<div class="mag-card-cap">' + (data ? '<b>' + data + '</b>' + '<br>' : '') + titolo + '</div>'
    + '</a>'
    + localitaCard(articolo)
    + extraPills
    + '</div>';
*/    
}

// 3. Funzione per leggere da Supabase (autocontenuta)
async function fetchFeedPage(feed, newOffset) {
  var SB_BASE = 'https://qzmhvuctgjvvqtybxmzo.supabase.co/rest/v1/';
  var SB_KEY = 'sb_publishable_DDJ4rscV8KgwsdYVGFJ2RQ_z1Y_ta2Y';
  
  var leggi = function(query, tabella) {
    return fetch(SB_BASE + (tabella || 'links') + '?' + query, { headers: { apikey: SB_KEY } })
      .then(function (r) {
        if (!r.ok) { throw new Error('HTTP ' + r.status); }
        return r.json();
      });
  };

  var isBlog = feed === 'blog';
  var filter = isBlog
    ? 'or=(blog.ilike.BLOG,blog.ilike.CRONACHE%20DALLA%20LAGA)'
    : 'or=(blog.ilike.FESTIVAL%202026%20BLOG,blog.ilike.PUBBLICAZIONI)';
  
  var q = 'select=id,titolo,image,dataevento,text_time,blog,url,page_slug,testimonianze_html,rassegna_stampa_html,galleria_evento_html,generic_html,links_localita(ordine,province(id,nome,detail_url),comuni(id,nome,detail_url),frazioni(id,nome,detail_url))&' + filter + '&order=dataevento.desc.nullslast&limit=5&offset=' + newOffset;
  
  try {
    var data = await leggi(q, 'links');
    var valid = data.filter(function(r) { return r.url || r.page_slug; });
    
    var senza = valid.filter(function(r) { return String(r.blog).trim().toUpperCase() === 'PUBBLICAZIONI' && !String(r.image || '').trim() && r.id; });
    if (senza.length) {
      var ids = senza.map(function(r) { return '"' + r.id.replace(/"/g, '') + '"'; }).join(',');
      var citanti = await leggi('select=id_comunicato,image&image=not.is.null&id_comunicato=in.(' + encodeURIComponent(ids) + ')&order=dataevento.desc.nullslast', 'links');
      senza.forEach(function(r) {
        r.correlati = citanti.filter(function(c) { return c.id_comunicato === r.id && String(c.image || '').trim(); }).map(function(c) { return c.image; }).slice(0, 4);
      });
    }
    return valid;
  } catch(e) {
    console.error('[feed fetch]', e);
    return [];
  }
}

// 4. Gestione click sulle frecce
document.addEventListener('click', async function(ev) {
  var btn = ev.target.closest('.mag-feed-arrow');
  if (!btn) return;
  
  ev.preventDefault();
  var feed = btn.getAttribute('data-feed');
  var dir = btn.getAttribute('data-dir');
  var state = feedState[feed];
  
  if (!state || state.loading) return;
  
  var newOffset = dir === 'down' ? state.offset + state.limit : Math.max(0, state.offset - state.limit);
  if (dir === 'up' && state.offset === 0) return;
  
  state.loading = true;
  var container = document.getElementById('feed-' + feed);
  var col = container.closest('.mag-feed-col');
  col.classList.add('loading');
  
  var items = await fetchFeedPage(feed, newOffset);
  
  state.loading = false;
  col.classList.remove('loading');
  
  if (items.length > 0) {
    state.offset = newOffset;
    container.innerHTML = items.map(htmlCardCompatta).join('');
    
    var upArrow = col.querySelector('.mag-feed-arrow[data-dir="up"]');
    var downArrow = col.querySelector('.mag-feed-arrow[data-dir="down"]');
    
    if (upArrow) upArrow.disabled = (state.offset === 0);
    if (downArrow) downArrow.disabled = (items.length < state.limit);
    
    container.scrollTop = 0;
  } else {
    if (dir === 'down') {
      var downArrow = col.querySelector('.mag-feed-arrow[data-dir="down"]');
      if (downArrow) downArrow.disabled = true;
    }
  }
});
// =====================================================
// NAVIGAZIONE AJAX (PJAX) DALLE CARD DELLA SIDEBAR
// =====================================================

async function caricaArticoloAjax(url, pushState) {
  var wrapper = document.querySelector('.mag-article-wrapper');
  if (!wrapper) return;

  // Effetto visivo di caricamento
  wrapper.style.transition = 'opacity 0.2s';
  wrapper.style.opacity = '0.4';
  wrapper.style.pointerEvents = 'none';

  try {
    var res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    
    var html = await res.text();
    var parser = new DOMParser();
    var doc = parser.parseFromString(html, 'text/html');
    var newWrapper = doc.querySelector('.mag-article-wrapper');

    if (newWrapper) {
      // Sostituisce il contenuto del corpo dell'articolo
      wrapper.innerHTML = newWrapper.innerHTML;
      
      // Aggiorna il titolo della pagina
      var newTitle = doc.querySelector('title');
      if (newTitle) document.title = newTitle.textContent;

      // Ripristina l'opacità
      wrapper.style.opacity = '1';
      wrapper.style.pointerEvents = 'auto';

      // Aggiorna l'URL del browser senza ricaricare
      if (pushState !== false) {
        history.pushState({ url: url }, '', url);
      }

      // Scrolla dolcemente in cima alla pagina (0 assoluto)
      // Uso un setTimeout per assicurarmi che il browser abbia ridisegnato il nuovo contenuto prima di scorrere
			setTimeout(function() {
			  // Scorre in cima solo se non c'è un hash nell'URL
			  if (!window.location.hash) {
			    window.scrollTo({ top: 0, behavior: 'smooth' });
			  }
			}, 10);
    }
  } catch (err) {
    console.error('[PJAX] Errore nel caricamento:', err);
    // Se qualcosa va storto, fa un caricamento classico della pagina
    window.location.href = url;
  }
}

// Intercetta il click sulle card della sidebar
document.addEventListener('click', function(e) {
  var link = e.target.closest('.mag-feed .mag-card-link');
  if (!link) return;

  // Se l'utente fa Ctrl+Click, Cmd+Click o click centrale, lascia fare al browser (apre nuova scheda)
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;

  e.preventDefault();
  caricaArticoloAjax(link.href, true);
});

// Gestisce il tasto "Indietro" e "Avanti" del browser
window.addEventListener('popstate', function(e) {
  if (e.state && e.state.url) {
    caricaArticoloAjax(e.state.url, false);
  } else {
    // Se non c'è stato (es. primo caricamento), ricarica normalmente
    window.location.reload();
  }
});
// =====================================================
// GESTIONE SCROLL BARRA APPROFONDIMENTI (VERSIONE DEFINITIVA)
// =====================================================
document.addEventListener('click', function(e) {
  var link = e.target.closest('.bsl-nav-menu a');
  if (!link) return;
  
  // 1. Blocca in modo assoluto qualsiasi comportamento nativo del browser
  e.preventDefault();
  e.stopPropagation();
  
  var targetId = link.getAttribute('href');
  if (!targetId || targetId.charAt(0) !== '#') return;
  
  var dest = document.querySelector(targetId);
  if (!dest) return;
  
  // 2. Esegue lo scroll personalizzato
  dest.scrollIntoView({ 
    behavior: 'smooth', 
    block: 'start' 
  });
  
  // 3. Aggiorna l'URL in modo "silenzioso" SENZA attivare lo scroll nativo.
  //    Usiamo replaceState invece di pushState per non creare cronologia imprevista.
  //    Aggiorniamo l'hash DOPO un breve timeout per non interferire con l'animazione.
  setTimeout(function() {
    if (history.replaceState) {
      history.replaceState(null, null, targetId);
    }
  }, 300); 
});
window.apriModaleLocalita = async function(tipo, id) {
  // Rimuovi eventuale modale esistente
  const oldBd = document.getElementById('bslg-loc-bd');
  if (oldBd) oldBd.remove();

  // Crea il backdrop
  const bd = document.createElement('div');
  bd.id = 'bslg-loc-bd';
  bd.className = 'bslg-open';
  bd.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:100010;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
  
  // Crea il contenitore della modale
  const modal = document.createElement('div');
  modal.style.cssText = 'background:#fff;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.35);width:100%;max-width:670px;max-height:90vh;overflow-y:auto;position:relative;display:flex;flex-direction:column;';
  
  // Loader iniziale
  modal.innerHTML = '<div style="text-align:center;padding:40px;color:#333;">Caricamento...</div>';
  
  bd.appendChild(modal);
  document.body.appendChild(bd);

  // Chiudi cliccando fuori
  bd.addEventListener('click', (e) => {
    if (e.target === bd) bd.remove();
  });

  // Chiudi con ESC
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      bd.remove();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  try {
    // Chiamata al server
    const res = await fetch(`/osservatorio/localita/${tipo}/${id}`);
    if (!res.ok) throw new Error('Errore nel caricamento');
    const html = await res.text();
    
    // Inietta l'HTML
    modal.innerHTML = html;

    // Aggiungi listener per i tab
    modal.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modal.querySelectorAll('.tab-btn').forEach(b => {
          b.classList.remove('active');
          b.style.color = '#aaa';
          b.style.borderBottom = '2px solid transparent';
        });
        btn.classList.add('active');
        btn.style.color = '#8d7700';
        btn.style.borderBottom = '2px solid #8d7700';
        
        const target = btn.dataset.target;
        modal.querySelector('#segn-opere-list').style.display = target === 'segn-opere-list' ? 'block' : 'none';
        modal.querySelector('#segn-bib-list').style.display = target === 'segn-bib-list' ? 'block' : 'none';
      });
    });
  } catch (err) {
    modal.innerHTML = `<div style="text-align:center;padding:40px;color:#c0392b;">Errore: ${err.message}</div>`;
  }
};
// =====================================================
// PAGINAZIONE ASINCRONA LOCALITÀ (OSSERVATORIO)
// =====================================================
(function() {
  var SB_BASE = 'https://qzmhvuctgjvvqtybxmzo.supabase.co/rest/v1/';
  var SB_KEY = 'sb_publishable_DDJ4rscV8KgwsdYVGFJ2RQ_z1Y_ta2Y';
  var limit = 15;
  var offset = 0;

  function leggi(query) {
    return fetch(SB_BASE + 'v_segnalazioni_count?' + query, { headers: { apikey: SB_KEY } }).then(function(r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function ottimizzaFoto(url) {
    if (!url) return 'https://res.cloudinary.com/diqe1lbox/image/upload/v1784743885/paese-montagna-placeholder_re7c5k.svg';
    return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=400&output=webp&q=80&default=' + encodeURIComponent(url);
  }

  function renderCard(l) {
    return `
      <div class="oss-loc-card" onclick="window.apriModaleLocalita('${l.tipo}', '${l.id}')" style="cursor: pointer; border: 1px solid #e0e0e0; border-radius: 8px; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.03); overflow: hidden; display: flex; flex-direction: column;">
        <img src="${ottimizzaFoto(l.foto)}" loading="lazy" style="width: 100%; height: 90px; object-fit: cover;" alt="${l.nome}">
        <div style="text-decoration: none; display: block; padding: 12px 15px;">
          <div style="font-weight: 700; color: #00838f; font-size: 1.05rem;">${l.nome}</div>
          <div style="font-size: 0.85rem; color: #666; margin-top: 4px;">${l.n} ${l.n === 1 ? 'opera' : 'opere'}</div>
        </div>
      </div>
    `;
  }

  document.addEventListener('click', async function(ev) {
    var btn = ev.target.closest('.oss-loc-arrow');
    if (!btn) return;
    
    ev.preventDefault();
    var dir = btn.getAttribute('data-dir');
    var newOffset = dir === 'down' ? offset + limit : Math.max(0, offset - limit);
    
    if (dir === 'up' && offset === 0) return;

    var container = document.getElementById('oss-sidebar-list');
    if (!container) return;

    // Effetto di caricamento
    container.style.opacity = '0.4';
    container.style.pointerEvents = 'none';

    try {
      // Chiediamo a Supabase le località con l'offset specificato
      // NOTA: Per far funzionare questo, dobbiamo anche recuperare le foto.
      // Siccome la vista v_segnalazioni_count non ha le foto, 
      // facciamo una chiamata a parte per le foto, oppure le mettiamo nella vista.
      // Per ora simuliamo che le foto siano già presenti o usiamo un fallback.
      var data = await leggi('select=chiave,n,tipo,id,nome&order=n.desc&limit=' + limit + '&offset=' + newOffset);
      
      if (data && data.length > 0) {
        offset = newOffset;
        
        // Arricchiamo con le foto (chiamata extra)
        var ids = data.map(l => '"' + l.id + '"').join(',');
        var colls = { provincia: 'province', comune: 'comuni', frazione: 'frazioni' };
        var fotoData = await fetch(SB_BASE + 'immagini?select=ref_collection,ref_id,url&ref_collection=in.(province,comuni,frazioni)&ref_id=in.(' + encodeURIComponent(ids) + ')&order=ordine.asc', { headers: { apikey: SB_KEY } }).then(r => r.json());
        
        data.forEach(function(l) {
          var coll = colls[l.tipo];
          var img = fotoData.find(x => x.ref_collection === coll && String(x.ref_id) === String(l.id));
          l.foto = img ? img.url : null;
        });

        container.innerHTML = data.map(renderCard).join('');
        
        // Aggiorna frecce
        var upArrow = document.querySelector('.oss-loc-arrow[data-dir="up"]');
        var downArrow = document.querySelector('.oss-loc-arrow[data-dir="down"]');
        if (upArrow) upArrow.disabled = (offset === 0);
        if (downArrow) downArrow.disabled = (data.length < limit);
      } else {
        // Se non ci sono altri dati, disabilita la freccia giù
        var downArrow = document.querySelector('.oss-loc-arrow[data-dir="down"]');
        if (downArrow) downArrow.disabled = true;
      }
    } catch (e) {
      console.error('Errore paginazione località:', e);
    } finally {
      container.style.opacity = '1';
      container.style.pointerEvents = 'auto';
    }
  });
})();
// ─── Extra delle card (testimonianze, rassegna, galleria, generico): modale con l'HTML della tabella links ───
window._bslExtra = window._bslExtra || {};

window.apriExtra = async function(id, tipo, titolo) {
  const CAMPI = {
    test: ['testimonianze_html', titolo],
    ras: ['rassegna_stampa_html', titolo],
    gal: ['galleria_evento_html', titolo],
    gen: ['generic_html', titolo]
  };
  const c = CAMPI[tipo];
  if (!id || !c) return;

  const oldBd = document.getElementById('bsl-extra-bd');
  if (oldBd) oldBd.remove();

  const bd = document.createElement('div');
  bd.id = 'bsl-extra-bd';
  bd.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:100010;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';

  const modal = document.createElement('div');
  modal.style.cssText = 'background:#fff;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.35);width:auto;min-width:min(340px,96vw);max-height:90vh;overflow-y:auto;position:relative;display:flex;flex-direction:column;';

  const head = document.createElement('div');
  head.style.cssText = 'padding:20px 24px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;background:#fff;z-index:10;border-radius:14px 14px 0 0;';
  const h2 = document.createElement('h2');
  h2.style.cssText = "margin:0;font-size:18px;color:#00838f;font-family:'Josefin Sans',sans-serif;";
  h2.textContent = c[1];
  const x = document.createElement('button');
  x.type = 'button';
  x.innerHTML = '&times;';
  x.setAttribute('aria-label', 'Chiudi');
  x.style.cssText = 'background:none;border:none;font-size:24px;cursor:pointer;color:#666;';
  head.appendChild(h2);
  head.appendChild(x);

  const corpo = document.createElement('div');
  corpo.style.cssText = 'padding:24px;font-size:15px;line-height:1.6;color:#333;';
  corpo.textContent = 'Caricamento...';

  modal.appendChild(head);
  modal.appendChild(corpo);
  bd.appendChild(modal);
  document.body.appendChild(bd);

  const chiudi = () => { bd.remove(); document.removeEventListener('keydown', escHandler); document.getElementById('bsl-extra-bd').style.background='transparent' };
  const escHandler = (e) => { if (e.key === 'Escape') chiudi(); };
  document.addEventListener('keydown', escHandler);
  x.addEventListener('click', chiudi);
  bd.addEventListener('click', (e) => { if (e.target === bd) chiudi(); });

  try {
    const chiave = id + ':' + tipo;
    let html = window._bslExtra[chiave];
    if (html === undefined) {
      const res = await fetch('https://qzmhvuctgjvvqtybxmzo.supabase.co/rest/v1/links?id=eq.' + encodeURIComponent(id) + '&select=' + c[0], {
        headers: { apikey: 'sb_publishable_DDJ4rscV8KgwsdYVGFJ2RQ_z1Y_ta2Y' }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const righe = await res.json();
      html = (righe[0] && righe[0][c[0]]) || '';
      window._bslExtra[chiave] = html;
    }
    if (!String(html).trim()) { corpo.textContent = 'Nessun contenuto disponibile.'; return; }

/*    if (tipo === 'gen') {
      const m = String(html).match(/<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i);
      if (m && m[1].replace(/<[^>]+>/g, '').trim()) h2.textContent = m[1].replace(/<[^>]+>/g, '').trim();
    }
*/    

    corpo.innerHTML = html;
    // innerHTML non esegue gli <script> (es. lightbox delle gallerie): li ricreiamo
    corpo.querySelectorAll('script').forEach((vecchio) => {
      const nuovo = document.createElement('script');
      Array.from(vecchio.attributes).forEach((at) => nuovo.setAttribute(at.name, at.value));
      nuovo.text = vecchio.textContent;
      vecchio.parentNode.replaceChild(nuovo, vecchio);
    });
  } catch (err) {
    corpo.textContent = 'Errore nel caricamento: ' + err.message;
  }
};

// Click sulle pillole degli extra nelle card (anche quelle aggiunte dopo, con le frecce)
document.addEventListener('click', function (ev) {
  var p = ev.target.closest && ev.target.closest('.mag-extra-pill');
  if (!p) { return; }
  ev.preventDefault();
  window.apriExtra(p.getAttribute('data-id'), p.getAttribute('data-tipo'), p.getAttribute('data-titolo'));
});

window.apriModaleLocalitaSoloTesti = async function(tipo, id) {
  // Rimuovi eventuale modale esistente
  const oldBd = document.getElementById('bslg-loc-bd');
  if (oldBd) oldBd.remove();

  const bd = document.createElement('div');
  bd.id = 'bslg-loc-bd';
  bd.className = 'bslg-open';
  bd.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:100010;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';

  const modal = document.createElement('div');
  modal.style.cssText = 'background:#fff;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.35);width:100%;max-width:680px;max-height:90vh;overflow-y:auto;position:relative;display:flex;flex-direction:column;';

  modal.innerHTML = '<div style="text-align:center;padding:40px;color:#333;">Caricamento...</div>';

  bd.appendChild(modal);
  document.body.appendChild(bd);

  bd.addEventListener('click', (e) => {
    if (e.target === bd) bd.remove();
  });

  const escHandler = (e) => {
    if (e.key === 'Escape') {
      bd.remove();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  try {
    // solo=1: il server non cerca opere e biblioteche (servono solo all'osservatorio)
    const res = await fetch('/osservatorio/localita/' + encodeURIComponent(tipo) + '/' + encodeURIComponent(id) + '?solo=1');
    if (!res.ok) throw new Error('Errore nel caricamento');
    modal.innerHTML = await res.text();

    // Nascondi il contenitore dei tab e delle liste
    modal.querySelectorAll('.tab-btn').forEach(btn => {
      const container = btn.closest('div')?.parentElement;
      if (container) container.style.display = 'none';
    });
  } catch (err) {
    modal.innerHTML = `<div style="text-align:center;padding:40px;color:#c0392b;">Errore: ${err.message}</div>`;
  }
};