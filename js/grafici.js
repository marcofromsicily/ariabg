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
      const misure = misureDelSensore(fileMesi, s.idsensore);

      const titolo = inquinante.nome + ' · Stazione ' + s.nomestazione;
      const sottotitolo = 'Rilevazioni della stazione ' + s.nomestazione +
        ' (sensore ' + s.idsensore + ', "' + s.nometiposensore + '"), ' +
        (conOra ? 'un valore all\'ora' : 'un valore al giorno') +
        ', in ' + s.unitamisura + '.';
      const area = creaRiquadro(contenitore, titolo, sottotitolo, colore);

      if (misure.length === 0) {
        area.className = 'nessun-dato';
        area.textContent = 'Nessun dato pubblicato per questo periodo.';
        continue;
      }
      disegnaGrafico(area, preparaPunti(misure, inquinante.passoOre), s, colore, conOra);
    }
  }
}
