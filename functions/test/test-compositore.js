
import {
  creaComponente,
  aggiungiComponente,
  renderComponente
} from './public/scripts/shared/componenti/compositore.js';
import {
  inizializzaPopolaLiquid,
  popolaComponente
} from './public/scripts/shared/componenti/popola-liquid.js';

// 1. Creo il documento
const documento = creaComponente('documento-feed');

// 2. Creo la sidebar
const sidebar = aggiungiComponente(
  documento,
  'sidebar-feed'
);

// 3. Creo la barra Blog
const barraBlog = aggiungiComponente(
  sidebar,
  'barra-feed',
  { titolo: 'Dal Blog' }
);

// 4. Inserisco due card nella barra Blog
aggiungiComponente(
  barraBlog,
  'card-feed',
  { titolo: 'Primo articolo' },
  { slot: 'contenuto' }
);

aggiungiComponente(
  barraBlog,
  'card-feed',
  { titolo: 'Secondo articolo' },
  { slot: 'contenuto' }
);

// 5. Creo la barra Festival
const barraFestival = aggiungiComponente(
  sidebar,
  'barra-feed',
  { titolo: 'Dal Festival' }
);

// 6. Inserisco una card nella barra Festival
aggiungiComponente(
  barraFestival,
  'card-feed',
  { titolo: 'Evento del Festival' },
  { slot: 'contenuto' }
);

await inizializzaPopolaLiquid();

const html = renderComponente(documento, popolaComponente);

document.getElementById('risultato').innerHTML = html;

// 7. Genero HTML
const html = renderComponente(documento, renderDiProva);

// 8. Mostro il risultato
document.getElementById('risultato').innerHTML = html;

// Mostro anche l'albero
document.getElementById('struttura').textContent =
  JSON.stringify(documento, (key, value) =>
    key === 'genitore' ? undefined : value
  , 2);
