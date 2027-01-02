import { cardFeed } from '/scripts/shared/componenti/card-feed.js';
import { creaCardFeedLiquid } from '/scripts/shared/componenti/card-feed-liquid.js';
import { creaCardLocalitaLiquid} from '/scripts/shared/componenti/card-localita-liquid.js';
// Carica il template Liquid e prepara il generatore delle card.
// Il template è un normale file statico pubblicato in public.
var cardFeedLiquidPromise = fetch('/templates/card-feed.html')
  .then(function(r) {
    if (!r.ok) throw new Error('Template card-feed: HTTP ' + r.status);
    return r.text();
  })
  .then(function(template) {
    return creaCardFeedLiquid(template);
  })
  .catch(function(e) {
    console.error('[LiquidJS] Errore caricamento template:', e);
    return null;
  });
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
// PAGINAZIONE ASINCRONA DEI FEED LATERALI (VERSIONE COMPLETA)
// =====================================================

// 1. Stato della paginazione
var feedState = {
  blog: { offset: 0, limit: 5, loading: false },
  festival: { offset: 0, limit: 5, loading: false }
};

// 2. Funzioni di supporto per ricreare le card lato client


function htmlCardCompatta(articolo, generatore) {
  return generatore
    ? generatore(articolo)
    : cardFeed(articolo).toString();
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

  var container = document.getElementById('feed-' + feed);
  var catsAttr = container && container.getAttribute('data-cats');
  var cats = catsAttr ? catsAttr.split(',').map(function(s){return s.trim();}).filter(Boolean) : [];
  var filter;
  if (cats.length) {
    filter = 'or=(' + cats.map(function(c){ return 'blog.ilike.' + encodeURIComponent(c); }).join(',') + ')';
  } else {
    var isBlog = feed === 'blog';
    filter = isBlog
      ? 'or=(blog.ilike.BLOG,blog.ilike.CRONACHE%20DALLA%20LAGA)'
      : 'or=(blog.ilike.FESTIVAL%202026%20BLOG,blog.ilike.PUBBLICAZIONI)';
  }
  
  var q = 'select=id,titolo,image,dataevento,data_fine,text_time,evento,blog,url,page_slug,testimonianze_html,rassegna_stampa_html,galleria_evento_html,generic_html,links_localita(ordine,province(id,nome,detail_url),comuni(id,nome,detail_url),frazioni(id,nome,detail_url))&' + filter + '&order=dataevento.desc.nullslast&limit=5&offset=' + newOffset;
  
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

  var newOffset = dir === 'down'
    ? state.offset + state.limit
    : Math.max(0, state.offset - state.limit);

  if (dir === 'up' && state.offset === 0) return;

  state.loading = true;

  var container = document.getElementById('feed-' + feed);
  var col = container.closest('.mag-feed-col');

  col.classList.add('loading');

  try {
    // Recupera gli articoli da Supabase
    var items = await fetchFeedPage(feed, newOffset);

    // Recupera il generatore Liquid già preparato
    var generatoreCard = await cardFeedLiquidPromise;

    if (items.length > 0) {
      state.offset = newOffset;

      container.innerHTML = items.map(function(articolo) {
        return htmlCardCompatta(articolo, generatoreCard);
      }).join('');

      if (window.bslApplicaDate) window.bslApplicaDate();

      var upArrow = col.querySelector('.mag-feed-arrow[data-dir="up"]');
      var downArrow = col.querySelector('.mag-feed-arrow[data-dir="down"]');

      if (upArrow) upArrow.disabled = (state.offset === 0);
      if (downArrow) downArrow.disabled = (items.length < state.limit);

      container.scrollTop = 0;

    } else if (dir === 'down') {
      var downArrow = col.querySelector('.mag-feed-arrow[data-dir="down"]');
      if (downArrow) downArrow.disabled = true;
    }

  } catch(e) {
    console.error('[Feed paginazione]', e);
  } finally {
    state.loading = false;
    col.classList.remove('loading');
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

      if (window.bslApplicaDate) window.bslApplicaDate();
      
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
  // Carica e compila una sola volta il template delle località.
  var rendererCardLocalitaPromise = fetch('/templates/card-localita.html')
  .then(function(r) {
    if (!r.ok) {
      throw new Error('Template card località HTTP ' + r.status);
    }
    return r.text();
  })
  .then(function(template) {
    return creaCardLocalitaLiquid(template);
  });

  function leggi(query) {
    return fetch(SB_BASE + 'v_segnalazioni_count?' + query, { headers: { apikey: SB_KEY } }).then(function(r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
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

        var renderCard = await rendererCardLocalitaPromise;

        container.innerHTML = data
          .map(function(l) {
            return renderCard(l);
          })
          .join('');
        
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
// =====================================================
// PAGINAZIONE + RICERCA LOCALITÀ SORELLE (/localita/...)
// =====================================================
(function () {
  var listEl = document.getElementById('loc-sorelle-list');
  if (!listEl) return;
  var tipo = listEl.getAttribute('data-tipo') || '';
  var id   = listEl.getAttribute('data-id')   || '';
  if (!tipo || !id) return;

  var limit = 15;
  var offset = 0;
  var q = '';
  var loading = false;
  var debounceTimer = null;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderCard(s) {
    var wrap = document.createElement('div');
    wrap.className = 'oss-loc-card';
    wrap.style.cssText = 'cursor:pointer; border:1px solid #e0e0e0; border-radius:8px; background:#fff; box-shadow:0 2px 8px rgba(0,0,0,0.03); overflow:hidden; display:flex; flex-direction:column; position:relative;'
      + (s.corrente ? ' outline:2px solid #00838f;' : '');

    var a = document.createElement('a');
    a.href = s.url || ('/localita/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(s.slug || ''));
    a.style.cssText = 'text-decoration:none; color:inherit; display:flex; flex-direction:column;';

    var html = '';
    if (s.foto) {
      html += '<img src="' + esc(s.foto) + '" alt="' + esc(s.nome) + '" loading="lazy" style="width:100%; height:110px; object-fit:cover; display:block;">';
    }
    html += '<div style="text-decoration:none; display:block; padding:12px 15px' + (s.primoFiglio ? ' 26px' : '') + ';">';
    html += '<div style="font-weight:700; color:#00838f; font-size:1.05rem;">' + esc(s.nome) + '</div>';
    if (s.sigla) {
      html += '<div style="font-size:0.85rem; color:#666; margin-top:4px;">' + esc(s.sigla) + '</div>';
    }
    html += '</div>';
    a.innerHTML = html;
    wrap.appendChild(a);

    if (s.primoFiglio) {
      var sub = document.createElement('a');
      sub.href = s.primoFiglio.url || '';
      sub.textContent = s.primoFiglio.tipo === 'comune' ? 'comuni' : 'frazioni';
      sub.style.cssText = 'position:absolute; bottom:8px; right:8px; font-size:11px; font-weight:600; color:#00838f; background:#e8f4f0; padding:2px 6px; border-radius:3px; text-decoration:none;';
      sub.addEventListener('mouseover', function () { sub.style.background = '#00838f'; sub.style.color = '#fff'; });
      sub.addEventListener('mouseout',  function () { sub.style.background = '#e8f4f0'; sub.style.color = '#00838f'; });
      wrap.appendChild(sub);
    }

    return wrap;
  }

  function frecce() {
    var up = document.querySelector('.loc-sorelle-arrow[data-dir="up"]');
    var down = document.querySelector('.loc-sorelle-arrow[data-dir="down"]');
    return { up: up, down: down };
  }

  function caricaLista(nuovoOffset) {
    if (loading) return;
    loading = true;
    listEl.style.opacity = '0.4';
    listEl.style.pointerEvents = 'none';

    var url = '/api/localita-sorelle?tipo=' + encodeURIComponent(tipo)
      + '&id=' + encodeURIComponent(id)
      + '&offset=' + encodeURIComponent(String(nuovoOffset))
      + '&limit=' + encodeURIComponent(String(limit))
      + (q ? '&q=' + encodeURIComponent(q) : '');

    fetch(url)
      .then(function (r) {
        if (!r.ok) {
          return r.text().then(function (t) {
            throw new Error('HTTP ' + r.status + ' — ' + (t || '').slice(0, 500));
          });
        }
        return r.json();
      })
      .then(function (res) {
        if (!res || !res.items) return;
        offset = nuovoOffset;
        listEl.innerHTML = '';
        if (!res.items.length) {
          var vuoto = document.createElement('div');
          vuoto.style.cssText = 'padding:14px;font-size:13px;color:#aaa;text-align:center;';
          vuoto.textContent = q ? 'Nessun risultato.' : 'Nessuna località.';
          listEl.appendChild(vuoto);
        } else {
          res.items.forEach(function (s) { listEl.appendChild(renderCard(s)); });
        }
        var f = frecce();
        if (f.up)   f.up.disabled   = (offset === 0);
        if (f.down) f.down.disabled = !res.hasMore;
      })
      .catch(function (e) {
        console.error('[loc-sorelle]', e);
      })
      .finally(function () {
        loading = false;
        listEl.style.opacity = '1';
        listEl.style.pointerEvents = 'auto';
      });
  }

  // ── Frecce ──
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest && ev.target.closest('.loc-sorelle-arrow');
    if (!btn) return;
    if (loading) return;
    var dir = btn.getAttribute('data-dir');
    var newOffset = dir === 'down' ? offset + limit : Math.max(0, offset - limit);
    if (dir === 'up' && offset === 0) return;
    caricaLista(newOffset);
  });

  // ── Lente + form di ricerca ──
  var searchBtn   = document.querySelector('.loc-search-btn');
  var searchBox   = document.getElementById('loc-search-box');
  var searchInput = document.getElementById('loc-search-input');
  var searchClear = document.getElementById('loc-search-clear');
  var sidebar     = listEl.closest('.oss-sidebar');

  if (searchBtn && searchBox && searchInput && searchClear) {
    searchBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      // su mobile, se la sidebar è chiusa, aprila
      if (window.matchMedia('(max-width: 900px)').matches && sidebar && !sidebar.classList.contains('open')) {
        sidebar.classList.add('open');
      }
      var opened = searchBox.classList.toggle('open');
      if (opened) searchInput.focus();
    });

    // click dentro il box non deve attivare il toggle dell'header/sidebar
    searchBox.addEventListener('click', function (ev) { ev.stopPropagation(); });

    searchInput.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () {
        q = searchInput.value.trim();
        caricaLista(0);
      }, 300);
    });

    searchClear.addEventListener('click', function () {
      searchInput.value = '';
      q = '';
      caricaLista(0);
      searchInput.focus();
    });
  }
})();
// =====================================================
// FILTRO EVENTI LOCALITÀ (attuali / passati)
// =====================================================
(function () {
  var evList = document.getElementById('ev-list');
  if (!evList) return;

  var tipo = evList.getAttribute('data-tipo') || '';
  var id = evList.getAttribute('data-id') || '';
  if (!tipo || !id) return;

  var radioAttuali = document.getElementById('ev-filtro-attuali');
  var radioPassati = document.getElementById('ev-filtro-passati');
  if (!radioAttuali || !radioPassati) return;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderEvento(e) {
    var card = document.createElement('div');
    card.className = 'ev-card ' + (e.passato ? 'passato' : 'futuro');
    if (e.url) {
      card.style.cursor = 'pointer';
      card.addEventListener('click', function () {
        window.location.href = e.url;
      });
    }

    var html = '';
    if (e.image) {
      html += '<img class="ev-thumb" src="' + esc(e.image) + '" alt="' + esc(e.titolo) + '" loading="lazy">';
    }
    html += '<div class="ev-body">';
    html += '<div>';
    html += '<span class="ev-date">' + esc(e.displayDate) + '</span>';

    if (e.inCorso) {
      html += '<span class="badge-incorso">IN CORSO</span>';
    }
    if (e.festivalBadge) {
      html += '<span class="festival-badge" style="color:' + (e.passato ? '#888' : '#00838f') + ';">' + esc(e.festivalBadge) + '</span>';
    }    
    if (e.mostraBadgeSvolto) {
      html += '<span class="badge-svolto">GIA SVOLTO</span>';
    }
    html += '</div>';
    html += '<div class="ev-titolo">' + esc(e.titolo) + '</div>';
    if (e.testoShort) {
      html += '<div class="ev-content">' + esc(e.testoShort) + '</div>';
    }
    if (e.url) {
      html += '<div class="ev-link" style="color:#00838f;"><a href="' + esc(e.url) + '" style="color:inherit; text-decoration:none;" onclick="event.stopPropagation();">🔗 Apri pagina</a></div>';
    }
    html += '</div>';
    card.innerHTML = html;
    return card;
  }

  function caricaEventi(filtro) {
    evList.innerHTML = '<div style="font-size:13px; color:#aaa;">Caricamento eventi...</div>';
    fetch('/api/localita-eventi?tipo=' + encodeURIComponent(tipo)
      + '&id=' + encodeURIComponent(id)
      + '&filtro=' + encodeURIComponent(filtro))
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (res) {
        var lista = (res && res.eventi) || [];
        if (!lista.length) {
          evList.innerHTML = '<div style="font-size:13px; color:#aaa;">Nessun evento trovato.</div>';
          return;
        }
        evList.innerHTML = '';
        lista.forEach(function (e) { evList.appendChild(renderEvento(e)); });
      })
      .catch(function (err) {
        console.error('[ev-filtro]', err);
        evList.innerHTML = '<div style="font-size:13px; color:#c0392b;">Errore nel caricamento degli eventi.</div>';
      });
  }

  radioAttuali.addEventListener('change', function () {
    if (radioAttuali.checked) caricaEventi('attuali');
  });
  radioPassati.addEventListener('change', function () {
    if (radioPassati.checked) caricaEventi('passati');
  });
})();
// =====================================================
// MOBILE: sidebar località collassabile (toggle sul titolo)
// =====================================================
document.addEventListener('click', function (ev) {
  if (ev.target.closest && ev.target.closest('.oss-sidebar-parent')) return;
  var header = ev.target.closest && ev.target.closest('.oss-layout-loc .oss-sidebar .mag-feed-header');
  if (!header) return;
  if (ev.target.closest && ev.target.closest('.loc-sorelle-arrow')) return;
  if (!window.matchMedia('(max-width: 900px)').matches) return;

  var sb = header.closest('.oss-sidebar');
  if (sb) sb.classList.toggle('open');
});
// =====================================================
// COUNTDOWN DATA EVENTO (aggiornaData lato client)
// =====================================================
// =====================================================
// COUNTDOWN DATA EVENTO (aggiornaData lato client)
// =====================================================
window.bslApplicaDate = (function () {
  function aggiornaData(el, dataIso, opts) {
    if (!el || !dataIso) return;
    opts = opts || {};
    var conWeekday = opts.weekday !== false;

    var p = String(dataIso).split('-');
    if (p.length !== 3) return;
    var a = parseInt(p[0], 10), me = parseInt(p[1], 10), g = parseInt(p[2], 10);
    var de = new Date(a, me - 1, g); de.setHours(0, 0, 0, 0);
    var oggi = new Date(); oggi.setHours(0, 0, 0, 0);
    var diff = Math.round((de - oggi) / 86400000);

    var opzioniFmt = { day: '2-digit', month: '2-digit', year: 'numeric' };
    if (conWeekday) opzioniFmt.weekday = 'long';
    var lungaData = de.toLocaleDateString('it-IT', opzioniFmt);

    var prefisso = '', suffisso = '';
    var colore = diff >= 0 ? '#4a7c59' : '#888';

    if (diff < 0) {
      var t = 'GIÀ SVOLTO';
      if (diff === -1) t = 'IERI';
      else if (diff === -2) t = '2 GIORNI FA';
      suffisso = ' <span class="bsl-badge-svolto" style="color:' + colore + ' !important;font-weight:normal;font-style:italic;">(' + t + ')</span>';
    } else if (diff === 0) {
      prefisso = 'oggi, ';
    } else if (diff === 1) {
      prefisso = 'domani, ';
    } else {
      suffisso = " <span style='font-weight:normal;font-style:italic;color:#666'>(fra "
        + diff + ' giorni)</span>';
    }

    el.innerHTML = prefisso + lungaData + suffisso;
    el.style.setProperty('color', colore, 'important');
    el.style.setProperty('font-weight', 'bold', 'important');
    el.style.setProperty('font-style', 'normal', 'important');
  }

  function coloraSePassato(el, dataIso) {
    if (!el || !dataIso) return;
    var p = String(dataIso).split('-');
    if (p.length !== 3) return;
    var de = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    de.setHours(0, 0, 0, 0);
    var oggi = new Date(); oggi.setHours(0, 0, 0, 0);
    var diff = Math.round((de - oggi) / 86400000);
    if (diff < 0) {
      el.style.setProperty('color', '#888', 'important');
    }
  }

  function trasforma(root, sel, opts) {
    if (!root) return;
    var ev = root.getAttribute('data-bsl-evento');
    if (ev !== '1' && ev !== '0') return;
    var dataIso = root.getAttribute('data-bsl-dataevento') || '';
    if (!dataIso) return;
    var el = root.querySelector(sel);
    if (!el) return;
    if (ev === '1') aggiornaData(el, dataIso, opts);
    else coloraSePassato(el, dataIso);
  }

  function applica() {
    document.querySelectorAll('[data-id="el-3"][data-bsl-evento]').forEach(function (el3) {
      trasforma(el3, 'h2', { weekday: true });
    });
    document.querySelectorAll('.mag-card[data-bsl-evento]').forEach(function (card) {
      trasforma(card, '.mag-card-cap b', { weekday: false });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applica);
  } else {
    applica();
  }
  return applica;
})();