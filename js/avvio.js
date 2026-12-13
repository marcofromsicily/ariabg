// avvio.js: il punto di partenza. Carica i dati e poi disegna mappa e grafici.
// Va caricato per ultimo, dopo dati.js, mappa.js e grafici.js.

async function avvia() {
  // 1. Leggiamo i sensori di Bergamo e le misure del mese corrente e del precedente (in parallelo)
  const [sensori, fileMesi] = await Promise.all([caricaSensoriBergamo(), caricaMisure()]);

  // 2. Scriviamo nella pagina il periodo mostrato e quando i dati sono stati scaricati
  const info = document.getElementById('info-dati');
  const periodo = 'Periodo mostrato: gli ultimi ' + GIORNI_MOSTRATI + ' giorni, dal ' +
    dataLeggibile(inizioPeriodo(), false) + ' a oggi.';
  if (fileMesi.length === 0) {
    info.textContent = periodo + ' Nessun file di misure disponibile al momento.';
  } else {
    const ultimo = fileMesi[fileMesi.length - 1].aggiornato;  // data di download dell'ultimo file
    info.textContent = periodo + ' Dati scaricati dalla Regione il ' +
      dataLeggibile(ultimo, true) + '.';
  }

  // 3. Disegniamo mappa e grafici
  disegnaMappa(sensori);
  disegnaGrafici(sensori, fileMesi);
}

avvia();
