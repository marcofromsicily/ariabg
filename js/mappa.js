// mappa.js: disegna la mappa delle stazioni nella sezione #mappa.
// Usa Leaflet e la mappa di base locale mappa/provincia_bergamo.pmtiles (nessun servizio esterno).

// Un colore per ciascuna stazione: lo stesso colore si ritrova nei grafici,
// così si capisce subito a quale stazione appartiene un grafico.
const COLORI_STAZIONI = {
  '583': '#257de0',  // Bergamo v.Meucci (blu)
  '584': '#f47230'   // Bergamo v.Garibaldi (arancione)
};
const COLORE_ALTRE = '#666666';  // per eventuali stazioni nuove non previste qui

// Restituisce il colore di una stazione dato il suo idstazione
function coloreStazione(idstazione) {
  return COLORI_STAZIONI[idstazione] || COLORE_ALTRE;
}

// Raggruppa i sensori per stazione.
// Risultato: { '583': { nome, lat, lng, sensori: [proprietà, ...] }, ... }
function raggruppaPerStazione(sensori) {
  const stazioni = {};
  for (const f of sensori) {
    const p = f.properties;  // i campi originali della Regione
    if (!stazioni[p.idstazione]) {
      stazioni[p.idstazione] = {
        id: p.idstazione,
        nome: p.nomestazione,
        // GeoJSON scrive le coordinate come [longitudine, latitudine]
        lng: f.geometry.coordinates[0],
        lat: f.geometry.coordinates[1],
        sensori: []
      };
    }
    stazioni[p.idstazione].sensori.push(p);
  }
  return stazioni;
}

// Crea il testo HTML del fumetto (popup) di una stazione
function testoPopup(stazione) {
  let html = '<strong>' + stazione.nome + '</strong><br>';
  html += 'Sensori attivi:<ul>';
  for (const s of stazione.sensori) {
    html += '<li>' + s.nometiposensore + ' (' + s.unitamisura + ')</li>';
  }
  html += '</ul>';
  return html;
}

// Disegna la mappa. "sensori" è la lista restituita da caricaSensoriBergamo().
function disegnaMappa(sensori) {
  const mappa = L.map('mappa-leaflet', {
    maxZoom: 17,  // oltre lo zoom 13 del file la mappa ingrandisce i dati esistenti
    minZoom: 9,   // a zoom 9 si vede già tutta la provincia
    maxBounds: [[45.25, 9.2], [46.25, 10.5]]  // non usciamo dalla provincia di Bergamo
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

  const stazioni = raggruppaPerStazione(sensori);
  const punti = [];  // le coordinate, per inquadrare la mappa su tutte le stazioni

  for (const id in stazioni) {
    const st = stazioni[id];
    // Un cerchio colorato per la stazione, con il fumetto dei sensori
    L.circleMarker([st.lat, st.lng], {
      radius: 10,
      color: '#ffffff',             // bordo bianco
      weight: 2,
      fillColor: coloreStazione(id),
      fillOpacity: 1
    })
      .bindPopup(testoPopup(st))
      .bindTooltip(st.nome, { permanent: true, direction: 'right', offset: [12, 0] })  // nome sempre visibile
      .addTo(mappa);
    punti.push([st.lat, st.lng]);
  }

  // Inquadra tutte le stazioni (se non ce ne sono, centra su Bergamo)
  if (punti.length > 0) {
    mappa.fitBounds(punti, { padding: [80, 80], maxZoom: 14 });
  } else {
    mappa.setView([45.6983, 9.6700], 13);
  }
}
