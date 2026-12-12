# Mappa di base della Lombardia (self-hosted)

Questa cartella contiene **tutto** quello che serve per mostrare la mappa di base
senza chiedere niente a server esterni (niente CDN, niente servizi di mappe):
il browser scarica solo file di questo sito.

| File / cartella | Cos'è |
|---|---|
| `lombardia.pmtiles` | Le tessere (tiles) vettoriali della Lombardia, zoom 0–12, in un unico file |
| `confine_lombardia.geojson` | Il confine usato per il ritaglio (Lombardia + circa 2 km di margine) |
| `prova.html` | Pagina di prova: mostra la mappa centrata su Bergamo |
| `vendor/leaflet/` | Leaflet 1.9.4, la libreria della mappa (licenza BSD-2) |
| `vendor/protomaps-leaflet.js` | protomaps-leaflet 5.1.0: legge il `.pmtiles` e disegna la mappa dentro Leaflet (licenza BSD-3) |

Le etichette usano il carattere senza grazie del sistema (sans-serif), quindi
non servono file di font.

Dati della mappa: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
elaborati da [Protomaps](https://protomaps.com). L'attribuzione deve restare visibile sulla mappa.

## Perché zoom massimo 12

GitHub rifiuta i file più grandi di 100 MB. Misure fatte il 12/12/2026:

| Zoom massimo | Dimensione | Cosa si vede in città |
|---|---|---|
| 12 | 45 MB | tutte le strade e gli edifici, pochi nomi di vie |
| 13 | 91 MB | in più: nomi delle vie e punti di interesse (poste, biblioteche...) |
| 14 | 178 MB | troppo grande per GitHub |

Oltre lo zoom 12 la mappa ingrandisce le tessere che ha (opzione `maxDataZoom: 12`
in `prova.html`), quindi si può zoomare lo stesso fino a 17.

## Come rifare il ritaglio (per aggiornare la mappa)

Serve il programma [go-pmtiles](https://github.com/protomaps/go-pmtiles).
Si sceglie una data dalla pagina https://maps.protomaps.com/builds/ e si lancia:

```sh
pmtiles extract https://build.protomaps.com/20261211.pmtiles lombardia.pmtiles \
  --region=confine_lombardia.geojson --maxzoom=12
```

Il programma scarica solo i pezzi che servono (circa 47 MB), non tutto il mondo.

## Provare in locale

Il file `.pmtiles` viene letto "a pezzi" (richieste HTTP Range), quindi serve
un server che le supporti, per esempio: `npx http-server` dalla cartella del
repository, poi aprire `http://localhost:8080/mappa/prova.html`.
Su GitHub Pages funziona già così.
