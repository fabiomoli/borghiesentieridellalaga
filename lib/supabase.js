import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

async function leggi(tabella, query) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + tabella + '?' + query, {
    headers: { apikey: SUPABASE_KEY, Accept: 'application/json' }
  });
  if (!res.ok) throw new Error('Supabase ' + tabella + ' HTTP ' + res.status);
  return res.json();
}

const CAMPI_LINK = 'id,titolo,content,image,blog,dataevento,page_slug,autore,url';

export async function trovaPagina(slug) {
  const righe = await leggi('pagine', 'slug=eq.' + encodeURIComponent(slug) + '&select=slug,html,link_id&limit=1');
  return righe[0] || null;
}

export async function trovaLink(pagina) {
  if (pagina.link_id) {
    const perId = await leggi('links', 'id=eq.' + encodeURIComponent(pagina.link_id) + '&select=' + CAMPI_LINK + '&limit=1');
    if (perId[0]) return perId[0];
  }
  const perSlug = await leggi('links', 'page_slug=eq.' + encodeURIComponent(pagina.slug) + '&select=' + CAMPI_LINK + '&limit=1');
  return perSlug[0] || null;
}
