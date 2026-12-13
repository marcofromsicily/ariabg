// stazione.js: la pagina di una stazione (stazione.html?id=583).
// Mappa con la posizione della stazione e un grafico per ogni suo sensore.

async function avviaStazione() {
  const id = parametroPagina('id');  // l'idstazione scritto nell'indirizzo
  const sensori = await caricaSensori();
  const stazione = raggruppaPerStazione(sensori)[id];

  // Stazione sconosciuta (indirizzo sbagliato o stazione chiusa)
  if (!stazione) {
    document.getElementById('titolo').textContent = 'Stazione non trovata';
    document.getElementById('contenuto-stazione').hidden = true;
    document.getElementById('non-trovata').hidden = false;
    return;
  }

  // 1. Titolo della pagina e della scheda del browser
  document.getElementById('titolo').textContent = 'Stazione ' + stazione.nome;
  document.title = 'Stazione ' + stazione.nome + ' - Qualità dell\'aria a Bergamo';
  document.getElementById('descrizione').textContent =
    'Comune di ' + stazione.comune + '. Un grafico per ciascuno dei ' + stazione.sensori.length +
    ' sensori attivi, con i valori così come li pubblica Regione Lombardia.';

  // 2. La mappa con la sola stazione
  disegnaMappa('mappa-leaflet', [stazione], { nomiFissi: true, conLink: false, zoom: 14 });

  // 3. I sensori in un ordine fisso: prima gli inquinanti più conosciuti
  stazione.sensori.sort(function (a, b) {
    return ordineInquinante(a.nometiposensore) - ordineInquinante(b.nometiposensore);
  });

  // 4. Grafici e CSV, ridisegnati ogni volta che si sceglie un periodo
  const contenitore = document.getElementById('elenco-grafici');
  avviaSceltaPeriodo(function (fileMesi, giorni) {
    svuotaGrafici(contenitore);
    for (const s of stazione.sensori) {
      const misure = soloUltimiGiorni(misureDelSensore(fileMesi, s.idsensore), giorni);
      aggiungiGrafico(contenitore, s, misure, giorni);
    }
  });
}

avviaStazione();
