
import { Liquid } from '../../vendor/liquid.browser.mjs';
import { SITE } from '../config.js';

const IMG_FALLBACK = SITE.immagineDefault ||
  'https://res.cloudinary.com/diqe1lbox/image/upload/v1784743885/paese-montagna-placeholder_re7c5k.svg';

// Prepara i dati necessari al template.
function preparaDatiLocalita(localita) {
  const fotoUrl = localita.foto
    ? 'https://wsrv.nl/?url=' +
      encodeURIComponent(localita.foto) +
      '&w=400&output=webp&q=80&default=' +
      encodeURIComponent(localita.foto)
    : IMG_FALLBACK;

  return {
    id: localita.id,
    tipo: localita.tipo,
    nome: localita.nome || '',
    n: localita.n ?? 0,
    etichettaOpere: Number(localita.n) === 1
      ? 'opera'
      : 'opere',
    fotoUrl
  };
}

// Crea un renderer a partire dal testo del template.
export function creaCardLocalitaLiquid(template) {
  const engine = new Liquid();

  // Il parsing viene eseguito una sola volta.
  const parsedTemplate = engine.parse(template);

  // La funzione restituita genera le singole card.
  return function cardLocalitaLiquid(localita) {
    if (!localita) return '';

    const dati = preparaDatiLocalita(localita);

    return engine.renderSync(parsedTemplate, dati);
  };
}
