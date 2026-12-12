// avvio.js: il punto di partenza. Carica i dati e poi disegna mappa e grafici.
// Va caricato per ultimo, dopo dati.js, mappa.js e grafici.js.

async function avvia() {
  // 1. Leggiamo i sensori di Bergamo e le misure dei due mesi (in parallelo)
  const [sensori, fileMesi] = await Promise.all([caricaSensoriBergamo(), caricaMisure()]);

  // 2. Scriviamo nella pagina quali mesi sono mostrati e quando sono stati scaricati
  const info = document.getElementById('info-dati');
  if (fileMesi.length === 0) {
    info.textContent = 'Nessun file di misure disponibile al momento.';
  } else {
    const mesi = fileMesi.map(function (f) { return f.mese; }).join(' e ');
    const ultimo = fileMesi[fileMesi.length - 1].aggiornato;  // data di download dell'ultimo file
    info.textContent = 'Mesi mostrati: ' + mesi + '. Dati scaricati dalla Regione il ' +
      dataLeggibile(ultimo, true) + '.';
  }

  // 3. Disegniamo mappa e grafici
  disegnaMappa(sensori);
  disegnaGrafici(sensori, fileMesi);
}

avvia();
