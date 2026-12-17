import { SITE, MENU } from '../public/scripts/shared/config.js';
import { documento, generaFooterHtml } from '../public/scripts/shared/componenti/documento-feed.js';
import { modaleLocalitaFeed } from '../public/scripts/shared/componenti/modaleLocalitaFeed.js';
import { esc, testoPiano, dataIso, faviconTag, FIX_STILE } from '../public/scripts/shared/comuni.js';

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
  return '<img' + (classe ? ' class="' + classe + '"' : '') + ' src="' + esc(SITE.logo) + '" alt="Logo ' + esc(SITE.nomeBreve) + '" onerror="this.style.display=\'none\'">';
}



function jsonLd(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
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
    feedDiag: p.feedDiag,
    templateCard: p.templateCard,
    templateDocumento: p.templateDocumento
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
function documentoOsservatorio(o) {
  const noindex = o.noindex ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large">';
  const canon = o.canonical ? '<link rel="canonical" href="' + esc(o.canonical) + '">' : '';
  const og = o.canonical ? [
    '<meta property="og:locale" content="it_IT">', '<meta property="og:site_name" content="' + esc(SITE.nomeBreve) + '">',
    '<meta property="og:type" content="' + esc(o.ogType || 'article') + '">', '<meta property="og:title" content="' + esc(o.title) + '">',
    '<meta property="og:description" content="' + esc(o.description) + '">', '<meta property="og:url" content="' + esc(o.canonical) + '">',
    '<meta property="og:image" content="' + esc(o.image) + '">', o.published ? '<meta property="article:published_time" content="' + esc(o.published) + '">' : '',
    '<meta name="twitter:card" content="summary_large_image">', '<meta name="twitter:title" content="' + esc(o.title) + '">',
    '<meta name="twitter:description" content="' + esc(o.description) + '">', '<meta name="twitter:image" content="' + esc(o.image) + '">'
  ].join('\n') : '';
  
  const panoClass = 'mag-header' + (SITE.headerPanorama ? ' has-panorama' : '');
  const panoStyle = SITE.headerPanorama ? ' style="--mag-header-panorama:url(\'' + esc(SITE.headerPanorama) + '\')"' : '';  
  const hero = o.hero ? '<header class="hero" id="hero" role="banner"' + (o.hero.image ? ' data-full="' + esc(o.hero.image) + '"' : '') + ' style="background-position:center 28%;background-image:linear-gradient(to bottom,rgba(0,0,0,0.22) 0%,rgba(0,0,0,0.58) 100%)' + (o.hero.image ? ',url(&quot;' + esc(o.hero.image) + '&quot;)' : '') + ';"><h1 class="hero__title">' + esc(o.hero.titolo) + '</h1>' + (o.hero.sottotitolo ? '<p class="hero__subtitle">' + esc(o.hero.sottotitolo) + '</p>' : '') + '</header>' : '';
  
  // Genera i feed
  const feedSinistra = (o.feedBlog || []).map(htmlCardCompatta).join('');
  const feedDestra = (o.feedFestival || []).map(htmlCardCompatta).join('');

  return '<!DOCTYPE html>\n<html lang="it">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
    + '<title>' + esc(o.title) + '</title>\n<meta name="description" content="' + esc(o.description) + '">\n' + noindex + '\n' + canon + '\n' + og + '\n'
    + '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    + '<link href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;600&family=Life+Savers:wght@400;700&family=Source+Sans+3:wght@300;400;600;700&family=Poppins:wght@400;600&display=swap" rel="stylesheet">\n'
    + faviconTag() + '\n'
    + '<link rel="stylesheet" href="/css/style.css">\n<link rel="stylesheet" href="/css/generatoreBlog.css">\n'
    + '<link rel="stylesheet" href="/css/magazine.css">\n' // CSS DEL MAGAZINE
    + '<style>' + FIX_STILE + '</style>\n'
    + (o.stili ? '<style>' + o.stili.replace(/<\/style/gi, '<\\/style') + '</style>\n' : '')
    + (o.ld || '') + '\n</head>\n<body>\n' + (o.feedDiag ? '<!-- ' + o.feedDiag + ' -->\n' : '')
    
    // HEADER
    + '<header class="' + panoClass + '"' + panoStyle + '>\n'
    + '  <a href="' + esc(SITE.base + '/') + '" class="mag-header-logo" style="text-decoration: none;">\n'
    + '    <img src="' + esc(SITE.logo) + '" alt="Logo">\n'
    + '    <div class="mag-header-title">\n'
    + '      <span class="mag-header-brand">Borghi e Sentieri della Laga</span>\n'
		+ '      <span class="mag-header-magazine">' + esc(o.titoloHeader || 'Magazine') + '</span>\n'
    + '    </div>\n'
    + '  </a>\n'
    + '  <nav class="mag-header-nav">\n'
    + (o.menuHeader && o.menuHeader.length
        ? o.menuHeader.map(function (v) {
            return '    <a href="' + esc(v.href || 'javascript:void(0)') + '"'
              + (v.target ? ' target="' + esc(v.target) + '" rel="noopener"' : '')
              + (v.onclick ? ' onclick="' + esc(v.onclick) + '"' : '') + '>' + esc(v.label) + '</a>\n';
          }).join('')
        : '    <a href="' + esc(SITE.base + '/') + '">Home page</a>\n'
          + '    <a href="' + esc(SITE.base + '/blog/') + '">Blog</a>\n'
          + '    <a href="' + esc(SITE.base + '/ufficio-stampa/') + '">Ufficio Stampa</a>\n'
          + '    <a href="' + esc(SITE.base + '/eventi-2026/') + '">Festival</a>\n')
    + '  </nav>\n'
    + '</header>\n'

    // LAYOUT A 2 MACRO-COLONNE (Sinistra con 2 feed, Destra articolo)
    + '<div class="mag-layout">\n'
    
		+ ( (o.feedBlog && o.feedBlog.length > 0) || (o.feedFestival && o.feedFestival.length > 0) ? '  <aside class="mag-sidebar-left">\n' : '  <aside class="mag-sidebar-left" style="display:none;">\n' )
    + '    <div class="mag-feed-col">\n'
    + '      <div class="mag-feed-header">\n'
    + '        <h3 class="mag-sidebar-title">Dal Blog</h3>\n'
    + '        <div class="mag-feed-arrows">\n'
    + '          <button type="button" class="mag-feed-arrow" data-feed="blog" data-dir="up" disabled>&#9650;</button>\n'
    + '          <button type="button" class="mag-feed-arrow" data-feed="blog" data-dir="down">&#9660;</button>\n'
    + '        </div>\n'
    + '      </div>\n'
    + '      <div class="mag-feed" id="feed-blog">' + feedSinistra + '</div>\n'
    + '    </div>\n'
    + '    <div class="mag-feed-col">\n'
    + '      <div class="mag-feed-header">\n'
    + '        <h3 class="mag-sidebar-title">Dal Festival</h3>\n'
    + '        <div class="mag-feed-arrows">\n'
    + '          <button type="button" class="mag-feed-arrow" data-feed="festival" data-dir="up" disabled>&#9650;</button>\n'
    + '          <button type="button" class="mag-feed-arrow" data-feed="festival" data-dir="down">&#9660;</button>\n'
    + '        </div>\n'
    + '      </div>\n'
    + '      <div class="mag-feed" id="feed-festival">' + feedDestra + '</div>\n'
    + '    </div>\n'
    + '  </aside>\n'

    + '  <main class="mag-main-content' + (o.classePagina ? ' ' + o.classePagina : '') + '">\n'
    + '    <div class="mag-article-wrapper' + (o.classePagina ? ' ' + o.classePagina : '') + '">\n'
    +        hero 
    +        o.corpo
    + '    </div>\n'
    + '  </main>\n'

    + '</div>\n'
    // SHARE BAR FACEBOOK
    + '<div id="fb-share-bar" style="display:block; text-align:center; margin-top:40px; padding:20px; border-top:1px solid #eee;">'
    + '  <a href="javascript:void(0)" onclick="window.open(\'https://www.facebook.com/sharer/sharer.php?u=\' + encodeURIComponent(window.location.href), \'facebook-share-dialog\', \'width=626,height=436\'); return false;" style="display:inline-block; line-height:0;">'
    + '    <img src="https://res.cloudinary.com/diqe1lbox/image/upload/v1782995860/rassegna-stampa/msafjdky2zfpdgldyxq7.jpg" alt="Condividi su Facebook" style="width:140px; height:auto;">'
    + '  </a>'
    + '</div>\n'
    // FOOTER
    + '<footer class="site-footer" style="margin-top:40px;">\n'
    + '  <p><strong>' + esc(SITE.nome) + '</strong><br>Organizzazione di volontariato per la rivalutazione sociale e culturale delle montagne della Laga<br>'
    + '<a href="' + esc(SITE.base + '/contatti/') + '">Contatti</a> &nbsp;&middot;&nbsp; <a href="' + esc(SITE.base + '/') + '">Sito principale</a></p>\n'
    + '</footer>\n'
    + '<script type="module" src="/scripts/magazine.js"></script>\n'
    + '</body>\n</html>';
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

  return documentoOsservatorio({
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
  return documentoOsservatorio({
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
