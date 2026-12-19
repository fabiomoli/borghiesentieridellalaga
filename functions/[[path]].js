import { SITE, TIPI } from '../public/scripts/shared/config.js';
import {
  trovaPagina,
  trovaPaginaPerLink,
  trovaLink,
  getFeeds,
  trovaLinkPerSlug,
  getLocalitaConPiuOpere,
  aggiungiFotoLocalita,
  getLocalitaPerId, getImmaginiLocalita, getEventiLocalita, getLocalitaSorelle, aggiungiPrimoFiglio
} from '../lib/supabase.js';
import { renderArticolo, render404, eDinamico, renderOsservatorio, renderGestione, renderLocalita } from '../lib/layout.js';
import { tipoDa } from '../public/scripts/shared/comuni.js';
import { slugLocalita } from '../public/scripts/shared/localita-slug.js';


const HTML = { 'Content-Type': 'text/html; charset=utf-8' };

function risposta(corpo, stato, extra) {
  return new Response(corpo, { status: stato, headers: Object.assign({}, HTML, extra || {}) });
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
export async function onRequest(context) {
  try {
    return await gestisci(context);
  } catch (e) {
    console.error('[errore]', context.request.url, e && e.stack ? e.stack : e);
    const debug = new URL(context.request.url).searchParams.has('debug');
    return new Response(debug ? 'Errore: ' + ((e && e.stack) || e) : 'Errore temporaneo, riprova tra poco.', {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
}

async function gestisci(context) {
  const request = context.request;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  const url = new URL(request.url);
  const segmenti = url.pathname.split('/').filter(Boolean);
// ─── API: località sorelle paginate ───
// ─── API: località sorelle paginate (paginazione Supabase) ───
if (url.pathname === '/api/localita-sorelle') {
  if (request.method !== 'GET') return json({ error: 'Method Not Allowed' }, 405);

  const tipo = url.searchParams.get('tipo') || '';
  const id = url.searchParams.get('id') || '';
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '15', 10) || 15));

  if (!id || !tipo) return json({ error: 'parametri mancanti' }, 400);
  if (!['provincia', 'comune', 'frazione'].includes(tipo)) return json({ error: 'tipo non valido' }, 400);

  try {
    const localita = await getLocalitaPerId(id);
    if (!localita) return json({ error: 'località non trovata' }, 404);
    if (localita.tipo !== tipo) return json({ error: 'tipo non corrispondente' }, 400);

    // limit+1 per sapere se ci sono altri (paginazione lato Supabase)
    const righe = await getLocalitaSorelle(localita, { limit: limit + 1, offset });
    const hasMore = righe.length > limit;
    const pagina = righe.slice(0, limit);

    const conTipo = pagina.map(s => ({ ...s, tipo: localita.tipo }));
    const conFoto = await aggiungiFotoLocalita(conTipo).catch(() => conTipo);
    const conFiglio = await aggiungiPrimoFiglio(conFoto, localita.tipo).catch(() => conFoto);

    const items = conFiglio.map(s => ({
      id: s.id,
      nome: s.nome,
      sigla: s.sigla || '',
      slug: slugLocalita(s.nome),
      foto: s.foto || '',
      corrente: s.id === localita.id,
      primoFiglio: s.primoFiglio ? {
        id: s.primoFiglio.id,
        nome: s.primoFiglio.nome,
        tipo: s.primoFiglio.tipo,
        slug: slugLocalita(s.primoFiglio.nome)
      } : null
    }));

    return json({ items, offset, limit, hasMore });
  } catch (e) {
    console.error('[api-localita-sorelle]', e);
    return json({ error: 'errore interno' }, 500);
  }
}
// ─── ROTTA OSSERVATORIO (pagina principale) ───
if (url.pathname === '/osservatorio' || url.pathname === '/osservatorio/') {

  const [resOsservatorio, resDocumento, resCard, resSidebar] =
    await Promise.all([
      context.env.ASSETS.fetch(new URL('/osservatorio/index.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/documento-osservatorio.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/card-localita.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/sidebar-localita.html', url))    ]);
  if (!resOsservatorio.ok || !resDocumento.ok ||
      !resCard.ok || !resSidebar.ok) {
    return risposta('Errore caricamento template osservatorio', 500);
  }

  const [
    htmlOsservatorio,
    templateDocumentoOsservatorio,
    templateCardLocalita,
    templateSidebarLocalita
  ] = await Promise.all([
    resOsservatorio.text(),
    resDocumento.text(),
    resCard.text(),
    resSidebar.text()
  ]);

  let localita = [];

  try {
    localita = await aggiungiFotoLocalita(
      await getLocalitaConPiuOpere(15)
    );
  } catch (e) {
    console.error('Errore query località:', e);
  }

  return risposta(renderOsservatorio({
    htmlOsservatorio,
    templateDocumentoOsservatorio,
    templateCardLocalita,
    templateSidebarLocalita,
    localita
  }), 200, {
    'Cache-Control': 'public, max-age=300'
  });
}

  // ─── ROTTA GESTIONE OSSERVATORIO ───
  if (url.pathname === '/osservatorio/gestione' ||
      url.pathname === '/osservatorio/gestione/') {
  const [resGestione, resDocumento, resCard, resSidebar] =
    await Promise.all([
      context.env.ASSETS.fetch(new URL('/osservatorio/gestione.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/documento-osservatorio.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/card-localita.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/sidebar-localita.html', url))    ]);

  if (!resGestione.ok || !resDocumento.ok ||
      !resCard.ok || !resSidebar.ok) {
    return risposta('Errore caricamento template gestione osservatorio', 500);
  }

  const [
    htmlGestione,
    templateDocumentoOsservatorio,
    templateCardLocalita,
    templateSidebarLocalita
  ] = await Promise.all([
    resGestione.text(),
    resDocumento.text(),
    resCard.text(),
    resSidebar.text()
  ]);

  let localita = [];

  try {
    localita = await aggiungiFotoLocalita(
      await getLocalitaConPiuOpere(15)
    );
  } catch (e) {
    console.error('Errore query località:', e);
  }

  return risposta(
    renderGestione({
      htmlGestione,
      templateDocumentoOsservatorio,
      templateCardLocalita,
      templateSidebarLocalita,
      localita: localita || []
    }),
    200,
    { 'Cache-Control': 'no-store' }
  );
}
  // ─── ROTTA LOCALITA (pagina di dettaglio) ───
  if (segmenti.length === 3 && segmenti[0] === 'localita') {
    const id = segmenti[1];
    const slug = segmenti[2];
    try {
      const localita = await getLocalitaPerId(id);
      if (!localita) {
        return risposta(render404(), 404, { 'Cache-Control': 'public, max-age=300' });
      }

      const [immagini, eventi, sorelleRaw] = await Promise.all([
        getImmaginiLocalita(localita.tipo, id).catch(() => []),
        getEventiLocalita(localita.tipo, id).catch(() => []),
        // 16 = 15 + 1: il sedicesimo serve solo a capire se ci sono altri
        getLocalitaSorelle(localita, { limit: 16, offset: 0 }).catch(() => [])
      ]);

      const sorelleConTipo = (sorelleRaw || []).map(s => ({ ...s, tipo: localita.tipo }));
      const sorelleConFoto = await aggiungiFotoLocalita(sorelleConTipo).catch(() => sorelleConTipo);
      const sorelleArricchite = await aggiungiPrimoFiglio(sorelleConFoto, localita.tipo).catch(() => sorelleConFoto);

      const [resDoc, resSidebar, resContenuto] = await Promise.all([
        context.env.ASSETS.fetch(new URL('/templates/documento-localita.html', url)),
        context.env.ASSETS.fetch(new URL('/templates/sidebar-localita-sorelle.html', url)),
        context.env.ASSETS.fetch(new URL('/templates/contenuto-localita.html', url))
      ]);
      if (!resDoc.ok || !resSidebar.ok || !resContenuto.ok) {
        throw new Error('Template località non trovati');
      }

      const [templateDocumento, templateSidebar, templateContenuto] = await Promise.all([
        resDoc.text(), resSidebar.text(), resContenuto.text()
      ]);

      return risposta(renderLocalita({
        localita,
        immagini,
        eventi,
        sorelle: sorelleArricchite,
        templateDocumento,
        templateSidebar,
        templateContenuto
      }), 200, {
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
      });

  } catch (e) {
    console.error('[localita]', e);
    return new Response('Errore localita: ' + (e && e.stack ? e.stack : e), {
      status: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
  }  // ─── ROTTE MAGAZINE (invariate) ───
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
    let pagina = await trovaPagina(slug);
    if (!pagina) {
      // pagine.slug può essere rimasto quello vecchio: la pagina si ritrova tramite l'ID dell'articolo (links.page_slug -> pagine.link_id)
      const lk = await trovaLinkPerSlug(slug);
      const perId = lk ? await trovaPaginaPerLink(lk.id) : null;
      if (perId) pagina = Object.assign({}, perId, { slug: slug });
    }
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
      const [resCard, resDocumento] = await Promise.all([
        context.env.ASSETS.fetch(new URL('/templates/card-feed.html', url)),
        context.env.ASSETS.fetch(new URL('/templates/documento-feed.html', url))
      ]);

      if (!resCard.ok || !resDocumento.ok) {
        throw new Error('Impossibile caricare i template del Magazine');
      }

      const [templateCard, templateDocumento] = await Promise.all([
        resCard.text(),
        resDocumento.text()
      ]);
      esito = risposta(renderArticolo({ 
        tipo: tipo, 
        pagina: pagina, 
        link: link,
        feedBlog: feedBlog,
        feedFestival: feedFestival,
        templateCard: templateCard,
        templateDocumento: templateDocumento,
        feedDiag: 'feed blog=' + feedBlog.length + ' festival=' + feedFestival.length + (feeds.errori.length ? ' ERR ' + feeds.errori.join(' | ') : '')
      }), 200, {
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
      });
     }
  } catch (e) {
    throw e;
  }

  if (usaCache && esito.status === 200) {
    context.waitUntil(caches.default.put(request, esito.clone()));
  }
  return esito;
}