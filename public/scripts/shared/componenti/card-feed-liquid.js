import { Liquid } from '../../vendor/liquid.browser.mjs';
import {
  testoPiano,
  dataIso,
  tipoDa,
  thumbCard,
  urlContenuto,
  localitaCard,
  pillolaBlog
} from '../comuni.js';

// Prepara i dati necessari al template.
function preparaDatiCard(articolo) {
  const data = dataIso(articolo.dataevento);

  const text_time = articolo.text_time;
  const dataFormattata = data
      ? data.split('-').reverse().join('/')
      : '';

  const titolo = testoPiano(articolo.titolo || '');
  const correlati = Array.isArray(articolo.correlati)
    ? articolo.correlati.filter(Boolean)
    : [];

  // Immagine
  let classeImg = 'mag-card-img';
  let immagine = '';

  if (articolo.image) {
    immagine = thumbCard(articolo.image);
  } else if (correlati.length) {
    classeImg += ` mag-corr n${Math.min(correlati.length, 4)}`;
  } else {
    classeImg += ' mag-noimg';
  }

  // Watermark comunicato stampa
  const eComunicato =
    /comunicato\s+stampa/i.test(
      testoPiano(articolo.titolo || '').replace(/\u00a0/g, ' ')
    ) ||
    (
      tipoDa(articolo.blog) === 'pubblicazioni' &&
      /comunicat/i.test(articolo.titolo || '')
    );

  // Località: HTML già generato dal componente esistente.
  const localitaHtml = localitaCard(articolo) || '';

  // Località: HTML già generato dal componente esistente.
  const pillolaHtml = pillolaBlog(articolo) || '';

  // Pillole extra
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
  // Countdown data evento lato client
  let cardAttrs = '';
  if (tipoDa(articolo.blog) === 'eventi'
      && articolo.evento !== false
      && !(articolo.text_time && String(articolo.text_time).trim() !== '')
      && articolo.dataevento) {
    cardAttrs = ' data-bsl-evento="1" data-bsl-dataevento="'
      + String(articolo.dataevento).replace(/"/g, '&quot;') + '"';
  }
  return {
    id: articolo.id,
    titolo,
    titoloOriginale: articolo.titolo || '',
    url: urlContenuto(articolo),
    data: dataFormattata,
    text_time: text_time,
    classeImg,
    immagine,
    correlati: correlati.slice(0, 4).map(thumbCard),
    comunicato: eComunicato,
    pillolaHtml,
    localitaHtml,
    extra,
    cardAttrs
  };
}

// Crea un renderer a partire dal testo del template.
export function creaCardFeedLiquid(template) {
  const engine = new Liquid();

  // Il parsing viene eseguito una sola volta.
  const parsedTemplate = engine.parse(template);

  // La funzione restituita genera le singole card.
  return function cardFeedLiquid(articolo) {
    if (!articolo) return '';

    const dati = preparaDatiCard(articolo);

    return engine.renderSync(parsedTemplate, dati);
  };
}