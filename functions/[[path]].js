import { SITE, TIPI } from '../public/scripts/shared/config.js';
import { trovaPagina, trovaPaginaPerLink, trovaLink, getFeeds, trovaLinkPerSlug, getLocalitaConPiuOpere, aggiungiFotoLocalita, getLocalitaDettaglio, getSegnalazioniPerLocalita } from '../lib/supabase.js';
import { renderArticolo, render404, eDinamico, renderOsservatorio, renderGestione, renderModaleLocalita } from '../lib/layout.js';
import { tipoDa } from '../public/scripts/shared/comuni.js';
import { Liquid } from '../lib/vendor/liquid.browser.mjs';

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
  if (url.pathname === '/test-liquid') {
  try {
    const res = await context.env.ASSETS.fetch(
      new URL('/osservatorio/test-liquid.html', url)
    );

    if (!res.ok) {
      return risposta('Template non trovato', 404);
    }

    const template = await res.text();
    const engine = new Liquid();

    const html = await engine.parseAndRender(template, {
      articoli: [
        {
          titolo: 'Primo articolo',
          descrizione: 'Descrizione del primo articolo.'
        },
        {
          titolo: 'Secondo articolo',
          descrizione: 'Descrizione del secondo articolo.'
        },
        {
          titolo: 'Terzo articolo',
          descrizione: 'Descrizione del terzo articolo.'
        }
      ]
    });

    return risposta(html, 200);
      } catch (e) {
        return risposta(
          `<h1>Errore LiquidJS</h1><pre>${e.message}\n${e.stack || ''}</pre>`,
          500
        );
      }
    }
  // ─── ROTTA DI TEST ETA (temporanea, da rimuovere) ───
  if (url.pathname === '/test-eta') {
    const { renderTemplate } = await import('../lib/renderer.js');
    const { cardFeedTemplate } = await import('../lib/templates/card-feed.js');
    const { preparaDatiCard } = await import('../lib/card-logic.js');
    const articoloTest = {
      id: 'test-1',
      titolo: 'Articolo di prova',
      dataevento: '2026-12-25',
      image: 'https://res.cloudinary.com/diqe1lbox/image/upload/v1782995860/rassegna-stampa/msafjdky2zfpdgldyxq7.jpg',
      blog: 'BLOG',
      url: 'https://www.borghiesentieridellalaga.it/test',
      page_slug: 'test',
      links_localita: []
    };
    const dati = preparaDatiCard(articoloTest);
    const html = renderTemplate(cardFeedTemplate, dati);
    return new Response(
      '<!DOCTYPE html><html><head><meta charset="UTF-8"><link rel="stylesheet" href="/css/magazine.css"><link rel="stylesheet" href="/css/generatoreBlog.css"></head><body style="padding:40px;max-width:400px;margin:0 auto;">' + html + '</body></html>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
  // ─── ROTTA DI TEST ETA MINIMAL (temporanea, da rimuovere) ───
  if (url.pathname === '/test-eta-minimal') {
    try {
      const { Eta } = await import('../lib/vendor/eta.js');
      const eta = new Eta();
      const html = eta.renderString('<h1><%= it.messaggio %></h1>', { messaggio: 'Eta minimal funziona!' });
      return new Response(html, { headers: { 'Content-Type': 'text/html' } });
    } catch (e) {
      return new Response('Errore: ' + e.message + '\n' + e.stack, {
        status: 500,
        headers: { 'Content-Type': 'text/plain' }
      });
    }
  }  
  // ─── ROTTA DI TEST CARD (temporanea, da rimuovere) ───
  if (url.pathname === '/test-card') {
    try {
      const { cardFeed } = await import('../lib/componenti/card-feed.js');
      const articoloTest = {
        id: 'test-1',
        titolo: 'Articolo di prova',
        dataevento: '2026-12-25',
        image: 'https://res.cloudinary.com/diqe1lbox/image/upload/v1782995860/rassegna-stampa/msafjdky2zfpdgldyxq7.jpg',
        blog: 'BLOG',
        url: 'https://www.borghiesentieridellalaga.it/test',
        page_slug: 'test',
        links_localita: [],
        testimonianze_html: '<p>Testimonianza di prova</p>'
      };
      const htmlCard = cardFeed(articoloTest);
      return new Response(
        `<!DOCTYPE html><html><head><meta charset="UTF-8"><link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/magazine.css"><link rel="stylesheet" href="/css/generatoreBlog.css"></head><body style="padding:40px;max-width:400px;margin:0 auto;">${htmlCard}</body></html>`,
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    } catch (e) {
      return new Response('Errore: ' + e.message + '\n' + e.stack, {
        status: 500,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  }  
  // ─── ROTTA OSSERVATORIO (pagina principale) ───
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

  // ─── ROTTA GESTIONE OSSERVATORIO ───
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
      const resTemplate = await context.env.ASSETS.fetch(
        new URL('/shared/templates/card-feed.html', url)
      );

      const templateCard = resTemplate.ok
        ? await resTemplate.text()
        : null;

      esito = risposta(renderArticolo({ 
        tipo: tipo, 
        pagina: pagina, 
        link: link,
        feedBlog: feedBlog,
        feedFestival: feedFestival,
        templateCard: templateCard,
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