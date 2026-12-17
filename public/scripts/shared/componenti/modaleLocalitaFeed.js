import { SITE } from '../config.js';
import { html, raw } from '../html.js';
export function modaleLocalitaFeed(p) {
  const loc = p.localita;
  const imgFallback = SITE.immagineDefault || 'https://res.cloudinary.com/diqe1lbox/image/upload/v1784743885/paese-montagna-placeholder_re7c5k.svg';
  
  // Hero
  // Hero
  const heroImg = loc.foto
  ? loc.foto.replace(
      '/image/upload/',
      '/image/upload/f_auto,q_auto,w_1000,c_limit/'
    )
  : imgFallback;
  /*const heroImg = loc.foto 
    ? `https://wsrv.nl/?url=${encodeURIComponent(loc.foto)}&w=800&output=webp&q=80&default=${encodeURIComponent(loc.foto)}` 
    : imgFallback; */

  // Metadati
  let metaHtml = html``;
  if (loc.sigla) {
    metaHtml = html`${metaHtml}<div><div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#aaa;margin-bottom:2px;">Sigla</div><div style="font-size:13px;color:#333;">${loc.sigla}</div></div>`;
  }
  if (loc.provincia) {
    metaHtml = html`${metaHtml}<div><div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#aaa;margin-bottom:2px;">Provincia</div><div style="font-size:13px;color:#333;">${loc.provincia}</div></div>`;
  }
  if (loc.comune) {
    metaHtml = html`${metaHtml}<div><div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:#aaa;margin-bottom:2px;">Comune</div><div style="font-size:13px;color:#333;">${loc.comune}</div></div>`;
  }
  if (loc.sigla || loc.provincia || loc.comune) {
    metaHtml = html`<div style="display: flex; flex-wrap: wrap; gap: 10px 22px; padding: 14px; background: rgb(248, 248, 252); border-radius: 10px;">${metaHtml}</div>`;
  }

  // Testo
  let testoHtml = html``;
  if (loc.testo) {
    testoHtml = html`<div class="fl-quill-text" style="font-size:15px;line-height:1.7;color:#222;white-space:pre-wrap;">${raw(loc.testo)}</div>`;
  }

  // Lista Opere
  let opereHtml = html``;
  if (p.opere && p.opere.length > 0) {
    for (const op of p.opere) {
      const imgUrl = op.foto ? `https://wsrv.nl/?url=${encodeURIComponent(op.foto)}&w=260&output=webp&q=80` : imgFallback;
      const autoriStr = Array.isArray(op.autori) ? op.autori.join(', ') : (op.autori || '');
      const argomentiStr = Array.isArray(op.argomenti) ? op.argomenti.join(', ') : (op.argomenti || '');
      const sinossiStr = op.sinossi || '';

      opereHtml = html`${opereHtml}
        <div class="fl-segn-card" style="border: 1px solid rgb(232, 224, 204); border-radius: 8px; padding: 10px 14px; margin-bottom: 8px; background: rgb(255, 251, 230); cursor: pointer; display: flex; gap: 12px;">
          <div style="width: 80px; height: 80px; flex-shrink: 0; border-radius: 6px; overflow: hidden; background: #f0f0f0;">
            <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;" alt="">
          </div>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 14px; font-weight: 600; color: rgb(90, 69, 0); margin-bottom: 4px;">${op.titolo || ''}</div>
            ${(autoriStr || op.anno) ? html`<div style="font-size: 12px; color: rgb(136, 136, 136); margin-bottom: 4px;">${autoriStr} ${op.anno ? `(${op.anno})` : ''}</div>` : html``}
            ${argomentiStr ? html`<div style="font-size: 11px; color: rgb(141, 119, 0); margin-bottom: 4px;">${argomentiStr}</div>` : html``}
            ${sinossiStr ? html`<div style="font-size: 12px; color: rgb(85, 85, 85); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${sinossiStr}</div>` : html``}
          </div>
        </div>`;
    }
    opereHtml = html`<div id="segn-opere-list">${opereHtml}</div>`;
  } else {
    opereHtml = html`<div id="segn-opere-list"><div style="text-align:center;padding:20px;color:#888;">Nessuna opera trovata.</div></div>`;
  }

  // Lista Biblioteche
  let biblioHtml = html``;
  if (p.biblioteche && p.biblioteche.length > 0) {
    for (const bib of p.biblioteche) {
      const imgUrl = bib.foto ? `https://wsrv.nl/?url=${encodeURIComponent(bib.foto)}&w=260&output=webp&q=80` : imgFallback;
      const localita = [bib.frazione, bib.comune, bib.provincia].filter(Boolean).join(' · ');
      const coordinate = bib.biblio_latitudine != null && bib.biblio_longitudine != null;
      const mappaUrl = coordinate ? `https://www.google.com/maps?q=${bib.biblio_latitudine},${bib.biblio_longitudine}` : '';

      biblioHtml = html`${biblioHtml}
        <div class="fl-segn-bib-card" style="border:1px solid rgb(184,216,232);border-radius:8px;padding:12px 14px;margin-bottom:12px;background:rgb(238,247,251);display:flex;gap:14px;">
          <div style="width:90px;height:90px;flex-shrink:0;border-radius:6px;overflow:hidden;background:#f0f0f0;">
            <img src="${imgUrl}" style="width:100%;height:100%;object-fit:cover;" alt="">
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:15px;font-weight:700;color:rgb(0,88,120);margin-bottom:7px;">${bib.biblio_nome || ''}</div>
            ${localita ? html`<div style="font-size:12px;color:#52717c;margin-bottom:5px;">📍 ${localita}</div>` : html``}
            ${bib.biblio_indirizzo ? html`<div style="font-size:12px;color:#444;margin-bottom:4px;"><strong>Indirizzo:</strong> ${bib.biblio_indirizzo}${bib.biblio_cap ? ' - ' + bib.biblio_cap : ''}</div>` : html``}
            ${bib.biblio_ente_gestore ? html`<div style="font-size:12px;color:#555;margin-bottom:4px;"><strong>Ente gestore:</strong> ${bib.biblio_ente_gestore}</div>` : html``}
            ${bib.biblio_anno_fondazione ? html`<div style="font-size:12px;color:#555;margin-bottom:4px;"><strong>Anno di fondazione:</strong> ${bib.biblio_anno_fondazione}</div>` : html``}
            ${bib.biblio_orario_apertura ? html`<div style="font-size:12px;color:#555;margin-bottom:4px;">🕒 <strong>Orari:</strong> ${bib.biblio_orario_apertura}</div>` : html``}
            ${bib.biblio_giorni_chiusura ? html`<div style="font-size:12px;color:#555;margin-bottom:4px;"><strong>Chiusura:</strong> ${bib.biblio_giorni_chiusura}</div>` : html``}
            ${bib.biblio_telefono ? html`<div style="font-size:12px;margin-bottom:4px;">☎️ <a href="tel:${bib.biblio_telefono}" style="color:#287b91;">${bib.biblio_telefono}</a></div>` : html``}
            ${bib.biblio_email ? html`<div style="font-size:12px;margin-bottom:4px;">✉️ <a href="mailto:${bib.biblio_email}" style="color:#287b91;">${bib.biblio_email}</a></div>` : html``}
            ${bib.biblio_sito_web ? html`<div style="font-size:12px;margin-bottom:4px;">🌐 <a href="${bib.biblio_sito_web}" target="_blank" rel="noopener noreferrer" style="color:#287b91;">Sito web</a></div>` : html``}
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin:9px 0;">
              ${bib.biblio_sala_studio === true ? html`<span style="font-size:11px;background:#dcefe5;color:#286447;padding:4px 8px;border-radius:12px;">Sala studio</span>` : html``}
              ${bib.biblio_wifi === true ? html`<span style="font-size:11px;background:#dcefe5;color:#286447;padding:4px 8px;border-radius:12px;">Wi-Fi</span>` : html``}
              ${bib.biblio_accesso_disabili === true ? html`<span style="font-size:11px;background:#dcefe5;color:#286447;padding:4px 8px;border-radius:12px;">Accessibile</span>` : html``}
            </div>
            ${bib.biblio_patrimonio_volumi != null ? html`<div style="font-size:12px;color:#666;margin-bottom:4px;">📚 <strong>Patrimonio:</strong> ${bib.biblio_patrimonio_volumi} volumi</div>` : html``}
            ${bib.biblio_patrimonio_note ? html`<div style="font-size:12px;color:#666;margin-bottom:4px;">${bib.biblio_patrimonio_note}</div>` : html``}
            ${bib.biblio_servizi_extra ? html`<div style="font-size:12px;color:#555;margin-top:6px;"><strong>Servizi:</strong> ${bib.biblio_servizi_extra}</div>` : html``}
            ${bib.biblio_note ? html`<div style="font-size:12px;color:#555;margin-top:6px;"><strong>Indicazioni:</strong> ${bib.biblio_note}</div>` : html``}
            ${bib.biblio_referente ? html`<div style="font-size:12px;color:#666;margin-top:8px;"><strong>Referente:</strong> ${bib.biblio_referente}${bib.biblio_referente_tel ? ' · ' + bib.biblio_referente_tel : ''}${bib.biblio_referente_email ? ' · ' + bib.biblio_referente_email : ''}</div>` : html``}
            ${coordinate ? html`<div style="margin-top:9px;font-size:12px;"><a href="${mappaUrl}" target="_blank" rel="noopener noreferrer" style="color:#287b91;font-weight:600;text-decoration:none;">📍 Apri posizione sulla mappa</a></div>` : html``}
          </div>
        </div>`;
    }
    biblioHtml = html`<div id="segn-bib-list" style="display:none;">${biblioHtml}</div>`;
  } else {
    biblioHtml = html`<div id="segn-bib-list" style="display:none;"><div style="text-align:center;padding:20px;color:#888;">Nessuna biblioteca trovata.</div></div>`;
  }

  // Restituisce SOLO il contenuto interno della modale
  return html`
    <div style="position: relative;">
      <div style="width: 100%; height: 260px; background: #f8f8fc; border-radius: 14px 14px 0 0; overflow: hidden; flex-shrink: 0; padding: 6px;">
        <img  src="${heroImg}"  style="width:100%;height:100%;object-fit:cover;display:block;"  loading="eager"  fetchpriority="high"  decoding="async"  alt="${loc.nome}">
      </div>
      <button onclick="document.getElementById('bslg-loc-bd').classList.remove('bslg-open')" style="position:absolute;top:12px;right:12px;background:rgba(0,0,0,0.45);border:none;color:#fff;border-radius:50%;width:32px;height:32px;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;">&times;</button>
    </div>
    <div style="padding: 24px; display: flex; flex-direction: column; gap: 16px;">
      <h2 style="margin: 0px; font-size: 22px; font-weight: 700; color: rgb(17, 17, 17); line-height: 1.25;">${loc.nome}</h2>
      ${metaHtml}
      ${testoHtml}
      <div>
        <div style="display:flex;gap:4px;margin-bottom:14px;border-bottom:2px solid #f0f0f0;">
          <button type="button" class="tab-btn active" data-target="segn-opere-list" style="padding:9px 18px;border:none;background:transparent;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#8d7700;cursor:pointer;border-bottom:2px solid #8d7700;margin-bottom:-2px;font-family:inherit;">📚 Opere <span style="display:inline-block;margin-left:4px;padding:1px 7px;background:#8d7700;color:#fff;border-radius:10px;font-size:10px;">${p.opere ? p.opere.length : 0}</span></button>
          <button type="button" class="tab-btn" data-target="segn-bib-list" style="padding:9px 18px;border:none;background:transparent;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#aaa;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-2px;font-family:inherit;">📖️ Biblioteche <span style="display:inline-block;margin-left:4px;padding:1px 7px;background:#aaa;color:#fff;border-radius:10px;font-size:10px;">${p.biblioteche ? p.biblioteche.length : 0}</span></button>
        </div>
        ${opereHtml}
        ${biblioHtml}
      </div>
    </div>
  `.toString();
}
