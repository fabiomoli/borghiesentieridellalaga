import { SITE, MENU, BLOG_TIPO, TIPO_DEFAULT } from './config.js';

const ETICHETTE = { eventi: 'Eventi', articoli: 'Articoli', pubblicazioni: 'Pubblicazioni' };

export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function testoPiano(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function tronca(testo, max) {
  if (testo.length <= max) return testo;
  const t = testo.slice(0, max);
  const sp = t.lastIndexOf(' ');
  return (sp > max * 0.6 ? t.slice(0, sp) : t).replace(/[\s,.;:\-]+$/, '') + '…';
}

export function tipoDa(blog) {
  const k = String(blog || '').trim().toUpperCase();
  return BLOG_TIPO[k] || TIPO_DEFAULT;
}

export function dataIso(d) {
  if (!d) return null;
  const s = String(d).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})$/);
  if (m) return m[3] + '-' + m[2] + '-' + m[1];
  return null;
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
  const haTitolo = /id="titolo"/.test(corpo);
  let titoloTesto = '';
  corpo = corpo.replace(/(<div id="titolo"[^>]*>\s*)<h2([^>]*)>([\s\S]*?)<\/h2>/i, (m, a, attr, inner) => {
    titoloTesto = testoPiano(inner);
    return a + '<h1' + attr + '>' + inner + '</h1>';
  });
  return { stili: stili.join('\n'), corpo: corpo.trim(), haTitolo, titoloTesto };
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

const FIX_STILE = '.navbar label.overlay{position:fixed;inset:0;display:none;z-index:998;background:rgba(0,0,0,0.3);}'
  + '#menu-toggle:checked + .menu + label.overlay{display:block;}'
  + '#sidebar,.sidebar{z-index:10001 !important;}#overlay{z-index:90 !important;}'
  + '.sidebar__nav a{text-decoration:none;}'
  + '.sidebar__nav button a{flex:1;}'
  + '.page [data-id] [style*="width:"]{max-width:100% !important;box-sizing:border-box !important;}'
  + '.page [data-id] img{max-width:100%;height:auto;}'
  + '.page [style*="Josefin Sans Flex"]{font-family:"Josefin Sans",sans-serif !important;}';

function logoImg(classe) {
  if (!SITE.logo) return '';
  return '<img' + (classe ? ' class="' + classe + '"' : '') + ' src="' + esc(SITE.logo) + '" alt="Logo ' + esc(SITE.nomeBreve) + '" onerror="this.style.display=\'none\'">';
}

function faviconTag() {
  if (!SITE.logo) return '';
  const q = SITE.logo.indexOf('res.cloudinary.com') >= 0 && SITE.logo.indexOf('/upload/') >= 0;
  const ico = q ? SITE.logo.replace('/upload/', '/upload/w_64,h_64,c_fill,f_png/').replace(/\.[a-z0-9]+$/i, '') + '.png' : SITE.logo;
  const apple = q ? SITE.logo.replace('/upload/', '/upload/w_180,h_180,c_fill,f_png/').replace(/\.[a-z0-9]+$/i, '') + '.png' : SITE.logo;
  return '<link rel="icon" type="image/png" sizes="64x64" href="' + esc(ico) + '">\n<link rel="apple-touch-icon" href="' + esc(apple) + '">';
}

function jsonLd(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
}

