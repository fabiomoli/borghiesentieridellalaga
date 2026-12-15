import { SITE } from '../config.js';
import { html, raw } from '../html.js';
import { esc, testoPiano, dataIso, tipoDa, thumbCard, urlContenuto, localitaCard, faviconTag } from '../comuni.js';
import { cardFeed } from './card-feed.js';

const FIX_STILE = '.navbar label.overlay{position:fixed;inset:0;display:none;z-index:998;background:rgba(0,0,0,0.3);}'
  + '#menu-toggle:checked + .menu + label.overlay{display:block;}'
  + '#sidebar,.sidebar{z-index:10001 !important;}#overlay{z-index:90 !important;}'
  + '.sidebar__nav a{text-decoration:none;}'
  + '.sidebar__nav button a{flex:1;}'
  + '.page [data-id] [style*="width:"]{max-width:100% !important;box-sizing:border-box !important;}'
  + '.page [data-id] img{max-width:100%;height:auto;}'
  + '.page [style*="Josefin Sans Flex"]{font-family:"Josefin Sans",sans-serif !important;}';

function htmlCardCompatta(articolo) {
  return cardFeed(articolo).toString();
}

export function documento(o) {
  // ─── head: meta ───
  const noindex = o.noindex
    ? html`<meta name="robots" content="noindex,nofollow">`
    : html`<meta name="robots" content="index,follow,max-image-preview:large">`;

  const canon = o.canonical
    ? html`<link rel="canonical" href="${o.canonical}">`
    : html``;

  const og = o.canonical
    ? html`<meta property="og:locale" content="it_IT">
<meta property="og:site_name" content="${SITE.nomeBreve}">
<meta property="og:type" content="${o.ogType || 'article'}">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.description}">
<meta property="og:url" content="${o.canonical}">
<meta property="og:image" content="${o.image}">
${o.published ? html`<meta property="article:published_time" content="${o.published}">` : html``}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${o.title}">
<meta name="twitter:description" content="${o.description}">
<meta name="twitter:image" content="${o.image}">`
    : html``;

  // ─── header: classe e stile panorama ───
  const panoClass = 'mag-header' + (SITE.headerPanorama ? ' has-panorama' : '');
  const panoStyleAttr = SITE.headerPanorama
    ? html` style="--mag-header-panorama:url('${SITE.headerPanorama}')"`
    : html``;

  // ─── hero (se presente) ───
  const hero = o.hero
    ? html`<header class="hero" id="hero" role="banner"${o.hero.image ? html` data-full="${o.hero.image}"` : html``} style="background-position:center 28%;background-image:linear-gradient(to bottom,rgba(0,0,0,0.22) 0%,rgba(0,0,0,0.58) 100%)${o.hero.image ? html`,url(&quot;${o.hero.image}&quot;)` : html``};"><h1 class="hero__title">${o.hero.titolo}</h1>${o.hero.sottotitolo ? html`<p class="hero__subtitle">${o.hero.sottotitolo}</p>` : html``}</header>`
    : html``;

  // ─── feed: card già generate come HTML ───
  const feedSinistra = (o.feedBlog || []).map(htmlCardCompatta).join('');
  const feedDestra = (o.feedFestival || []).map(htmlCardCompatta).join('');

  // ─── menu header (con hamburger mobile) ───
  const menuVoci = (o.menuHeader && o.menuHeader.length)
    ? o.menuHeader.map(v =>
        html`<a href="${v.href || 'javascript:void(0)'}"${v.target ? html` target="${v.target}" rel="noopener"` : html``}${v.onclick ? html` onclick="${v.onclick}"` : html``}>${v.label}</a>`
      ).join('\n')
    : html`<a href="${SITE.base + '/'}">Home page</a>
<a href="${SITE.base + '/blog/'}">Blog</a>
<a href="${SITE.base + '/ufficio-stampa/'}">Ufficio Stampa</a>
<a href="${SITE.base + '/eventi-2026/'}">Festival</a>`.toString();

  // Bottone hamburger + nav: appare come hamburger su mobile, come menu orizzontale su desktop
  const menuHeaderHtml = html`<nav class="mag-header-nav" id="mag-header-nav">
															${raw(menuVoci)}
															</nav>`.toString();

  // ─── sidebar feed (presenza o assenza) ───
  const haFeed = (o.feedBlog && o.feedBlog.length > 0) || (o.feedFestival && o.feedFestival.length > 0);

  return html`<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${o.title}</title>
<meta name="description" content="${o.description}">
${raw(noindex.toString())}
${raw(canon.toString())}
${raw(og.toString())}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;600&family=Life+Savers:wght@400;700&family=Source+Sans+3:wght@300;400;600;700&family=Poppins:wght@400;600&display=swap" rel="stylesheet">
${raw(faviconTag())}
<link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/generatoreBlog.css">
<link rel="stylesheet" href="/css/magazine.css">
<style>${raw(FIX_STILE)}</style>
${o.stili ? html`<style>${raw(o.stili.replace(/<\/style/gi, '<\\/style'))}</style>` : html``}
${raw(o.ld || '')}
</head>
<body>
${o.feedDiag ? html`<!-- ${o.feedDiag} -->` : html``}
<header class="${panoClass}"${raw(panoStyleAttr.toString())}>
  <a href="${SITE.base + '/'}" class="mag-header-logo" style="text-decoration: none;">
    <img src="${SITE.logo}" alt="Logo">
    <div class="mag-header-title">
      <span class="mag-header-brand">Borghi e Sentieri della Laga</span>
      <span class="mag-header-magazine">${o.titoloHeader || 'Magazine'}</span>
    </div>
  </a>
  <button type="button" class="mag-hamburger" id="mag-hamburger" aria-label="Apri il menu" aria-expanded="false" aria-controls="mag-header-nav"><span></span><span></span><span></span></button>
${raw(menuHeaderHtml)}
</header>
<script>
(function () {
  var b = document.getElementById('mag-hamburger'), n = document.getElementById('mag-header-nav');
  if (!b || !n) { return; }
  function imposta(aperto) {
    n.classList.toggle('open', aperto);
    b.setAttribute('aria-expanded', String(aperto));
    b.setAttribute('aria-label', aperto ? 'Chiudi il menu' : 'Apri il menu');
  }
  b.addEventListener('click', function () { imposta(!n.classList.contains('open')); });
  n.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) { imposta(false); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { imposta(false); } });
  document.addEventListener('click', function (e) { if (!e.target.closest('#mag-header-nav') && !e.target.closest('#mag-hamburger')) { imposta(false); } });
})();
</script>
<div class="mag-layout">
${haFeed
  ? html`  <aside class="mag-sidebar-left">
    <div class="mag-feed-col">
      <div class="mag-feed-header">
        <h3 class="mag-sidebar-title">Dal Blog</h3>
        <div class="mag-feed-arrows">
          <button type="button" class="mag-feed-arrow" data-feed="blog" data-dir="up" disabled>&#9650;</button>
          <button type="button" class="mag-feed-arrow" data-feed="blog" data-dir="down">&#9660;</button>
        </div>
      </div>
      <div class="mag-feed" id="feed-blog">${raw(feedSinistra)}</div>
    </div>
    <div class="mag-feed-col">
      <div class="mag-feed-header">
        <h3 class="mag-sidebar-title">Dal Festival</h3>
        <div class="mag-feed-arrows">
          <button type="button" class="mag-feed-arrow" data-feed="festival" data-dir="up" disabled>&#9650;</button>
          <button type="button" class="mag-feed-arrow" data-feed="festival" data-dir="down">&#9660;</button>
        </div>
      </div>
      <div class="mag-feed" id="feed-festival">${raw(feedDestra)}</div>
    </div>
  </aside>`
  : html`  <aside class="mag-sidebar-left" style="display:none;"></aside>`}
  <main class="mag-main-content${o.classePagina ? ' ' + o.classePagina : ''}">
    <div class="mag-article-wrapper${o.classePagina ? ' ' + o.classePagina : ''}">
${raw(hero.toString())}
${raw(o.corpo)}
    </div>
  </main>
</div>
<div id="fb-share-bar" style="display:block; text-align:center; margin-top:40px; padding:20px; border-top:1px solid #eee;">
  <a href="javascript:void(0)" onclick="window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(window.location.href), 'facebook-share-dialog', 'width=626,height=436'); return false;" style="display:inline-block; line-height:0;">
    <img src="https://res.cloudinary.com/diqe1lbox/image/upload/v1782995860/rassegna-stampa/msafjdky2zfpdgldyxq7.jpg" alt="Condividi su Facebook" style="width:140px; height:auto;">
  </a>
</div>
<footer class="site-footer" style="margin-top:40px;">
  <p><strong>${SITE.nome}</strong><br>Organizzazione di volontariato per la rivalutazione sociale e culturale delle montagne della Laga<br>
  <a href="${SITE.base + '/contatti/'}">Contatti</a> &nbsp;&middot;&nbsp; <a href="${SITE.base + '/'}">Sito principale</a></p>
</footer>
<script src="/scripts/magazine.js" type="module" defer></script>
</body>
</html>`.toString();
}
/*
export function generaFooterHtml(link) {
  // 1. Genera Pillole Località
  let pillsHtml = html``;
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
    pillsHtml = html`<div class="bsl-loc-wrap">`;
    localita.forEach(l => {
      const iconSvg = ICONS[l.tipo] || ICONS.manuale;
      const nomeCompleto = l.nome + (l.sigla ? ` (${l.sigla})` : '');
      
      // Se c'è un URL specifico (detail_url), usiamo quello come link.
      // Altrimenti, apriamo la modale "snella" (solo testi) per il magazine.
      if (l.url) {
        pillsHtml = html`${pillsHtml}<a href="${l.url}" class="bsl-loc-pill tipo-${l.tipo}">${iconSvg} <span>${nomeCompleto}</span></a>`;
      } else if (l.tipo !== 'manuale') {
        pillsHtml = html`${pillsHtml}<a href="javascript:void(0)" class="bsl-loc-pill tipo-${l.tipo}" onclick="window.apriModaleLocalitaSoloTesti('${l.tipo}', '${l.id}')">${iconSvg} <span>${nomeCompleto}</span></a>`;
      } else {
        pillsHtml = html`${pillsHtml}<span class="bsl-loc-pill tipo-manuale">${iconSvg} <span>${nomeCompleto}</span></span>`;
      }
    });
    pillsHtml = html`${pillsHtml}</div>`;
  }

  // 2. Genera Blocchi Footer e Barra di Navigazione
  let blocksHtml = html``;
  const blocchi = [
    { id: 'approfondimento', html: link.generic_html, titolo: 'Approfondimento' },
    { id: 'testimonianze', html: link.testimonianze_html, titolo: 'Testimonianze' },
    { id: 'rassegna', html: link.rassegna_stampa_html, titolo: 'Rassegna stampa' },
    { id: 'galleria', html: link.galleria_evento_html, titolo: "Com'è andata" }
  ];

  const presenti = blocchi.filter(b => b.html && String(b.html).trim() !== '');
  
  // Costruiamo i blocchi che andranno in fondo
  presenti.forEach(b => {
    blocksHtml = html`${blocksHtml}<div class="bsl-footer-section" id="bsl-sez-${b.id}"><h2>${b.titolo}</h2>${raw(b.html)}</div>`;
  });

  // Costruiamo la barra di navigazione
  let navHtml = html``;
  if (presenti.length >= 1) {
    navHtml = html`<nav class="bsl-nav" aria-label="Sezioni della pagina">
      						 <span class="bsl-nav-logo">In questa pagina</span>
      						 <button type="button" class="bsl-nav-btn" aria-label="Apri il menu delle sezioni" aria-expanded="false">&#9776;</button>
      						 <div class="bsl-nav-menu">
      						 ${ presenti.map(b => html`<a href="#bsl-sez-${b.id}">${b.titolo}</a>`) }
      						 </div></nav>`;
  }

  return { pillsHtml, navHtml, blocksHtml };
}
*/