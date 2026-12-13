// lib/renderer.js
// Motore di rendering condiviso: usa Eta da CDN.
// Funziona sia nel Worker (import remoto supportato da Cloudflare)
// sia nel browser (import remoto supportato dai browser moderni).

import { Eta } from 'https://cdn.jsdelivr.net/npm/eta@4/+esm';

const eta = new Eta({ autoEscape: true });

export function renderTemplate(templateString, dati) {
  return eta.renderString(templateString, dati);
}