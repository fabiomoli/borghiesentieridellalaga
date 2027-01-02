
import { Liquid } from '../../vendor/liquid.browser.mjs';

import { SITE } from '../config.js';
import { faviconTag, ICONS_LOCALITA, tipoDa, èEventoCard } from '../comuni.js';
import { creaCardFeedLiquid } from './card-feed-liquid.js';

const FIX_STILE = '.navbar label.overlay{position:fixed;inset:0;display:none;z-index:998;background:rgba(0,0,0,0.3);}'
  + '#menu-toggle:checked + .menu + label.overlay{display:block;}'
  + '#sidebar,.sidebar{z-index:10001 !important;}#overlay{z-index:90 !important;}'
  + '.sidebar__nav a{text-decoration:none;}'
  + '.sidebar__nav button a{flex:1;}'
  + '.page [data-id] [style*="width:"]{max-width:100% !important;box-sizing:border-box !important;}'
  + '.page [data-id] img{max-width:100%;height:auto;}'
  + '.page [style*="Josefin Sans Flex"]{font-family:"Josefin Sans",sans-serif !important;}';

const engine = new Liquid();

let sorgenteMemorizzata = null;
let templateCompilato = null;

// Compila il template soltanto quando cambia la sorgente.
function compilaDocumento(sorgente) {
  if (sorgente !== sorgenteMemorizzata) {
    templateCompilato = engine.parse(sorgente);
    sorgenteMemorizzata = sorgente;
  }

  return templateCompilato;
}
function estraiNomeHtml(html) {
  if (!html || String(html).trim() === '') return null;
  const m = String(html).match(/<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i);
  if (!m) return null;
  const t = m[1].replace(/<[^>]+>/g, '').trim();
  return t || null;
}
// Genera il documento completo con LiquidJS.
export function documento(o) {

  const haFeed = Boolean(
    (o.feedBlog && o.feedBlog.length > 0) ||
    (o.feedFestival && o.feedFestival.length > 0)
  );
  
  // Generatore delle card, soltanto se ci sono feed.
  let feedSinistra = '';
  let feedDestra = '';

  if (haFeed) {
    if (!o.templateCard) {
      throw new Error('documento-feed: templateCard non ricevuto');
    }

    const generatoreCard = creaCardFeedLiquid(o.templateCard);

    feedSinistra = (o.feedBlog || [])
    .map(articolo => generatoreCard(articolo))
    .join('');

    feedDestra = (o.feedFestival || [])
      .map(articolo => generatoreCard(articolo))
      .join('');
  }
  // Hero.
  let heroHtml = '';

  if (o.hero) {
    const immagine = o.hero.image
      ? ` data-full="${escapeAttr(o.hero.image)}"`
      : '';

    const background = o.hero.image
      ? `,url(&quot;${escapeAttr(o.hero.image)}&quot;)`
      : '';

    heroHtml = `<header class="hero" id="hero" role="banner"${immagine} style="background-position:center 28%;background-image:linear-gradient(to bottom,rgba(0,0,0,0.22) 0%,rgba(0,0,0,0.58) 100%)${background};"><h1 class="hero__title">${escapeHtml(o.hero.titolo || '')}</h1>${o.hero.sottotitolo ? `<p class="hero__subtitle">${escapeHtml(o.hero.sottotitolo)}</p>` : ''}</header>`;
  }

  // Menu header.
  const vociMenu = (o.menuHeader && o.menuHeader.length)
    ? o.menuHeader.map(v => {
        const href = escapeAttr(v.href || 'javascript:void(0)');
        const target = v.target
          ? ` target="${escapeAttr(v.target)}" rel="noopener"`
          : '';
        const onclick = v.onclick
          ? ` onclick="${escapeAttr(v.onclick)}"`
          : '';

        return `<a href="${href}"${target}${onclick}>${escapeHtml(v.label || '')}</a>`;
      }).join('\n')
    : `<a href="${escapeAttr(SITE.base + '/')}">Home page</a>
  <a href="${escapeAttr(SITE.base + '/blog/')}">Blog</a>
  <a href="${escapeAttr(SITE.base + '/ufficio-stampa/')}">Ufficio Stampa</a>
  <a href="${escapeAttr(SITE.base + '/eventi-2026/')}">Festival</a>`;

  const menuHeaderHtml = `<nav class="mag-header-nav" id="mag-header-nav">${vociMenu}</nav>`;

  const corpoFinale = arricchisciCorpo(o.corpo, o.articolo);

  // Dati per il template principale.
  const dati = {
    title: o.title || '',
    description: o.description || '',
    noindex: Boolean(o.noindex),
    canonical: o.canonical || '',
    ogType: o.ogType || 'article',
    image: o.image || '',
    published: o.published || '',

    nomeBreve: SITE.nomeBreve,
    nomeSito: SITE.nome,

    homeUrl: SITE.base + '/',
    contattiUrl: SITE.base + '/contatti/',
    logo: SITE.logo,

    faviconHtml: faviconTag(),
    fixStile: FIX_STILE,

    stiliHtml: o.stili
      ? `<style>${String(o.stili).replace(/<\/style/gi, '<\\/style')}</style>`
      : '',

    ldHtml: o.ld || '',

    feedDiagHtml: o.feedDiag
      ? `<!-- ${String(o.feedDiag).replace(/--/g, '—')} -->`
      : '',

    panoClass: 'mag-header' + (SITE.headerPanorama ? ' has-panorama' : ''),
    panoStyleAttr: SITE.headerPanorama
      ? ` style="--mag-header-panorama:url('${escapeAttr(SITE.headerPanorama)}')"`
      : '',

    titoloHeader: o.titoloHeader || 'Magazine',
    tornaA: o.tornaA || null,
    menuHeaderHtml,

    haFeed,
    feedSinistra,
    feedDestra,
    feedSinistraCategorie: o.feedSinistraCategorie || [],
    feedDestraCategorie:   o.feedDestraCategorie   || [],    
    feedSinistraTitle: o.feedSinistraTitle || 'Dal Blog',
    feedDestraTitle: o.feedDestraTitle || 'Dal Festival',    

    classePagina: o.classePagina
      ? ' ' + escapeAttr(o.classePagina)
      : '',

    heroHtml,
    corpo: corpoFinale || ''
  };

  // Template principale obbligatorio.
  if (!o.templateDocumento) {
    throw new Error('documento-feed: templateDocumento non ricevuto');
  }

  const template = compilaDocumento(o.templateDocumento);

  return engine.renderSync(template, dati);
}


