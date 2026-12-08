import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// Inseriamo il CSS necessario per le pillole e i blocchi footer
const CSS_FOOTER = `
  .bsl-loc-wrap { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0; justify-content: center; }
  .bsl-loc-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 999px; font-size: 13px; font-weight: 500; text-decoration: none; }
  .bsl-loc-pill.tipo-provincia { background: #fce4ec; color: #880e4f; border: 1px solid #f48fb1; }
  .bsl-loc-pill.tipo-comune { background: #e3f2fd; color: #1565c0; border: 1px solid #90caf9; }
  .bsl-loc-pill.tipo-frazione { background: #e8f5e9; color: #2e7d32; border: 1px solid #a5d6a7; }
  
  .bsl-footer-section { margin-top: 40px; padding-top: 30px; border-top: 2px solid #eee; }
  .bsl-footer-section h2 { font-family: 'Josefin Sans', sans-serif; font-size: 32px; color: #00838f; text-align: center; margin-bottom: 20px; }
  
  /* Modale Località */
  #bsl-loc-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.55); z-index: 100010; display: none; align-items: center; justify-content: center; padding: 16px; }
  #bsl-loc-backdrop.open { display: flex; }
  #bsl-loc-modal { background: #fff; border-radius: 14px; width: min(780px, 96vw); max-height: 94vh; overflow-y: auto; position: relative; }
  #bsl-loc-close { position: absolute; top: 10px; right: 10px; background: #fff; border: 1px solid #ccc; border-radius: 50%; width: 34px; height: 34px; cursor: pointer; z-index: 99; }
  #bsl-loc-content { padding: 20px 24px; }
`;

// Inietta CSS se non presente
if (!document.getElementById('bsl-footer-style')) {
  const style = document.createElement('style');
  style.id = 'bsl-footer-style';
  style.textContent = CSS_FOOTER;
  document.head.appendChild(style);
}

const ICONS = {
  frazione: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><polygon points="12,2 2,11 22,11" fill="#d32f2f"/><rect x="5" y="11" width="14" height="11" fill="#fbc02d"/><rect x="10" y="16" width="4" height="6" fill="#795548"/></svg>',
  comune: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><rect x="5" y="2" width="14" height="20" fill="#1976d2"/><rect x="7" y="5" width="2" height="2" fill="#fff"/><rect x="11" y="5" width="2" height="2" fill="#fff"/><rect x="15" y="5" width="2" height="2" fill="#fff"/><rect x="7" y="9" width="2" height="2" fill="#fff"/><rect x="11" y="9" width="2" height="2" fill="#fff"/><rect x="15" y="9" width="2" height="2" fill="#fff"/><rect x="7" y="13" width="2" height="2" fill="#fff"/><rect x="11" y="13" width="2" height="2" fill="#fff"/><rect x="15" y="13" width="2" height="2" fill="#fff"/><rect x="10" y="18" width="4" height="4" fill="#fff"/></svg>',
  provincia: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><circle cx="12" cy="12" r="10" fill="#29b6f6"/><ellipse cx="12" cy="12" rx="4" ry="10" stroke="#fff" stroke-width="1.5" fill="none"/><line x1="2" y1="12" x2="22" y2="12" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="7" x2="20" y2="7" stroke="#fff" stroke-width="1.5"/><line x1="4" y1="17" x2="20" y2="17" stroke="#fff" stroke-width="1.5"/></svg>',
  manuale: '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align: middle;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#e53935"/><circle cx="12" cy="9" r="3" fill="#fff"/></svg>'
};

