import { SITE, TIPI } from '../lib/config.js';
import { trovaPagina, trovaLink, getFeeds, trovaLinkPerSlug } from '../lib/supabase.js';
import { renderArticolo, render404, tipoDa, eDinamico } from '../lib/layout.js';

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
      // Contenuto "vecchio" (pagina Webnode statica): rimanda all'indirizzo originale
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

      // Recupera i feed per le colonne laterali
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