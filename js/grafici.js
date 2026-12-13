// grafici.js: disegna i grafici con Apache ECharts (versione ridotta in vendor/echarts/).
// Un grafico = un sensore di una stazione. Il titolo dice sempre di quale stazione si tratta.
// I valori sono quelli pubblicati dalla Regione, uno per uno: nessuna media, nessuna somma.

// I grafici ECharts già disegnati nella pagina: servono per adattarli
// quando cambia la larghezza della finestra e per cancellarli quando cambia il periodo.
let graficiAttivi = [];

// Un solo "ascoltatore" per tutta la pagina: se la finestra cambia larghezza, i grafici si adattano
window.addEventListener('resize', function () {
  for (const g of graficiAttivi) g.resize();
});

// I grafici si disegnano solo quando stanno per comparire sullo schermo:
// così una pagina con tanti grafici si apre più in fretta.
// "rootMargin" = comincia a disegnare quando il grafico è a 300 pixel dallo schermo.
const osservatoreGrafici = new IntersectionObserver(function (elementi) {
  for (const e of elementi) {
    if (e.isIntersecting) {
      osservatoreGrafici.unobserve(e.target);  // basta disegnarlo una volta
      e.target.disegnaOra();                   // la funzione la mette creaGrafico()
    }
  }
}, { rootMargin: '300px' });

// Cancella tutti i grafici di un contenitore (prima di ridisegnarli con un altro periodo)
function svuotaGrafici(contenitore) {
  for (const g of graficiAttivi) g.dispose();  // libera la memoria usata da ECharts
  graficiAttivi = [];
  contenitore.innerHTML = '';
}

