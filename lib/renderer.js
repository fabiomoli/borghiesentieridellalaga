// lib/renderer.js
// Motore di rendering condiviso: usa DVE (no eval, compatibile Workers)

import DVE from './vendor/dve.js';

const dve = new DVE();

export function renderTemplate(templateString, dati) {
  return dve.renderString(templateString, dati);
}