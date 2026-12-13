
// lib/card-logic.js
// Prepara i dati per il template card-feed.
// Logica estratta da htmlCardCompatta, ma senza HTML: solo dati.
// lib/card-logic.js
// Prepara i dati per il template card-feed.
// Logica estratta da htmlCardCompatta, ma senza HTML: solo dati.

export function preparaDatiCard(articolo) {
  if (!articolo) return null;

  // Data
  const d = dataIso(articolo.dataevento);
  const data = d ? d.split('-').reverse().join('/') : '';

  // Titolo pulito
  const titolo = esc(testoPiano(articolo.titolo || ''));

  // Immagine / correlati / placeholder
  const correlati = Array.isArray(articolo.correlati) ? articolo.correlati.filter(Boolean) : [];
  let imgHtml = '';
  let classeImg = 'mag-card-img';

  if (articolo.image) {
    imgHtml = '<img src="' + esc(thumbCard(articolo.image)) + '" alt="' + titolo + '" loading="lazy" decoding="async">';
  } else if (correlati.length) {
    classeImg += ' mag-corr n' + Math.min(correlati.length, 4);
    imgHtml = correlati.slice(0, 4).map(u => '<img src="' + esc(thumbCard(u)) + '" alt="" loading="lazy" decoding="async">').join('');
  } else {
    classeImg += ' mag-noimg';
    imgHtml = '<span>\uD83C\uDFD4</span>';
  }

  // Watermark comunicato stampa
  const eComunicato = /comunicato\s+stampa/i.test(testoPiano(articolo.titolo || '').replace(/\u00a0/g, ' ')) || tipoDa(articolo.blog) === 'pubblicazioni' && /comunicat/i.test(articolo.titolo || '');
  if (eComunicato) imgHtml += '<div class="mag-watermark">COMUNICATO STAMPA</div>';

  // URL
  const url = urlContenuto(articolo);

  // Località (HTML delle pillole)
  const localitaHtml = localitaCard(articolo);

  // Extra pills
  const _extra = [];
  if (articolo.testimonianze_html && articolo.testimonianze_html.trim() !== '') _extra.push({ id: 'test', label: 'Testimonianze' });
  if (articolo.rassegna_stampa_html && articolo.rassegna_stampa_html.trim() !== '') _extra.push({ id: 'ras', label: 'Rassegna' });
  if (articolo.galleria_evento_html && articolo.galleria_evento_html.trim() !== '') _extra.push({ id: 'gal', label: 'Galleria' });
  if (articolo.generic_html && articolo.generic_html.trim() !== '') {
    let label = 'Extra';
    const mLabel = String(articolo.generic_html).match(/<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i);
    if (mLabel && testoPiano(mLabel[1])) label = testoPiano(mLabel[1]);
    _extra.push({ id: 'gen', label: label });
  }

  let extraPills = '';
  if (_extra.length > 0) {
    extraPills = '<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; justify-content:center;">';
    _extra.forEach(p => {
      extraPills += `<a href="#" class="mag-extra-pill" data-id="${esc(articolo.id)}" data-titolo="${esc(articolo.titolo)}" data-tipo="${p.id}" style="font-size:9px; font-weight:700; text-transform:uppercase; padding:2px 6px; border-radius:10px; background:#e8f4f0; color:#2d6b54; letter-spacing:0.5px; cursor:pointer; text-decoration:none;">${esc(p.label)}</a>`;
    });
    extraPills += '</div>';
  }

  return { url, titolo, data, classeImg, imgHtml, localitaHtml, extraPills };
}
export function preparaDatiCard(articolo) {
  if (!articolo) return null;

  // Data
  const d = dataIso(articolo.dataevento);
  const data = d ? d.split('-').reverse().join('/') : '';

  // Titolo pulito
  const titolo = esc(testoPiano(articolo.titolo || ''));

  // Immagine / correlati / placeholder
  const correlati = Array.isArray(articolo.correlati) ? articolo.correlati.filter(Boolean) : [];
  let imgHtml = '';
  let classeImg = 'mag-card-img';

  if (articolo.image) {
    imgHtml = '<img src="' + esc(thumbCard(articolo.image)) + '" alt="' + titolo + '" loading="lazy" decoding="async">';
  } else if (correlati.length) {
    classeImg += ' mag-corr n' + Math.min(correlati.length, 4);
    imgHtml = correlati.slice(0, 4).map(u => '<img src="' + esc(thumbCard(u)) + '" alt="" loading="lazy" decoding="async">').join('');
  } else {
    classeImg += ' mag-noimg';
    imgHtml = '<span>\uD83C\uDFD4</span>';
  }

  // Watermark comunicato stampa
  const eComunicato = /comunicato\s+stampa/i.test(testoPiano(articolo.titolo || '').replace(/\u00a0/g, ' ')) || tipoDa(articolo.blog) === 'pubblicazioni' && /comunicat/i.test(articolo.titolo || '');
  if (eComunicato) imgHtml += '<div class="mag-watermark">COMUNICATO STAMPA</div>';

  // URL
  const url = urlContenuto(articolo);

  // Località (HTML delle pillole)
  const localitaHtml = localitaCard(articolo);

  // Extra pills
  const _extra = [];
  if (articolo.testimonianze_html && articolo.testimonianze_html.trim() !== '') _extra.push({ id: 'test', label: 'Testimonianze' });
  if (articolo.rassegna_stampa_html && articolo.rassegna_stampa_html.trim() !== '') _extra.push({ id: 'ras', label: 'Rassegna' });
  if (articolo.galleria_evento_html && articolo.galleria_evento_html.trim() !== '') _extra.push({ id: 'gal', label: 'Galleria' });
  if (articolo.generic_html && articolo.generic_html.trim() !== '') {
    let label = 'Extra';
    const mLabel = String(articolo.generic_html).match(/<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i);
    if (mLabel && testoPiano(mLabel[1])) label = testoPiano(mLabel[1]);
    _extra.push({ id: 'gen', label: label });
  }

  let extraPills = '';
  if (_extra.length > 0) {
    extraPills = '<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; justify-content:center;">';
    _extra.forEach(p => {
      extraPills += `<a href="#" class="mag-extra-pill" data-id="${esc(articolo.id)}" data-titolo="${esc(articolo.titolo)}" data-tipo="${p.id}" style="font-size:9px; font-weight:700; text-transform:uppercase; padding:2px 6px; border-radius:10px; background:#e8f4f0; color:#2d6b54; letter-spacing:0.5px; cursor:pointer; text-decoration:none;">${esc(p.label)}</a>`;
    });
    extraPills += '</div>';
  }

  return { url, titolo, data, classeImg, imgHtml, localitaHtml, extraPills };
}