// Prepara i punti per ECharts a partire dalle misure [data, valore, stato].
// Se tra due misure passa più tempo del previsto (dati mancanti), inseriamo
// un punto vuoto (null): NON è un dato, serve solo a far interrompere la linea,
// così il grafico non "inventa" un collegamento dove la Regione non ha valori.
function preparaPunti(misure, ore) {
  const punti = [];
  let tempoPrecedente = null;
  for (const m of misure) {
    const tempo = new Date(m[0]).getTime();  // la data in millisecondi, per confrontarla
    if (tempoPrecedente !== null && tempo - tempoPrecedente > ore * 3600 * 1000 * 1.5) {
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
function creaCsv(misure, sensore) {
  const righe = [];
  // Prima riga: i nomi delle colonne
  const colonne = ['idsensore', 'stazione', 'inquinante', 'nometiposensore', 'unitamisura', 'data', 'valore', 'stato'];
  righe.push(colonne.map(traVirgolette).join(';'));
  for (const m of misure) {
    righe.push([
      sensore.idsensore,                       // numero del sensore, es. 6931
      traVirgolette(sensore.nomestazione),
      traVirgolette(nomeInquinante(sensore.nometiposensore)),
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

// Fa scaricare al browser un file con il testo dato.
// Il file viene creato qui nella pagina (Blob): nessuna richiesta a internet.
function scaricaFile(testo, nomeFile) {
  // "﻿" (BOM) è un segno invisibile all'inizio del file che dice a
  // LibreOffice Calc che il file è in UTF-8: così µ e ³ di "µg/m³" si vedono bene
  const blob = new Blob(['﻿' + testo], { type: 'text/csv;charset=utf-8' });
  const indirizzo = URL.createObjectURL(blob);  // un indirizzo temporaneo per il file
  const link = document.createElement('a');    // un link invisibile...
  link.href = indirizzo;
  link.download = nomeFile;                     // ...che scarica invece di aprire
  document.body.appendChild(link);
  link.click();                                 // lo "clicchiamo" noi
  link.remove();
  URL.revokeObjectURL(indirizzo);               // liberiamo la memoria
}

// Crea il tasto per scaricare il CSV delle stesse misure del grafico
function creaTastoDownload(misure, sensore) {
  const tasto = document.createElement('button');
  tasto.type = 'button';
  tasto.className = 'tasto-download';
  tasto.textContent = 'Scarica i dati (CSV)';
  tasto.addEventListener('click', function () {
    // Nome del file: inquinante, stazione, sensore, prima e ultima data. Es.:
    // pm10-sm2005_bergamo-v-meucci_sensore-6931_2026-11-14_2026-12-12.csv
    const primaData = misure[0][0].slice(0, 10);
    const ultimaData = misure[misure.length - 1][0].slice(0, 10);
    const nomeFile = [
      perNomeFile(sensore.nometiposensore),
      perNomeFile(sensore.nomestazione),
      'sensore-' + sensore.idsensore,
      primaData,
      ultimaData
    ].join('_') + '.csv';
    scaricaFile(creaCsv(misure, sensore), nomeFile);
  });
  return tasto;
}

// ---------------------------------------------------------------
// Il grafico
// ---------------------------------------------------------------

// Disegna un grafico a linea con ECharts nel <div> "area"
function disegnaGrafico(area, punti, sensore, colore, conOra) {
  const touch = schermoTouch();  // funzione di mappa.js
  const grafico = echarts.init(area, null, { locale: 'IT' });  // etichette in italiano
  // Lo zoom:
  // - con il mouse: rotellina sul grafico e barra in basso da trascinare
  // - sul telefono: si allarga e si stringe con due dita; un dito resta libero
  //   di far scorrere la pagina (per questo niente barra e niente trascinamento)
  const zoom = touch
    ? [{ type: 'inside', moveOnMouseMove: false, preventDefaultMouseMove: false }]
    : [{ type: 'inside' }, { type: 'slider', height: 28, bottom: 10 }];

  grafico.setOption({
    grid: { left: 50, right: 20, top: 30, bottom: touch ? 30 : 75 },
    tooltip: {
      trigger: 'axis',  // il fumetto segue il mouse (o il dito) lungo l'asse del tempo
      confine: true,    // il fumetto resta dentro il grafico, anche sul telefono
      formatter: function (elementi) {
        const e = elementi[0];
        if (e.value[1] === null) return '';  // punto vuoto: nessun dato
        const stato = e.data.stato === 'VA' ? 'VA (validato)' : e.data.stato + ' (non ancora validato)';
        return dataLeggibile(e.value[0], conOra) + '<br>' +
          '<strong>' + String(e.value[1]).replace('.', ',') + ' ' + sensore.unitamisura + '</strong><br>' +
          'Stato: ' + stato;
      }
    },
    xAxis: {
      type: 'time',
      // Le etichette dell'asse: "5 dic" invece del solo "5"
      axisLabel: {
        hideOverlap: true,
        formatter: { year: '{yyyy}', month: '{MMM}', day: '{d} {MMM}', hour: '{HH}:{mm}', minute: '{HH}:{mm}' }
      }
    },
    yAxis: {
      type: 'value',
      name: sensore.unitamisura,  // unità di misura sopra l'asse
      splitLine: { lineStyle: { color: '#e6e6e6' } }
    },
    dataZoom: zoom,
    series: [{
      type: 'line',
      data: punti,
      connectNulls: false,  // non unire la linea sopra i buchi
      showSymbol: true,     // mostra i simboli impostati punto per punto (solo i non validati)
      lineStyle: { width: 2, color: colore },
      itemStyle: { color: colore }
    }]
  });
  graficiAttivi.push(grafico);
}

// Aggiunge al contenitore il riquadro completo di un sensore:
// titolo con il nome della stazione, didascalia, grafico (o "nessun dato") e tasto CSV.
// - sensore: le proprietà del sensore dal GeoJSON della Regione
// - misure: le misure del periodo scelto, già filtrate
// - giorni: quanti giorni copre il periodo (solo per il messaggio "nessun dato")
function aggiungiGrafico(contenitore, sensore, misure, giorni) {
  const colore = coloreStazione(sensore.idstazione);  // funzione di mappa.js
  const ore = passoOre(misure);                       // 1 = orario, 24 = giornaliero
  const conOra = ore < 24;                            // per i dati orari mostriamo anche l'ora

  const figura = document.createElement('figure');
  figura.className = 'grafico';
  figura.style.borderLeftColor = colore;  // la striscia colorata = la stazione sulla mappa

  const h3 = document.createElement('h3');
  h3.textContent = nomeInquinante(sensore.nometiposensore) + ' · Stazione ' + sensore.nomestazione;
  figura.appendChild(h3);

  const didascalia = document.createElement('figcaption');
  let testo = 'Rilevazioni della stazione ' + sensore.nomestazione +
    ' (sensore ' + sensore.idsensore + ', "' + sensore.nometiposensore + '")';
  if (misure.length > 0) testo += ', ' + (conOra ? 'un valore all\'ora' : 'un valore al giorno');
  didascalia.textContent = testo + ', in ' + sensore.unitamisura + '.';
  figura.appendChild(didascalia);

  const area = document.createElement('div');
  figura.appendChild(area);
  contenitore.appendChild(figura);

  if (misure.length === 0) {
    area.className = 'nessun-dato';
    area.textContent = 'Nessun dato pubblicato negli ultimi ' + giorni + ' giorni.';
    return;
  }

  area.className = 'area-grafico';
  // Il disegno vero lo fa l'osservatore, quando il riquadro arriva vicino allo schermo
  area.disegnaOra = function () {
    disegnaGrafico(area, preparaPunti(misure, ore), sensore, colore, conOra);
  };
  osservatoreGrafici.observe(area);
  // Il CSV contiene solo le misure vere (non i punti vuoti usati per interrompere la linea)
  figura.appendChild(creaTastoDownload(misure, sensore));
}
