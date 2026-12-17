import { Liquid } from '../../vendor/liquid.browser.mjs';

// Crea un renderer a partire dal testo del template.
export function creaDocumentoOsservatorioLiquid(template) {
  if (!template) {
    throw new Error('documento-osservatorio: template non ricevuto');
  }

  const engine = new Liquid();

  // Il parsing viene eseguito una sola volta.
  const parsedTemplate = engine.parse(template);

  // La funzione restituita genera il documento completo.
  return function documentoOsservatorioLiquid(dati) {
    return engine.renderSync(parsedTemplate, dati);
  };
}
