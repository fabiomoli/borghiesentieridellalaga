import { SITE, TIPI } from '../lib/config.js';
import { trovaPagina, trovaLink, getFeed } from '../lib/supabase.js';
import { renderArticolo, render404, tipoDa } from '../lib/layout.js';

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
    if (!pagina || !link) {
      esito = risposta(render404(), 404, { 'Cache-Control': 'public, max-age=300' });
    } else {
      const tipo = tipoDa(link.blog);
      if (tipo !== segmenti[0]) {
        return Response.redirect(SITE.magazine + '/' + tipo + '/' + slug, 301);
      }

      // Scarica i due feed in parallelo per riempire le colonne laterali
      const [feedBlog, feedFestival] = await Promise.all([
        getFeed(['BLOG', 'CRONACHE DALLA LAGA'], 5),
        getFeed(['FESTIVAL 2026 BLOG', 'PUBBLICAZIONI'], 5)
      ]);

      esito = risposta(renderArticolo({ 
        tipo: tipo, 
        pagina: pagina, 
        link: link,
        feedBlog: feedBlog,
        feedFestival: feedFestival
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
export async function getFeed(categorie, limite = 5) {
  const filtroBlog = categorie.map(c => `"${c}"`).join(',');
  const query = `blog=in.(${filtroBlog})&select=id,titolo,image,dataevento,blog,url&order=dataevento.desc&limit=${limite}`;
  return await leggi('links', query);
}