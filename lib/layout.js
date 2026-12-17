import { SITE, MENU } from '../public/scripts/shared/config.js';
import { documento, generaFooterHtml } from '../public/scripts/shared/componenti/documento-feed.js';
import { modaleLocalitaFeed } from '../public/scripts/shared/componenti/modaleLocalitaFeed.js';
import { esc, testoPiano, dataIso } from '../public/scripts/shared/comuni.js';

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
if (true) throw new Error('TEST: raggiunto renderOsservatorio prima di documento');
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
