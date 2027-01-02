import { SUPABASE_URL, SUPABASE_KEY } from '../public/scripts/shared/config.js';

// Helper per le chiamate HTTP a Supabase
async function leggi(tabella, query) {
  try {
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
  } catch (e) {
    if (e && !e.modulo) e.modulo = 'lib/supabase.js → leggi';
    if (e && !e.query)  e.query  = tabella + '?' + query.slice(0, 200);
    throw e;
  }  
}

const CAMPI_LINK = `id,titolo,content,image,blog,dataevento,data_fine,text_time,evento,page_slug,autore,url,
testimonianze_html,rassegna_stampa_html,galleria_evento_html,generic_html,localita_manuale,id_comunicato,
links_localita(ordine,province(id,nome,sigla,detail_url),comuni(id,nome,province(sigla),detail_url),frazioni(id,nome,comuni(nome,province(sigla)),detail_url))`;

export async function trovaPagina(slug) {
  const righe = await leggi('pagine', 'slug=eq.' + encodeURIComponent(slug) + '&select=slug,html,link_id&limit=1');
  return righe[0] || null;
}

// La pagina dinamica appartiene all'articolo tramite pagine.link_id: lo slug è solo l'indirizzo pubblico e può cambiare.
export async function trovaPaginaPerLink(linkId) {
  if (!linkId) return null;
  const righe = await leggi('pagine', 'link_id=eq.' + encodeURIComponent(linkId) + '&select=slug,html,link_id&limit=1');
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

// Segna in ogni riga quali extra esistono (testimonianze, rassegna, galleria, generico) senza scaricare i loro HTML:
// una richiesta leggera (solo id) per campo. Il contenuto si legge solo al click sulla pillola.
// Nella riga mettiamo un segnaposto ('1') nei campi presenti; per il generico teniamo solo l'etichetta (#nomeHtml).
async function segnaExtra(righe) {
  if (!righe.length) return;
  const ids = Array.from(new Set(righe.map(r => String(r.id).replace(/"/g, '')))).map(x => '"' + x + '"').join(',');
  const inIds = 'id=in.(' + encodeURIComponent(ids) + ')';
  const perId = {};
  righe.forEach(r => { (perId[r.id] = perId[r.id] || []).push(r); });
  const campi = ['testimonianze_html', 'rassegna_stampa_html', 'galleria_evento_html'];
  const risultati = await Promise.all(campi.map(c => leggi('links', 'select=id&' + inIds + '&' + c + '=not.is.null')));
  campi.forEach((c, i) => risultati[i].forEach(x => (perId[x.id] || []).forEach(r => { r[c] = '1'; })));
  const gen = await leggi('links', 'select=id,generic_html&' + inIds + '&generic_html=not.is.null');
  gen.forEach(g => {
    const m = String(g.generic_html || '').match(/<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i);
    (perId[g.id] || []).forEach(r => { r.generic_html = '<div id="nomeHtml">' + (m ? m[1] : '') + '</div>'; });
  });
}

// Una richiesta per gruppo, filtrata su Supabase (ilike = senza distinguere maiuscole)
export async function getFeeds(gruppi, limite = 5) {
  const errori = [];
  const liste = await Promise.all(gruppi.map(async g => {
    const filtro = 'or=(' + g.map(c => 'blog.ilike.' + c).join(',') + ')';
    try {
      const righe = await leggi('links', 'select=id,titolo,image,dataevento,data_fine,text_time,evento,blog,url,page_slug,links_localita(ordine,province(id,nome,detail_url),comuni(id,nome,detail_url),frazioni(id,nome,detail_url))&' + encodeURI(filtro)
        + '&order=dataevento.desc.nullslast&limit=' + limite);
      return righe.filter(r => r.url || r.page_slug);
    } catch (e) {
      errori.push(String(e.message || e).slice(0, 200).replace(/-->/g, '--'));
      return [];
    }
  }));
  // Pubblicazioni senza immagine propria: usa le immagini dei contenuti che le citano via id_comunicato
  try {
    const senza = [];
    liste.forEach(l => l.forEach(r => { if (NORM(r.blog) === 'PUBBLICAZIONI' && !String(r.image || '').trim() && r.id) senza.push(r); }));
    if (senza.length) {
      const ids = Array.from(new Set(senza.map(r => String(r.id).replace(/"/g, '')))).map(x => '"' + x + '"').join(',');
      const citanti = await leggi('links', 'select=id_comunicato,image&image=not.is.null&id_comunicato=in.(' + encodeURIComponent(ids) + ')&order=dataevento.desc.nullslast');
      senza.forEach(r => {
        r.correlati = citanti.filter(c => c.id_comunicato === r.id && String(c.image || '').trim()).map(c => c.image).slice(0, 4);
      });
    }
  } catch (e) {
    errori.push('correlati: ' + String(e.message || e).slice(0, 120).replace(/-->/g, '--'));
  }
  try {
    await segnaExtra([].concat.apply([], liste));
  } catch (e) {
    errori.push('extra: ' + String(e.message || e).slice(0, 120).replace(/-->/g, '--'));
  }
  liste.errori = errori;
  return liste;
}

export async function trovaLinkPerSlug(slug) {
  const r = await leggi('links', 'page_slug=eq.' + encodeURIComponent(slug) + '&select=id,url,blog,page_slug&limit=1');
  return r[0] || null;
}

export async function getLocalitaConPiuOpere(limite = 15) {
  const query = 'select=chiave,n,tipo,id,nome&order=n.desc&limit=' + limite;
  return await leggi('v_segnalazioni_count', query);
}
// Aggiunge a ogni località la prima foto (non PDF) della tabella `immagini`, nel campo `foto`.
// Una sola richiesta per tutte le località; se fallisce restituisce la lista invariata.
const COLL_IMMAGINI = { provincia: 'province', comune: 'comuni', frazione: 'frazioni' };
export async function aggiungiFotoLocalita(localita) {
  if (!localita || !localita.length) return localita || [];
  try {
    const ids = Array.from(new Set(localita.map(l => '"' + String(l.id).replace(/"/g, '') + '"'))).join(',');
    const righe = await leggi('immagini', 'select=ref_collection,ref_id,url,tipo,ordine&ref_collection=in.(province,comuni,frazioni)&ref_id=in.(' + encodeURIComponent(ids) + ')&order=ordine.asc');
    localita.forEach(l => {
      const coll = COLL_IMMAGINI[l.tipo];
      const r = righe.find(x => x.ref_collection === coll && String(x.ref_id) === String(l.id) && x.tipo !== 'pdf' && String(x.url || '').trim());
      if (r) l.foto = r.url;
    });
  } catch (e) {
    console.error('Foto località:', e);
  }
  return localita;
}
// ─── FUNZIONI PER LA MODALE LOCALITA ───

export async function getLocalitaDettaglio(tipo, idOrSlug) {
  const TABLE = { provincia: 'province', comune: 'comuni', frazione: 'frazioni' };
  const tabella = TABLE[tipo];
  if (!tabella) return null;

  try {
    let righe = await leggi(tabella, 'id=eq.' + encodeURIComponent(idOrSlug) + '&select=*');
    if (!righe || righe.length === 0) {
      righe = await leggi(tabella, 'slug=eq.' + encodeURIComponent(idOrSlug) + '&select=*');
    }
    if (!righe || righe.length === 0) return null;

    const localita = righe[0];

    // Arricchimento: provincia (sigla) per comuni; comune (nome) + provincia (sigla) per frazioni
    if (tipo === 'comune' && localita.provincia_id) {
      const prov = await leggi('province', 'id=eq.' + encodeURIComponent(localita.provincia_id) + '&select=sigla&limit=1');
      localita.provincia = prov[0]?.sigla || '';
    }
    if (tipo === 'frazione') {
      if (localita.comune_id) {
        const com = await leggi('comuni', 'id=eq.' + encodeURIComponent(localita.comune_id) + '&select=nome,provincia_id&limit=1');
        localita.comune = com[0]?.nome || '';
        if (com[0]?.provincia_id) {
          const prov = await leggi('province', 'id=eq.' + encodeURIComponent(com[0].provincia_id) + '&select=sigla&limit=1');
          localita.provincia = prov[0]?.sigla || '';
        }
      }
    }

    // Foto principale
    const foto = await leggi('immagini',
      'ref_collection=eq.' + tabella + '&ref_id=eq.' + encodeURIComponent(localita.id) + '&order=ordine.asc&limit=1'
    );
    if (foto && foto.length > 0) localita.foto = foto[0].url;

    return localita;
  } catch (e) {
    console.error('Errore getLocalitaDettaglio:', e);
    return null;
  }
}


export async function getSegnalazioniPerLocalita(tipo, id) {
  try {

    // 1. Individua il campo ID corretto nella vista espansa
    const campiLocalita = {
      provincia: 'provincia_id',
      comune: 'comune_id',
      frazione: 'frazione_id'
    };

    const campo = campiLocalita[tipo];

    if (!campo) {
      console.error('Tipo di località non valido:', tipo);
      return { opere: [], biblioteche: [] };
    }

    // 2. Recupera gli ID delle segnalazioni associate
    // alla località, utilizzando il suo ID e non il nome
    const associazioni = await leggi(
      'v_segnalazioni_localita_espansa',
      `select=segnalazione_id&${campo}=eq.${encodeURIComponent(id)}`
    );

    if (!associazioni || associazioni.length === 0) {
      return { opere: [], biblioteche: [] };
    }

    // Elimina eventuali duplicati
    const idsUnici = [
      ...new Set(
        associazioni
          .map(r => r.segnalazione_id)
          .filter(Boolean)
      )
    ];

    if (idsUnici.length === 0) {
      return { opere: [], biblioteche: [] };
    }

    // 3. Recupera i dati completi dalla vista unificata.
    // IMPORTANTE: stesso criterio della vista dei conteggi:
    // stato NULL oppure accettata.
    const listaIds = idsUnici
      .map(x => `"${String(x).replace(/"/g, '')}"`)
      .join(',');

    const segnalazioni = await leggi(
      'v_segnalazioni_unificate',
      `select=*&id=in.(${encodeURIComponent(listaIds)})&or=(stato.is.null,stato.eq.accettata)`
    );

    // 4. Separa opere e biblioteche
    const opere = segnalazioni.filter(
      s => s.tipo_record === 'opera'
    );

    const biblioteche = segnalazioni.filter(
      s => s.tipo_record === 'biblioteca'
    );

    // 5. Recupera le immagini delle opere
    if (opere.length > 0) {

      const opIds = opere
        .map(o => `"${o.id}"`)
        .join(',');

      const imgsOp = await leggi(
        'immagini',
        `ref_collection=eq.segnalazioni_opere&ref_id=in.(${encodeURIComponent(opIds)})&order=ordine.asc`
      );

      opere.forEach(o => {
        const img = imgsOp.find(
          i => String(i.ref_id) === String(o.id) && i.tipo !== 'pdf'
        );

        o.foto = img ? img.url : null;
      });
    }

    // 6. Recupera le immagini delle biblioteche
    if (biblioteche.length > 0) {

      const bibIds = biblioteche
        .map(b => `"${b.id}"`)
        .join(',');

      const imgsBib = await leggi(
        'immagini',
        `ref_collection=eq.segnalazioni_biblioteche&ref_id=in.(${encodeURIComponent(bibIds)})&order=ordine.asc`
      );

      biblioteche.forEach(b => {
        const img = imgsBib.find(
          i => String(i.ref_id) === String(b.id) && i.tipo !== 'pdf'
        );

        b.foto = img ? img.url : null;
      });
    }

    return { opere, biblioteche };

  } catch (e) {
    console.error('Errore getSegnalazioniPerLocalita:', e);
    return { opere: [], biblioteche: [] };
  }
}
// ─── LOCALITÀ (pagina di dettaglio) ───

const TABLE_LOCALITA = { provincia: 'province', comune: 'comuni', frazione: 'frazioni' };

export async function getLocalitaPerId(id) {
  for (const [tipo, tabella] of Object.entries(TABLE_LOCALITA)) {
    const righe = await leggi(tabella, 'id=eq.' + encodeURIComponent(id) + '&select=*&limit=1');
    if (righe && righe.length > 0) {
      const loc = righe[0];
      if (tipo === 'comune' && loc.provincia_id) {
        const prov = await leggi('province', 'id=eq.' + encodeURIComponent(loc.provincia_id) + '&select=nome,sigla,slug&limit=1');
        loc.provincia_nome = prov[0]?.nome || '';
        loc.provincia_sigla = prov[0]?.sigla || '';
        loc.provincia_slug = prov[0]?.slug || '';
      }
      if (tipo === 'frazione' && loc.comune_id) {
        const com = await leggi('comuni', 'id=eq.' + encodeURIComponent(loc.comune_id) + '&select=nome,provincia_id,slug&limit=1');
        loc.comune_nome = com[0]?.nome || '';
        loc.comune_slug = com[0]?.slug || '';
        if (com[0]?.provincia_id) {
          const prov = await leggi('province', 'id=eq.' + encodeURIComponent(com[0].provincia_id) + '&select=nome,sigla,slug&limit=1');
          loc.provincia_nome = prov[0]?.nome || '';
          loc.provincia_sigla = prov[0]?.sigla || '';
          loc.provincia_slug = prov[0]?.slug || '';
        }
      }
      return { tipo, ...loc };
    }
  }
  return null;
}

export async function getImmaginiLocalita(tipo, id, limite = 3) {
  const coll = TABLE_LOCALITA[tipo];
  if (!coll) return [];
  const righe = await leggi('immagini',
    'select=url,didascalia,tipo,ordine&ref_collection=eq.' + coll +
    '&ref_id=eq.' + encodeURIComponent(id) +
    '&order=ordine.asc&limit=' + limite
  );
  return (righe || []).filter(r => r.tipo !== 'pdf' && String(r.url || '').trim());
}

export async function getEventiLocalita(tipo, id, opzioni) {
  opzioni = opzioni || {};
  const filtro = opzioni.filtro || 'tutti'; // 'tutti' | 'attuali' | 'passati'

  const campo = { provincia: 'provincia_id', comune: 'comune_id', frazione: 'frazione_id' }[tipo];
  if (!campo) return [];

  const assoc = await leggi('v_links_localita_espansa',
    'select=link_id&' + campo + '=eq.' + encodeURIComponent(id)
  );
  const ids = [...new Set((assoc || []).map(r => r.link_id).filter(Boolean))];
  if (ids.length === 0) return [];

  const listaIds = ids.map(x => `"${String(x).replace(/"/g, '')}"`).join(',');
  const oggi = new Date().toISOString().slice(0, 10);

  let filtroData = '';
  let order = '&order=data_eff.asc.nullslast';
  if (filtro === 'attuali') {
    filtroData = '&data_eff=gte.' + oggi;
  } else if (filtro === 'passati') {
    filtroData = '&data_eff=lt.' + oggi;
    order = '&order=data_eff.desc.nullslast';
  }

  const eventi = await leggi('v_links_eventi_eff',
    'select=id,titolo,url,dataevento,data_fine,data_eff,in_corso,text_time,evento,blog,page_slug,image,content,' +
    'links_localita(ordine,province(id,nome,sigla,detail_url),comuni(id,nome,detail_url),frazioni(id,nome,detail_url))' +
    '&id=in.(' + encodeURIComponent(listaIds) + ')' +
    '&blog=neq.PUBBLICAZIONI' +
    filtroData +
    order
  );
  return eventi || [];
}

// Prepara un evento per il rendering (SSR e API), con la stessa logica di footer unificato
export function preparaEventoLocalita(e, oggiIso) {
  if (!e) return null;

  const oggi = String(oggiIso || new Date().toISOString().slice(0, 10));

  const dataIni = e.dataevento ? String(e.dataevento) : '';
  const dataFin = e.data_fine ? String(e.data_fine) : '';
  const dataEff = e.data_eff ? String(e.data_eff) : (dataFin || dataIni);

  const passato = !!(dataEff && dataEff < oggi);
  const inCorso = e.in_corso === true;

  function fmtIt(iso) {
    if (!iso) return '';
    const p = String(iso).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
  }
  const dataIniIt = fmtIt(dataIni);
  const dataFinIt = fmtIt(dataFin);

  let displayDate = '';
  if (e.text_time) {
    displayDate = String(e.text_time);
  } else if (inCorso) {
    displayDate = dataFinIt ? ('In corso fino al ' + dataFinIt) : ('Oggi, ' + dataIniIt);
  } else if (dataFin && dataFin !== dataIni) {
    displayDate = (dataIniIt ? ('dal ' + dataIniIt + ' ') : '') + 'al ' + dataFinIt;
  } else {
    displayDate = dataIniIt || dataFinIt;
  }

  let txt = '';
  if (e.content) {
    txt = String(e.content).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const maxTxt = 180;
  const testoShort = txt.length > maxTxt ? txt.slice(0, maxTxt).replace(/\s+\S*$/, '') + '…' : txt;

  const blogStr = String(e.blog || '');
  let festivalBadge = '';
  if (/^FESTIVAL/i.test(blogStr)) {
    const pos = blogStr.indexOf('20');
    const anno = (pos !== -1 && blogStr.length >= pos + 4) ? blogStr.substring(pos, pos + 4) : '';
    festivalBadge = 'Evento del Festival Culturale dei Borghi Rurali della Laga' + (anno ? ' ' + anno : '');
  }

  const mostraBadgeSvolto = passato && !inCorso && !e.text_time && e.evento !== false;

  return {
    id: e.id,
    titolo: e.titolo || '',
    url: e.url || '',
    image: e.image || '',
    passato,
    inCorso,
    displayDate,
    testoShort,
    festivalBadge,
    mostraBadgeSvolto
  };
}

export async function getLocalitaSorelle(localita, opzioni) {
  if (!localita || !localita.tipo) return [];

  const limit = (opzioni && opzioni.limit) ? Number(opzioni.limit) : null;
  const offset = (opzioni && opzioni.offset) ? Number(opzioni.offset) : 0;
  const qRaw = (opzioni && opzioni.q) ? String(opzioni.q).trim() : '';

  let pag = '';
  if (limit) pag += '&limit=' + limit + '&offset=' + offset;
  if (qRaw) pag += '&nome=' + encodeURIComponent('ilike.%' + qRaw + '%');

  if (localita.tipo === 'provincia') {
    return await leggi('province', 'select=id,nome,sigla,slug,detail_url&order=nome.asc' + pag);
  }
  if (localita.tipo === 'comune' && localita.provincia_id) {
    return await leggi('comuni',
      'select=id,nome,slug,detail_url&provincia_id=eq.' + encodeURIComponent(localita.provincia_id) + '&order=nome.asc' + pag
    );
  }
  if (localita.tipo === 'frazione' && localita.comune_id) {
    return await leggi('frazioni',
      'select=id,nome,slug,detail_url&comune_id=eq.' + encodeURIComponent(localita.comune_id) + '&order=nome.asc' + pag
    );
  }
  return [];
}
// Aggiunge a ogni località sorella il primo "figlio" in ordine alfabetico:
// - se tipoCorrente === 'provincia' → primo comune di quella provincia
// - se tipoCorrente === 'comune'   → prima frazione di quel comune
// Il campo aggiunto è `primoFiglio: { id, nome, tipo }` oppure null.
// Aggiunge a ogni località sorella il primo "figlio" in ordine alfabetico:
// - se tipoCorrente === 'provincia' → primo comune di quella provincia
// - se tipoCorrente === 'comune'   → prima frazione di quel comune
// Il campo aggiunto è `primoFiglio: { id, nome, slug, tipo }` oppure null.
export async function aggiungiPrimoFiglio(sorelle, tipoCorrente) {
  if (!sorelle || !sorelle.length) return sorelle || [];

  if (tipoCorrente === 'provincia') {
    try {
      const ids = Array.from(new Set(sorelle.map(s => '"' + String(s.id).replace(/"/g, '') + '"'))).join(',');
      const righe = await leggi('comuni',
        'select=provincia_id,id,nome,slug&provincia_id=in.(' + encodeURIComponent(ids) + ')&order=nome.asc'
      );
      const primo = {};
      (righe || []).forEach(r => {
        const k = String(r.provincia_id);
        if (!primo[k]) primo[k] = r;
      });
      sorelle.forEach(s => {
        const p = primo[String(s.id)];
        s.primoFiglio = p ? { id: p.id, nome: p.nome, slug: p.slug || '', tipo: 'comune' } : null;
      });
    } catch (e) {
      console.error('aggiungiPrimoFiglio (province):', e);
      sorelle.forEach(s => { s.primoFiglio = null; });
    }
    return sorelle;
  }

  if (tipoCorrente === 'comune') {
    try {
      const ids = Array.from(new Set(sorelle.map(s => '"' + String(s.id).replace(/"/g, '') + '"'))).join(',');
      const righe = await leggi('frazioni',
        'select=comune_id,id,nome,slug&comune_id=in.(' + encodeURIComponent(ids) + ')&order=nome.asc'
      );
      const prima = {};
      (righe || []).forEach(r => {
        const k = String(r.comune_id);
        if (!prima[k]) prima[k] = r;
      });
      sorelle.forEach(s => {
        const p = prima[String(s.id)];
        s.primoFiglio = p ? { id: p.id, nome: p.nome, slug: p.slug || '', tipo: 'frazione' } : null;
      });
    } catch (e) {
      console.error('aggiungiPrimoFiglio (comuni):', e);
      sorelle.forEach(s => { s.primoFiglio = null; });
    }
    return sorelle;
  }

  sorelle.forEach(s => { s.primoFiglio = null; });
  return sorelle;
}
export async function getLocalitaBySlug(provinciaSlug, comuneSlug, frazioneSlug) {
  if (!provinciaSlug) return null;
  const prov = await leggi('province', 'slug=eq.' + encodeURIComponent(provinciaSlug) + '&select=*&limit=1');
  if (!prov || !prov[0]) return null;
  const p = prov[0];
  if (!comuneSlug) return { tipo: 'provincia', ...p };

  const com = await leggi('comuni', 'slug=eq.' + encodeURIComponent(comuneSlug) + '&provincia_id=eq.' + encodeURIComponent(p.id) + '&select=*&limit=1');
  if (!com || !com[0]) return null;
  const c = com[0];
  if (!frazioneSlug) return {
    tipo: 'comune', ...c,
    provincia_nome: p.nome,
    provincia_sigla: p.sigla,
    provincia_slug: p.slug
  };

  const fraz = await leggi('frazioni', 'slug=eq.' + encodeURIComponent(frazioneSlug) + '&comune_id=eq.' + encodeURIComponent(c.id) + '&select=*&limit=1');
  if (!fraz || !fraz[0]) return null;
  const f = fraz[0];
  return {
    tipo: 'frazione', ...f,
    comune_nome: c.nome,
    comune_slug: c.slug,
    provincia_nome: p.nome,
    provincia_sigla: p.sigla,
    provincia_slug: p.slug
  };
}
export async function getPaginaSito(slug) {
  const righe = await leggi('links',
    'blog=eq.SITO&page_slug=eq.' + encodeURIComponent(slug) +
    '&select=' + CAMPI_LINK + '&limit=1'
  );
  const link = righe && righe[0];
  if (!link) return null;

  const pag = await leggi('pagine',
    'link_id=eq.' + encodeURIComponent(link.id) + '&select=slug,html&limit=1'
  );
  const html = (pag && pag[0] && pag[0].html) || '';
  return { link, html };
}
export async function getImmaginiComunicatoCorrelate(idComunicato) {
  if (!idComunicato) return [];
  const righe = await leggi('links',
    'id_comunicato=eq.' + encodeURIComponent(idComunicato) +
    '&image=not.is.null&order=dataevento.asc' +
    '&select=id,image,url,titolo&limit=4'
  );
  return (righe || []).filter(r => String(r.image || '').trim() !== '');
}