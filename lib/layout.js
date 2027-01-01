
import { SITE, MENU, MENU_SITO } from '../public/scripts/shared/config.js';
import { documento, arricchisciCorpo } from '../public/scripts/shared/componenti/documento-feed.js';
import { modaleLocalitaFeed } from '../public/scripts/shared/componenti/modaleLocalitaFeed.js';
import { creaDocumentoOsservatorioLiquid } from '../public/scripts/shared/componenti/documento-osservatorio-liquid.js';
import { creaCardLocalitaLiquid } from '../public/scripts/shared/componenti/card-localita-liquid.js';
import { creaSidebarLocalitaLiquid } from '../public/scripts/shared/componenti/sidebar-localita-liquid.js';
import { esc, testoPiano, dataIso, faviconTag, FIX_STILE, tipoDa, thumbCard, urlContenuto } from '../public/scripts/shared/comuni.js';
import { creaDocumentoLocalitaLiquid } from '../public/scripts/shared/componenti/documento-localita-liquid.js';
import { urlLocalita, slugLocalita, urlLocalitaFromLoc } from '../public/scripts/shared/localita-slug.js';
import { creaContenutoLocalitaLiquid } from '../public/scripts/shared/componenti/contenuto-localita-liquid.js';
import { creaSidebarSorelleLiquid } from '../public/scripts/shared/componenti/sidebar-sorelle-liquid.js';
import { creaDocumentoSitoLiquid } from '../public/scripts/shared/componenti/documento-sito-liquid.js';
import { creaSidebarSitoLiquid }   from '../public/scripts/shared/componenti/sidebar-sito-liquid.js';

const ETICHETTE = { eventi: 'Eventi', articoli: 'Articoli', pubblicazioni: 'Pubblicazioni' };

function tronca(testo, max) {
  if (testo.length <= max) return testo;
  const t = testo.slice(0, max);
  const sp = t.lastIndexOf(' ');
  return (sp > max * 0.6 ? t.slice(0, sp) : t).replace(/[\s,.;:\-]+$/, '') + '…';
}

function assoluto(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.charAt(0) === '/') return SITE.base + url;
  return url;
}

export function estraiParti(htmlDoc) {
  let sorgente = String(htmlDoc || '');
  const stili = [];

  // Estrae tutti gli stili una sola volta
  sorgente = sorgente.replace(
    /<style[^>]*>([\s\S]*?)<\/style>/gi,
    (m, css) => {
      stili.push(css);
      return '';
    }
  );
  // Estrae il contenuto del body, se presente
  let corpo = sorgente;
  const b = sorgente.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

  if (b) corpo = b[1];

  // Elimina il pageName
  corpo = corpo.replace(
    /<div id="pageName"[^>]*>[\s\S]*?<\/div>/i,
    ''
  );

  // Estrae il titolo
  let titoloTesto = '';

  const matchTitolo = corpo.match(
    /<div[^>]+(?:id="titolo"|data-id="el-1")[^>]*>\s*<h[12][^>]*>([\s\S]*?)<\/h[12]>/i
  );

  if (matchTitolo) {
    titoloTesto = testoPiano(matchTitolo[1]);
  }

  return {
    stili: stili.join('\n'),
    corpo: corpo.trim(),
    titoloTesto
  };
}

function menuHtml() {
  let n = 0;
  const href = (p) => esc(SITE.base + p);
  const out = MENU.map((v) => {
    if (!v.figli) return '<li><a href="' + href(v.path) + '">' + esc(v.label) + '</a></li>';
    n += 1;
    const id = 'sub-' + n;
    const figli = v.figli.map((f) => '<li><a href="' + href(f.path) + '">' + esc(f.label) + '</a></li>').join('');
    return '<li><button type="button" aria-expanded="false" data-submenu="' + id + '"><a href="' + href(v.path) + '">' + esc(v.label) + '</a>'
      + '<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button>'
      + '<ul class="sidebar__submenu" id="' + id + '">' + figli + '</ul></li>';
  });
  return '<ul class="sidebar__nav">' + out.join('') + '</ul>';
}

