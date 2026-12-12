# Qualità dell'aria a Bergamo

Mappa e infografiche sulla qualità dell'aria a Bergamo, con i dati delle
stazioni ARPA pubblicati da Regione Lombardia sul portale Open Data.

Il sito è fatto solo di HTML, CSS e JavaScript ed è pubblicato con GitHub Pages.
I dati vengono scaricati in automatico da GitHub Actions.

## Struttura

```
index.html              la pagina del sito
css/stile.css           l'aspetto della pagina
js/dati.js              carica i file da data/
js/mappa.js             disegna la mappa
js/grafici.js           disegna i grafici (Apache ECharts)
js/avvio.js             fa partire tutto: carica i dati, poi mappa e grafici
vendor/echarts/         Apache ECharts 6.1.0 (copia locale, licenza Apache 2.0)
mappa/                  mappa di base locale (Leaflet + PMTiles)
data/                   scritta SOLO dalle Action, non modificarla a mano
  stazioni_sensori.geojson   stazioni e sensori attivi della provincia
  misure/AAAA-MM.json        misure di un mese (in arrivo)
scripts/                script Python lanciati dalle Action
  scarica_stazioni.py
.github/workflows/      le Action
  stazioni.yml          aggiorna le stazioni il 1° di ogni mese
```

**Regola d'oro:** tu modifichi `index.html`, `css/`, `js/` e `scripts/`;
la cartella `data/` la scrivono solo le Action.

## Provare lo script sul proprio computer

Dalla cartella principale del repository:

```
pip install requests
python scripts/scarica_stazioni.py
```

## Fonte dei dati

Regione Lombardia, Open Data:
- "Dati sensori aria" (rilevazioni): https://www.dati.lombardia.it/Ambiente/Dati-sensori-aria/nicp-bhqi
- "Stazioni qualità dell'aria": https://www.dati.lombardia.it/Ambiente/Stazioni-qualit-dell-aria/ib47-atvt

## Provare il sito sul proprio computer

Serve un server che supporti le richieste "Range" (per il file .pmtiles):

```
npx http-server -p 8080
```

poi aprire http://localhost:8080
