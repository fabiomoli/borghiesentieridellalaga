import { Liquid } from '../../vendor/liquid.browser.mjs';

// Crea un renderer a partire dal testo del template.
function preparaDatiSidebar(cardsLocalita) {
    return {
      cardsLocalita: cardsLocalita
    };
}
export function creaSidebarLocalitaLiquid(template) {
  const engine = new Liquid();

  // Il parsing viene eseguito una sola volta.
  const parsedTemplate = engine.parse(template);

  // La funzione restituita genera le singole card.
  return function sidebarLocalitaLiquid(cardsLocalita) {
    if (!cardsLocalita) return '';

    const dati = preparaDatiSidebar(cardsLocalita);

    return engine.renderSync(parsedTemplate, dati);
  };
}