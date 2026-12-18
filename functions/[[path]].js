import { SITE, TIPI } from '../public/scripts/shared/config.js';
import { trovaPagina, trovaPaginaPerLink, trovaLink, getFeeds, trovaLinkPerSlug, getLocalitaConPiuOpere, aggiungiFotoLocalita, getLocalitaDettaglio, getSegnalazioniPerLocalita } from '../lib/supabase.js';
import { renderArticolo, render404, eDinamico, renderOsservatorio, renderGestione, renderModaleLocalita } from '../lib/layout.js';
import { tipoDa } from '../public/scripts/shared/comuni.js';

const HTML = { 'Content-Type': 'text/html; charset=utf-8' };

function risposta(corpo, stato, extra) {
  return new Response(corpo, { status: stato, headers: Object.assign({}, HTML, extra || {}) });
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

  // ─── ROTTA OSSERVATORIO (pagina principale) ───
  if (url.pathname === '/osservatorio' || url.pathname === '/osservatorio/'
  ||  url.pathname === '/osservatorio/gestione' ||
      url.pathname === '/osservatorio/gestione/') {

const isgestione = url.pathname === '/osservatorio/gestione' || url.pathname === '/osservatorio/gestione/';

const [visualizzazioneRes, gestioneRes, documentoRes, cardRes, sidebarRes] =
  await Promise.all([
    !isgestione ?  context.env.ASSETS.fetch(
      new URL('/osservatorio/index.html', url)) : null,
    isgestione ? context.env.ASSETS.fetch(
          new URL('/osservatorio/gestione.html', url))  : null,
    context.env.ASSETS.fetch(
      new URL('/templates/documento-osservatorio.html', url)
    ),
    context.env.ASSETS.fetch(
      new URL('/templates/card-localita.html', url)
    ),
    context.env.ASSETS.fetch(
      new URL('/templates/sidebar-localita.html', url)
    )
  ]);

if ((visualizzazioneRes == null || !visualizzazioneRes.ok) && (gestioneRes == null || !gestioneRes.ok)) {
  return risposta(
    '<h1>Errore: file osservatorio non trovato</h1>',
    404
  );
}

if (!documentoRes.ok) {
  return risposta(
    '<h1>Errore: template documento osservatorio non trovato</h1>',
    500,
    { 'Cache-Control': 'no-store' }
  );
}

if (!cardRes.ok) {
  return risposta(
    '<h1>Errore: template card località non trovato</h1>',
    500,
    { 'Cache-Control': 'no-store' }
  );
}

if (!sidebarRes.ok) {
  return risposta(
    '<h1>Errore: template sidebar località non trovato</h1>',
    500,
    { 'Cache-Control': 'no-store' }
  );
}

const [
  htmlOsservatorio,
  templateDocumentoOsservatorio,
  templateCardLocalita,
  templateSidebarLocalita
] = await Promise.all([
  !isgestione ? visualizzazioneRes.text() : gestioneRes.text(),
  documentoRes.text(),
  cardRes.text(),
  sidebarRes.text()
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
  localita: localita || [],
  templateDocumentoOsservatorio,
  templateCardLocalita,
  templateSidebarLocalita
}), 200, {
  'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
});
  }


  // ─── ROTTA GESTIONE OSSERVATORIO ───
  if (url.pathname === '/osservatorio/gestione' ||
      url.pathname === '/osservatorio/gestione/') {

    let gRes = await context.env.ASSETS.fetch(
      new URL('/osservatorio/gestione.html', url)
    );

    if (
      gRes.status >= 300 &&
      gRes.status < 400 &&
      gRes.headers.get('Location')
    ) {
      gRes = await context.env.ASSETS.fetch(
        new URL(gRes.headers.get('Location'), url)
      );
    }

    if (!gRes.ok) {
      return risposta(
        '<h1>Errore: file gestione non trovato</h1>',
        404
      );
    }

    const templateRes = await context.env.ASSETS.fetch(
      new URL('/templates/documento-osservatorio.html', url)
    );

    if (!templateRes.ok) {
      return risposta(
        '<h1>Errore: template documento osservatorio non trovato</h1>',
        500,
        { 'Cache-Control': 'no-store' }
      );
    }

    const [htmlGestione, templateDocumentoOsservatorio] =
      await Promise.all([
        gRes.text(),
        templateRes.text()
      ]);

    return risposta(renderGestione({
      htmlGestione,
      templateDocumentoOsservatorio
    }), 200, {
      'Cache-Control': 'no-store'
    });
  }

  // ─── ROTTA MODALE LOCALITA ───
  if (url.pathname.startsWith('/osservatorio/localita/')) {
    const parti = url.pathname.split('/').filter(Boolean);
    if (parti.length === 4) {
      const tipo = parti[2];
      const id = parti[3];
      
      try {
        const dettaglio = await getLocalitaDettaglio(tipo, id);
        if (!dettaglio) {
          return risposta('Località non trovata', 404);
        }
        // ?solo=1 (blog e articoli): niente opere e biblioteche, quindi nemmeno le query
        const soloTesti = url.searchParams.get('solo') === '1';
        const { opere, biblioteche } = soloTesti ? { opere: [], biblioteche: [] } : await getSegnalazioniPerLocalita(tipo, id);
        return risposta(renderModaleLocalita({
          localita: dettaglio,
          opere: opere,
          biblioteche: biblioteche
        }), 200, {
          'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
        });
      } catch (e) {
        console.error('Errore modale località:', e);
        return risposta('Errore interno: ' + e.message, 500);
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