function documento(o) {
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
    + '      <span class="mag-header-magazine">Magazine</span>\n'
    + '    </div>\n'
    + '  </a>\n'
    + '  <nav class="mag-header-nav">\n'
    + '    <a href="' + esc(SITE.base + '/') + '">Home page</a>\n'
    + '    <a href="' + esc(SITE.base + '/blog/') + '">Blog</a>\n'
    + '    <a href="' + esc(SITE.base + '/ufficio-stampa/') + '">Ufficio Stampa</a>\n'
    + '    <a href="' + esc(SITE.base + '/eventi-2026/') + '">Festival</a>\n'
    + '  </nav>\n'
    + '</header>\n'

    // LAYOUT A 2 MACRO-COLONNE (Sinistra con 2 feed, Destra articolo)
    + '<div class="mag-layout">\n'
    
    + '  <aside class="mag-sidebar-left">\n'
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

    + '  <main class="mag-main-content">\n'
    + '    <div class="mag-article-wrapper">\n'
    +        hero 
    +        o.corpo
    + '    </div>\n'
    + '  </main>\n'

    + '</div>\n'

    // FOOTER
    + '<footer class="site-footer" style="margin-top:40px;">\n'
    + '  <p><strong>' + esc(SITE.nome) + '</strong><br>Organizzazione di volontariato per la rivalutazione sociale e culturale delle montagne della Laga<br>'
    + '<a href="' + esc(SITE.base + '/contatti/') + '">Contatti</a> &nbsp;&middot;&nbsp; <a href="' + esc(SITE.base + '/') + '">Sito principale</a></p>\n'
    + '</footer>\n'
    + '<script src="/scripts/magazine.js" defer></script>\n'
    + '</body>\n</html>';
}
const ICONS = {
  frazione: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><polygon points="12,2 2,11 22,11" fill="#d32f2f"/><rect x="5" y="11" width="14" height="11" fill="#fbc02d"/><rect x="10" y="16" width="4" height="6" fill="#795548"/></svg>',
  comune: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><rect x="5" y="2" width="14" height="20" fill="#1976d2"/><rect x="7" y="5" width="2" height="2" fill="#fff"/><rect x="11" y="5" width="2" height="2" fill="#fff"/><rect x="15" y="5" width="2" height="2" fill="#fff"/><rect x="7" y="9" width="2" height="2" fill="#fff"/><rect x="11" y="9" width="2" height="2" fill="#fff"/><rect x="15" y="9" width="2" height="2" fill="#fff"/><rect x="7" y="13" width="2" height="2" fill="#fff"/><rect x="11" y="13" width="2" height="2" fill="#fff"/><rect x="15" y="13" width="2" height="2" fill="#fff"/><rect x="10" y="18" width="4" height="4" fill="#fff"/></svg>',
  provincia: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><circle cx="12" cy="12" r="10" fill="#29b6f6"/><ellipse cx="12" cy="12" rx="4" ry="10" stroke="#fff" stroke-width="1.5" fill="none"/><line x1="2" y1="12" x2="22" y2="12" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="7" x2="20" y2="7" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="17" x2="20" y2="17" stroke="#fff" stroke-width="1.5"/></svg>',
  manuale: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#e53935"/><circle cx="12" cy="9" r="3" fill="#fff"/></svg>'
};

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
      if (l.tipo === 'manuale' || l.url) {
        pillsHtml += `<a href="${l.url || 'javascript:void(0)'}" class="bsl-loc-pill tipo-${l.tipo}">${iconSvg} <span>${nomeCompleto}</span></a>`;
      } else {
        pillsHtml += `<a href="javascript:void(0)" class="bsl-loc-pill tipo-${l.tipo}" onclick="window.apriModaleLocalita('${l.tipo}', '${l.id}')">${iconSvg} <span>${nomeCompleto}</span></a>`;
      }
    });
    pillsHtml += '</div>';
  }

  // 2. Genera Blocchi Footer e Barra di Navigazione separatamente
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
    blocksHtml += '<div class="bsl-footer-section" id="bsl-sez-' + b.id + '"><h2>' + b.titolo + '</h2>' + b.html + '</div>';
  });

  // Costruiamo la barra di navigazione che andrà subito dopo il titolo
  let navHtml = '';
  const MIN_VOCI_NAV = 1;
  if (presenti.length >= MIN_VOCI_NAV) {
    navHtml = '<nav class="bsl-nav" aria-label="Sezioni della pagina">'
      + '<span class="bsl-nav-logo">In questa pagina</span>'
      + '<button type="button" class="bsl-nav-btn" aria-label="Apri il menu delle sezioni" aria-expanded="false">&#9776;</button>'
      + '<div class="bsl-nav-menu">'
      + presenti.map(b => '<a href="#bsl-sez-' + b.id + '">' + b.titolo + '</a>').join('')
      + '</div></nav>';
  }

  return { pillsHtml, navHtml, blocksHtml };
}
// Pagina dinamica (generata da pagine/Supabase) = url con ?page= o ?slug=. Tutto il resto resta sul sito Webnode.
export function eDinamico(url) {
  return /[?&](page|slug)=/.test(String(url || ''));
}

