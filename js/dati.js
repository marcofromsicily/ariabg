// dati.js: carica i file della cartella data/
// (data/stazioni_sensori.geojson e data/misure/AAAA-MM.json).
// Qui NON si fanno calcoli sui valori: i dati restano come li pubblica la Regione.

// Il comune di cui mostriamo le stazioni (deve essere scritto come nel campo "comune")
const COMUNE = 'Bergamo';

// Quanti giorni mostrare nei grafici: oggi e i 9 giorni prima
const GIORNI_MOSTRATI = 10;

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

// Restituisce la lista dei sensori del solo comune di Bergamo.
// Ogni elemento è una "Feature" del GeoJSON della Regione, lasciata com'è.
async function caricaSensoriBergamo() {
  const geojson = await leggiJson('data/stazioni_sensori.geojson');
  if (!geojson) return [];
  // Teniamo solo le Feature con comune = Bergamo
  return geojson.features.filter(function (f) {
    return f.properties.comune === COMUNE;
  });
}

// Trasforma una data in testo "AAAA-MM" (es. 2026-12), il nome dei file delle misure.
function nomeMese(data) {
  const anno = data.getFullYear();
  const mese = String(data.getMonth() + 1).padStart(2, '0');  // getMonth() parte da 0 = gennaio
  return anno + '-' + mese;
}

// Carica i file delle misure del mese corrente e del mese precedente.
// Restituisce una lista di oggetti così come sono nei file:
// { mese, aggiornato, colonne, sensori: { idsensore: [[data, valore, stato], ...] } }
async function caricaMisure() {
  const oggi = new Date();
  // Il giorno 1 del mese precedente (new Date gestisce da solo il cambio d'anno)
  const mesePrima = new Date(oggi.getFullYear(), oggi.getMonth() - 1, 1);
  const mesi = [nomeMese(mesePrima), nomeMese(oggi)];  // dal più vecchio al più recente

  const fileMesi = [];
  for (const mese of mesi) {
    const file = await leggiJson('data/misure/' + mese + '.json');
    if (file) fileMesi.push(file);  // i mesi mancanti vengono semplicemente saltati
  }
  return fileMesi;
}

// Il primo istante del periodo mostrato, scritto come le date della Regione:
// ad esempio, se oggi è il 13/12/2026, restituisce "2026-12-04T00:00".
function inizioPeriodo() {
  const oggi = new Date();
  // Mezzanotte di 9 giorni fa (new Date gestisce da solo il cambio di mese e anno)
  const inizio = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - (GIORNI_MOSTRATI - 1));
  const giorno = String(inizio.getDate()).padStart(2, '0');
  return nomeMese(inizio) + '-' + giorno + 'T00:00';
}

// Tiene solo le misure dal primo giorno del periodo in poi.
// Le date "AAAA-MM-GGTHH:MM" si possono confrontare come testo:
// l'ordine alfabetico è anche l'ordine nel tempo.
// Le misure tenute restano identiche, le altre semplicemente non si mostrano.
function soloUltimiGiorni(misure) {
  const inizio = inizioPeriodo();
  return misure.filter(function (m) {
    return m[0] >= inizio;
  });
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
