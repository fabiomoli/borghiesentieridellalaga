document.addEventListener('DOMContentLoaded', () => {
  // Se l'utente clicca su una pillola, apriamo la modale
  window.apriModaleLocalita = async function(tipo, id) {
    const SUPABASE_URL = 'https://qzmhvuctgjvvqtybxmzo.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_DDJ4rscV8KgwsdYVGFJ2RQ_z1Y_ta2Y';
    
    // Crea la modale se non esiste
    let backdrop = document.getElementById('bsl-loc-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'bsl-loc-backdrop';
      backdrop.innerHTML = `
        <div id="bsl-loc-modal">
          <button id="bsl-loc-close" onclick="document.getElementById('bsl-loc-backdrop').classList.remove('open')">×</button>
          <div id="bsl-loc-content">Caricamento...</div>
        </div>`;
      document.body.appendChild(backdrop);
    }

    backdrop.classList.add('open');
    const content = document.getElementById('bsl-loc-content');
    
    const map = { comune: 'comuni', frazione: 'frazioni', provincia: 'province' };
    const tabella = map[tipo] || tipo;

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${tabella}?id=eq.${id}&select=*`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      });
      const data = await res.json();
      
      if (data && data[0]) {
        const d = data[0];
        let html = `<h2>${d.nome}</h2>`;
        if (d.testo) html += `<div style="line-height:1.6; margin-top:12px;">${d.testo.replace(/\n/g, '<br>')}</div>`;
        if (d.html) html += `<div style="margin-top:12px;">${d.html}</div>`;
        content.innerHTML = html;
      } else {
        content.innerHTML = 'Dettagli non trovati.';
      }
    } catch (e) {
      content.innerHTML = 'Errore di caricamento.';
    }
  };
});