const SCRIPT_MENU = '(function(){'
  + 'var b=document.querySelectorAll("[data-submenu]");'
  + 'for(var i=0;i<b.length;i++){(function(btn){btn.addEventListener("click",function(e){'
  + 'if(e.target&&e.target.closest&&e.target.closest("a"))return;'
  + 'var s=document.getElementById(btn.getAttribute("data-submenu"));var ch=btn.querySelector(".chevron");var open=s.classList.contains("open");'
  + 'var all=document.querySelectorAll(".sidebar__submenu");for(var k=0;k<all.length;k++)all[k].classList.remove("open");'
  + 'var bb=document.querySelectorAll("[data-submenu]");for(var j=0;j<bb.length;j++){bb[j].setAttribute("aria-expanded","false");var c=bb[j].querySelector(".chevron");if(c)c.classList.remove("open");}'
  + 'if(!open){s.classList.add("open");btn.setAttribute("aria-expanded","true");if(ch)ch.classList.add("open");}'
  + '});})(b[i]);}'
  + 'var h=document.getElementById("hamburger"),sb=document.getElementById("sidebar"),ov=document.getElementById("overlay");'
  + 'if(h&&sb&&ov){var t=function(o){sb.className=o?"sidebar open":"sidebar";ov.className=o?"overlay active":"overlay";h.setAttribute("aria-expanded",String(o));};'
  + 'h.addEventListener("click",function(){t(sb.className.indexOf("open")===-1);});ov.addEventListener("click",function(){t(false);});}'
  + '})();';

function logoImg(classe) {
  if (!SITE.logo) return '';
  return '<img' + (classe ? ' class="' + classe + '"' : '') + ' src="' + esc(SITE.logo) + '" alt="Logo ' + esc(SITE.nome) + '" onerror="this.style.display=\'none\'">';
}



function jsonLd(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
}
function _tornaA(fromSlug) {
  const s = String(fromSlug || '').trim().toLowerCase();
  if (!s) return null;
  let label = s;

  if (label.indexOf('festival') > -1)
  {
    label = 'al Festival';
  } else if (label.indexOf('blog') > -1)
  {
    label = 'ai Blog';
  } else if (label.indexOf('osservatorio') > -1)
  {
    label = `all'Osservatorio`;
  }
  else if (label == 'home')
    label = 'alla HomePage'
  else
    label = 'a ' + s.replace(/[-_]+/g, ' ').replace(/^\w/, c => c.toUpperCase());

  return {
    href: SITE.base.replace(/\/$/, '') + (s === 'home' ? '/' : '/' + s + '/'),
    label: 'Torna ' + label
  };
}

// Pagina dinamica (generata da pagine/Supabase) = url con ?page= o ?slug=. Tutto il resto resta sul sito Webnode.
export function eDinamico(url) {
  return /[?&](page|slug)=/.test(String(url || ''));
}
function localitaCard(articolo) {
  const arr = Array.isArray(articolo.links_localita) ? articolo.links_localita.slice() : [];
  arr.sort((a, b) => (a.ordine || 0) - (b.ordine || 0));
  const pin = [];
  arr.forEach(ll => {
    let t = null, tipo = '', icona = '';
    if (ll.frazioni && ll.frazioni.nome) { t = ll.frazioni; tipo = 'frazione'; icona = '\uD83C\uDFE0'; }
    else if (ll.comuni && ll.comuni.nome) { t = ll.comuni; tipo = 'comune'; icona = '\uD83C\uDFE2'; }
    else if (ll.province && ll.province.nome) { t = ll.province; tipo = 'provincia'; icona = '\uD83C\uDF10'; }
    if (!t) return;
    const testo = esc(icona + ' ' + t.nome);
    if (t.detail_url) pin.push('<a class="mag-card-pin" href="' + esc(t.detail_url) + '">' + testo + '</a>');
    else if (t.id) pin.push('<a class="mag-card-pin" href="#" data-tipo="' + tipo + '" data-id="' + esc(t.id) + '">' + testo + '</a>');
    else pin.push('<span class="mag-card-pin">' + testo + '</span>');
  });
  if (!pin.length) return '';
  return '<div class="mag-card-loc">' + pin.join('') + '</div>';
}
function htmlCardCompatta(articolo) {
  if (!articolo) return '';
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
}

