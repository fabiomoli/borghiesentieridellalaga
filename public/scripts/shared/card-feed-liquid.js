
import { Liquid } from '../../vendor/liquid.browser.mjs';

import {
  testoPiano,
  dataIso,
  tipoDa,
  thumbCard,
  urlContenuto,
  localitaCard
} from '../comuni.js';

// Prepara i dati dell'articolo per LiquidJS.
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

// Motore LiquidJS.
const engine = new Liquid();
console.log('[LiquidJS DEBUG]', {
  renderSync: typeof engine.renderSync,
  render: typeof engine.render,
  parseAndRenderSync: typeof engine.parseAndRenderSync
});
// Crea il generatore delle card a partire dal template ricevuto.
export function creaCardFeedLiquid(sorgenteTemplate) {
  const templateCompilato = engine.parse(sorgenteTemplate);

  return function cardFeedLiquid(articolo) {
    if (!articolo) return '';

    const dati = preparaDatiCard(articolo);

    const risultato = engine.renderSync(templateCompilato, dati);

    console.log('[LiquidJS RISULTATO]', {
    tipo: typeof risultato,
    promise: !!risultato && typeof risultato.then === 'function'
    });

    return risultato;
    };
}
