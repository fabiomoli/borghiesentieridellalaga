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
				pillsHtml += `<a href="javascript:void(0)" class="bsl-loc-pill tipo-${l.tipo}" onclick="window.apriModaleLocalita('${l.tipo}', '${l.id}', false)">${iconSvg} <span>${nomeCompleto}</span></a>`;
      } else {
        // Nota: per il magazine, le pillole non devono aprire la modale dell'osservatorio, 
        // ma fare un link alle future pagine di dettaglio località (se esistono).
        // Per ora le rendiamo non cliccabili se non c'è l'URL.
        pillsHtml += `<span class="bsl-loc-pill tipo-${l.tipo}">${iconSvg} <span>${nomeCompleto}</span></span>`;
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
      extraPills += `<span onclick="event.stopPropagation(); window.apriExtra('${articolo.id}', '${p.id}')" style="cursor:pointer; font-size:9px; font-weight:700; text-transform:uppercase; padding:2px 6px; border-radius:10px; background:#e8f4f0; color:#2d6b54; letter-spacing:0.5px; transition:background 0.2s;" onmouseover="this.style.background='#cce6d8'" onmouseout="this.style.background='#e8f4f0'">${p.label}</span>`;
    });
    extraPills += '</div>';
  }
  // Registra i contenuti extra in un oggetto globale per permetterne l'apertura
  if (!window._bslExtra) window._bslExtra = {};
  window._bslExtra[articolo.id] = {
    testimonianze: articolo.testimonianze_html,
    rassegna: articolo.rassegna_stampa_html,
    galleria: articolo.galleria_evento_html,
    generico: articolo.generic_html,
    titolo: articolo.titolo
  };  
  return '<div class="mag-card">'
    + '<a href="' + esc(url) + '" class="mag-card-link" title="' + titolo + '">'
    + '<div class="' + classeImg + '">' + img + '</div>'
    + '<div class="mag-card-cap">' + (data ? '<b>' + data + '</b> - ' : '') + titolo + '</div>'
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
            <div class="oss-loc-card" onclick="window.apriModaleLocalita('${l.tipo}', '${l.id}', true)" style="cursor: pointer; border: 1px solid #e0e0e0; border-radius: 8px; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.03); overflow: hidden; display: flex; flex-direction: column;">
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
  const loc = p.localita;
  const imgFallback = SITE.immagineDefault || 'https://res.cloudinary.com/diqe1lbox/image/upload/v1784743885/paese-montagna-placeholder_re7c5k.svg';
  
  // Hero
  const heroImg = loc.foto ? `https://wsrv.nl/?url=${encodeURIComponent(loc.foto)}&w=800&output=webp&q=80&default=${encodeURIComponent(loc.foto)}` : imgFallback;

  // Metadati
  let metaHtml = '<div style="display: flex; flex-wrap: wrap; gap: 10px 22px; padding: 14px; background: rgb(248, 248, 252); border-radius: 10px;">';
  if (loc.sigla) metaHtml += `<div><div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#aaa;margin-bottom:2px;">Sigla</div><div style="font-size:13px;color:#333;">${esc(loc.sigla)}</div></div>`;
  if (loc.provincia) metaHtml += `<div><div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#aaa;margin-bottom:2px;">Provincia</div><div style="font-size:13px;color:#333;">${esc(loc.provincia)}</div></div>`;
  if (loc.comune) metaHtml += `<div><div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#aaa;margin-bottom:2px;">Comune</div><div style="font-size:13px;color:#333;">${esc(loc.comune)}</div></div>`;
  metaHtml += '</div>';

  // Testo
  let testoHtml = '';
  if (loc.testo) {
    testoHtml = `<div class="fl-quill-text" style="font-size:15px;line-height:1.7;color:#222;white-space:pre-wrap;">${loc.testo}</div>`;
  }

  // Lista Opere
  let opereHtml = '<div id="segn-opere-list">';
  if (p.opere && p.opere.length > 0) {
    p.opere.forEach(op => {
      const imgUrl = op.foto ? `https://wsrv.nl/?url=${encodeURIComponent(op.foto)}&w=260&output=webp&q=80` : imgFallback;
      
      const autoriStr = Array.isArray(op.autori) ? op.autori.join(', ') : (op.autori || '');
      const argomentiStr = Array.isArray(op.argomenti) ? op.argomenti.join(', ') : (op.argomenti || '');
      const sinossiStr = op.sinossi || '';
      
      opereHtml += `
        <div class="fl-segn-card" style="border: 1px solid rgb(232, 224, 204); border-radius: 8px; padding: 10px 14px; margin-bottom: 8px; background: rgb(255, 251, 230); cursor: pointer; display: flex; gap: 12px;">
          <div style="width: 80px; height: 80px; flex-shrink: 0; border-radius: 6px; overflow: hidden; background: #f0f0f0;">
            <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;" alt="">
          </div>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 14px; font-weight: 600; color: rgb(90, 69, 0); margin-bottom: 4px;">${esc(op.titolo || '')}</div>
            ${(autoriStr || op.anno) ? `<div style="font-size: 12px; color: rgb(136, 136, 136); margin-bottom: 4px;">${esc(autoriStr)} ${op.anno ? `(${esc(op.anno)})` : ''}</div>` : ''}
            ${argomentiStr ? `<div style="font-size: 11px; color: rgb(141, 119, 0); margin-bottom: 4px;">${esc(argomentiStr)}</div>` : ''}
            ${sinossiStr ? `<div style="font-size: 12px; color: rgb(85, 85, 85); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${esc(sinossiStr)}</div>` : ''}
          </div>
        </div>`;
    });
  } else {
    opereHtml += '<div style="text-align:center;padding:20px;color:#888;">Nessuna opera trovata.</div>';
  }
  opereHtml += '</div>';


// Lista Biblioteche
	let biblioHtml = '<div id="segn-bib-list" style="display:none;">';

	if (p.biblioteche && p.biblioteche.length > 0) {
	  p.biblioteche.forEach(bib => {

	    const imgUrl = bib.foto
	      ? `https://wsrv.nl/?url=${encodeURIComponent(bib.foto)}&w=260&output=webp&q=80`
	      : imgFallback;

	    // Località territoriale
	    const localita = [
	      bib.frazione,
	      bib.comune,
	      bib.provincia
	    ].filter(Boolean).join(' · ');

	    // Coordinate e collegamento alla mappa
	    const coordinate = bib.biblio_latitudine != null &&
	                       bib.biblio_longitudine != null;

	    const mappaUrl = coordinate
	      ? `https://www.google.com/maps?q=${bib.biblio_latitudine},${bib.biblio_longitudine}`
	      : '';

	    biblioHtml += `
	      <div class="fl-segn-bib-card"
	        style="border:1px solid rgb(184,216,232);border-radius:8px;
	        padding:12px 14px;margin-bottom:12px;background:rgb(238,247,251);
	        display:flex;gap:14px;">

	        <div style="width:90px;height:90px;flex-shrink:0;
	          border-radius:6px;overflow:hidden;background:#f0f0f0;">
	          <img src="${imgUrl}"
	            style="width:100%;height:100%;object-fit:cover;"
	            alt="">
	        </div>

	        <div style="flex:1;min-width:0;">

	          <div style="font-size:15px;font-weight:700;color:rgb(0,88,120);margin-bottom:7px;">
	            ${esc(bib.biblio_nome || '')}
	          </div>

	          ${localita ? `
	            <div style="font-size:12px;color:#52717c;margin-bottom:5px;">
	              📍 ${esc(localita)}
	            </div>` : ''}

	          ${bib.biblio_indirizzo ? `
	            <div style="font-size:12px;color:#444;margin-bottom:4px;">
	              <strong>Indirizzo:</strong> ${esc(bib.biblio_indirizzo)}
	              ${bib.biblio_cap ? ' - ' + esc(bib.biblio_cap) : ''}
	            </div>` : ''}

	          ${bib.biblio_ente_gestore ? `
	            <div style="font-size:12px;color:#555;margin-bottom:4px;">
	              <strong>Ente gestore:</strong> ${esc(bib.biblio_ente_gestore)}
	            </div>` : ''}

	          ${bib.biblio_anno_fondazione ? `
	            <div style="font-size:12px;color:#555;margin-bottom:4px;">
	              <strong>Anno di fondazione:</strong> ${esc(bib.biblio_anno_fondazione)}
	            </div>` : ''}

	          ${bib.biblio_orario_apertura ? `
	            <div style="font-size:12px;color:#555;margin-bottom:4px;">
	              🕒 <strong>Orari:</strong> ${esc(bib.biblio_orario_apertura)}
	            </div>` : ''}

	          ${bib.biblio_giorni_chiusura ? `
	            <div style="font-size:12px;color:#555;margin-bottom:4px;">
	              <strong>Chiusura:</strong> ${esc(bib.biblio_giorni_chiusura)}
	            </div>` : ''}

	          ${bib.biblio_telefono ? `
	            <div style="font-size:12px;margin-bottom:4px;">
	              ☎️ <a href="tel:${esc(bib.biblio_telefono)}"
	                style="color:#287b91;">${esc(bib.biblio_telefono)}</a>
	            </div>` : ''}

	          ${bib.biblio_email ? `
	            <div style="font-size:12px;margin-bottom:4px;">
	              ✉️ <a href="mailto:${esc(bib.biblio_email)}"
	                style="color:#287b91;">${esc(bib.biblio_email)}</a>
	            </div>` : ''}

	          ${bib.biblio_sito_web ? `
	            <div style="font-size:12px;margin-bottom:4px;">
	              🌐 <a href="${esc(bib.biblio_sito_web)}"
	                target="_blank" rel="noopener noreferrer"
	                style="color:#287b91;">Sito web</a>
	            </div>` : ''}

	          <div style="display:flex;flex-wrap:wrap;gap:6px;margin:9px 0;">

	            ${bib.biblio_sala_studio === true ? `
	              <span style="font-size:11px;background:#dcefe5;color:#286447;padding:4px 8px;border-radius:12px;">
	                Sala studio
	              </span>` : ''}

	            ${bib.biblio_wifi === true ? `
	              <span style="font-size:11px;background:#dcefe5;color:#286447;padding:4px 8px;border-radius:12px;">
	                Wi-Fi
	              </span>` : ''}

	            ${bib.biblio_accesso_disabili === true ? `
	              <span style="font-size:11px;background:#dcefe5;color:#286447;padding:4px 8px;border-radius:12px;">
	                Accessibile
	              </span>` : ''}

	          </div>

	          ${bib.biblio_patrimonio_volumi != null ? `
	            <div style="font-size:12px;color:#666;margin-bottom:4px;">
	              📚 <strong>Patrimonio:</strong>
	              ${esc(bib.biblio_patrimonio_volumi)} volumi
	            </div>` : ''}

	          ${bib.biblio_patrimonio_note ? `
	            <div style="font-size:12px;color:#666;margin-bottom:4px;">
	              ${esc(bib.biblio_patrimonio_note)}
	            </div>` : ''}

	          ${bib.biblio_servizi_extra ? `
	            <div style="font-size:12px;color:#555;margin-top:6px;">
	              <strong>Servizi:</strong> ${esc(bib.biblio_servizi_extra)}
	            </div>` : ''}

	          ${bib.biblio_note ? `
	            <div style="font-size:12px;color:#555;margin-top:6px;">
	              <strong>Indicazioni:</strong> ${esc(bib.biblio_note)}
	            </div>` : ''}

	          ${bib.biblio_referente ? `
	            <div style="font-size:12px;color:#666;margin-top:8px;">
	              <strong>Referente:</strong> ${esc(bib.biblio_referente)}
	              ${bib.biblio_referente_tel ? ' · ' + esc(bib.biblio_referente_tel) : ''}
	              ${bib.biblio_referente_email ? ' · ' + esc(bib.biblio_referente_email) : ''}
	            </div>` : ''}

	          ${coordinate ? `
	            <div style="margin-top:9px;font-size:12px;">
	              <a href="${mappaUrl}" target="_blank" rel="noopener noreferrer"
	                style="color:#287b91;font-weight:600;text-decoration:none;">
	                📍 Apri posizione sulla mappa
	              </a>
	            </div>` : ''}

	        </div>
	      </div>`;
	  });

	} else {
	  biblioHtml += '<div style="text-align:center;padding:20px;color:#888;">Nessuna biblioteca trovata.</div>';
	}

	biblioHtml += '</div>';


  // Restituisce SOLO il contenuto interno della modale
  return `
    <div style="position: relative;">
      <div style="width: 100%; height: 260px; background: #f8f8fc; border-radius: 14px 14px 0 0; overflow: hidden; flex-shrink: 0;">
        <img src="${heroImg}" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy" alt="${esc(loc.nome)}">
      </div>
      <button onclick="document.getElementById('bslg-loc-bd').classList.remove('bslg-open')" style="position:absolute;top:12px;right:12px;background:rgba(0,0,0,0.45);border:none;color:#fff;border-radius:50%;width:32px;height:32px;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;">&times;</button>
    </div>
    <div style="padding: 24px; display: flex; flex-direction: column; gap: 16px;">
      <h2 style="margin: 0px; font-size: 22px; font-weight: 700; color: rgb(17, 17, 17); line-height: 1.25;">${esc(loc.nome)}</h2>
      ${metaHtml}
      ${testoHtml}
      ${(p.opere && p.opere.length > 0) || (p.biblioteche && p.biblioteche.length > 0) ? `
      <div>
        <div style="display:flex;gap:4px;margin-bottom:14px;border-bottom:2px solid #f0f0f0;">
          <button type="button" class="tab-btn active" data-target="segn-opere-list" style="padding:9px 18px;border:none;background:transparent;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#8d7700;cursor:pointer;border-bottom:2px solid #8d7700;margin-bottom:-2px;font-family:inherit;transition:color .15s,border-color .15s;">📚 Opere <span style="display:inline-block;margin-left:4px;padding:1px 7px;background:#8d7700;color:#fff;border-radius:10px;font-size:10px;">${p.opere ? p.opere.length : 0}</span></button>
          <button type="button" class="tab-btn" data-target="segn-bib-list" style="padding:9px 18px;border:none;background:transparent;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#aaa;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-2px;font-family:inherit;transition:color .15s,border-color .15s;">📖️ Biblioteche <span style="display:inline-block;margin-left:4px;padding:1px 7px;background:#aaa;color:#fff;border-radius:10px;font-size:10px;">${p.biblioteche ? p.biblioteche.length : 0}</span></button>
        </div>
        ${opereHtml}
        ${biblioHtml}
      </div>
      ` : ''}
    </div>
  `;
}