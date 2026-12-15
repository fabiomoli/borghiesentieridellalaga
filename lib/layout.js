import { SITE, MENU, BLOG_TIPO, TIPO_DEFAULT } from '../public/scripts/shared/config.js';
import { cardFeed } from '../public/scripts/shared/componenti/card-feed.js';
import { documento, generaFooterHtml  } from '../public/scripts/shared/componenti/documento-feed.js';
import { modaleLocalitaFeed } from '../public/scripts/shared/componenti/modaleLocalitaFeed.js';
import { esc, testoPiano, dataIso, tipoDa, thumbCard, urlContenuto, localitaCard } from '../public/scripts/shared/comuni.js';
import { html, raw } from '../public/scripts/shared/html.js';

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
  const doc = String(htmlDoc || '');
  const stili = [];
  doc.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (m, css) => {
    stili.push(css);
    return m;
  });
  let corpo = doc;
  const b = doc.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (b) corpo = b[1];
  corpo = corpo.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, (m) => {
    stili.push(m.replace(/<\/?style[^>]*>/gi, ''));
    return '';
  });
  corpo = corpo.replace(/<div id="pageName"[^>]*>[\s\S]*?<\/div>/i, '');

  // Riconosce il titolo sia nel vecchio formato Webnode (<div id="titolo">)
  // sia nel nuovo formato generato dal CRUD (<div data-id="el-1">)
  let titoloTesto = '';
  const matchTitolo = corpo.match(/<div[^>]+(?:id="titolo"|data-id="el-1")[^>]*>\s*<h[12][^>]*>([\s\S]*?)<\/h[12]>/i);
  if (matchTitolo) {
    titoloTesto = testoPiano(matchTitolo[1]);
  }

  return { stili: stili.join('\n'), corpo: corpo.trim(), titoloTesto };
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
/*
const FIX_STILE = '.navbar label.overlay{position:fixed;inset:0;display:none;z-index:998;background:rgba(0,0,0,0.3);}'
  + '#menu-toggle:checked + .menu + label.overlay{display:block;}'
  + '#sidebar,.sidebar{z-index:10001 !important;}#overlay{z-index:90 !important;}'
  + '.sidebar__nav a{text-decoration:none;}'
  + '.sidebar__nav button a{flex:1;}'
  + '.page [data-id] [style*="width:"]{max-width:100% !important;box-sizing:border-box !important;}'
  + '.page [data-id] img{max-width:100%;height:auto;}'
  + '.page [style*="Josefin Sans Flex"]{font-family:"Josefin Sans",sans-serif !important;}';
*/
function logoImg(classe) {
  if (!SITE.logo) return '';
  return '<img' + (classe ? ' class="' + classe + '"' : '') + ' src="' + esc(SITE.logo) + '" alt="Logo ' + esc(SITE.nomeBreve) + '" onerror="this.style.display=\'none\'">';
}



function jsonLd(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
}


