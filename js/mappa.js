// mappa.js: disegna una mappa delle stazioni con Leaflet.
// Usa la mappa di base locale mappa/provincia_bergamo.pmtiles (nessun servizio esterno).
// La stessa funzione serve a tre pagine: home (2 stazioni), Stazioni (tutte) e singola stazione.

// Un colore per ciascuna stazione di Bergamo città: lo stesso colore si ritrova nei grafici,
// così si capisce subito a quale stazione appartiene un grafico.
const COLORI_STAZIONI = {
  '583': '#257de0',  // Bergamo v.Meucci (blu)
  '584': '#f47230'   // Bergamo v.Garibaldi (arancione)
};
const COLORE_ALTRE = '#4d5b6a';  // grigio-blu per le altre stazioni della provincia

// Restituisce il colore di una stazione dato il suo idstazione
function coloreStazione(idstazione) {
  return COLORI_STAZIONI[idstazione] || COLORE_ALTRE;
}

// Vero se il dispositivo si usa con le dita (telefono, tablet)
function schermoTouch() {
  return window.matchMedia('(pointer: coarse)').matches;
}

// Crea il testo HTML del fumetto (popup) di una stazione
function testoPopup(stazione, conLink) {
  let html = '<strong>' + stazione.nome + '</strong><br>';
  html += 'Sensori attivi:<ul>';
  for (const s of stazione.sensori) {
    html += '<li>' + nomeInquinante(s.nometiposensore) + ' (' + s.unitamisura + ')</li>';
  }
  html += '</ul>';
  if (conLink) {
    html += '<a href="stazione.html?id=' + stazione.id + '">Apri i dati della stazione</a>';
  }
  return html;
}

// Disegna la mappa.
// - idDiv: l'id del <div> dove disegnarla
// - stazioni: la lista delle stazioni (come in raggruppaPerStazione, ma in lista)
// - opzioni.nomiFissi: true per scrivere sempre il nome accanto al pallino
// - opzioni.conLink: true per mettere nel fumetto il link alla pagina della stazione
// - opzioni.zoom: lo zoom se c'è una sola stazione
function disegnaMappa(idDiv, stazioni, opzioni) {
  const touch = schermoTouch();
  const mappa = L.map(idDiv, {
    maxZoom: 17,  // oltre lo zoom 13 del file la mappa ingrandisce i dati esistenti
    minZoom: 9,   // a zoom 9 si vede già tutta la provincia
    maxBounds: [[45.25, 9.2], [46.25, 10.5]],  // non usciamo dalla provincia di Bergamo
    // Sul telefono un dito fa scorrere la pagina; la mappa si sposta e si ingrandisce con due dita
    dragging: !touch
  });

  // Mappa di base dal file locale (stesse impostazioni di mappa/prova.html)
  protomapsL.leafletLayer({
    url: 'mappa/provincia_bergamo.pmtiles',
    flavor: 'light',
    lang: 'it',
    maxDataZoom: 13,  // deve coincidere con lo zoom massimo del file
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://protomaps.com">Protomaps</a>'
  }).addTo(mappa);

  L.control.scale({ imperial: false }).addTo(mappa);  // scala in km

  const punti = [];  // le coordinate, per inquadrare la mappa su tutte le stazioni
  for (const st of stazioni) {
    // Un cerchio colorato per la stazione, con il fumetto dei sensori
    const pallino = L.circleMarker([st.lat, st.lng], {
      radius: 10,
      color: '#ffffff',             // bordo bianco
      weight: 2,
      fillColor: coloreStazione(st.id),
      fillOpacity: 1
    }).bindPopup(testoPopup(st, opzioni.conLink));
    // Il nome: sopra il pallino, così non esce dal bordo destro su schermi stretti.
    // Se non è fisso compare passando con il mouse.
    pallino.bindTooltip(st.nome, { permanent: opzioni.nomiFissi, direction: 'top', offset: [0, -10] });
    pallino.addTo(mappa);
    punti.push([st.lat, st.lng]);
  }

  // Inquadra le stazioni (se non ce ne sono, centra su Bergamo)
  if (punti.length === 1) {
    mappa.setView(punti[0], opzioni.zoom || 14);
  } else if (punti.length > 1) {
    mappa.fitBounds(punti, { padding: [40, 40], maxZoom: 14 });
  } else {
    mappa.setView([45.6983, 9.6700], 13);
  }
  return mappa;
}
