// home.js: la pagina principale (index.html).
// Mostra le due stazioni di Bergamo città: schede con l'ultimo valore pubblicato,
// mappa e grafici degli ultimi 10 giorni di PM10, NO₂ e ozono.

// Gli inquinanti dei grafici in home (campo "nometiposensore" della Regione)
const INQUINANTI_HOME = ['PM10 (SM2005)', 'Biossido di Azoto', 'Ozono'];

// Crea la scheda di una stazione con l'ultimo valore pubblicato da ogni sensore.
// "Ultimo valore" = l'ultima misura del file, così com'è: nessun calcolo.
function creaScheda(stazione, fileMesi, giorni) {
  const scheda = document.createElement('article');
  scheda.className = 'scheda';
  scheda.style.borderTopColor = coloreStazione(stazione.id);  // il colore della stazione

  const titolo = document.createElement('h3');
  titolo.textContent = 'Stazione ' + stazione.nome;
  scheda.appendChild(titolo);

  const griglia = document.createElement('div');
  griglia.className = 'valori';
  const senzaDati = [];  // i sensori che non hanno pubblicato niente nel periodo

  for (const s of stazione.sensori) {
    const misure = soloUltimiGiorni(misureDelSensore(fileMesi, s.idsensore), giorni);
    if (misure.length === 0) {
      senzaDati.push(nomeInquinante(s.nometiposensore));
      continue;
    }
    const ultima = misure[misure.length - 1];        // [data, valore, stato]
    const giornaliero = passoOre(misure) === 24;     // per i valori giornalieri basta la data
    const riquadro = document.createElement('div');
    riquadro.className = 'valore';
    // Testo costruito con textContent: niente HTML che arriva dai dati
    const nome = document.createElement('span');
    nome.className = 'valore-nome';
    nome.textContent = nomeInquinante(s.nometiposensore);
    const numero = document.createElement('span');
    numero.className = 'valore-numero';
    numero.textContent = String(ultima[1]).replace('.', ',') + ' ';
    const unita = document.createElement('small');
    unita.textContent = s.unitamisura;
    numero.appendChild(unita);
    const quando = document.createElement('span');
    quando.className = 'valore-quando';
    quando.textContent = (giornaliero ? 'Giorno ' : '') + dataLeggibile(ultima[0], !giornaliero) +
      ' · stato ' + ultima[2];
    riquadro.append(nome, numero, quando);
    griglia.appendChild(riquadro);
  }
  scheda.appendChild(griglia);

  if (senzaDati.length > 0) {
    const nota = document.createElement('p');
    nota.className = 'nota';
    nota.textContent = 'Nessun dato negli ultimi ' + giorni + ' giorni: ' + senzaDati.join(', ') + '.';
    scheda.appendChild(nota);
  }

  const link = document.createElement('a');
  link.href = 'stazione.html?id=' + stazione.id;
  link.textContent = 'Tutti i grafici della stazione →';
  scheda.appendChild(link);
  return scheda;
}

async function avviaHome() {
  const giorni = PERIODI[0];  // la home mostra sempre gli ultimi 10 giorni

  // 1. Leggiamo i sensori e le misure (in parallelo)
  const [tuttiSensori, fileMesi] = await Promise.all([caricaSensori(), caricaMisure(giorni)]);
  const sensori = sensoriDelComune(tuttiSensori, COMUNE);
  // Le stazioni in ordine di idstazione: prima v.Meucci (583), poi v.Garibaldi (584)
  const stazioni = Object.values(raggruppaPerStazione(sensori)).sort(function (a, b) {
    return Number(a.id) - Number(b.id);
  });
  document.getElementById('info-dati').textContent = testoPeriodo(giorni, fileMesi);

  // 2. Le schede degli ultimi valori, una per stazione
  const schede = document.getElementById('elenco-schede');
  for (const st of stazioni) {
    st.sensori.sort(function (a, b) {
      return ordineInquinante(a.nometiposensore) - ordineInquinante(b.nometiposensore);
    });
    schede.appendChild(creaScheda(st, fileMesi, giorni));
  }

  // 3. La mappa con i nomi sempre visibili
  disegnaMappa('mappa-leaflet', stazioni, { nomiFissi: true, conLink: true });

  // 4. I grafici: per ogni inquinante, un grafico per ogni stazione che lo misura
  const contenitore = document.getElementById('elenco-grafici');
  for (const tipo of INQUINANTI_HOME) {
    const h2 = document.createElement('h2');
    h2.textContent = nomeInquinante(tipo);
    contenitore.appendChild(h2);

    const trovati = sensori.filter(function (f) {
      return f.properties.nometiposensore === tipo;
    });
    if (trovati.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'Nessuna stazione di Bergamo misura questo inquinante.';
      contenitore.appendChild(p);
      continue;
    }
    for (const f of trovati) {
      const s = f.properties;
      // Grafico e CSV usano le stesse misure: solo gli ultimi 10 giorni
      const misure = soloUltimiGiorni(misureDelSensore(fileMesi, s.idsensore), giorni);
      aggiungiGrafico(contenitore, s, misure, giorni);
    }
  }
}

avviaHome();