export function renderArticolo(p) {
  const parti = estraiParti(p.pagina.html);
  const link = p.link;
  
  // Usa il titolo dal DB o quello estratto dall'HTML
  const titolo = (link.titolo || parti.titoloTesto || 'Senza titolo').trim();
  const tipo = p.tipo;
  const url = p.canonicalOverride
    || (SITE.magazine + '/' + tipo + '/' + p.pagina.slug);
  const desc = tronca(testoPiano(link.content) || testoPiano(parti.corpo), 155) || ('Un contenuto di ' + SITE.nomeBreve + '.');
//  const img = assoluto(link.image) || (parti.corpo.match(/<img[^>]+src="(https?:[^"]+)"/i) || [])[1] || SITE.immagineDefault;
  const img = assoluto(link.image)
    || (link._correlatiImmagini && link._correlatiImmagini[0] && link._correlatiImmagini[0].image)
    || (parti.corpo.match(/<img[^>]+src="(https?:[^"]+)"/i) || [])[1]
    || SITE.immagineDefault;  
  const data = dataIso(link.dataevento);
  const autore = (link.autore || '').trim();
  const editore = { '@type': 'Organization', name: SITE.nome, url: SITE.base };
  
  if (SITE.logo) editore.logo = { '@type': 'ImageObject', url: SITE.logo };
  
  let ld;
  if (tipo === 'eventi') {
    ld = { '@context': 'https://schema.org', '@type': 'Event', name: titolo, description: desc, image: [img], url: url,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', organizer: editore };
    if (data) ld.startDate = data;
  } else {
    ld = { '@context': 'https://schema.org', '@type': 'Article', headline: tronca(titolo, 110), description: desc, image: [img],
      mainEntityOfPage: url, publisher: editore };
    if (data) ld.datePublished = data;
    if (autore) ld.author = { '@type': 'Person', name: autore };
  }
  
  const titoloTag = tronca(titolo, 70) + ' | ' + SITE.nomeBreve;
  // Nota: NON passiamo più 'hero', quindi non verrà generato il banner enorme.
  return documento({
    articolo: link,
    title: titoloTag, description: desc, canonical: url, image: img, published: data, ogType: 'article',
		titoloHeader: p.titoloHeader || 'Magazine',
    feedSinistraTitle: p.feedSinistraTitle,
    feedDestraTitle: p.feedDestraTitle,    
    stili: parti.stili, 
    corpo: parti.corpo, 
    centra: false, 
    ld: jsonLd(ld),
    feedBlog: p.feedBlog,
    feedFestival: p.feedFestival,
    feedSinistraTitle: p.feedSinistraTitle,
    feedDestraTitle:   p.feedDestraTitle,    
    feedSinistraCategorie: p.feedSinistraCategorie,
    feedDestraCategorie:   p.feedDestraCategorie,    
    feedDiag: p.feedDiag,
    templateCard: p.templateCard,
    templateDocumento: p.templateDocumento,
    tornaA: _tornaA(p.fromSlug)
  });
}

// function slugLocalita(nome) {
//   return String(nome || '')
//     .normalize('NFD')
//     .replace(/[\u0300-\u036f]/g, '')
//     .toLowerCase()
//     .replace(/[^a-z0-9]+/g, '-')
//     .replace(/^-|-$/g, '');
// }

export function renderLocalita(p) {
  const loc = p.localita;
  const oggi = new Date().toISOString().slice(0, 10);

  const LIMITE_SORELLE = 15;

  const tutte = (p.sorelle || []);
  const hasMoreSorelle = tutte.length > LIMITE_SORELLE;

  const tipoCorrente = loc.tipo;
  const provSlug = loc.provincia_slug || '';
  const comSlug = loc.comune_slug || '';

  function _urlSorella(s) {
    const sg = s.slug || slugLocalita(s.nome);
    if (tipoCorrente === 'provincia') return '/localita/' + encodeURIComponent(sg);
    if (tipoCorrente === 'comune') return '/localita/' + encodeURIComponent(provSlug) + '/' + encodeURIComponent(sg);
    if (tipoCorrente === 'frazione') return '/localita/' + encodeURIComponent(provSlug) + '/' + encodeURIComponent(comSlug) + '/' + encodeURIComponent(sg);
    return '';
  }
  function _urlPrimoFiglio(s) {
    if (!s.primoFiglio) return null;
    const pSlug = s.primoFiglio.slug || slugLocalita(s.primoFiglio.nome);
    if (tipoCorrente === 'provincia') return '/localita/' + encodeURIComponent(s.slug || slugLocalita(s.nome)) + '/' + encodeURIComponent(pSlug);
    if (tipoCorrente === 'comune') return '/localita/' + encodeURIComponent(provSlug) + '/' + encodeURIComponent(s.slug || slugLocalita(s.nome)) + '/' + encodeURIComponent(pSlug);
    return null;
  }

  const sorelle = tutte.slice(0, LIMITE_SORELLE).map(s => {
    const base = { ...s, slug: s.slug || slugLocalita(s.nome), url: _urlSorella(s), corrente: s.id === loc.id };
    if (s.primoFiglio) {
      base.primoFiglio = { ...s.primoFiglio, slug: s.primoFiglio.slug || slugLocalita(s.primoFiglio.nome), url: _urlPrimoFiglio(s) };
    }
    return base;
  });

const datiSidebar = {
  tipoCorrente: loc.tipo,
  idCorrente: loc.id,
  provinciaNome: loc.provincia_nome || '',
  comuneNome: loc.comune_nome || '',
  provinciaSlug: loc.provincia_slug || '',
  comuneSlug: loc.comune_slug || '',
  sorelle,
  hasMore: hasMoreSorelle
};

  const datiContenuto = {
    localita: {
      ...loc,
      testo: normalizzaTestoLocalita(loc.testo),
      html: normalizzaTestoLocalita(loc.html)
    },
    immagini: p.immagini || [],
    eventi: p.eventi || [],
    tornaA: _tornaA(p.fromSlug),
    site: { ...SITE, oggi }
  };

  // menuHeader dinamico (Home + padre)
  const menuHeader = [ { label: 'Home', href: SITE.base + '/' } ];
  if (loc.tipo === 'comune' && loc.provincia_slug) {
    menuHeader.push({ label: loc.provincia_nome, href: '/localita/' + encodeURIComponent(loc.provincia_slug) });
  } else if (loc.tipo === 'frazione' && loc.comune_slug) {
    menuHeader.push({ label: loc.comune_nome, href: '/localita/' + encodeURIComponent(loc.provincia_slug) + '/' + encodeURIComponent(loc.comune_slug) });
  }

  // ── JSON-LD ──
  const baseMag = String(SITE.magazine || '').replace(/\/$/, '');
  const baseSite = String(SITE.base || '').replace(/\/$/, '');
  const urlCorrente = baseMag + urlLocalitaFromLoc(loc);
  const urlProv = loc.provincia_slug ? (baseMag + '/localita/' + encodeURIComponent(loc.provincia_slug)) : '';
  const urlCom = (loc.provincia_slug && loc.comune_slug)
    ? (baseMag + '/localita/' + encodeURIComponent(loc.provincia_slug) + '/' + encodeURIComponent(loc.comune_slug))
    : '';

  const titlePage = loc.nome + ' | Località | ' + SITE.nomeBreve;
  const descPage = 'Eventi e informazioni su ' + loc.nome + ' nei Monti della Laga.';
  const imgLd = (p.immagini && p.immagini[0] && p.immagini[0].url) || SITE.immagineDefault;

  let tipoSchema, fatherSchema;
  if (loc.tipo === 'provincia') {
    tipoSchema = 'AdministrativeArea';
    fatherSchema = { '@type': 'Country', name: 'Italia' };
  } else if (loc.tipo === 'comune') {
    tipoSchema = 'City';
    fatherSchema = {
      '@type': 'AdministrativeArea',
      name: 'Provincia di ' + (loc.provincia_nome || ''),
      url: urlProv
    };
  } else {
    tipoSchema = 'Place';
    fatherSchema = {
      '@type': 'City',
      name: (loc.comune_nome || ''),
      url: urlCom
    };
  }

  const bcItems = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: baseSite + '/' }
  ];
  let pos = 2;
  if (loc.tipo === 'comune' && loc.provincia_nome) {
    bcItems.push({ '@type': 'ListItem', position: pos++, name: loc.provincia_nome, item: urlProv });
  } else if (loc.tipo === 'frazione') {
    if (loc.provincia_nome) bcItems.push({ '@type': 'ListItem', position: pos++, name: loc.provincia_nome, item: urlProv });
    if (loc.comune_nome) bcItems.push({ '@type': 'ListItem', position: pos++, name: loc.comune_nome, item: urlCom });
  }
  bcItems.push({ '@type': 'ListItem', position: pos++, name: loc.nome, item: urlCorrente });

  const ldObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': urlCorrente,
        url: urlCorrente,
        name: titlePage,
        description: descPage,
        inLanguage: 'it-IT',
        image: imgLd,
        mainEntity: { '@id': urlCorrente + '#place' }
      },
      {
        '@type': tipoSchema,
        '@id': urlCorrente + '#place',
        name: loc.nome,
        url: urlCorrente,
        image: imgLd,
        ...(loc.tipo === 'provincia' && loc.sigla ? { alternateName: loc.sigla } : {}),
        containedInPlace: fatherSchema
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: bcItems
      }
    ]
  };

  const datiDocumento = {
    title: titlePage,
    description: descPage,
    canonical: urlCorrente,
    image: imgLd,
    noindex: false,
    ogType: 'article',
    site: { ...SITE, oggi },
    faviconHtml: faviconTag(),
    fixStile: FIX_STILE,
    ld: jsonLd(ldObj),
    titoloHeader: 'Province, Comuni e Frazioni',
    panoClass: 'mag-header' + (SITE.headerPanorama ? ' has-panorama' : ''),
    panoStyleUrl: SITE.headerPanorama || '',
    menuHeader,
    tornaA: _tornaA(p.fromSlug),
    sidebarHtml: creaSidebarSorelleLiquid(p.templateSidebar)(datiSidebar),
    contenutoHtml: creaContenutoLocalitaLiquid(p.templateContenuto)(datiContenuto)
  };

  return creaDocumentoLocalitaLiquid(p.templateDocumento)(datiDocumento);
}

