
import { Liquid } from '../../vendor/liquid.browser.mjs';

import {
  testoPiano,
  dataIso,
  tipoDa,
  thumbCard,
  urlContenuto,
  localitaCard
} from '../comuni.js';

// Motore Liquid condiviso.
const engine = new Liquid();

// Registro dei componenti.
const componenti = new Map();

// Cache dei template compilati.
const templateCache = new Map();

// Stato del caricamento.
let inizializzazione = null;


/**
 * Registra un componente nel sistema.
 */
export function registraComponente(tipo, configurazione) {
  if (!tipo || !configurazione?.template) {
    throw new Error('popola-liquid: registrazione non valida');
  }

  componenti.set(tipo, configurazione);
  templateCache.delete(tipo);
}


/**
 * Carica e compila tutti i template registrati.
 * Gestisce anche eventuali registrazioni successive.
 */
export async function inizializzaPopolaLiquid() {
  if (inizializzazione) {
    await inizializzazione;
  }

  const daCaricare = [...componenti.entries()]
    .filter(([tipo]) => !templateCache.has(tipo));

  if (!daCaricare.length) return;

  inizializzazione = (async () => {
    for (const [tipo, configurazione] of daCaricare) {
      const risposta = await fetch(configurazione.template);

      if (!risposta.ok) {
        throw new Error(
          `popola-liquid: impossibile caricare ${tipo} (${risposta.status})`
        );
      }

      const sorgente = await risposta.text();

      templateCache.set(tipo, engine.parse(sorgente));
    }
  })();

  try {
    await inizializzazione;
  } finally {
    inizializzazione = null;
  }
}


/**
 * Prepara i dati della card-feed.
 */
function preparaDatiCard(articolo) {
  const data = dataIso(articolo.dataevento);

  const dataFormattata = articolo.text_time
    ? articolo.text_time
    : data
      ? data.split('-').reverse().join('/')
      : '';

  const titolo = testoPiano(articolo.titolo || '');

  const correlati = Array.isArray(articolo.correlati)
    ? articolo.correlati.filter(Boolean)
    : [];

  let classeImg = 'mag-card-img';
  let immagine = '';

  if (articolo.image) {
    immagine = thumbCard(articolo.image);
  } else if (correlati.length) {
    classeImg += ` mag-corr n${Math.min(correlati.length, 4)}`;
  } else {
    classeImg += ' mag-noimg';
  }

  const eComunicato =
    /comunicato\s+stampa/i.test(
      testoPiano(articolo.titolo || '').replace(/\u00a0/g, ' ')
    ) ||
    (
      tipoDa(articolo.blog) === 'pubblicazioni' &&
      /comunicat/i.test(articolo.titolo || '')
    );

  const localitaHtml = localitaCard(articolo) || '';

  const extra = [];

  if (articolo.testimonianze_html?.trim()) {
    extra.push({ id: 'test', label: 'Testimonianze' });
  }

  if (articolo.rassegna_stampa_html?.trim()) {
    extra.push({ id: 'ras', label: 'Rassegna' });
  }

  if (articolo.galleria_evento_html?.trim()) {
    extra.push({ id: 'gal', label: 'Galleria' });
  }

  if (articolo.generic_html?.trim()) {
    let label = 'Extra';

    const m = String(articolo.generic_html).match(
      /<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i
    );

    if (m && testoPiano(m[1])) {
      label = testoPiano(m[1]);
    }

    extra.push({ id: 'gen', label });
  }

  return {
    id: articolo.id,
    titolo,
    titoloOriginale: articolo.titolo || '',
    url: urlContenuto(articolo),
    data: dataFormattata,
    classeImg,
    immagine,
    correlati: correlati.slice(0, 4).map(thumbCard),
    comunicato: eComunicato,
    localitaHtml,
    extra
  };
}


/**
 * Prepara i dati della barra-feed.
 */
function preparaDatiBarra(dati) {
  return {
    titolo: dati.titolo || '',
    feed: dati.feed || '',
    id: dati.id || ''
  };
}


// Registrazione della card.
registraComponente('card-feed', {
  template: '/templates/card-feed.html',
  preparaDati: preparaDatiCard
});


// Registrazione della barra.
registraComponente('barra-feed', {
  template: '/test/public/templates/barra-feed.html',
  preparaDati: preparaDatiBarra
});


/**
 * Renderizza un singolo componente.
 *
 * I figli sono già stati renderizzati dal compositore
 * e vengono consegnati raggruppati per slot.
 */
export function popolaComponente(componente, contenuti = {}) {
  const configurazione = componenti.get(componente.tipo);

  // Contenitore semplice: restituisce l'HTML dei figli.
  if (!configurazione && componente.tipo === 'sidebar-feed') {
    return Object.values(contenuti).flat().join('');
  }

  // Verifica che il componente sia registrato.
  if (!configurazione) {
    throw new Error(
      `popola-liquid: componente "${componente.tipo}" non registrato`
    );
  }

  // Recupera il template compilato.
  const template = templateCache.get(componente.tipo);

  if (!template) {
    throw new Error(
      `popola-liquid: template "${componente.tipo}" non inizializzato`
    );
  }

  // Prepara i dati specifici del componente.
  const dati = configurazione.preparaDati
    ? configurazione.preparaDati(componente.dati || {})
    : (componente.dati || {});

  // Renderizza il template Liquid.
  return engine.renderSync(template, {
    ...dati,
    contenuti
  });
}