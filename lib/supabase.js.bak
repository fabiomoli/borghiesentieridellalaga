import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// Inizializza il client Supabase (come nel tuo widget Webnode)
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false }
});

const CAMPI_LINK = `id,titolo,content,image,blog,dataevento,page_slug,autore,url,
testimonianze_html,rassegna_stampa_html,galleria_evento_html,generic_html,localita_manuale,id_comunicato,
links_localita(ordine,province(id,nome,sigla,detail_url),comuni(id,nome,province(sigla),detail_url),frazioni(id,nome,comuni(nome,province(sigla)),detail_url))`;

export async function trovaPagina(slug) {
  const { data, error } = await sb
    .from('pagine')
    .select('slug,html,link_id')
    .eq('slug', slug)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error('Errore pagine: ' + error.message);
  return data;
}

export async function trovaLink(pagina) {
  if (!pagina) return null;
  
  if (pagina.link_id) {
    const { data } = await sb
      .from('links')
      .select(CAMPI_LINK)
      .eq('id', pagina.link_id)
      .limit(1)
      .maybeSingle();
    if (data) return data;
  }
  
  const { data } = await sb
    .from('links')
    .select(CAMPI_LINK)
    .eq('page_slug', pagina.slug)
    .limit(1)
    .maybeSingle();
  return data;
}

// Funzione per i feed laterali
export async function getFeed(categorie, limite = 5) {
  try {
    const { data, error } = await sb
      .from('links')
      .select('id,titolo,image,dataevento,blog,url')
      .in('blog', categorie) // Usa il client ufficiale: gestisce lui spazi e apostrofi
      .order('dataevento', { ascending: false, nullsFirst: false })
      .limit(limite);
      
    if (error) {
      console.error('[Feed Error]', error);
      return [];
    }
    return data || [];
  } catch (e) {
    console.error('[Feed Exception]', e);
    return [];
  }
}