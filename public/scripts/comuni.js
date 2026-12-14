import { SITE } from '../config.js';
// lib/util/comuni.js
// Funzioni di aiuto condivise tra layout.js e i componenti.
// Sono le stesse funzioni che oggi stanno dentro layout.js, ma isolate
// per poter essere importate anche da card-feed.js.

// 1. Escape HTML
export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// 2. Trasforma HTML in testo piano (per titoli, descrizioni, ecc.)
export function testoPiano(html) {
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

// 3. Converte una data in formato ISO (YYYY-MM-DD)
export function dataIso(d) {
  if (!d) return null;
  const s = String(d).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})$/);
  if (m) return m[3] + '-' + m[2] + '-' + m[1];
  return null;
}

// 4. Determina il "tipo" di una pagina (eventi, articoli, pubblicazioni)
export function tipoDa(blog) {
  const k = String(blog || '').trim().toUpperCase();
  const map = {
    "FESTIVAL 2026 L'AQUILA": 'eventi',
    'FESTIVAL 2026 TERAMO': 'eventi',
    'FESTIVAL 2026 RIETI': 'eventi',
    'FESTIVAL 2026 ASCOLI PICENO': 'eventi',
    'FESTIVAL 2026 FUORI ZONA': 'eventi',
    'FESTIVAL EVENTI ONLINE': 'eventi',
    'EVENTI': 'eventi',
    'FESTIVAL 2026 BLOG': 'articoli',
    'CRONACHE DALLA LAGA': 'articoli',
    'BLOG': 'articoli',
    'PUBBLICAZIONI': 'pubblicazioni'
  };
  return map[k] || 'articoli';
}

// 5. Ottimizza l'URL dell'immagine per le card
export function thumbCard(url) {
  if (!url) return '';
  if (url.indexOf('res.cloudinary.com') >= 0 && url.indexOf('/upload/') >= 0 && url.indexOf('w_400,') < 0) {
    return url.replace('/upload/', '/upload/w_400,c_limit,f_auto,q_auto/');
  }
  if (url.indexOf('wsrv.nl') >= 0) return url;
  return 'https://wsrv.nl/?url=' + encodeURIComponent(url) + '&w=400&output=webp&q=80&default=' + encodeURIComponent(url);
}

// 6. Costruisce l'URL finale di un contenuto (dinamico o statico)
export function urlContenuto(a) {
  const u = String(a.url || '').trim();
  if (a.page_slug && (!u || /[?&](page|slug)=/.test(u))) {
    return 'https://magazine.borghiesentieridellalaga.it/' + tipoDa(a.blog) + '/' + a.page_slug;
  }
  if (/^https?:\/\//i.test(u)) return u;
  return 'https://www.borghiesentieridellalaga.it' + (u.charAt(0) === '/' ? u : '/' + u);
}

// 7. Genera le pillole delle località (HTML)
export function localitaCard(articolo) {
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
export function faviconTag() {
  if (!SITE.logo) return '';
  const q = SITE.logo.indexOf('res.cloudinary.com') >= 0 && SITE.logo.indexOf('/upload/') >= 0;
  const ico = q ? SITE.logo.replace('/upload/', '/upload/w_64,h_64,c_fill,f_png/').replace(/\.[a-z0-9]+$/i, '') + '.png' : SITE.logo;
  const apple = q ? SITE.logo.replace('/upload/', '/upload/w_180,h_180,c_fill,f_png/').replace(/\.[a-z0-9]+$/i, '') + '.png' : SITE.logo;
  return '<link rel="icon" type="image/png" sizes="64x64" href="' + esc(ico) + '">\n<link rel="apple-touch-icon" href="' + esc(apple) + '">';
}