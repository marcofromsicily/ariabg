// inquinante.js: la pagina di un inquinante (inquinante.html?id=pm10-sm2005).
// Un grafico per ogni stazione della provincia in cui l'inquinante è misurato.

async function avviaInquinante() {
  const id = parametroPagina('id');  // es. "pm10-sm2005"
  const sensori = await caricaSensori();
  const tipi = raggruppaPerInquinante(sensori);

  // Cerchiamo il tipo di sensore il cui nome, scritto come nell'indirizzo, è uguale a "id"
  const tipo = Object.keys(tipi).find(function (t) {
    return perNomeFile(t) === id;
  });

  if (!tipo) {
    document.getElementById('titolo').textContent = 'Inquinante non trovato';
    document.getElementById('contenuto-inquinante').hidden = true;
    document.getElementById('non-trovato').hidden = false;
    return;
  }

  // Le stazioni in ordine alfabetico
  const sensoriDelTipo = tipi[tipo].sort(function (a, b) {
    return a.nomestazione.localeCompare(b.nomestazione, 'it');
  });

  document.getElementById('titolo').textContent = nomeInquinante(tipo);
  document.title = nomeInquinante(tipo) + ' - Qualità dell\'aria a Bergamo';
  document.getElementById('descrizione').textContent =
    'Nome nei dati della Regione: "' + tipo + '". Un grafico per ciascuna delle ' +
    sensoriDelTipo.length + ' stazioni della provincia che lo misurano, con i valori così come li pubblica Regione Lombardia.';

  // Grafici e CSV, ridisegnati ogni volta che si sceglie un periodo
  const contenitore = document.getElementById('elenco-grafici');
  avviaSceltaPeriodo(function (fileMesi, giorni) {
    svuotaGrafici(contenitore);
    for (const s of sensoriDelTipo) {
      const misure = soloUltimiGiorni(misureDelSensore(fileMesi, s.idsensore), giorni);
      aggiungiGrafico(contenitore, s, misure, giorni);
    }
  });
}

avviaInquinante();
