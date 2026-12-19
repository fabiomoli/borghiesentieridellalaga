import { Liquid } from '../../vendor/liquid.browser.mjs';

export function creaSidebarSorelleLiquid(template) {
  const engine = new Liquid();
  const parsed = engine.parse(template);
  return function (dati) {
    return engine.renderSync(parsed, dati);
  };
}