export function render404(p) {
  p = p || {};
  const request = p.request || null;

  let debug = p.debug === true;
  if (!debug && request) {
    try {
      const u = new URL(request.url);
      const host = u.hostname;
      debug = u.searchParams.has('debug')
        || /(^|\.)pages\.dev$/.test(host)
        || host === 'localhost'
        || host === '127.0.0.1';
    } catch (_) {}
  }

  const titolo = 'Pagina non trovata | ' + SITE.nomeBreve;

  let debugHtml = '';
  if (debug) {
    const kv = [];
    if (p.motivo)   kv.push(['Motivo',   p.motivo]);
    if (p.contesto) kv.push(['Contesto', p.contesto]);
    if (p.dettagli && typeof p.dettagli === 'object') {
      for (const k of Object.keys(p.dettagli)) {
        const v = p.dettagli[k];
        if (v === undefined || v === null || v === '') continue;
        kv.push([k, typeof v === 'object' ? JSON.stringify(v) : String(v)]);
      }
    }
    if (request) kv.push(['URL', request.url]);
    if (p.errore) {
      const err = p.errore;
      kv.push(['Errore',   err.message || String(err)]);
      if (err.modulo)   kv.push(['Modulo',   err.modulo]);
      if (err.funzione) kv.push(['Funzione', err.funzione]);
      if (err.query)    kv.push(['Query',    err.query]);
    }

    if (kv.length > 0) {
      debugHtml =
        '<section style="max-width:860px;margin:24px auto 0;padding:14px 18px;background:#fff5f5;'
        + 'border-left:4px solid #c53030;border-radius:0 6px 6px 0;text-align:left;font-size:13px;">'
        + '<div style="font-weight:700;color:#c53030;margin-bottom:8px;">Debug 404</div>'
        + '<table style="width:100%;border-collapse:collapse;">'
        + kv.map(function (item) {
            return '<tr><td style="padding:3px 10px 3px 0;color:#718096;text-transform:uppercase;'
              + 'font-size:11px;letter-spacing:.05em;font-weight:600;white-space:nowrap;vertical-align:top;">'
              + esc(item[0]) + '</td><td style="padding:3px 0;word-break:break-word;">'
              + '<code style="background:#edf2f7;padding:1px 5px;border-radius:3px;font-size:12px;">'
              + esc(item[1]) + '</code></td></tr>';
          }).join('')
        + '</table></section>';
    }
  }

  return '<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">'
    + '<meta name="robots" content="noindex,nofollow"><title>' + esc(titolo) + '</title>'
    + '<style>body{margin:0;font-family:"Source Sans 3",Arial,sans-serif;color:#1c1c1c;background:#f0f2f5}'
    + 'header{background:#00838f;color:#fff;padding:16px 24px;display:flex;align-items:center;gap:12px}'
    + 'header img{width:44px;height:44px;border-radius:50%;background:#fff}'
    + 'main{max-width:640px;margin:60px auto;padding:0 20px;text-align:center}'
    + 'a{color:#00838f;font-weight:700}</style></head><body>'
    + '<header><img src="' + esc(SITE.logo) + '" alt="Logo"><strong>' + esc(SITE.nomeBreve) + '</strong></header>'
    + '<main><h1>Pagina non trovata</h1><p>Il contenuto che cerchi non esiste o è stato spostato.</p>'
    + '<p><a href="' + esc(SITE.base + '/') + '">Torna al sito principale</a></p>'
    + debugHtml
    + '</main></body></html>';
}

