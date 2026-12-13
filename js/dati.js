// dati.js: carica i file della cartella data/
// (data/stazioni_sensori.geojson e data/misure/AAAA-MM.json)
// e offre piccole funzioni per sceglierne dei pezzi.
// Qui NON si fanno calcoli sui valori: i dati restano come li pubblica la Regione.

// Il comune delle due stazioni mostrate in home (scritto come nel campo "comune")
const COMUNE = 'Bergamo';

// I periodi che si possono scegliere: quanti giorni mostrare, oggi compreso.
// La home usa sempre il primo (10 giorni).
const PERIODI = [10, 30];

// Scarica un file JSON. Se il file non c'è (ad esempio il mese non è ancora
// stato scaricato dalla Action) restituisce null invece di bloccare la pagina.
async function leggiJson(indirizzo) {
  const risposta = await fetch(indirizzo);  // chiede il file al server
  if (!risposta.ok) {                       // ok è falso per errori come 404 (file mancante)
    console.warn('File non trovato:', indirizzo);
    return null;
  }
  return risposta.json();                   // trasforma il testo JSON in un oggetto JavaScript
}

// ---------------------------------------------------------------
// Stazioni e sensori
// ---------------------------------------------------------------

// Restituisce tutti i sensori attivi della provincia di Bergamo.
// Ogni elemento è una "Feature" del GeoJSON della Regione, lasciata com'è.
async function caricaSensori() {
  const geojson = await leggiJson('data/stazioni_sensori.geojson');
  if (!geojson) return [];
  return geojson.features;
}

// Tiene solo i sensori di un comune (es. 'Bergamo')
function sensoriDelComune(sensori, comune) {
  return sensori.filter(function (f) {
    return f.properties.comune === comune;
  });
}

