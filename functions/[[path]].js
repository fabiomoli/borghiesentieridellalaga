import { SITE, TIPI } from '../public/scripts/shared/config.js';
import {
  trovaPagina, trovaPaginaPerLink, trovaLink, getFeeds, trovaLinkPerSlug,
  getLocalitaConPiuOpere, aggiungiFotoLocalita, aggiungiPrimoFiglio,
  getLocalitaPerId, getImmaginiLocalita, getEventiLocalita, getLocalitaSorelle,
  getLocalitaBySlug, preparaEventoLocalita, getPaginaSito,
  getLocalitaDettaglio, getSegnalazioniPerLocalita, getImmaginiComunicatoCorrelate
} from '../lib/supabase.js';
import {
  renderArticolo, render404, eDinamico, renderOsservatorio, renderGestione,
  renderLocalita, renderModaleLocalita, renderPaginaSito
} from '../lib/layout.js';
import { tipoDa } from '../public/scripts/shared/comuni.js';
import { slugLocalita, urlLocalitaFromLoc } from '../public/scripts/shared/localita-slug.js';
import { rispostaErrore } from '../lib/errori.js';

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
    return rispostaErrore(e, context.request, { status: 500, env: context.env });
  }
}

async function gestisci(context) {
  const request = context.request;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  const url = new URL(request.url);
  const segmenti = url.pathname.split('/').filter(Boolean);
  const CATS_EVENTI = [
  "FESTIVAL 2026 L'AQUILA", 'FESTIVAL 2026 TERAMO', 'FESTIVAL 2026 RIETI',
  'FESTIVAL 2026 ASCOLI PICENO', 'FESTIVAL 2026 FUORI ZONA',
  'FESTIVAL EVENTI ONLINE', 'EVENTI', 'PRESIDI CULTURALI EVENTI'
  ];
  const CATS_BLOG_INT      = ['FESTIVAL 2026 BLOG', 'PRESIDI CULTURALI BLOG'];
  const CATS_DAL_BLOG      = ['BLOG', 'CRONACHE DALLA LAGA'];
  const CATS_DAL_FESTIVAL  = ['FESTIVAL 2026 BLOG', 'PUBBLICAZIONI', 'PRESIDI CULTURALI BLOG'];
// ─── API: località sorelle paginate (paginazione Supabase) ───
if (url.pathname === '/api/localita-sorelle') {
  if (request.method !== 'GET') return json({ error: 'Method Not Allowed' }, 405);

  const tipo = url.searchParams.get('tipo') || '';
  const id = url.searchParams.get('id') || '';
  const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '15', 10) || 15));
  const q = (url.searchParams.get('q') || '').trim();

  if (!id || !tipo) return json({ error: 'parametri mancanti' }, 400);
  if (!['provincia', 'comune', 'frazione'].includes(tipo)) return json({ error: 'tipo non valido' }, 400);

  try {
    const localita = await getLocalitaPerId(id);
    if (!localita) return json({ error: 'località non trovata' }, 404);
    if (localita.tipo !== tipo) return json({ error: 'tipo non corrispondente' }, 400);

    // limit+1 per sapere se ci sono altri (paginazione lato Supabase)
    const righe = await getLocalitaSorelle(localita, { limit: limit + 1, offset, q });
    const hasMore = righe.length > limit;
    const pagina = righe.slice(0, limit);

    const conTipo = pagina.map(s => ({ ...s, tipo: localita.tipo }));
    const conFoto = await aggiungiFotoLocalita(conTipo).catch(() => conTipo);
    const conFiglio = await aggiungiPrimoFiglio(conFoto, localita.tipo).catch(() => conFoto);

    const tipoCur = localita.tipo;
    const provSlug = localita.provincia_slug || '';
    const comSlug = localita.comune_slug || '';

    function urlSorella(s) {
      const sg = s.slug || slugLocalita(s.nome);
      if (tipoCur === 'provincia') return '/localita/' + encodeURIComponent(sg);
      if (tipoCur === 'comune') return '/localita/' + encodeURIComponent(provSlug) + '/' + encodeURIComponent(sg);
      if (tipoCur === 'frazione') return '/localita/' + encodeURIComponent(provSlug) + '/' + encodeURIComponent(comSlug) + '/' + encodeURIComponent(sg);
      return '';
    }

    function urlPrimoFiglio(s) {
      if (!s.primoFiglio) return null;
      const pSlug = s.primoFiglio.slug || slugLocalita(s.primoFiglio.nome);
      if (tipoCur === 'provincia') return '/localita/' + encodeURIComponent(s.slug || slugLocalita(s.nome)) + '/' + encodeURIComponent(pSlug);
      if (tipoCur === 'comune') return '/localita/' + encodeURIComponent(provSlug) + '/' + encodeURIComponent(s.slug || slugLocalita(s.nome)) + '/' + encodeURIComponent(pSlug);
      return null;
    }

    const items = conFiglio.map(s => ({
      id: s.id,
      nome: s.nome,
      sigla: s.sigla || '',
      slug: s.slug || slugLocalita(s.nome),
      foto: s.foto || '',
      corrente: s.id === localita.id,
      url: urlSorella(s),
      primoFiglio: s.primoFiglio ? {
        id: s.primoFiglio.id,
        nome: s.primoFiglio.nome,
        slug: s.primoFiglio.slug || slugLocalita(s.primoFiglio.nome),
        tipo: s.primoFiglio.tipo,
        url: urlPrimoFiglio(s)
      } : null
    }));

    return json({ items, offset, limit, hasMore });
  } catch (e) {
    if (e && !e.modulo) e.modulo = 'api /api/localita-sorelle';
    throw e;
  }
}
// ─── API: eventi località filtrati (attuali / passati) ───
if (url.pathname === '/api/localita-eventi') {
  if (request.method !== 'GET') return json({ error: 'Method Not Allowed' }, 405);

  const tipo = url.searchParams.get('tipo') || '';
  const id = url.searchParams.get('id') || '';
  const filtro = url.searchParams.get('filtro') === 'passati' ? 'passati' : 'attuali';

  if (!id || !tipo) return json({ error: 'parametri mancanti' }, 400);
  if (!['provincia', 'comune', 'frazione'].includes(tipo)) return json({ error: 'tipo non valido' }, 400);

  try {
    const oggi = new Date().toISOString().slice(0, 10);
    const eventiRaw = await getEventiLocalita(tipo, id, { filtro });
    const eventi = (eventiRaw || []).map(e => preparaEventoLocalita(e, oggi)).filter(Boolean);
    return json({ eventi, filtro });
  } catch (e) {
    if (e && !e.modulo) e.modulo = 'api /api/localita-eventi';
    throw e;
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
  const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
  return risposta(renderOsservatorio({
    htmlOsservatorio,
    templateDocumentoOsservatorio,
    templateCardLocalita,
    templateSidebarLocalita,
    localita,
    fromSlug: fromSlug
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
  const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
  return risposta(
    renderGestione({
      htmlGestione,
      templateDocumentoOsservatorio,
      templateCardLocalita,
      templateSidebarLocalita,
      fromSlug: fromSlug,
      localita: localita || []
    }),
    200,
    { 'Cache-Control': 'no-store' }
  );
}
  // ─── ROTTA MODALE LOCALITÀ (Osservatorio) ───
  if (segmenti.length === 4 && segmenti[0] === 'osservatorio' && segmenti[1] === 'localita') {
    const tipo = segmenti[2];
    const idOrSlug = segmenti[3];
    const solo = url.searchParams.get('solo') === '1';

    if (!['provincia', 'comune', 'frazione'].includes(tipo)) {
      return risposta('Tipo non valido', 400);
    }

    try {
      const localita = await getLocalitaDettaglio(tipo, idOrSlug);
      if (!localita) return risposta('Località non trovata', 404);

      let opere = [];
      let biblioteche = [];
      if (!solo) {
        const segn = await getSegnalazioniPerLocalita(tipo, localita.id);
        opere = segn.opere || [];
        biblioteche = segn.biblioteche || [];
      }

      return risposta(renderModaleLocalita({
        localita,
        tipo,
        opere,
        biblioteche
      }), 200, { 'Cache-Control': 'no-store' });
  } catch (e) {
    if (e && !e.modulo) e.modulo = 'osservatorio/localita';
    throw e;
  }
  }
// ─── ROTTA LOCALITA (pagina di dettaglio) ───
if (segmenti[0] === 'localita' && segmenti.length >= 2 && segmenti.length <= 4) {
  const segs = segmenti.slice(1);

  try {
    const localita = await getLocalitaBySlug(segs[0], segs[1] || '', segs[2] || '');

    if (!localita) {
      // vecchio URL: /localita/{id}[/{slug}] → redirect 301 al nuovo
      const locVecchia = await getLocalitaPerId(segs[0]);
      if (locVecchia) {
        const target = urlLocalitaFromLoc(locVecchia);
        if (target) return Response.redirect(new URL(target, url).toString(), 301);
      }
      const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
        return risposta(render404({
          request,
          contesto: 'rotta /localita/:prov[/:com[/:fraz]]',
          motivo: 'località non trovata (slug non esiste in province/comuni/frazioni)',
          fromSlug: fromSlug,
          dettagli: {
            prov: segs[0] || '',
            com:  segs[1] || '',
            fraz: segs[2] || ''
          }
        }), 404, { 'Cache-Control': 'public, max-age=300' });
    }

    const id = localita.id;
    const [immagini, eventiRaw, sorelleRaw] = await Promise.all([
      getImmaginiLocalita(localita.tipo, id).catch(() => []),
      getEventiLocalita(localita.tipo, id, { filtro: 'attuali' }).catch(() => []),
      getLocalitaSorelle(localita, { limit: 16, offset: 0 }).catch(() => [])
    ]);

    const oggi = new Date().toISOString().slice(0, 10);
    const eventi = (eventiRaw || []).map(e => preparaEventoLocalita(e, oggi)).filter(Boolean);

    const sorelleConTipo = (sorelleRaw || []).map(s => ({ ...s, tipo: localita.tipo }));
    const sorelleConFoto = await aggiungiFotoLocalita(sorelleConTipo).catch(() => sorelleConTipo);
    const sorelleArricchite = await aggiungiPrimoFiglio(sorelleConFoto, localita.tipo).catch(() => sorelleConFoto);

    const [resDoc, resSidebar, resContenuto] = await Promise.all([
      context.env.ASSETS.fetch(new URL('/templates/documento-localita.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/sidebar-localita-sorelle.html', url)),
      context.env.ASSETS.fetch(new URL('/templates/contenuto-localita.html', url))
    ]);
    if (!resDoc.ok || !resSidebar.ok || !resContenuto.ok) throw new Error('Template località non trovati');

    const [templateDocumento, templateSidebar, templateContenuto] = await Promise.all([
      resDoc.text(), resSidebar.text(), resContenuto.text()
    ]);
    const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
    return risposta(renderLocalita({
      localita,
      immagini,
      eventi,
      sorelle: sorelleArricchite,
      fromSlug: fromSlug,
      templateDocumento,
      templateSidebar,
      templateContenuto
    }), 200, {
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
    });

  } catch (e) {
    console.error('[localita]', e);
    return risposta(render404({
      request,
      contesto: 'rotta /localita/:prov[/:com[/:fraz]]',
      motivo: 'errore interno durante il rendering',
      errore: e
    }), 500, { 'Cache-Control': 'no-store' });
  }
}
  // ─── ROTTE PAGINE SITO (a radice, slug-based) ───
  if (url.pathname === '/' || url.pathname === '') {
    try {
      const ps = await getPaginaSito('home');
      if (ps) {
        const [resDoc, resSidebar] = await Promise.all([
          context.env.ASSETS.fetch(new URL('/templates/documento-sito.html', url)),
          context.env.ASSETS.fetch(new URL('/templates/sidebar-sito.html', url))
        ]);
        if (!resDoc.ok || !resSidebar.ok) throw new Error('Template sito non trovati');
        const [templateDocumento, templateSidebar] = await Promise.all([resDoc.text(), resSidebar.text()]);
        const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
        return risposta(renderPaginaSito({
          link: ps.link,
          html: ps.html,
          templateDocumento,
          fromSlug: fromSlug,
          templateSidebar
        }), 200, { 'Cache-Control': 'public, max-age=300' });
      }
  } catch (e) {
    if (e && !e.modulo) e.modulo = 'rotta sito-home';
    throw e;   // lasciamo gestire a onRequest / rispostaErrore
  }
  if (typeof context.next === 'function') return context.next();
    return risposta(render404({ request, contesto: 'sito-home', motivo: 'home non trovata in links/pagine' }), 404, { 'Cache-Control': 'public, max-age=300' });
  }

  if (segmenti.length === 1) {
    const slugSito = segmenti[0];
    try {
      const ps = await getPaginaSito(slugSito);
      if (ps) {
        const [resDoc, resSidebar] = await Promise.all([
          context.env.ASSETS.fetch(new URL('/templates/documento-sito.html', url)),
          context.env.ASSETS.fetch(new URL('/templates/sidebar-sito.html', url))
        ]);
        if (!resDoc.ok || !resSidebar.ok) throw new Error('Template sito non trovati');
        const [templateDocumento, templateSidebar] = await Promise.all([resDoc.text(), resSidebar.text()]);
        const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
        return risposta(renderPaginaSito({
          link: ps.link,
          html: ps.html,
          templateDocumento,
          fromSlug: fromSlug,
          templateSidebar
        }), 200, { 'Cache-Control': 'public, max-age=300' });
      }
    } catch (e) {
      if (e && !e.modulo) e.modulo = 'rotta sito-home';
      throw e;   // lasciamo gestire a onRequest / rispostaErrore
    }
    // Non è una pagina sito: passa al magazine (che farà 404 o context.next)
  }
  // ─── ROTTA /l/:slug (articoli migrati da Webnode) ───
  if (segmenti.length === 2 && segmenti[0] === 'l' && /^[a-z0-9-]+$/.test(segmenti[1])) {
    const slugLegacy = segmenti[1];
    try {
      const pagina = await trovaPagina(slugLegacy);
      if (!pagina) {
        return risposta(render404({
          request,
          contesto: 'rotta /l/:slug',
          motivo: 'pagina non trovata (pagine.slug = slugLegacy)',
          dettagli: { slugLegacy }
        }), 404, { 'Cache-Control': 'public, max-age=300' });
      }
      const link = await trovaLink(pagina);
      if (!link) {
        return risposta(render404({
          request,
          contesto: 'rotta /l/:slug',
          motivo: 'link non trovato per la pagina',
          dettagli: { slugLegacy, paginaSlug: pagina.slug, linkId: pagina.link_id || '' }
        }), 404, { 'Cache-Control': 'public, max-age=300' });
      }

      const canonicalOverride = String(SITE.magazine || '').replace(/\/$/, '') + '/l/' + slugLegacy + '/';
      // Tutto ciò che NON è una pagina istituzionale (SITO) usa il layout del magazine:
      // eventi (FESTIVAL %, PRESIDI CULTURALI EVENTI), articoli/blog, comunicati (PUBBLICAZIONI).
      const isSitoPage = String(link.blog || '').trim().toUpperCase() === 'SITO';

      if (!isSitoPage) {
        const tipo = tipoDa(link.blog);
        const isEvento = tipo === 'eventi';

        const feedSinistraTitle = isEvento ? 'EVENTI' : 'DAL BLOG';
        const feedDestraTitle = isEvento ? 'DAL BLOG' : 'DAL FESTIVAL';
        const feedSinistraCategorie = isEvento ? CATS_EVENTI : CATS_DAL_BLOG;
        const feedDestraCategorie   = isEvento ? CATS_BLOG_INT : CATS_DAL_FESTIVAL;
        const feeds = await getFeeds([feedSinistraCategorie, feedDestraCategorie], 5);
        const feedBlog = feeds[0], feedFestival = feeds[1];

        const [resCard, resDocumento, corr] = await Promise.all([
          context.env.ASSETS.fetch(new URL('/templates/card-feed.html', url)),
          context.env.ASSETS.fetch(new URL('/templates/documento-feed.html', url)),
          (String(link.blog || '').trim().toUpperCase() === 'PUBBLICAZIONI' && !String(link.image || '').trim())
            ? getImmaginiComunicatoCorrelate(link.id).catch(() => [])
            : Promise.resolve([])
        ]);
        if (!resCard.ok || !resDocumento.ok) throw new Error('Template magazine non trovati');
        const [templateCard, templateDocumento] = await Promise.all([resCard.text(), resDocumento.text()]);
        const linkEff = corr.length ? { ...link, _correlatiImmagini: corr } : link;
        const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();

        return risposta(renderArticolo({
          tipo: tipo,
          pagina: pagina,
          link: linkEff,
          feedBlog: feeds[0],
          feedFestival: feeds[1],
          templateCard: templateCard,
          templateDocumento: templateDocumento,
          feedDiag: 'legacy l/' + slugLegacy,
          canonicalOverride: canonicalOverride,
          fromSlug: fromSlug,
          titoloHeader:     isEvento ? 'Eventi'   : undefined,
          feedSinistraTitle: feedSinistraTitle,
          feedDestraTitle:   feedDestraTitle,
          feedSinistraCategorie: feedSinistraCategorie,
          feedDestraCategorie:   feedDestraCategorie        
        }), 200, {
          'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
        });
      }

       // Pagine istituzionali del sito (blog = "SITO")
      const [resDoc, resSidebar] = await Promise.all([
        context.env.ASSETS.fetch(new URL('/templates/documento-sito.html', url)),
        context.env.ASSETS.fetch(new URL('/templates/sidebar-sito.html', url))
      ]);
      if (!resDoc.ok || !resSidebar.ok) throw new Error('Template sito non trovati');
      const [templateDocumento, templateSidebar] = await Promise.all([
        resDoc.text(),
        resSidebar.text()
      ]);
      const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
      return risposta(renderPaginaSito({
        link: link,
        html: pagina.html,
        templateDocumento,
        templateSidebar,
        canonicalOverride,
        fromSlug: fromSlug,
        pathOverride: '/l/' + slugLegacy + '/'
      }), 200, {
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400'
      });
    } catch (e) {
      console.error('[legacy /l]', e);
      return risposta(render404({
        request,
        contesto: 'rotta /l/:slug',
        motivo: 'errore interno',
        errore: e
      }), 500, { 'Cache-Control': 'no-store' });
    }
  }  
  // ─── ROTTE MAGAZINE (invariate) ───
  if (segmenti.length === 0 || TIPI.indexOf(segmenti[0]) < 0) {
    if (typeof context.next === 'function') return context.next();
    return risposta(render404(), 404, { 'Cache-Control': 'public, max-age=300' });
  }
  if (segmenti.length !== 2 || !/^[a-z0-9-]+$/.test(segmenti[1])) {
    return risposta(render404({
      request,
      contesto: 'rotta magazine',
      motivo: 'URL non valido (formato atteso: /<tipo>/<slug>)',
      dettagli: {
        segmenti: segmenti.join('/'),
        tipo:  segmenti[0] || '',
        slug:  segmenti[1] || ''
      }
    }), 404, { 'Cache-Control': 'public, max-age=300' });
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
      esito = risposta(render404({
        request,
        contesto: 'rotta magazine',
        motivo: !pagina
          ? 'pagina non trovata (pagine.slug / page_slug)'
          : 'link non trovato per la pagina (links.page_slug / pagine.link_id)',
        dettagli: {
          tipo: segmenti[0],
          slug,
          paginaTrovata: pagina ? pagina.slug : '',
          linkIdPagina:  pagina ? (pagina.link_id || '') : '',
          linkTrovato:   link ? link.id : ''
        }
      }), 404, { 'Cache-Control': 'public, max-age=300' });
    } else {
      const tipo = tipoDa(link.blog);
      if (tipo !== segmenti[0]) {
        return Response.redirect(SITE.magazine + '/' + tipo + '/' + slug, 301);
      }

      const isEvento = tipo === 'eventi';

      const feeds = isEvento
        ? await getFeeds([
            ['FESTIVAL 2026 L\'AQUILA', 'FESTIVAL 2026 TERAMO', 'FESTIVAL 2026 RIETI',
            'FESTIVAL 2026 ASCOLI PICENO', 'FESTIVAL 2026 FUORI ZONA',
            'FESTIVAL EVENTI ONLINE', 'EVENTI', 'PRESIDI CULTURALI EVENTI'],
            ['FESTIVAL 2026 BLOG', 'PRESIDI CULTURALI BLOG']
          ], 5)
        : await getFeeds([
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
      const feedSinistraTitle = isEvento ? 'EVENTI' : 'DAL BLOG';
      const feedDestraTitle = isEvento ? 'DAL BLOG' : 'DAL FESTIVAL';
      const feedSinistraCategorie = isEvento ? CATS_EVENTI : CATS_DAL_BLOG;
      const feedDestraCategorie   = isEvento ? CATS_BLOG_INT : CATS_DAL_FESTIVAL;

      const fromSlug = (url.searchParams.get('from') || '').trim().toLowerCase();
      esito = risposta(renderArticolo({
        tipo: tipo,
        pagina: pagina,
        link: link,
        feedBlog: feedBlog,
        feedFestival: feedFestival,
        templateCard: templateCard,
        fromSlug: fromSlug,
        templateDocumento: templateDocumento,
        feedDiag: 'feed blog=' + feedBlog.length + ' festival=' + feedFestival.length + (feeds.errori.length ? ' ERR ' + feeds.errori.join(' | ') : ''),
        titoloHeader:     isEvento ? 'Eventi'   : undefined,
        feedSinistraTitle: feedSinistraTitle,
        feedDestraTitle:   feedDestraTitle,
        feedSinistraCategorie: feedSinistraCategorie,
        feedDestraCategorie:   feedDestraCategorie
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