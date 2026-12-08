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

// Una richiesta per gruppo, filtrata su Supabase (ilike = senza distinguere maiuscole)
export async function getFeeds(gruppi, limite = 5) {
  const errori = [];
  const liste = await Promise.all(gruppi.map(async g => {
    const filtro = 'or=(' + g.map(c => 'blog.ilike.' + c).join(',') + ')';
    try {
      const righe = await leggi('links', 'select=id,titolo,image,dataevento,blog,url,page_slug,links_localita(ordine,province(nome),comuni(nome),frazioni(nome))&' + encodeURI(filtro)
        + '&order=dataevento.desc.nullslast&limit=' + limite);
      return righe.filter(r => r.url || r.page_slug);
    } catch (e) {
      errori.push(String(e.message || e).slice(0, 200).replace(/-->/g, '--'));
      return [];
    }
  }));
  liste.errori = errori;
  return liste;
}

export async function trovaLinkPerSlug(slug) {
  const r = await leggi('links', 'page_slug=eq.' + encodeURIComponent(slug) + '&select=id,url,blog,page_slug&limit=1');
  return r[0] || null;
}
