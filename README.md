# Qualità dell'aria a Bergamo

Mappa e infografiche sulla qualità dell'aria a Bergamo, con i dati delle
stazioni ARPA pubblicati da Regione Lombardia sul portale Open Data.

Il sito è fatto solo di HTML, CSS e JavaScript ed è pubblicato con GitHub Pages.
I dati vengono scaricati in automatico da GitHub Actions.

## Struttura

```
index.html              la home: ultimi valori, mappa e grafici delle 2 stazioni di Bergamo
stazioni.html           mappa e elenco delle stazioni della provincia
stazione.html           pagina modello di una stazione (stazione.html?id=583)
inquinanti.html         elenco degli inquinanti
inquinante.html         pagina modello di un inquinante (inquinante.html?id=ozono)
crediti.html            fonti, attribuzioni e licenze
privacy.html            informativa sulla privacy
css/stile.css           l'aspetto delle pagine
js/menu.js              menù ad hamburger (tutte le pagine)
js/dati.js              carica i file da data/
js/mappa.js             disegna le mappe
js/grafici.js           disegna i grafici (Apache ECharts) e crea i CSV
js/periodo.js           bottoni "Ultimi 10 giorni" / "Ultimi 30 giorni"
js/home.js, js/stazioni.js, js/stazione.js, js/inquinanti.js, js/inquinante.js
                        uno script per pagina, fa partire tutto
vendor/echarts/         Apache ECharts 6.1.0 ridotto ai grafici a linee (licenza Apache 2.0)
mappa/                  mappa di base locale (Leaflet + PMTiles)
data/                   scritta SOLO dalle Action, non modificarla a mano
  stazioni_sensori.geojson   stazioni e sensori attivi della provincia
  misure/AAAA-MM.json        misure di un mese (in arrivo)
scripts/                script Python lanciati dalle Action
  echarts/              come rigenerare vendor/echarts/echarts.min.js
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

## Licenze

Questo repository contiene materiali di provenienza diversa, ognuno con la sua licenza.
Le stesse informazioni, per chi visita il sito, sono nella pagina `crediti.html`
("Fonti, attribuzioni e licenze"). Se cambi questa tabella, aggiorna anche quella pagina.

| Cosa | Licenza |
|---|---|
| Il codice del progetto (le pagine `.html`, `css/`, `js/`, `scripts/`, `.github/workflows/`) | [GNU AGPL 3.0](LICENSE) © 2026 marcofromsicily |
| `vendor/echarts/` — Apache ECharts 6.1.0, versione ridotta ai soli grafici a linee (creata con `scripts/echarts/`, codice non modificato) | Apache 2.0 (vedi `vendor/echarts/LICENSE` e `NOTICE`) |
| `mappa/vendor/leaflet/` — Leaflet | BSD 2-Clause (vedi `mappa/vendor/leaflet/LICENSE.txt`) |
| `mappa/vendor/protomaps-leaflet.js` — protomaps-leaflet | BSD 3-Clause (vedi `mappa/vendor/protomaps-leaflet.LICENSE`) |
| `data/` — dati di Regione Lombardia / ARPA Lombardia | Pagine dei dataset: [Dati sensori aria](https://www.dati.lombardia.it/Ambiente/Dati-sensori-aria/nicp-bhqi) e [Stazioni qualità dell'aria](https://www.dati.lombardia.it/Ambiente/Stazioni-qualit-dell-aria/ib47-atvt). Licenza: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/legalcode) |
| `mappa/provincia_bergamo.pmtiles` — mappa di base | Dati © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licenza [ODbL](https://opendatacommons.org/licenses/odbl/), elaborati da [Protomaps](https://protomaps.com) |
| `mappa/confine_provincia_bergamo.geojson` | Confine ISTAT, da [openpolis/geojson-italy](https://github.com/openpolis/geojson-italy); usato solo per ritagliare la mappa di base |

In breve, la AGPL 3.0 dice che chiunque può usare, studiare, modificare e
ridistribuire il codice, anche per pubblicare un proprio sito; chi pubblica
una versione modificata (anche solo online) deve rendere disponibile il codice
sorgente delle modifiche, con la stessa licenza.