function documentoOsservatorio(o) {

  if (!o.templateDocumentoOsservatorio) {
    throw new Error(
      'documentoOsservatorio: template non ricevuto'
    );
  }

  const feedBlog = o.feedBlog || [];
  const feedFestival = o.feedFestival || [];

  const classePagina = o.classePagina || '';

  // Manteniamo il menu predefinito della versione precedente.
  const menuHeader = o.menuHeader && o.menuHeader.length
    ? o.menuHeader
    : [
        { label: 'Home page', href: SITE.base + '/' },
        { label: 'Blog', href: SITE.base + '/blog/' },
        { label: 'Ufficio Stampa', href: SITE.base + '/ufficio-stampa/' },
        { label: 'Festival', href: SITE.base + '/eventi-2026/' }
      ];

  // Prepariamo i dati per Liquid.
  const dati = {
    site: SITE,

    title: o.title || '',
    description: o.description || '',
    noindex: Boolean(o.noindex),
    canonical: o.canonical || '',
    ogType: o.ogType || 'article',
    image: o.image || '',
    published: o.published || '',

    faviconHtml: faviconTag(),
    fixStile: FIX_STILE,

    // Protegge la chiusura del tag style.
    stili: String(o.stili || '').replace(
      /<\/style/gi,
      '<\\/style'
    ),

    ld: o.ld || '',

    feedDiag: o.feedDiag || '',

    panoClass: 'mag-header' +
      (SITE.headerPanorama ? ' has-panorama' : ''),

    titoloHeader: 'Osservatorio Editoriale',
    menuHeader: menuHeader,

    haFeed: feedBlog.length > 0 || feedFestival.length > 0,

    feedSinistra: feedBlog
      .map(htmlCardCompatta)
      .join(''),

    feedDestra: feedFestival
      .map(htmlCardCompatta)
      .join(''),

    hero: o.hero || null,

    classeMain: 'mag-main-content' +
      (classePagina ? ' ' + classePagina : ''),

    classeWrapper: 'mag-article-wrapper' +
      (classePagina ? ' ' + classePagina : ''),

    corpo: o.corpo || '',
    sidebarLoc: o.sidebarLoc || ''
  };

  // Compila il template e genera il documento completo.
  const render = creaDocumentoOsservatorioLiquid(
    o.templateDocumentoOsservatorio
  );

  return render(dati);
}

