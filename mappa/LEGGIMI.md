# Mappa di base della provincia di Bergamo (self-hosted)

Questa cartella contiene **tutto** quello che serve per mostrare la mappa di base
senza chiedere niente a server esterni (niente CDN, niente servizi di mappe):
il browser scarica solo file di questo sito.

| File / cartella | Cos'è |
|---|---|
| `provincia_bergamo.pmtiles` | Le tessere (tiles) vettoriali della provincia di Bergamo, zoom 0–13, in un unico file (16,5 MB) |
| `confine_provincia_bergamo.geojson` | Il confine usato per il ritaglio (provincia di Bergamo + circa 2 km di margine; confine ISTAT da openpolis/geojson-italy) |
| `prova.html` | Pagina di prova: mostra la mappa centrata su Bergamo |
| `vendor/leaflet/` | Leaflet 1.9.4, la libreria della mappa (licenza BSD-2) |
| `vendor/protomaps-leaflet.js` | protomaps-leaflet 5.1.0: legge il `.pmtiles` e disegna la mappa dentro Leaflet (licenza BSD-3) |

Le etichette usano il carattere senza grazie del sistema (sans-serif), quindi
non servono file di font.

Dati della mappa: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
elaborati da [Protomaps](https://protomaps.com). L'attribuzione deve restare visibile sulla mappa.

## Perché zoom massimo 13

GitHub rifiuta i file più grandi di 100 MB. Misure fatte il 13/12/2026 (build Protomaps del 12/12/2026):

| Ritaglio | Zoom massimo | Dimensione |
|---|---|---|
| Provincia di Bergamo | 13 | 16,5 MB (quello usato) |
| Provincia di Bergamo | 14 | 29 MB |
| Tutta la Lombardia | 12 | 45 MB |
| Tutta la Lombardia | 13 | 91 MB |

Lo zoom 13 aggiunge, rispetto al 12, i nomi delle vie e i punti di interesse.
Oltre lo zoom 13 la mappa ingrandisce le tessere che ha (opzione `maxDataZoom: 13`
in `prova.html` e in `js/mappa.js`), quindi si può zoomare lo stesso fino a 17.
Se si cambia lo zoom massimo del file, va cambiato anche `maxDataZoom`.

## Come rifare il ritaglio (per aggiornare la mappa)

Serve il programma [go-pmtiles](https://github.com/protomaps/go-pmtiles).
Si sceglie una data dalla pagina https://maps.protomaps.com/builds/ e si lancia,
dentro questa cartella:

```sh
pmtiles extract https://build.protomaps.com/20261212.pmtiles provincia_bergamo.pmtiles \
  --region=confine_provincia_bergamo.geojson --maxzoom=13
```

Il programma scarica solo i pezzi che servono (circa 17 MB), non tutto il mondo.

## Provare in locale

Il file `.pmtiles` viene letto "a pezzi" (richieste HTTP Range), quindi serve
un server che le supporti, per esempio: `npx http-server` dalla cartella del
repository, poi aprire `http://localhost:8080/mappa/prova.html`.
Su GitHub Pages funziona già così.