export function urlContenuto(a) {
  const u = String(a.url || '').trim();
  if (a.page_slug && (!u || eDinamico(u))) return SITE.magazine + '/' + tipoDa(a.blog) + '/' + a.page_slug;
  if (/^https?:\/\//i.test(u)) return u;
  return SITE.base + (u.charAt(0) === '/' ? u : '/' + u);
}

function thumbCard(url) {
  if (!url) return '';
  if (url.indexOf('res.cloudinary.com') >= 0 && url.indexOf('/upload/') >= 0 && url.indexOf('w_400,') < 0) {
    return url.replace('/upload/', '/upload/w_400,c_limit,f_auto,q_auto/');
  }
  if (url.indexOf('wsrv.nl') >= 0) return url;
  // Altre origini (es. Webnode): stesso proxy di ridimensionamento del carosello campagne, con ritorno all'originale se fallisce
  return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=400&output=webp&q=80&default=' + encodeURIComponent(url);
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
  const data = d ? d.split('-').reverse().join('/') : '';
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
  return '<div class="mag-card">'
    + '<a href="' + esc(url) + '" class="mag-card-link" title="' + titolo + '">'
    + '<div class="' + classeImg + '">' + img + '</div>'
    + '<div class="mag-card-cap">' + (data ? '<b>' + data + '</b> - ' : '') + titolo + '</div>'
    + '</a>'
    + localitaCard(articolo)
    + '</div>';
}
export function renderArticolo(p) {
  const parti = estraiParti(p.pagina.html);
  const link = p.link;
  const titolo = (link.titolo || parti.titoloTesto || 'Senza titolo').trim();
  const tipo = p.tipo;
  const url = SITE.magazine + '/' + tipo + '/' + p.pagina.slug;
  const desc = tronca(testoPiano(link.content) || testoPiano(parti.corpo.replace(/<h1[\s\S]*?<\/h1>/i, '')), 155)
    || ('Un contenuto di ' + SITE.nomeBreve + '.');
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
  
  let corpoConPilloleENav = parti.corpo;

  // Se stiamo generando l'Hero Banner (perché haTitolo è false), 
  // puliamo il testo per evitare che il titolo e la prima immagine si duplichino.
  if (!parti.haTitolo) {
    // 1. Rimuove il primo tag di titolo (h1, h2 o h3) che trova nel documento
    corpoConPilloleENav = corpoConPilloleENav.replace(/<h[1-3][^>]*>[\s\S]*?<\/h[1-3]>/i, '');
    
    // 2. Rimuove la prima immagine che trova (quella che il CRUD mette all'inizio del testo)
    corpoConPilloleENav = corpoConPilloleENav.replace(/<img[^>]+>/i, '');
    
    // 3. Rimuove il paragrafo che ripete il titolo (es. "<p>È arrivato! Lascia il segno.</p>")
    if (titolo) {
      // Sfugge ai caratteri speciali per la regex
      const escTitolo = titolo.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regexP = new RegExp('<p[^>]*>[\\s\\S]*?' + escTitolo + '[\\s\\S]*?<\\/p>', 'i');
      corpoConPilloleENav = corpoConPilloleENav.replace(regexP, '');
    }
    
    // 4. Rimuove eventuali paragrafi vuoti (<p><br></p>) rimasti all'inizio
    corpoConPilloleENav = corpoConPilloleENav.replace(/^(?:\s*<p[^>]*>\s*(?:<br\s*\/?>)?\s*<\/p>)+/i, '');
  }

  // Se non c'è un hero separato (il contenuto ha già <div id="titolo">),
  // inietta sulla prima <img> del contenuto l'URL canonico del campo `image`,
  // così il click apre il lightbox con l'immagine originale e non con la thumbnail.
  if (parti.haTitolo && link.image) {
    const fullEsc = esc(assoluto(link.image));
    let fatto = false;
    corpoConPilloleENav = corpoConPilloleENav.replace(/<img\b([^>]*)>/i, function (m, attrs) {
      if (fatto) { return m; }
      fatto = true;
      if (/\bdata-full=/.test(attrs)) { return m; }
      return '<img data-full="' + fullEsc + '"' + attrs + '>';
    });
  }
  
  // Uniamo pillole e barra in un unico blocco HTML
  let topHtml = '';
  if (pillsHtml || navHtml) {
      topHtml = '<div class="mag-top-bar">' + pillsHtml + navHtml + '</div>';
  }

  if (topHtml) {
      // Cerchiamo il blocco della data (il div che contiene un h2)
      const regexData = /(<div[^>]*data-id="[^"]+"[^>]*>\s*<div[^>]*>\s*<h2[^>]*>[\s\S]*?<\/h2>\s*<\/div>\s*<\/div>)/i;
      // Fallback: se non c'è la data, cerchiamo il titolo (h1)
      const regexTitolo = /(<h1[^>]*>[\s\S]*?<\/h1>)/i;

      if (regexData.test(corpoConPilloleENav)) {
          // Inserisce pillole + barra subito dopo la data
          corpoConPilloleENav = corpoConPilloleENav.replace(regexData, `$1\n${topHtml}`);
      } else if (regexTitolo.test(corpoConPilloleENav)) {
          // Fallback: se non trova la data, mette tutto dopo il titolo
          corpoConPilloleENav = corpoConPilloleENav.replace(regexTitolo, `$1\n${topHtml}`);
      } else {
          // Ultimo fallback: mette tutto all'inizio
          corpoConPilloleENav = topHtml + corpoConPilloleENav;
      }
  }
  
  // Aggiungi i blocchi del footer alla fine
  const corpoFinale = corpoConPilloleENav + blocksHtml;

  return documento({
    title: titoloTag, description: desc, canonical: url, image: img, published: data, ogType: 'article',
    stili: parti.stili, corpo: corpoFinale, centra: parti.haTitolo, ld: jsonLd(ld),
    hero: parti.haTitolo ? null : { titolo: titolo, sottotitolo: ETICHETTE[tipo] || '', image: assoluto(link.image) },
    feedBlog: p.feedBlog,           // <-- AGGIUNTO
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