function incorporaPaginaOsservatorio(htmlDoc) {
  return String(htmlDoc || '')
    .replace(/<html\b[^>]*>/i, '<div class="oss-pagina">')
    .replace(/<\/html\s*>/i, '</div>')
    .replace(/<body\b[^>]*>/i, '<div class="oss-pagina-body">')
    .replace(/<\/body\s*>/i, '</div>')
    .trim();
}
function renderPaginaOsservatorio(p) {
  if (!p.templateCardLocalita) {
    throw new Error('renderPaginaOsservatorio: template card località non ricevuto');
  }

  if (!p.templateSidebarLocalita) {
    throw new Error('renderPaginaOsservatorio: template sidebar località non ricevuto');
  }

  // Genera le card delle località.
  const renderCardLocalita = creaCardLocalitaLiquid(
    p.templateCardLocalita
  );

  const cardsLocalita = (p.localita || [])
    .map(l => renderCardLocalita(l))
    .join('');

  // Genera la sidebar delle località.
  const renderSidebarLocalita = creaSidebarLocalitaLiquid(
    p.templateSidebarLocalita
  );

  const sidebarLoc = cardsLocalita
    ? renderSidebarLocalita(cardsLocalita)
    : '';

  // Incorpora l'intera pagina originale senza modificarne il file.
  const corpo = incorporaPaginaOsservatorio(p.html);

  return documentoOsservatorio({
    title: p.title,
    description: p.description,
    noindex: p.noindex,
    canonical: p.canonical,
    image: p.image,
    ld: p.ld || '',
    sidebarLoc,
    corpo,

    classePagina: 'mag-oss',
    titoloHeader: 'Osservatorio Editoriale',
    menuHeader: p.menuHeader,

    feedBlog: [],
    feedFestival: [],
    feedDiag: p.feedDiag,

    templateDocumentoOsservatorio:
      p.templateDocumentoOsservatorio
  });
}


export function renderOsservatorio(p) {
  const baseMag = String(SITE.magazine || '').replace(/\/$/, '');
  const baseSite = String(SITE.base || '').replace(/\/$/, '');
  const urlOss = baseMag + '/osservatorio/';

  const titlePage = 'Osservatorio Editoriale | ' + SITE.nomeBreve;
  const descPage = 'Scopri le opere e il patrimonio editoriale dei Monti della Laga.';

  const items = (p.localita || []).map((l, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: l.nome,
    url: baseMag + urlLocalita(l.id, l.nome)
  }));

  const ldObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': urlOss,
        url: urlOss,
        name: titlePage,
        description: descPage,
        inLanguage: 'it-IT',
        image: SITE.immagineDefault,
        mainEntity: { '@id': urlOss + '#list' }
      },
      {
        '@type': 'ItemList',
        '@id': urlOss + '#list',
        itemListElement: items,
        numberOfItems: items.length
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseSite + '/' },
          { '@type': 'ListItem', position: 2, name: 'Osservatorio Editoriale', item: urlOss }
        ]
      }
    ]
  };

  return renderPaginaOsservatorio({
    ...p,
    html: p.htmlOsservatorio,
    title: titlePage,
    description: descPage,
    canonical: urlOss,
    image: SITE.immagineDefault,
    ld: jsonLd(ldObj),
    tornaA: _tornaA(p.fromSlug),
    titoloHeader: 'Osservatorio Editoriale',
    menuHeader: [
      {
        label: 'HOME',
        onclick: "document.location.href='https://www.borghiesentieridellalaga.it/'"
      },
      {
        label: "Cos'è l'Osservatorio Editoriale",
        onclick: "document.getElementById('oss-modal-bd').classList.add('open')"
      },
      {
        label: 'Opere e biblioteche per località',
        href: SITE.base + '/opere-per-localita/',
        target: '_blank'
      },
      {
        label: 'Visita le biblioteche dei Monti della Laga',
        href: SITE.base + '/visita-le-biblioteche-dei-monti-della-laga/',
        target: '_blank'
      }
    ],
    feedDiag: 'Osservatorio'
  });
}


