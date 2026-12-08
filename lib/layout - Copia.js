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

function jsonLd(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
}

function documento(o) {
  const noindex = o.noindex ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large">';
  const canon = o.canonical ? '<link rel="canonical" href="' + esc(o.canonical) + '">' : '';
  const og = o.canonical ? [
    '<meta property="og:locale" content="it_IT">',
    '<meta property="og:site_name" content="' + esc(SITE.nomeBreve) + '">',
    '<meta property="og:type" content="' + esc(o.ogType || 'article') + '">',
    '<meta property="og:title" content="' + esc(o.title) + '">',
    '<meta property="og:description" content="' + esc(o.description) + '">',
    '<meta property="og:url" content="' + esc(o.canonical) + '">',
    '<meta property="og:image" content="' + esc(o.image) + '">',
    o.published ? '<meta property="article:published_time" content="' + esc(o.published) + '">' : '',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(o.title) + '">',
    '<meta name="twitter:description" content="' + esc(o.description) + '">',
    '<meta name="twitter:image" content="' + esc(o.image) + '">'
  ].join('\n') : '';
  const hero = o.hero
    ? '<header class="hero" id="hero" role="banner" style="background-position:center 28%;background-image:linear-gradient(to bottom,rgba(0,0,0,0.22) 0%,rgba(0,0,0,0.58) 100%)'
      + (o.hero.image ? ',url(&quot;' + esc(o.hero.image) + '&quot;)' : '') + ';"><h1 class="hero__title">' + esc(o.hero.titolo) + '</h1>'
      + (o.hero.sottotitolo ? '<p class="hero__subtitle">' + esc(o.hero.sottotitolo) + '</p>' : '') + '</header>'
    : '';
  const mainStile = o.centra ? ' style="display:flex;justify-content:center;"' : '';
  const wrapStile = o.centra ? ' style="padding-top:0;"' : '';
  return '<!DOCTYPE html>\n<html lang="it">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
    + '<title>' + esc(o.title) + '</title>\n'
    + '<meta name="description" content="' + esc(o.description) + '">\n'
    + noindex + '\n' + canon + '\n' + og + '\n'
    + '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    + '<link href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;600&family=Life+Savers:wght@400;700&family=Source+Sans+3:wght@300;400;600;700&display=swap" rel="stylesheet">\n'
    + '<link rel="stylesheet" href="/css/style.css">\n<link rel="stylesheet" href="/css/generatoreBlog.css">\n'
    + '<style>' + FIX_STILE + '</style>\n'
    + (o.stili ? '<style>' + o.stili.replace(/<\/style/gi, '<\\/style') + '</style>\n' : '')
    + (o.ld || '') + '\n</head>\n<body>\n'
    + '<header class="mobile-navbar" id="mobile-navbar"><div class="mobile-navbar__brand">' + logoImg('mobile-navbar__logo')
    + '<span class="mobile-navbar__title">' + esc(SITE.nome) + '</span></div>'
    + '<button class="hamburger" id="hamburger" aria-label="Apri menu" aria-expanded="false"><span></span><span></span><span></span></button></header>\n'
    + '<div class="overlay" id="overlay"></div>\n'
    + '<aside class="sidebar" id="sidebar" role="navigation" aria-label="Menu principale">'
    + '<a class="sidebar__logo" href="' + esc(SITE.base + '/') + '"><span class="sidebar__logo-placeholder">' + logoImg('') + '</span></a>'
    + '<p class="sidebar__title">Borghi e Sentieri della<br>Laga ODV</p>'
    + '<div class="sidebar__viewport"><div class="sidebar__content">' + menuHtml() + '</div></div></aside>\n'
    + '<div class="main-wrapper"' + wrapStile + '>\n' + hero
    + '<main class="content-area" id="main-content"><div class="mainContainer" id="mainContainer"' + mainStile + '>\n' + o.corpo + '\n</div></main>\n'
    + '<footer class="site-footer"><p><strong>' + esc(SITE.nome) + '</strong><br>Organizzazione di volontariato per la rivalutazione sociale e culturale delle montagne della Laga<br>'
    + '<a href="' + esc(SITE.base + '/contatti/') + '">Contatti</a> &nbsp;&middot;&nbsp; <a href="' + esc(SITE.base + '/') + '">Sito principale</a></p></footer>\n'
    + '</div>\n<script>' + SCRIPT_MENU + '</script>\n</body>\n</html>';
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
  return documento({
    title: titoloTag, description: desc, canonical: url, image: img, published: data, ogType: 'article',
    stili: parti.stili, corpo: parti.corpo, centra: parti.haTitolo, ld: jsonLd(ld),
    hero: parti.haTitolo ? null : { titolo: titolo, sottotitolo: ETICHETTE[tipo] || '', image: assoluto(link.image) }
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
