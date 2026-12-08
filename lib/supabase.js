import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// Helper per le chiamate HTTP a Supabase
async function leggi(tabella, query) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + tabella + '?' + query, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + SUPABASE_KEY,
      Accept: 'application/json'
    }
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error('Supabase ' + tabella + ' HTTP ' + res.status + ' - ' + text);
  }
  return res.json();
}

const CAMPI_LINK = `id,titolo,content,image,blog,dataevento,page_slug,autore,url,
testimonianze_html,rassegna_stampa_html,galleria_evento_html,generic_html,localita_manuale,id_comunicato,
links_localita(ordine,province(id,nome,sigla,detail_url),comuni(id,nome,province(sigla),detail_url),frazioni(id,nome,comuni(nome,province(sigla)),detail_url))`;

export async function trovaPagina(slug) {
  const righe = await leggi('pagine', 'slug=eq.' + encodeURIComponent(slug) + '&select=slug,html,link_id&limit=1');
  return righe[0] || null;
}

export async function trovaLink(pagina) {
  if (!pagina) return null;
  if (pagina.link_id) {
    const perId = await leggi('links', 'id=eq.' + encodeURIComponent(pagina.link_id) + '&select=' + CAMPI_LINK + '&limit=1');
    if (perId[0]) return perId[0];
  }
  const perSlug = await leggi('links', 'page_slug=eq.' + encodeURIComponent(pagina.slug) + '&select=' + CAMPI_LINK + '&limit=1');
  return perSlug[0] || null;
}

const NORM = x => String(x || '').trim().toUpperCase();

// Una sola richiesta: ultimi contenuti con pagina, divisi per gruppo di categorie (senza distinguere maiuscole/spazi)
export async function getFeeds(gruppi, limite = 5) {
  try {
    const righe = await leggi('links', 'select=id,titolo,image,dataevento,blog,url,page_slug&page_slug=not.is.null&order=dataevento.desc.nullslast&limit=80');
    return gruppi.map(g => {
      const cat = g.map(NORM);
      return righe.filter(r => cat.indexOf(NORM(r.blog)) >= 0).slice(0, limite);
    });
  } catch (e) {
    console.error('[Feed Exception]', e);
    return gruppi.map(() => []);
  }
}
