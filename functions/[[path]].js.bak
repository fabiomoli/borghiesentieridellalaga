import { SITE, TIPI } from '../lib/config.js';
import { trovaPagina, trovaLink, getFeeds, trovaLinkPerSlug, getLocalitaConPiuOpere, aggiungiFotoLocalita } from '../lib/supabase.js';
import { renderArticolo, render404, tipoDa, eDinamico, renderOsservatorio, renderGestione } from '../lib/layout.js';

const HTML = { 'Content-Type': 'text/html; charset=utf-8' };

function risposta(corpo, stato, extra) {
  return new Response(corpo, { status: stato, headers: Object.assign({}, HTML, extra || {}) });
}

export async function onRequest(context) {
  const request = context.request;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  const url = new URL(request.url);
  const segmenti = url.pathname.split('/').filter(Boolean);

  // ─── ROTTA OSSERVATORIO ───
  if (url.pathname === '/osservatorio' || url.pathname === '/osservatorio/') {
    const htmlRes = await context.env.ASSETS.fetch(new URL('/osservatorio/index.html', url));
    if (!htmlRes.ok) {
      return risposta('<h1>Errore: file osservatorio non trovato</h1>', 404);
    }
    const htmlOsservatorio = await htmlRes.text();

    let localita = [];
    try {
      localita = await aggiungiFotoLocalita(await getLocalitaConPiuOpere(15));
    } catch (e) {
      console.error('Errore query località:', e);
    }

    return risposta(renderOsservatorio({
      htmlOsservatorio: htmlOsservatorio,
      localita: localita || []
    }), 200, {
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
    });
  }

  // ─── ROTTA GESTIONE OSSERVATORIO (la pagina di gestione dentro il layout del magazine) ───
  if (url.pathname === '/osservatorio/gestione' || url.pathname === '/osservatorio/gestione/') {
    let gRes = await context.env.ASSETS.fetch(new URL('/osservatorio/gestione.html', url));
    if (gRes.status >= 300 && gRes.status < 400 && gRes.headers.get('Location')) {
      gRes = await context.env.ASSETS.fetch(new URL(gRes.headers.get('Location'), url));
    }
    if (!gRes.ok) {
      return risposta('<h1>Errore: file gestione non trovato</h1>', 404);
    }
    return risposta(renderGestione({ htmlGestione: await gRes.text() }), 200, {
      'Cache-Control': 'no-store'
    });
  }
  // ─── ROTTA PER LA MODALE DELLA LOCALITA ───
  if (url.pathname.startsWith('/osservatorio/localita/')) {
    const parti = url.pathname.split('/').filter(Boolean);
    if (parti.length === 4) {
      const tipo = parti[2]; // 'provincia', 'comune', 'frazione'
      const id = parti[3];
      
      try {
        // 1. Prendi i dati della località e le foto
        const { getLocalitaDettaglio, getSegnalazioniPerLocalita } = await import('../lib/supabase.js');
        
        const dettaglio = await getLocalitaDettaglio(tipo, id);
        if (!dettaglio) {
          return risposta('Località non trovata', 404);
        }

        // 2. Prendi le opere e le biblioteche associate
        const segnalazioni = await getSegnalazioniPerLocalita(tipo, id);
        const opere = segnalazioni.filter(s => s.tipo_record === 'opera');
        const biblioteche = segnalazioni.filter(s => s.tipo_record === 'biblioteca');

        // 3. Genera l'HTML della modale
        const { renderModaleLocalita } = await import('../lib/layout.js');
        return risposta(renderModaleLocalita({
          localita: dettaglio,
          opere: opere,
          biblioteche: biblioteche
        }), 200, {
          'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
        });
      } catch (e) {
        console.error('Errore modale località:', e);
        return risposta('Errore interno', 500);
      }
    }
  }
  // ─── ROTTE MAGAZINE (invariate) ───
  if (segmenti.length === 0 || TIPI.indexOf(segmenti[0]) < 0) {
    if (typeof context.next === 'function') return context.next();
    return risposta(render404(), 404, { 'Cache-Control': 'public, max-age=300' });
  }
  if (segmenti.length !== 2 || !/^[a-z0-9-]+$/.test(segmenti[1])) {
    return risposta(render404(), 404, { 'Cache-Control': 'public, max-age=300' });
  }

  const usaCache = typeof caches !== 'undefined' && caches.default;
  if (usaCache) {
    const hit = await caches.default.match(request);
    if (hit) return hit;
  }

  const slug = segmenti[1];
  let esito;
  try {
    const pagina = await trovaPagina(slug);
    const link = pagina ? await trovaLink(pagina) : null;
    if (!pagina) {
      const l = await trovaLinkPerSlug(slug);
      const u = l && String(l.url || '').trim();
      if (u && !eDinamico(u)) {
        const dest = /^https?:\/\//i.test(u) ? u : SITE.base + (u.charAt(0) === '/' ? u : '/' + u);
        return Response.redirect(dest, 301);
      }
    }
    if (!pagina || !link) {
      esito = risposta(render404(), 404, { 'Cache-Control': 'public, max-age=300' });
    } else {
      const tipo = tipoDa(link.blog);
      if (tipo !== segmenti[0]) {
        return Response.redirect(SITE.magazine + '/' + tipo + '/' + slug, 301);
      }

      const feeds = await getFeeds([
        ['BLOG', 'CRONACHE DALLA LAGA'],
        ['FESTIVAL 2026 BLOG', 'PUBBLICAZIONI']
      ], 5);
      const feedBlog = feeds[0], feedFestival = feeds[1];

      esito = risposta(renderArticolo({ 
        tipo: tipo, 
        pagina: pagina, 
        link: link,
        feedBlog: feedBlog,
        feedFestival: feedFestival,
        feedDiag: 'feed blog=' + feedBlog.length + ' festival=' + feedFestival.length + (feeds.errori.length ? ' ERR ' + feeds.errori.join(' | ') : '')
      }), 200, {
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
      });
    }
  } catch (e) {
    return risposta(render404(), 503, { 'Cache-Control': 'no-store', 'Retry-After': '120' });
  }

  if (usaCache && esito.status === 200) {
    context.waitUntil(caches.default.put(request, esito.clone()));
  }
  return esito;
}