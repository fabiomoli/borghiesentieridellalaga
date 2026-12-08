import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// Funzione base per le chiamate HTTP
async function leggi(tabella, query) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + tabella + '?' + query, {
    headers: { 
      apikey: SUPABASE_KEY, 
      Authorization: 'Bearer ' + SUPABASE_KEY, 
      Accept: 'application/json' 
    }
  });
  if (!res.ok) throw new Error('Supabase ' + tabella + ' HTTP ' + res.status);
  return res.json();
}

const CAMPI_LINK = `id,titolo,content,image,blog,dataevento,page_slug,autore,url,testimonianze_html,rassegna_stampa_html,galleria_evento_html,generic_html,localita_manuale,id_comunicato,links_localita(ordine,province(id,nome,sigla,detail_url),comuni(id,nome,province(sigla),detail_url),frazioni(id,nome,comuni(nome,province(sigla)),detail_url))`;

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

export async function getFeed(categorie, limite = 5) {
  try {
    // Codifichiamo le stringhe per gestire spazi e apostrofi nell'URL di Supabase
    const filtro = categorie.map(c => `"${encodeURIComponent(c)}"`).join(',');
    const query = `select=id,titolo,image,dataevento,blog,url&blog=in.(${filtro})&limit=${limite}`;
    
    return await leggi('links', query);
  } catch (e) {
    console.error('[Feed Exception]', e);
    return [];
  }
}