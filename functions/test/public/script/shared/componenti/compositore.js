
let progressivo = 0;

/**
 * Crea un nuovo componente.
 */
export function creaComponente(tipo, dati = {}, opzioni = {}) {
  if (!tipo || typeof tipo !== 'string') {
    throw new Error('compositore: tipo di componente non valido');
  }

  return {
    id: opzioni.id || `${tipo}-${++progressivo}`,
    tipo,
    dati,
    genitore: null,
    figli: [],
    slot: opzioni.slot || 'default'
  };
}

/**
 * Crea e inserisce un componente oppure
 * inserisce un componente già esistente.
 *
 * Nuovo componente:
 * aggiungiComponente(genitore, tipo, dati, opzioni)
 *
 * Componente esistente:
 * aggiungiComponente(genitore, componente, opzioni)
 */
export function aggiungiComponente(
  genitore,
  tipoONodo,
  dati = {},
  opzioni = {}
) {
  if (!genitore || !Array.isArray(genitore.figli)) {
    throw new Error('compositore: genitore non valido');
  }

  let nodo;

  if (typeof tipoONodo === 'string') {
    nodo = creaComponente(tipoONodo, dati, opzioni);
  } else {
    nodo = tipoONodo;

    // Nel caso di un nodo già esistente,
    // il terzo parametro contiene le opzioni.
    opzioni = dati || {};

    if (!nodo || !Array.isArray(nodo.figli)) {
      throw new Error('compositore: componente non valido');
    }

    if (nodo.genitore) {
      throw new Error(
        `compositore: il componente "${nodo.id}" è già inserito`
      );
    }
  }

  // Impedisce di inserire un antenato
  // all'interno di uno dei propri discendenti.
  let corrente = genitore;

  while (corrente) {
    if (corrente === nodo) {
      throw new Error('compositore: inserimento circolare non consentito');
    }

    corrente = corrente.genitore;
  }

  nodo.genitore = genitore;

  if (opzioni.slot) {
    nodo.slot = opzioni.slot;
  }

  genitore.figli.push(nodo);

  return nodo;
}

/**
 * Renderizza ricorsivamente l'albero.
 *
 * Il rendering effettivo viene delegato
 * alla funzione esterna ricevuta come parametro.
 */
export function renderComponente(componente, renderizzatore) {
  if (!componente || !Array.isArray(componente.figli)) {
    throw new Error('compositore: componente non valido');
  }

  if (typeof renderizzatore !== 'function') {
    throw new Error('compositore: renderizzatore non fornito');
  }

  function renderNodo(nodo) {
    const contenuti = {};

    // Renderizza prima tutti i figli.
    nodo.figli.forEach(figlio => {
      const htmlFiglio = renderNodo(figlio);
      const slot = figlio.slot || 'default';

      if (!contenuti[slot]) {
        contenuti[slot] = [];
      }

      contenuti[slot].push(htmlFiglio);
    });

    // Consegna al renderizzatore il componente
    // e i contenuti HTML già pronti dei suoi slot.
    return renderizzatore(nodo, contenuti);
  }

  return renderNodo(componente);
}
