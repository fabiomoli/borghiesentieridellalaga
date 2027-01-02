import { html, raw } from '../html.js';
import { testoPiano, dataIso, tipoDa, thumbCard, urlContenuto, localitaCard } from '../comuni.js';

export function cardFeed(articolo) {
  if (!articolo) return html``;

  const data = dataIso(articolo.dataevento);
  let dataFormattata;
  if (articolo.text_time)  
    dataFormattata = articolo.text_time;
  else 
    dataFormattata = data ? data.split('-').reverse().join('/') : '';
  const titolo = testoPiano(articolo.titolo || '');
  const correlati = Array.isArray(articolo.correlati) ? articolo.correlati.filter(Boolean) : [];

  // Immagine
  let classeImg = 'mag-card-img';
  let imgHtml;
  if (articolo.image) {
    imgHtml = html`<img src="${thumbCard(articolo.image)}" alt="${titolo}" loading="lazy" decoding="async">`;
  } else if (correlati.length) {
    classeImg += ` mag-corr n${Math.min(correlati.length, 4)}`;
    imgHtml = html`${correlati.slice(0, 4).map(u => html`<img src="${thumbCard(u)}" alt="" loading="lazy" decoding="async">`)}`;
  } else {
    classeImg += ' mag-noimg';
    imgHtml = html`<span>🏔</span>`;
  }

  // Watermark comunicato stampa
  const eComunicato = /comunicato\s+stampa/i.test(testoPiano(articolo.titolo || '').replace(/\u00a0/g, ' '))
    || tipoDa(articolo.blog) === 'pubblicazioni' && /comunicat/i.test(articolo.titolo || '');
  if (eComunicato) imgHtml = html`${imgHtml}<div class="mag-watermark">COMUNICATO STAMPA</div>`;

  // Località (pillole)
  const localitaHtml = raw(localitaCard(articolo));

  // Extra pills
  const _extra = [];
  if (articolo.testimonianze_html && articolo.testimonianze_html.trim() !== '') _extra.push({ id: 'test', label: 'Testimonianze' });
  if (articolo.rassegna_stampa_html && articolo.rassegna_stampa_html.trim() !== '') _extra.push({ id: 'ras', label: 'Rassegna' });
  if (articolo.galleria_evento_html && articolo.galleria_evento_html.trim() !== '') _extra.push({ id: 'gal', label: 'Galleria' });
  if (articolo.generic_html && articolo.generic_html.trim() !== '') {
    let label = 'Extra';
    const m = String(articolo.generic_html).match(/<div\b[^>]*\bid\s*=\s*["']nomeHtml["'][^>]*>([\s\S]*?)<\/div>/i);
    if (m && testoPiano(m[1])) label = testoPiano(m[1]);
    _extra.push({ id: 'gen', label });
  }
  const extraPills = _extra.length > 0
    ? html`<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;justify-content:center;">${_extra.map(p => html`<a href="#" class="mag-extra-pill" data-id="${articolo.id}" data-titolo="${articolo.titolo}" data-tipo="${p.id}" style="font-size:9px;font-weight:700;text-transform:uppercase;padding:2px 6px;border-radius:10px;background:#e8f4f0;color:#2d6b54;letter-spacing:0.5px;cursor:pointer;text-decoration:none;">${p.label}</a>`)}</div>`
    : html``;

  let cardAttrs = '';
  if (tipoDa(articolo.blog) === 'eventi'
      && articolo.evento !== false
      && !(articolo.text_time && String(articolo.text_time).trim() !== '')
      && articolo.dataevento) {
    cardAttrs = ' data-bsl-evento="1" data-bsl-dataevento="'
      + String(articolo.dataevento).replace(/"/g, '&quot;') + '"';
  }

  return html`
    <div class="mag-card"${raw(cardAttrs)}>
      <a href="${urlContenuto(articolo)}" class="mag-card-link" title="${titolo}">
        <div class="${classeImg}">${imgHtml}</div>
        <div class="mag-card-cap">${dataFormattata ? html`<b>${dataFormattata}</b><br>` : html``}${titolo}</div>
      </a>
      ${localitaHtml}
      ${extraPills}
    </div>
  `;
}