const ICONS = {
  frazione: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><polygon points="12,2 2,11 22,11" fill="#d32f2f"/><rect x="5" y="11" width="14" height="11" fill="#fbc02d"/><rect x="10" y="16" width="4" height="6" fill="#795548"/></svg>',
  comune: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><rect x="5" y="2" width="14" height="20" fill="#1976d2"/><rect x="7" y="5" width="2" height="2" fill="#fff"/><rect x="11" y="5" width="2" height="2" fill="#fff"/><rect x="15" y="5" width="2" height="2" fill="#fff"/><rect x="7" y="9" width="2" height="2" fill="#fff"/><rect x="11" y="9" width="2" height="2" fill="#fff"/><rect x="15" y="9" width="2" height="2" fill="#fff"/><rect x="7" y="13" width="2" height="2" fill="#fff"/><rect x="11" y="13" width="2" height="2" fill="#fff"/><rect x="15" y="13" width="2" height="2" fill="#fff"/><rect x="10" y="18" width="4" height="4" fill="#fff"/></svg>',
  provincia: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><circle cx="12" cy="12" r="10" fill="#29b6f6"/><ellipse cx="12" cy="12" rx="4" ry="10" stroke="#fff" stroke-width="1.5" fill="none"/><line x1="2" y1="12" x2="22" y2="12" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="7" x2="20" y2="7" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="17" x2="20" y2="17" stroke="#fff" stroke-width="1.5"/></svg>',
  manuale: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#e53935"/><circle cx="12" cy="9" r="3" fill="#fff"/></svg>'
};
/*
function generaFooterHtml(link) {
  // 1. Genera Pillole Località
  let pillsHtml = '';
  const localita = [];
  const arr = Array.isArray(link.links_localita) ? link.links_localita : [];
  arr.sort((a, b) => (a.ordine || 0) - (b.ordine || 0)).forEach(ll => {
    if (ll.frazioni) localita.push({ tipo: 'frazione', id: ll.frazioni.id, nome: ll.frazioni.nome, sigla: ll.frazioni.comuni?.province?.sigla || '', url: ll.frazioni.detail_url });
    else if (ll.comuni) localita.push({ tipo: 'comune', id: ll.comuni.id, nome: ll.comuni.nome, sigla: ll.comuni.province?.sigla || '', url: ll.comuni.detail_url });
    else if (ll.province) localita.push({ tipo: 'provincia', id: ll.province.id, nome: ll.province.nome, sigla: ll.province.sigla || '', url: ll.province.detail_url });
  });
  if (link.localita_manuale && link.localita_manuale.trim() !== '') {
    localita.push({ tipo: 'manuale', id: 'manuale', nome: link.localita_manuale.trim(), sigla: '', url: null });
  }

  if (localita.length > 0) {
    pillsHtml = '<div class="bsl-loc-wrap">';
    localita.forEach(l => {
      const iconSvg = ICONS[l.tipo] || ICONS.manuale;
      const nomeCompleto = l.nome + (l.sigla ? ` (${l.sigla})` : '');
      
      // Se c'è un URL specifico (detail_url), usiamo quello come link.
      // Altrimenti, apriamo la modale "snella" (solo testi) per il magazine.
      if (l.url) {
        pillsHtml += `<a href="${l.url}" class="bsl-loc-pill tipo-${l.tipo}">${iconSvg} <span>${nomeCompleto}</span></a>`;
      } else if (l.tipo !== 'manuale') {
        pillsHtml += `<a href="javascript:void(0)" class="bsl-loc-pill tipo-${l.tipo}" onclick="window.apriModaleLocalitaSoloTesti('${l.tipo}', '${l.id}')">${iconSvg} <span>${nomeCompleto}</span></a>`;
      } else {
        pillsHtml += `<span class="bsl-loc-pill tipo-manuale">${iconSvg} <span>${nomeCompleto}</span></span>`;
      }
    });
    pillsHtml += '</div>';
  }

  // 2. Genera Blocchi Footer e Barra di Navigazione
  let blocksHtml = '';
  const blocchi = [
    { id: 'approfondimento', html: link.generic_html, titolo: 'Approfondimento' },
    { id: 'testimonianze', html: link.testimonianze_html, titolo: 'Testimonianze' },
    { id: 'rassegna', html: link.rassegna_stampa_html, titolo: 'Rassegna stampa' },
    { id: 'galleria', html: link.galleria_evento_html, titolo: "Com'è andata" }
  ];

  const presenti = blocchi.filter(b => b.html && b.html.trim() !== '');
  
  // Costruiamo i blocchi che andranno in fondo
  presenti.forEach(b => {
    blocksHtml += `<div class="bsl-footer-section" id="bsl-sez-${b.id}"><h2>${b.titolo}</h2>${b.html}</div>`;
  });

  // Costruiamo la barra di navigazione
  let navHtml = '';
  if (presenti.length >= 1) {
    navHtml = '<nav class="bsl-nav" aria-label="Sezioni della pagina">'
      + '<span class="bsl-nav-logo">In questa pagina</span>'
      + '<button type="button" class="bsl-nav-btn" aria-label="Apri il menu delle sezioni" aria-expanded="false">&#9776;</button>'
      + '<div class="bsl-nav-menu">'
      + presenti.map(b => `<a href="#bsl-sez-${b.id}">${b.titolo}</a>`).join('')
      + '</div></nav>';
  }

  return { pillsHtml, navHtml, blocksHtml };
}
*/
// Pagina dinamica (generata da pagine/Supabase) = url con ?page= o ?slug=. Tutto il resto resta sul sito Webnode.
export function eDinamico(url) {
  return /[?&](page|slug)=/.test(String(url || ''));
}

function htmlCardCompatta(articolo) {
	return cardFeed(articolo).toString();	
/*	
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
*/    
}

