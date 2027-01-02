import { SITE, CATEGORY_COLORS } from './config.js';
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
export const FIX_STILE = '.navbar label.overlay{position:fixed;inset:0;display:none;z-index:998;background:rgba(0,0,0,0.3);}'
  + '#menu-toggle:checked + .menu + label.overlay{display:block;}'
  + '#sidebar,.sidebar{z-index:10001 !important;}#overlay{z-index:90 !important;}'
  + '.sidebar__nav a{text-decoration:none;}'
  + '.sidebar__nav button a{flex:1;}'
  + '.page [data-id] [style*="width:"]{max-width:100% !important;box-sizing:border-box !important;}'
  + '.page [data-id] img{max-width:100%;height:auto;}'
  + '.page [style*="Josefin Sans Flex"]{font-family:"Josefin Sans",sans-serif !important;}';

export const ICONS_LOCALITA = {
  frazione: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><polygon points="12,2 2,11 22,11" fill="#d32f2f"/><rect x="5" y="11" width="14" height="11" fill="#fbc02d"/><rect x="10" y="16" width="4" height="6" fill="#795548"/></svg>',
  comune: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><rect x="5" y="2" width="14" height="20" fill="#1976d2"/><rect x="7" y="5" width="2" height="2" fill="#fff"/><rect x="11" y="5" width="2" height="2" fill="#fff"/><rect x="15" y="5" width="2" height="2" fill="#fff"/><rect x="7" y="9" width="2" height="2" fill="#fff"/><rect x="11" y="9" width="2" height="2" fill="#fff"/><rect x="15" y="9" width="2" height="2" fill="#fff"/><rect x="7" y="13" width="2" height="2" fill="#fff"/><rect x="11" y="13" width="2" height="2" fill="#fff"/><rect x="15" y="13" width="2" height="2" fill="#fff"/><rect x="10" y="18" width="4" height="4" fill="#fff"/></svg>',
  provincia: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><circle cx="12" cy="12" r="10" fill="#29b6f6"/><ellipse cx="12" cy="12" rx="4" ry="10" stroke="#fff" stroke-width="1.5" fill="none"/><line x1="2" y1="12" x2="22" y2="12" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="7" x2="20" y2="7" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="17" x2="20" y2="17" stroke="#fff" stroke-width="1.5"/></svg>',
  manuale: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#e53935"/><circle cx="12" cy="9" r="3" fill="#fff"/></svg>'
};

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
    'PRESIDI CULTURALI EVENTI': 'eventi',
    'PRESIDI CULTURALI BLOG':   'articoli',    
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
// 7. Genera le pillole delle localit� (HTML)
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
// 7. Genera le pillole della tipologia BLOG
export function pillolaBlog(articolo) {
  return '<span class="mag-card-cat" style="background-color: ' + (CATEGORY_COLORS.get(articolo.blog) || '') + '">' + articolo.blog + '</span>';
}
export function faviconTag() {
  if (!SITE.logo) return '';
  const q = SITE.logo.indexOf('res.cloudinary.com') >= 0 && SITE.logo.indexOf('/upload/') >= 0;
  const ico = q ? SITE.logo.replace('/upload/', '/upload/w_64,h_64,c_fill,f_png/').replace(/\.[a-z0-9]+$/i, '') + '.png' : SITE.logo;
  const apple = q ? SITE.logo.replace('/upload/', '/upload/w_180,h_180,c_fill,f_png/').replace(/\.[a-z0-9]+$/i, '') + '.png' : SITE.logo;
  return '<link rel="icon" type="image/png" sizes="64x64" href="' + esc(ico) + '">\n<link rel="apple-touch-icon" href="' + esc(apple) + '">';
}
// Un contenuto è "evento" se `evento` è booleano esplicito (ha la precedenza),
// altrimenti se il blog appartiene alla lista di default.
// Usata in card-feed*, documento-feed, e per il countdown date.
export function eEventoCard(articolo) {
  if (!articolo) return false;
  if (typeof articolo.evento === 'boolean') return articolo.evento;
  return BLOG_DEFAULT_EVENTO.includes(String(articolo.blog || '').trim());
}