// Raggruppa i sensori per stazione.
// Risultato: { '583': { id, nome, comune, lat, lng, sensori: [proprietà, ...] }, ... }
function raggruppaPerStazione(sensori) {
  const stazioni = {};
  for (const f of sensori) {
    const p = f.properties;  // i campi originali della Regione
    if (!stazioni[p.idstazione]) {
      stazioni[p.idstazione] = {
        id: p.idstazione,
        nome: p.nomestazione,
        comune: p.comune,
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

// Le stazioni in una lista ordinata per nome (per i bottoni e gli elenchi)
function stazioniInOrdine(stazioni) {
  return Object.values(stazioni).sort(function (a, b) {
    return a.nome.localeCompare(b.nome, 'it');
  });
}

// Legge un parametro dall'indirizzo della pagina.
// Esempio: in "stazione.html?id=583" parametroPagina('id') restituisce "583".
function parametroPagina(nome) {
  return new URLSearchParams(window.location.search).get(nome);
}

// ---------------------------------------------------------------
// Inquinanti
// ---------------------------------------------------------------

// Nomi più chiari per gli inquinanti. La chiave è il campo "nometiposensore"
// della Regione, scritto esattamente come nel GeoJSON.
// Se la Regione aggiunge un tipo nuovo, la pagina mostra il suo nome originale.
const NOMI_INQUINANTI = {
  'PM10 (SM2005)': 'PM10 (polveri sottili)',
  'Particelle sospese PM2.5': 'PM2,5 (polveri fini)',
  'Biossido di Azoto': 'NO₂ (biossido di azoto)',
  'Ossidi di Azoto': 'NOx (ossidi di azoto)',
  'Ozono': 'O₃ (ozono)',
  'Biossido di Zolfo': 'SO₂ (biossido di zolfo)',
  'Monossido di Carbonio': 'CO (monossido di carbonio)',
  'Benzene': 'Benzene',
  'Benzo(a)pirene': 'Benzo(a)pirene',
  'BlackCarbon': 'Black carbon (fuliggine)',
  'Ammoniaca': 'NH₃ (ammoniaca)',
  'Arsenico': 'Arsenico',
  'Cadmio': 'Cadmio',
  'Nikel': 'Nichel',
  'Piombo': 'Piombo'
};

// Il nome da mostrare per un tipo di sensore della Regione
function nomeInquinante(nometiposensore) {
  return NOMI_INQUINANTI[nometiposensore] || nometiposensore;
}

// Un numero per mettere gli inquinanti sempre nello stesso ordine,
// quello della lista NOMI_INQUINANTI qui sopra (prima i più conosciuti).
// I tipi nuovi, non presenti nella lista, vanno in fondo.
function ordineInquinante(nometiposensore) {
  const posizione = Object.keys(NOMI_INQUINANTI).indexOf(nometiposensore);
  return posizione === -1 ? 999 : posizione;
}

// Raggruppa i sensori per tipo (inquinante).
// Risultato: { 'Ozono': [proprietà del sensore, ...], ... }, un sensore per stazione.
function raggruppaPerInquinante(sensori) {
  const tipi = {};
  for (const f of sensori) {
    const p = f.properties;
    if (!tipi[p.nometiposensore]) tipi[p.nometiposensore] = [];
    tipi[p.nometiposensore].push(p);
  }
  return tipi;
}

// Trasforma un testo in un pezzo sicuro per un indirizzo o un nome di file:
// "Bergamo v.Meucci" diventa "bergamo-v-meucci", "PM10 (SM2005)" diventa "pm10-sm2005"
function perNomeFile(testo) {
  return testo.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// ---------------------------------------------------------------
// Misure
// ---------------------------------------------------------------

// Trasforma una data in testo "AAAA-MM" (es. 2026-12), il nome dei file delle misure.
function nomeMese(data) {
  const anno = data.getFullYear();
  const mese = String(data.getMonth() + 1).padStart(2, '0');  // getMonth() parte da 0 = gennaio
  return anno + '-' + mese;
}

// Il primo giorno del periodo: mezzanotte di (giorni - 1) giorni fa.
// Esempio: con 10 giorni, se oggi è il 13/12 restituisce il 4/12 alle 00:00.
// new Date gestisce da solo il cambio di mese e di anno.
function dataInizio(giorni) {
  const oggi = new Date();
  return new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - (giorni - 1));
}

// Il primo istante del periodo, scritto come le date della Regione: "2026-12-04T00:00"
function inizioPeriodo(giorni) {
  const inizio = dataInizio(giorni);
  const giorno = String(inizio.getDate()).padStart(2, '0');
  return nomeMese(inizio) + '-' + giorno + 'T00:00';
}

// I file già chiesti al server, per non scaricarli due volte.
// Chiave: "AAAA-MM"; valore: la richiesta in corso o finita.
const fileGiaChiesti = {};

// Carica solo i file delle misure che servono per gli ultimi "giorni" giorni.
// Se il periodo comincia nel mese corrente, il mese precedente non viene scaricato.
// Restituisce una lista di oggetti così come sono nei file, dal mese più vecchio:
// { mese, aggiornato, colonne, sensori: { idsensore: [[data, valore, stato], ...] } }
async function caricaMisure(giorni) {
  const oggi = new Date();
  const mesi = [];
  // Partiamo dal mese del primo giorno e andiamo avanti fino al mese corrente
  let mese = dataInizio(giorni);
  mese = new Date(mese.getFullYear(), mese.getMonth(), 1);
  while (nomeMese(mese) <= nomeMese(oggi)) {
    mesi.push(nomeMese(mese));
    mese = new Date(mese.getFullYear(), mese.getMonth() + 1, 1);  // il mese dopo
  }

  const fileMesi = [];
  for (const m of mesi) {
    if (!fileGiaChiesti[m]) fileGiaChiesti[m] = leggiJson('data/misure/' + m + '.json');
    const file = await fileGiaChiesti[m];
    if (file) fileMesi.push(file);  // i mesi mancanti vengono semplicemente saltati
  }
  return fileMesi;
}

// Mette in fila, in un'unica lista, le misure di un sensore prese da tutti i mesi caricati.
// Ogni misura resta identica: ["2026-11-01T00:00", 26.6, "VA"].
function misureDelSensore(fileMesi, idsensore) {
  let tutte = [];
  for (const file of fileMesi) {
    const righe = file.sensori[idsensore] || [];  // se il sensore non ha dati nel mese: lista vuota
    tutte = tutte.concat(righe);
  }
  return tutte;
}

// Tiene solo le misure degli ultimi "giorni" giorni.
// Le date "AAAA-MM-GGTHH:MM" si possono confrontare come testo:
// l'ordine alfabetico è anche l'ordine nel tempo.
// Le misure tenute restano identiche, le altre semplicemente non si mostrano.
function soloUltimiGiorni(misure, giorni) {
  const inizio = inizioPeriodo(giorni);
  return misure.filter(function (m) {
    return m[0] >= inizio;
  });
}

// Capisce se un sensore pubblica un valore al giorno o uno all'ora.
// I valori giornalieri della Regione hanno sempre l'ora "00:00".
// Guarda solo le date, non i valori. Restituisce 24 (giornaliero) o 1 (orario).
function passoOre(misure) {
  const tuttiAMezzanotte = misure.every(function (m) {
    return m[0].endsWith('T00:00');
  });
  return (misure.length > 1 && tuttiAMezzanotte) ? 24 : 1;
}

// La data di download più recente tra i file caricati (campo "aggiornato")
function ultimoAggiornamento(fileMesi) {
  if (fileMesi.length === 0) return null;
  return fileMesi[fileMesi.length - 1].aggiornato;
}

// Trasforma "2026-11-01T13:00" in "01/11/2026 13:00" (solo il formato del testo, non il dato)
function dataLeggibile(testo, conOra) {
  const anno = testo.slice(0, 4), mese = testo.slice(5, 7), giorno = testo.slice(8, 10);
  const ora = testo.slice(11, 16);
  return giorno + '/' + mese + '/' + anno + (conOra ? ' ' + ora : '');
}

// Il testo che spiega il periodo mostrato e quando sono stati scaricati i dati
function testoPeriodo(giorni, fileMesi) {
  let testo = 'Periodo mostrato: gli ultimi ' + giorni + ' giorni, dal ' +
    dataLeggibile(inizioPeriodo(giorni), false) + ' a oggi.';
  const aggiornato = ultimoAggiornamento(fileMesi);
  if (aggiornato) {
    testo += ' Dati scaricati dalla Regione il ' + dataLeggibile(aggiornato, true) + '.';
  } else {
    testo += ' Nessun file di misure disponibile al momento.';
  }
  return testo;
}
