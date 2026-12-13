// grafici.js: disegna i grafici nella sezione #grafici con Apache ECharts.
// Un grafico per ogni inquinante e per ogni stazione di Bergamo che lo misura.
// I valori sono quelli pubblicati dalla Regione, uno per uno: nessuna media, nessuna somma.

// Gli inquinanti da mostrare. "cerca" è l'inizio del campo nometiposensore della Regione.
// "passoOre" è ogni quante ore la Regione pubblica un valore per quel sensore:
// serve solo a capire dove mancano dei dati, per interrompere la linea in quei punti.
const INQUINANTI = [
  { cerca: 'PM10',              nome: 'PM10 (polveri sottili)',  passoOre: 24 },  // un valore al giorno
  { cerca: 'Biossido di Azoto', nome: 'NO₂ (biossido di azoto)', passoOre: 1 },   // un valore all'ora
  { cerca: 'Ozono',             nome: 'O₃ (ozono)',              passoOre: 1 }    // un valore all'ora
];

// Trasforma "2026-11-01T13:00" in "01/11/2026 13:00" (solo il formato del testo, non il dato)
function dataLeggibile(testo, conOra) {
  const anno = testo.slice(0, 4), mese = testo.slice(5, 7), giorno = testo.slice(8, 10);
  const ora = testo.slice(11, 16);
  return giorno + '/' + mese + '/' + anno + (conOra ? ' ' + ora : '');
}

// Prepara i punti per ECharts a partire dalle misure [data, valore, stato].
// Se tra due misure passa più tempo del previsto (dati mancanti), inseriamo
// un punto vuoto (null): NON è un dato, serve solo a far interrompere la linea,
// così il grafico non "inventa" un collegamento dove la Regione non ha valori.
function preparaPunti(misure, passoOre) {
  const punti = [];
  let tempoPrecedente = null;
  for (const m of misure) {
    const tempo = new Date(m[0]).getTime();  // la data in millisecondi, per confrontarla
    if (tempoPrecedente !== null && tempo - tempoPrecedente > passoOre * 3600 * 1000 * 1.5) {
      punti.push({ value: [m[0], null] });   // buco: la linea si interrompe qui
    }
    const validato = m[2] === 'VA';
    punti.push({
      value: [m[0], m[1]],   // [data, valore] esattamente come nel file
      stato: m[2],           // lo stato lo teniamo per il fumetto (tooltip)
      // I valori non ancora validati si vedono come cerchietti vuoti
      symbol: validato ? 'none' : 'emptyCircle',
      symbolSize: validato ? 0 : 6
    });
    tempoPrecedente = tempo;
  }
  return punti;
}

// Crea nella pagina il riquadro di un grafico e restituisce il <div> dove disegnarlo
function creaRiquadro(contenitore, titolo, sottotitolo, colore) {
  const figura = document.createElement('figure');
  figura.className = 'grafico';
  figura.style.borderLeftColor = colore;  // la striscia colorata = la stazione sulla mappa

  const h3 = document.createElement('h3');
  h3.textContent = titolo;
  figura.appendChild(h3);

  const didascalia = document.createElement('figcaption');
  didascalia.textContent = sottotitolo;
  figura.appendChild(didascalia);

  const area = document.createElement('div');
  area.className = 'area-grafico';
  figura.appendChild(area);

  contenitore.appendChild(figura);
  return area;
}

// ---------------------------------------------------------------
// Download CSV
// ---------------------------------------------------------------