export function renderArticolo(p) {
  const parti = estraiParti(p.pagina.html);
  const link = p.link;
  
  // Usa il titolo dal DB o quello estratto dall'HTML
  const titolo = (link.titolo || parti.titoloTesto || 'Senza titolo').trim();
  const tipo = p.tipo;
  const url = SITE.magazine + '/' + tipo + '/' + p.pagina.slug;
  const desc = tronca(testoPiano(link.content) || testoPiano(parti.corpo), 155) || ('Un contenuto di ' + SITE.nomeBreve + '.');
  const img = assoluto(link.image) || (parti.corpo.match(/<img[^>]+src="(https?:[^"]+)"/i) || [])[1] || SITE.immagineDefault;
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
  const { pillsHtml, navHtml, blocksHtml } = generaFooterHtml(link);
  
  let corpoFinale = parti.corpo;

  // Lightbox: la prima immagine del contenuto (locandina dell'evento) apre l'immagine a grandezza naturale
  corpoFinale = corpoFinale.replace(/<img\b(?![^>]*\bdata-full=)([^>]*?)\bsrc="([^"]+)"/i,
    (m, pre, src) => '<img data-full="' + src + '"' + pre + 'src="' + src + '"');
  
  // Inietta la barra (pillole + nav) subito dopo la data o all'inizio del contenuto
  let topHtml = '';
  if (pillsHtml || navHtml) {
      topHtml = '<div class="mag-top-bar">' + pillsHtml + navHtml + '</div>';
  }

  if (topHtml) {
      // Cerca il blocco della data (el-3) e quello del contenuto (el-5)
      const regexEl3ToEl5 = /(<div[^>]*data-id="el-3"[^>]*>[\s\S]*?)(?=<div[^>]*data-id="el-5")/i;
      const regexEl5 = /(<div[^>]*data-id="el-5"[^>]*>)/i;

      if (regexEl3ToEl5.test(corpoFinale)) {
          // Inserisce la barra e le pillole esattamente dopo la data e prima del testo
          corpoFinale = corpoFinale.replace(regexEl3ToEl5, `$1\n${topHtml}\n`);
      } else if (regexEl5.test(corpoFinale)) {
          // Se non c'è la data, mette prima del contenuto
          corpoFinale = corpoFinale.replace(regexEl5, `${topHtml}\n$1`);
      } else {
          // Fallback: cerca l'h1 e inserisce dopo, altrimenti in cima
          const h1Match = corpoFinale.match(/<\/h1>/i);
          if (h1Match) {
              corpoFinale = corpoFinale.replace(/<\/h1>/i, `</h1>\n${topHtml}\n`);
          } else {
              corpoFinale = topHtml + corpoFinale;
          }
      }
  }
  
  // Aggiunge i blocchi (testimonianze, ecc.) in fondo al contenuto
  corpoFinale = corpoFinale + blocksHtml;
  // Nota: NON passiamo più 'hero', quindi non verrà generato il banner enorme.
  return documento({
    title: titoloTag, description: desc, canonical: url, image: img, published: data, ogType: 'article',
		titoloHeader: 'Magazine',
    stili: parti.stili, corpo: corpoFinale, centra: false, ld: jsonLd(ld),
    feedBlog: p.feedBlog,
    feedFestival: p.feedFestival,
    feedDiag: p.feedDiag
  });
}