export function iniettaFooter(evento, containerTarget) {
  // 1. Normalizza località
  const localita = [];
  const arr = Array.isArray(evento.links_localita) ? evento.links_localita : [];
  arr.sort((a, b) => (a.ordine || 0) - (b.ordine || 0)).forEach(ll => {
    if (ll.frazioni) localita.push({ tipo: 'frazione', id: ll.frazioni.id, nome: ll.frazioni.nome, sigla: ll.frazioni.comuni?.province?.sigla || '', url: ll.frazioni.detail_url });
    else if (ll.comuni) localita.push({ tipo: 'comune', id: ll.comuni.id, nome: ll.comuni.nome, sigla: ll.comuni.province?.sigla || '', url: ll.comuni.detail_url });
    else if (ll.province) localita.push({ tipo: 'provincia', id: ll.province.id, nome: ll.province.nome, sigla: ll.province.sigla || '', url: ll.province.detail_url });
  });
  if (evento.localita_manuale && evento.localita_manuale.trim() !== '') {
    localita.push({ tipo: 'manuale', id: 'manuale', nome: evento.localita_manuale.trim(), sigla: '', url: null });
  }

  // 2. Crea le pillole
  let pillsHtml = '';
  if (localita.length > 0) {
    pillsHtml = '<div class="bsl-loc-wrap">';
    localita.forEach(l => {
      const iconSvg = ICONS[l.tipo] || ICONS.manuale;
      const nomeCompleto = l.nome + (l.sigla ? ` (${l.sigla})` : '');
      if (l.tipo === 'manuale' || l.url) {
        pillsHtml += `<a href="${l.url || 'javascript:void(0)'}" class="bsl-loc-pill tipo-${l.tipo}">${iconSvg} <span>${nomeCompleto}</span></a>`;
      } else {
        pillsHtml += `<a href="javascript:void(0)" class="bsl-loc-pill tipo-${l.tipo}" onclick="apriModaleLocalita('${l.tipo}', '${l.id}')">${iconSvg} <span>${nomeCompleto}</span></a>`;
      }
    });
    pillsHtml += '</div>';
  }

  // 3. Crea i blocchi footer (Testimonianze, Rassegna, Galleria, Generico)
  let footerHtml = '';
  const blocchi = [
    { html: evento.generic_html, titolo: 'Approfondimento' },
    { html: evento.testimonianze_html, titolo: 'Testimonianze' },
    { html: evento.rassegna_stampa_html, titolo: 'Rassegna stampa' },
    { html: evento.galleria_evento_html, titolo: "Com'è andata" }
  ];

  blocchi.forEach(b => {
    if (b.html && b.html.trim() !== '') {
      footerHtml += `<div class="bsl-footer-section"><h2>${b.titolo}</h2>${b.html}</div>`;
    }
  });

  // 4. Inserisci tutto nel contenitore
  if (containerTarget) {
    // Inserisce le pillole prima del contenuto dell'articolo
    if (pillsHtml) {
      const pillContainer = document.createElement('div');
      pillContainer.innerHTML = pillsHtml;
      containerTarget.insertBefore(pillContainer, containerTarget.firstChild);
    }
    // Inserisce i footer alla fine del contenuto
    if (footerHtml) {
      containerTarget.insertAdjacentHTML('beforeend', footerHtml);
    }
  }

  // 5. Crea la modale per le località (se non esiste già)
  if (!document.getElementById('bsl-loc-backdrop')) {
    const modalHTML = `
      <div id="bsl-loc-backdrop">
        <div id="bsl-loc-modal">
          <button id="bsl-loc-close" onclick="document.getElementById('bsl-loc-backdrop').classList.remove('open')">×</button>
          <div id="bsl-loc-content">Caricamento...</div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
  }
}

// Funzione globale per aprire la modale (chiamata dalle pillole)
window.apriModaleLocalita = async function(tipo, id) {
  const map = { comune: 'comuni', frazione: 'frazioni', provincia: 'province' };
  const tabella = map[tipo] || tipo;
  const backdrop = document.getElementById('bsl-loc-backdrop');
  const content = document.getElementById('bsl-loc-content');
  
  backdrop.classList.add('open');
  content.innerHTML = 'Caricamento...';

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${tabella}?id=eq.${id}&select=*`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    const data = await res.json();
    
    if (data && data[0]) {
      const d = data[0];
      let html = `<h2>${d.nome}</h2>`;
      if (d.testo) html += `<div class="bsl-loc-text">${d.testo.replace(/\n/g, '<br>')}</div>`;
      if (d.html) html += `<div>${d.html}</div>`;
      content.innerHTML = html;
    } else {
      content.innerHTML = 'Dettagli non trovati.';
    }
  } catch (e) {
    content.innerHTML = 'Errore di caricamento.';
  }
};