// Mette un testo tra virgolette, come vuole il formato CSV.
// Le virgolette dicono a LibreOffice Calc che è un testo e non un numero,
// e permettono di avere anche un ";" dentro il testo senza rompere le colonne.
// Se nel testo c'è già una virgoletta, il CSV la vuole raddoppiata.
function traVirgolette(testo) {
  return '"' + String(testo).replace(/"/g, '""') + '"';
}

// Crea il testo CSV con le misure di un sensore, una riga per misura.
// Scelte pensate per aprire il file con LibreOffice Calc in italiano:
// - separatore ";" (in italiano la virgola serve per i decimali)
// - decimali con la virgola (26,6): cambia solo la scrittura, non il numero
// - testi tra virgolette, numeri senza
// Data e stato restano identici a quelli pubblicati dalla Regione.
function creaCsv(misure, sensore, nomeInquinante) {
  const righe = [];
  // Prima riga: i nomi delle colonne
  const colonne = ['idsensore', 'stazione', 'inquinante', 'nometiposensore', 'unitamisura', 'data', 'valore', 'stato'];
  righe.push(colonne.map(traVirgolette).join(';'));
  for (const m of misure) {
    righe.push([
      sensore.idsensore,                       // numero del sensore, es. 6931
      traVirgolette(sensore.nomestazione),
      traVirgolette(nomeInquinante),
      traVirgolette(sensore.nometiposensore),
      traVirgolette(sensore.unitamisura),
      traVirgolette(m[0]),                     // data, es. "2026-11-01T13:00"
      String(m[1]).replace('.', ','),          // valore, es. 26,6
      traVirgolette(m[2])                      // stato, es. "VA"
    ].join(';'));
  }
  // "\r\n" è l'a capo standard dei file CSV
  return righe.join('\r\n') + '\r\n';
}

// Trasforma un testo in un pezzo sicuro per un nome di file:
// "Bergamo v.Meucci" diventa "bergamo-v-meucci"
function perNomeFile(testo) {
  return testo.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Fa scaricare al browser un file con il testo dato.
// Il file viene creato qui nella pagina (Blob): nessuna richiesta a internet.
function scaricaFile(testo, nomeFile) {
  // "\uFEFF" (BOM) è un segno invisibile all'inizio del file che dice a
  // LibreOffice Calc che il file è in UTF-8: così µ e ³ di "µg/m³" si vedono bene
  const blob = new Blob(['\uFEFF' + testo], { type: 'text/csv;charset=utf-8' });
  const indirizzo = URL.createObjectURL(blob);  // un indirizzo temporaneo per il file
  const link = document.createElement('a');    // un link invisibile...
  link.href = indirizzo;
  link.download = nomeFile;                     // ...che scarica invece di aprire
  document.body.appendChild(link);
  link.click();                                 // lo "clicchiamo" noi
  link.remove();
  URL.revokeObjectURL(indirizzo);               // liberiamo la memoria
}

// Aggiunge sotto il grafico il tasto per scaricare il CSV delle sue misure
function aggiungiTastoDownload(area, misure, sensore, inquinante) {
  const tasto = document.createElement('button');
  tasto.type = 'button';
  tasto.className = 'tasto-download';
  tasto.textContent = 'Scarica i dati (CSV)';
  tasto.addEventListener('click', function () {
    // Nome del file: inquinante, stazione, sensore, prima e ultima data. Es.:
    // pm10_bergamo-v-meucci_sensore-6931_2026-11-01_2026-12-11.csv
    const primaData = misure[0][0].slice(0, 10);
    const ultimaData = misure[misure.length - 1][0].slice(0, 10);
    const nomeFile = [
      perNomeFile(inquinante.cerca),
      perNomeFile(sensore.nomestazione),
      'sensore-' + sensore.idsensore,
      primaData,
      ultimaData
    ].join('_') + '.csv';
    scaricaFile(creaCsv(misure, sensore, inquinante.nome), nomeFile);
  });
  // Il tasto va subito dopo l'area del grafico, dentro lo stesso riquadro
  area.after(tasto);
}

// Disegna un grafico a linea con ECharts
function disegnaGrafico(area, punti, sensore, colore, conOra) {
  const grafico = echarts.init(area, null, { locale: 'IT' });  // etichette in italiano
  grafico.setOption({
    grid: { left: 50, right: 20, top: 30, bottom: 70 },
    tooltip: {
      trigger: 'axis',  // il fumetto segue il mouse lungo l'asse del tempo
      formatter: function (elementi) {
        const e = elementi[0];
        if (e.value[1] === null) return '';  // punto vuoto: nessun dato
        const stato = e.data.stato === 'VA' ? 'VA (validato)' : e.data.stato + ' (non ancora validato)';
        return dataLeggibile(e.value[0], conOra) + '<br>' +
          '<strong>' + e.value[1] + ' ' + sensore.unitamisura + '</strong><br>' +
          'Stato: ' + stato;
      }
    },
    xAxis: { type: 'time' },
    yAxis: {
      type: 'value',
      name: sensore.unitamisura,  // unità di misura sopra l'asse
      splitLine: { lineStyle: { color: '#e6e6e6' } }
    },
    // Zoom: rotellina/dita sul grafico e barra in basso
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 22, bottom: 12 }],
    series: [{
      type: 'line',
      data: punti,
      connectNulls: false,  // non unire la linea sopra i buchi
      showSymbol: true,     // mostra i simboli impostati punto per punto (solo i non validati)
      lineStyle: { width: 2, color: colore },
      itemStyle: { color: colore }
    }]
  });
  // Se cambia la larghezza della finestra, il grafico si adatta
  window.addEventListener('resize', function () { grafico.resize(); });
}

// Disegna tutti i grafici. "sensori" = sensori di Bergamo, "fileMesi" = file delle misure.
function disegnaGrafici(sensori, fileMesi) {
  const contenitore = document.getElementById('elenco-grafici');

  for (const inquinante of INQUINANTI) {
    // Titolo della sezione dell'inquinante
    const h2 = document.createElement('h2');
    h2.textContent = inquinante.nome;
    contenitore.appendChild(h2);

    // I sensori di Bergamo che misurano questo inquinante (uno per stazione)
    const trovati = sensori.filter(function (f) {
      return f.properties.nometiposensore.startsWith(inquinante.cerca);
    });

    if (trovati.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'Nessuna stazione di Bergamo misura questo inquinante.';
      contenitore.appendChild(p);
      continue;
    }

    for (const f of trovati) {
      const s = f.properties;
      const colore = coloreStazione(s.idstazione);  // stessa funzione della mappa
      const conOra = inquinante.passoOre < 24;       // per i dati orari mostriamo anche l'ora
      // Tutte le misure caricate, poi solo quelle degli ultimi 10 giorni.
      // Il grafico e il CSV usano le stesse misure.
      const misure = soloUltimiGiorni(misureDelSensore(fileMesi, s.idsensore));

      const titolo = inquinante.nome + ' · Stazione ' + s.nomestazione;
      const sottotitolo = 'Rilevazioni della stazione ' + s.nomestazione +
        ' (sensore ' + s.idsensore + ', "' + s.nometiposensore + '"), ' +
        (conOra ? 'un valore all\'ora' : 'un valore al giorno') +
        ', in ' + s.unitamisura + '.';
      const area = creaRiquadro(contenitore, titolo, sottotitolo, colore);

      if (misure.length === 0) {
        area.className = 'nessun-dato';
        area.textContent = 'Nessun dato pubblicato negli ultimi ' + GIORNI_MOSTRATI + ' giorni.';
        continue;
      }
      disegnaGrafico(area, preparaPunti(misure, inquinante.passoOre), s, colore, conOra);
      // Il CSV contiene solo le misure vere (non i punti vuoti usati per interrompere la linea)
      aggiungiTastoDownload(area, misure, s, inquinante);
    }
  }
}