export function renderGestione(p) {
  return renderPaginaOsservatorio({
    ...p,
    html: p.htmlGestione,

    title: 'Gestione segnalazione | ' + SITE.nomeBreve,
    description: 'Inserimento e modifica delle segnalazioni dell\'Osservatorio Editoriale.',
    noindex: true,
    canonical: '',

    titoloHeader: 'Osservatorio Editoriale',

    menuHeader: [
      {
        label: 'Osservatorio',
        href: '/osservatorio/'
      },
      {
        label: 'Opere e biblioteche per località',
        href: SITE.base + '/opere-per-localita/',
        target: '_blank'
      },
      {
        label: 'Visita le biblioteche dei Monti della Laga',
        href: SITE.base + '/visita-le-biblioteche-dei-monti-della-laga/',
        target: '_blank'
      }
    ],

    feedDiag: 'Gestione osservatorio'
  });
}
export function renderModaleLocalita(p) {
	return modaleLocalitaFeed(p).toString();
}
function normalizzaTestoLocalita(raw) {
  if (!raw) return '';
  let s = String(raw).replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!s) return '';

  const isHtml = /<(p|div|h[1-6]|ul|ol|li|br|strong|em|b|i|img|a|span|blockquote)\b/i.test(s);

  if (!isHtml) {
    // Testo semplice: prima escape, poi newline -> <br>
    s = s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    s = s.replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');
    return s.trim();
  }

  // HTML (o misto HTML + \n): rimuove ripetutamente tag inline vuoti
  let prev;
  do {
    prev = s;
    s = s.replace(/<(span|strong|em|b|i|u|a|font)\b[^>]*>\s*(?:&nbsp;|\u00a0|<br\s*\/?>|\s)*<\/\1>/gi, '');
  } while (s !== prev);

  // Rimuove paragrafi/div vuoti (con solo br/nbsp/spazi)
  s = s.replace(/<(p|div)\b[^>]*>\s*(?:<br\s*\/?>|&nbsp;|\u00a0|\s)*<\/\1>/gi, '');

  // Converte i newline grezzi (es. testo Wikipedia con <strong> ma \n\n)
  s = s.replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');

  // Rimuove <br> tra chiusura e apertura di blocchi (</p><br><p> -> </p><p>)
  s = s.replace(/<\/(p|div|h[1-6]|li|blockquote)>\s*(?:<br\s*\/?>\s*)+<(p|div|h[1-6]|ul|ol|li|blockquote)\b/gi, '</$1><$2');

  // Rimuove <br> all'inizio/fine dei blocchi
  s = s.replace(/(<(?:p|div|h[1-6]|li|blockquote)\b[^>]*>)\s*(?:<br\s*\/?>\s*)+/gi, '$1');
  s = s.replace(/(?:<br\s*\/?>\s*)+(<\/(?:p|div|h[1-6]|li|blockquote)>)/gi, '$1');

  // Collassa 3+ <br> consecutivi a 2
  s = s.replace(/(?:<br\s*\/?>\s*){3,}/gi, '<br><br>');

  // Elimina <br> all'inizio/fine del blocco
  s = s.replace(/^(?:\s*<br\s*\/?>)+/i, '').replace(/(?:<br\s*\/?>\s*)+$/i, '');

  return s.trim();
}
function estraiMetaDaHtml(html) {
  const out = { titolo: '', immagine: '', descrizione: '' };
  const s = String(html || '');
  const mT = s.match(/<h1[^>]*class\s*=\s*["'][^"']*hero__title[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i)
          || s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (mT) out.titolo = mT[1].replace(/<[^>]+>/g, '').trim();
  const mBg = s.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
  const mDataBg = s.match(/data-bg\s*=\s*["']([^"']+)["']/i);
  out.immagine = (mBg && mBg[1]) || (mDataBg && mDataBg[1]) || '';
  const mP = s.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (mP) out.descrizione = mP[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return out;
}

function menuSitoHtml(voci, pathCorrente) {
  const esc2 = (x) => String(x || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const cur = String(pathCorrente || '/');
  return voci.map(function (v) {
    const attivo = (cur === v.href);
    const cls = attivo ? ' class="nav-active"' : '';
    if (!v.figli) return '<li><a href="' + esc2(v.href) + '"' + cls + '>' + esc2(v.label) + '</a></li>';
    const id = 'sub-' + esc2(v.href.replace(/\W+/g, ''));
    const figli = v.figli.map(function (f) {
      const a = (cur === f.href) ? ' class="nav-active"' : '';
      return '<li><a href="' + esc2(f.href) + '"' + a + '>' + esc2(f.label) + '</a></li>';
    }).join('');
    return '<li>'
      + '<button type="button" aria-expanded="false" data-submenu="' + id + '">'
      + '<a href="' + esc2(v.href) + '"' + cls + '>' + esc2(v.label) + '</a>'
      + '<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
      + '</button>'
      + '<ul class="sidebar__submenu" id="' + id + '">' + figli + '</ul>'
      + '</li>';
  }).join('');
}

// In cima a layout.js (aggiungi all'import da config.js):  MENU_SITO
// In cima a layout.js (nuovi import):
//   import { creaDocumentoSitoLiquid } from '../public/scripts/shared/componenti/documento-sito-liquid.js';
//   import { creaSidebarSitoLiquid }   from '../public/scripts/shared/componenti/sidebar-sito-liquid.js';

export function renderPaginaSito(p) {
  const link = p.link || {};
  const html = p.html || '';
  const slug = link.page_slug || 'home';
  const isSito = String(link.blog || '').trim().toUpperCase() === 'SITO';

  // Pulisce <style>, wrapper <body> e #pageName come nel magazine
  const parti = estraiParti(html);

  // Stessa logica del magazine: pills località + blocco "Approfondimenti" + 4 sezioni
  const htmlArricchito = arricchisciCorpo(parti.corpo, link);

  const meta = estraiMetaDaHtml(parti.corpo);   // estrazione su html NON arricchito
  const base = String(SITE.base || '').replace(/\/$/, '');
  const pathMenu = p.pathOverride || (slug === 'home' ? '/' : ('/' + slug + '/'));
  const canonical = p.canonicalOverride || (base + pathMenu);

  let titolo, img, desc, ogType, published, ldObj, titoloCompleto;
  if (isSito) {
    titolo = (meta.titolo || link.titolo || 'Home').trim();
    titoloCompleto = titolo + ' | ' + SITE.nomeBreve;
    img = assoluto(meta.immagine || link.image) || SITE.immagineDefault || '';
    desc = meta.descrizione
      || tronca(testoPiano(link.content), 155)
      || ('Pagina del sito ' + SITE.nomeBreve + '.');
    ogType = 'website';
    published = '';
    ldObj = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      url: canonical,
      name: titoloCompleto,
      description: desc,
      image: img,
      inLanguage: 'it-IT',
      isPartOf: { '@type': 'WebSite', url: base + '/', name: SITE.nome }
    };
  } else {
    const tipo = tipoDa(link.blog);
    const autore = (link.autore || '').trim();
    const editore = { '@type': 'Organization', name: SITE.nome, url: SITE.base };
    if (SITE.logo) editore.logo = { '@type': 'ImageObject', url: SITE.logo };

    titolo = (link.titolo || meta.titolo || parti.titoloTesto || 'Senza titolo').trim();
    titoloCompleto = tronca(titolo, 70) + ' | ' + SITE.nomeBreve;
    img = assoluto(link.image)
      || (link._correlatiImmagini && link._correlatiImmagini[0] && link._correlatiImmagini[0].image)
      || (parti.corpo.match(/<img[^>]+src="(https?:[^"]+)"/i) || [])[1]
      || assoluto(meta.immagine)
      || SITE.immagineDefault || '';
    desc = tronca(testoPiano(link.content) || meta.descrizione || testoPiano(parti.corpo), 155)
      || ('Un contenuto di ' + SITE.nomeBreve + '.');
    ogType = 'article';
    published = dataIso(link.dataevento);

    if (tipo === 'eventi') {
      ldObj = {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: titolo,
        description: desc,
        image: [img],
        url: canonical,
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        organizer: editore
      };
      if (published) ldObj.startDate = published;
    } else {
      ldObj = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: tronca(titolo, 110),
        description: desc,
        image: [img],
        mainEntityOfPage: canonical,
        publisher: editore
      };
      if (published) ldObj.datePublished = published;
      if (autore) ldObj.author = { '@type': 'Person', name: autore };
    }
  }

  const paginaDati = {
    titolo: titolo,
    titoloCompleto: titoloCompleto,
    descrizione: desc,
    canonical: canonical,
    image: img,
    ogType: ogType,
    published: published,
    mostraShare: !isSito,
    ld: jsonLd(ldObj),
    tornaA: _tornaA(p.fromSlug),
    html: htmlArricchito
  };

  const sidebarDati = {
    logo: SITE.logo,
    nome: SITE.nomeBreve,
    menuHtml: menuSitoHtml(MENU_SITO, pathMenu),
    SITE: SITE
  };

  const stiliHtml = parti.stili
    ? '<style>' + String(parti.stili).replace(/<\/style/gi, '<\\/style') + '</style>'
    : '';

  return creaDocumentoSitoLiquid(p.templateDocumento)({
    pagina: paginaDati,
    sidebarHtml: creaSidebarSitoLiquid(p.templateSidebar)(sidebarDati),
    site: SITE,
    faviconHtml: faviconTag(),
    fixStile: FIX_STILE,
    stiliHtml: stiliHtml
  });
}