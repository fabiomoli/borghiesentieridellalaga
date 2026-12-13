// lib/renderer.js
// Motore di rendering condiviso: usa DVE (no eval, compatibile Workers)

import DVE from 'https://cdn.jsdelivr.net/npm/@neabyte/dve/dist/index.mjs';

const dve = new DVE();

export function renderTemplate(templateString, dati) {
  return dve.renderString(templateString, dati);
}