// Escape per valori HTML.
function escapeHtml(valore) {
  return String(valore ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(valore) {
  return escapeHtml(valore);
}


// Una pillola di località.
function pillola(l) {
  const icona = ICONS_LOCALITA[l.tipo] || ICONS_LOCALITA.manuale;
  const nome = l.nome + (l.sigla ? ` (${l.sigla})` : '');

  if (l.url) {
    return `<a href="${escapeAttr(l.url)}" class="bsl-loc-pill tipo-${escapeAttr(l.tipo)}">${icona} <span>${escapeHtml(nome)}</span></a>`;
  }

  if (l.tipo !== 'manuale') {
    return `<a href="javascript:void(0)" class="bsl-loc-pill tipo-${escapeAttr(l.tipo)}" onclick="window.apriModaleLocalitaSoloTesti('${escapeAttr(l.tipo)}', '${escapeAttr(l.id)}')">${icona} <span>${escapeHtml(nome)}</span></a>`;
  }

  return `<span class="bsl-loc-pill tipo-manuale">${icona} <span>${escapeHtml(nome)}</span></span>`;
}

export function generaFooterHtml(link) {
  if (!link) return { pillsHtml: '', navHtml: '', blocksHtml: '' };
  const localita = [];
  const arr = Array.isArray(link.links_localita) ? link.links_localita : [];
  arr.sort((a, b) => (a.ordine || 0) - (b.ordine || 0)).forEach(ll => {
    if (ll.frazioni) {
      localita.push({
        tipo: 'frazione',
        id: ll.frazioni.id,
        nome: ll.frazioni.nome,
        sigla: ll.frazioni.comuni?.province?.sigla || '',
        url: ll.frazioni.detail_url
      });
    } else if (ll.comuni) {
      localita.push({
        tipo: 'comune',
        id: ll.comuni.id,
        nome: ll.comuni.nome,
        sigla: ll.comuni.province?.sigla || '',
        url: ll.comuni.detail_url
      });
    } else if (ll.province) {
      localita.push({
        tipo: 'provincia',
        id: ll.province.id,
        nome: ll.province.nome,
        sigla: ll.province.sigla || '',
        url: ll.province.detail_url
      });
    }
  });

  if (link.localita_manuale && link.localita_manuale.trim() !== '') {
    localita.push({
      tipo: 'manuale',
      id: 'manuale',
      nome: link.localita_manuale.trim(),
      sigla: '',
      url: null
    });
  }

  const pillsHtml = localita.length
    ? `<div class="bsl-loc-wrap">${localita.map(pillola).join('')}</div>`
    : '';

  const labelGeneric = estraiNomeHtml(link.generic_html) || 'Approfondimenti';

  const blocchi = [
    { id: 'approfondimento', html: link.generic_html, titolo: '', button : labelGeneric },
    { id: 'testimonianze', html: link.testimonianze_html, titolo: 'Testimonianze', button : 'Testimonianze' },
    { id: 'rassegna', html: link.rassegna_stampa_html, titolo: '', button : 'Rassegna Stampa' },
    { id: 'galleria', html: link.galleria_evento_html, titolo: '', button : `Com'è andata` }
  ];

  const presenti = blocchi.filter(
    b => b.html && String(b.html).trim() !== ''
  );

  const blocksHtml = presenti
    .map(b =>
      `<div class="bsl-footer-section" id="bsl-sez-${b.id}"><h2>${escapeHtml(b.titolo)}</h2>${b.html}</div>`
    )
    .join('');

  const navHtml = presenti.length
    ? `<nav class="bsl-nav" aria-label="Sezioni della pagina"><span class="bsl-nav-logo">In questa pagina</span><button type="button" class="bsl-nav-btn" aria-label="Apri il menu delle sezioni" aria-expanded="false">&#9776;</button><div class="bsl-nav-menu">${presenti.map(b => `<a href="#bsl-sez-${b.id}">${escapeHtml(b.button)}</a>`).join('')}</div></nav>`
    : '';

  return { pillsHtml, navHtml, blocksHtml };
}
export function arricchisciCorpo(corpo, articolo) {
  if (!articolo) return corpo || '';
  const { pillsHtml, navHtml, blocksHtml } = generaFooterHtml(articolo);
  let corpoFinale = corpo || '';

  // Lightbox: prima immagine del contenuto
  corpoFinale = corpoFinale.replace(
    /<img\b(?![^>]*\bdata-full=)([^>]*?)\bsrc="([^"]+)"/i,
    (m, pre, src) => '<img data-full="' + src + '"' + pre + 'src="' + src + '"'
  );

  // Pills + nav (stessa logica di documento())
  let topHtml = '';
  if (pillsHtml || navHtml) {
    topHtml = '<div class="mag-top-bar">' + pillsHtml + navHtml + '</div>';
  }
  if (topHtml) {
    const regexEl3ToEl5 = /(<div[^>]*data-id="el-3"[^>]*>[\s\S]*?)(?=<div[^>]*data-id="el-5")/i;
    const regexEl5 = /(<div[^>]*data-id="el-5"[^>]*>)/i;
    if (regexEl3ToEl5.test(corpoFinale)) {
      corpoFinale = corpoFinale.replace(regexEl3ToEl5, `$1\n${topHtml}\n`);
    } else if (regexEl5.test(corpoFinale)) {
      corpoFinale = corpoFinale.replace(regexEl5, `${topHtml}\n$1`);
    } else if (/<\/h1>/i.test(corpoFinale)) {
      corpoFinale = corpoFinale.replace(/<\/h1>/i, `</h1>\n${topHtml}\n`);
    } else {
      corpoFinale = topHtml + corpoFinale;
    }
  }
  // Immagini correlate (comunicato → eventi che lo referenziano via id_comunicato)
  // Replica iniettaComunicatiCorrelati del footer unificato Webnode
  if (Array.isArray(articolo._correlatiImmagini) && articolo._correlatiImmagini.length) {
    const imgs = articolo._correlatiImmagini.slice(0, 4);
    const n = imgs.length;
    let blocco = '';
    if (n === 1) {
      blocco = `<div style="margin:20px 0;">
        <img src="${escapeAttr(imgs[0].image)}" alt="${escapeAttr(imgs[0].titolo || '')}" style="width:100%;height:auto;display:block;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,.12);">
      </div>`;
    } else if (n === 2) {
      blocco = `<div style="margin:20px 0;">
        ${imgs.map(i => `<div style="margin-bottom:16px;"><img src="${escapeAttr(i.image)}" alt="${escapeAttr(i.titolo || '')}" style="width:100%;height:auto;display:block;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,.12);"></div>`).join('')}
      </div>`;
    } else {
      const cls = 'bsl-n' + Math.min(n, 4);
      blocco = `<div class="bsl-com-correlati ${cls}">
        ${imgs.map(i => `<figure class="bsl-com-correlati-item"><img src="${escapeAttr(i.image)}" alt="${escapeAttr(i.titolo || '')}"></figure>`).join('')}
      </div>`;
    }

    // Inietta dopo le pills (topHtml), prima di el-5 (contenuto)
    const regexEl5 = /(<div[^>]*data-id="el-5"[^>]*>)/i;
    if (regexEl5.test(corpoFinale)) {
      corpoFinale = corpoFinale.replace(regexEl5, `${blocco}\n$1`);
    } else if (/<\/h1>/i.test(corpoFinale)) {
      corpoFinale = corpoFinale.replace(/<\/h1>/i, `</h1>\n${blocco}`);
    } else {
      corpoFinale = blocco + corpoFinale;
    }
  }
  // Blocchi in fondo (testimonianze, rassegna, galleria, generic)
  corpoFinale = corpoFinale + blocksHtml;
  // Countdown data evento lato client: attrs sul blocco [data-id="el-3"]
  if (articolo
      && tipoDa(articolo.blog) === 'eventi'
      && articolo.evento !== false
      && !(articolo.text_time && String(articolo.text_time).trim() !== '')
      && articolo.dataevento) {
    const attrs = ' data-bsl-evento="1"'
      + ' data-bsl-dataevento="' + escapeAttr(String(articolo.dataevento)) + '"';
    corpoFinale = corpoFinale.replace(
      /(<div[^>]*\bdata-id\s*=\s*"el-3"[^>]*)(>)/i,
      '$1' + attrs + '$2'
    );
  }
  if (articolo
    && èEventoCard(articolo)
    && !(articolo.text_time && String(articolo.text_time).trim() !== '')
    && articolo.dataevento) {
  const attrs = ' data-bsl-evento="1"'
    + ' data-bsl-dataevento="' + escapeAttr(String(articolo.dataevento)) + '"';
  corpoFinale = corpoFinale.replace(
    /(<div[^>]*\bdata-id\s*=\s*"el-3"[^>]*)(>)/i,
    '$1' + attrs + '$2'
  );
  }
  return corpoFinale;
}
