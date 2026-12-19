// public/scripts/shared/localita-slug.js
// Utility per generare lo slug SEO e l'URL pubblico di una località.

export function slugLocalita(nome) {
  return String(nome || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function urlLocalita(id, nome) {
  return '/localita/' + encodeURIComponent(id) + '/' + slugLocalita(nome);
}

export function urlLocalitaAssoluto(sitoMagazine, id, nome) {
  return sitoMagazine + urlLocalita(id, nome);
}