export function render404() {
  return documento({
    title: 'Pagina non trovata | ' + SITE.nomeBreve, description: 'La pagina richiesta non esiste.', noindex: true, canonical: '',
    hero: { titolo: 'Pagina non trovata', sottotitolo: '', image: '' }, stili: '',
    corpo: '<div style="text-align:center;padding:20px;"><p>Il contenuto che cerchi non esiste o è stato spostato.</p>'
      + '<p style="margin-top:16px;"><a href="' + esc(SITE.base + '/') + '" style="color:#00838F;font-weight:700;">Torna al sito principale</a></p></div>'
  });
}
export function renderOsservatorio(p) {
  // p.htmlOsservatorio conterrà l'HTML della pagina generata
  // p.localita conterrà i dati della vista v_segnalazioni_count (+ campo foto)
  
  const parti = estraiParti(p.htmlOsservatorio);
  
  // Costruiamo la colonna delle località
  let sidebarLoc = '';
  if (p.localita && p.localita.length > 0) {
    const imgFallback = SITE.immagineDefault || 'https://res.cloudinary.com/diqe1lbox/image/upload/v1784743885/paese-montagna-placeholder_re7c5k.svg';
    
    sidebarLoc = `
      <aside class="oss-sidebar">
        <div class="mag-feed-header" style="border-bottom: 2px solid rgba(255,255,255,0.4); margin-bottom: 15px; padding-bottom: 8px; display: flex; justify-content: space-between; align-items: center;">
          <h3 class="mag-sidebar-title" style="border: none !important; margin: 0 !important; padding: 0 !important; color: #fff;">Località con più opere</h3>
          <div class="mag-feed-arrows">
            <button type="button" class="mag-feed-arrow oss-loc-arrow" data-dir="up" disabled>&#9650;</button>
            <button type="button" class="mag-feed-arrow oss-loc-arrow" data-dir="down">&#9660;</button>
          </div>
        </div>
        <div id="oss-sidebar-list" style="display:flex; flex-direction:column; gap:12px;">
          ${p.localita.map(l => `
            <div class="oss-loc-card" onclick="window.apriModaleLocalita('${l.tipo}', '${l.id}')" style="cursor: pointer; border: 1px solid #e0e0e0; border-radius: 8px; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.03); overflow: hidden; display: flex; flex-direction: column;">
              <img src="${esc(l.foto ? 'https://wsrv.nl/?url=' + encodeURIComponent(l.foto) + '&w=400&output=webp&q=80&default=' + encodeURIComponent(l.foto) : imgFallback)}" loading="lazy" style="width: 100%; height: 90px; object-fit: cover;" alt="${esc(l.nome)}">
              <div style="text-decoration: none; display: block; padding: 12px 15px;">
                <div style="font-weight: 700; color: #00838f; font-size: 1.05rem;">${esc(l.nome)}</div>
                <div style="font-size: 0.85rem; color: #666; margin-top: 4px;">${l.n} ${l.n === 1 ? 'opera' : 'opere'}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </aside>
    `;
  }

  const layoutCorpo = `
    <div class="oss-layout">
      ${sidebarLoc ? '<div class="oss-col-sx">' + sidebarLoc + '</div>' : ''}
      <div class="oss-col-dx">${parti.corpo}</div>
    </div>
  `;

  return documento({
    title: 'Osservatorio Editoriale | ' + SITE.nomeBreve,
    description: 'Scopri le opere e il patrimonio editoriale dei Monti della Laga.',
    canonical: SITE.magazine + '/osservatorio/',
    image: SITE.immagineDefault,
    stili: parti.stili,
    corpo: layoutCorpo,
    classePagina: 'mag-oss',
    menuHeader: [
      { label: "HOME", onclick: "document.location.href='https://www.borghiesentieridellalaga.it/'"},    
      { label: "Cos'è l'Osservatorio Editoriale", onclick: "document.getElementById('oss-modal-bd').classList.add('open')" },
      { label: 'Opere e biblioteche per località', href: SITE.base + '/opere-per-localita/', target: '_blank' },
      { label: 'Visita le biblioteche dei Monti della Laga', href: SITE.base + '/visita-le-biblioteche-dei-monti-della-laga/', target: '_blank' }
    ],
    titoloHeader: 'Magazine',
    feedBlog: [],     // Vuoto per l'osservatorio
    feedFestival: [], // Vuoto per l'osservatorio
    feedDiag: 'Osservatorio'
  });
}

// Risorse esterne (CSS e script con src) dell'<head> di una pagina generata: documento() usa solo il <body>,
// quindi Quill, EmailJS ecc. di gestione.html andrebbero persi.
function estraiRisorseHead(htmlDoc) {
  const h = String(htmlDoc || '').match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  if (!h) return '';
  const out = [];
  h[1].replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, (m) => { out.push(m); return m; });
  h[1].replace(/<script\b[^>]*\bsrc=[^>]*>\s*<\/script>/gi, (m) => { out.push(m); return m; });
  return out.join('\n');
}

export function renderGestione(p) {
  const parti = estraiParti(p.htmlGestione);
  return documento({
    title: 'Gestione segnalazione | ' + SITE.nomeBreve,
    description: 'Inserimento e modifica delle segnalazioni dell\'Osservatorio Editoriale.',
    noindex: true,
    canonical: '',
    stili: parti.stili,
    corpo: parti.corpo,
    ld: estraiRisorseHead(p.htmlGestione), // finisce nell'<head>: Quill ed EmailJS di gestione.html
    classePagina: 'mag-oss',
    titoloHeader: 'Osservatorio Editoriale',
    menuHeader: [
      { label: 'Osservatorio', href: '/osservatorio/' },
      { label: 'Opere e biblioteche per località', href: SITE.base + '/opere-per-localita/', target: '_blank' },
      { label: 'Visita le biblioteche dei Monti della Laga', href: SITE.base + '/visita-le-biblioteche-dei-monti-della-laga/', target: '_blank' }
    ],
    feedBlog: [],
    feedFestival: [],
    feedDiag: 'Gestione osservatorio'
  });
}
export function renderModaleLocalita(p) {
	return modaleLocalitaFeed(p).toString();
}
