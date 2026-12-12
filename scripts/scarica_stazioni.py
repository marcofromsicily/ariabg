"""
scarica_stazioni.py
===================

Scarica da Regione Lombardia (portale Open Data) l'elenco delle stazioni
di misura della qualità dell'aria della provincia di Bergamo, con i sensori
ATTIVI installati su ciascuna stazione (i sensori dismessi sono esclusi),
e lo salva così come arriva nel file:

    data/stazioni_sensori.geojson

Il file è un GeoJSON (FeatureCollection) con la struttura originale della
Regione: UNA Feature per ogni SENSORE. Ogni Feature contiene:
  - geometry:   il punto della stazione, [longitudine, latitudine]
  - properties: idsensore, nometiposensore, unitamisura, idstazione,
                nomestazione, quota, comune, storico, datastart, datastop, ...
Tutti i valori nelle properties sono testi (es. idsensore "17297").

Pensato per girare una volta al mese dentro una GitHub Action:
la Action fa il checkout del repository, lancia questo script e poi
fa il commit del file aggiornato.

Fonte dati: dataset "Stazioni qualità dell'aria" (licenza CC0)
https://www.dati.lombardia.it/resource/ib47-atvt.geojson

Uso:
    pip install requests
    python scripts/scarica_stazioni.py   (lanciato dalla cartella principale del repo)
"""

# --- Librerie -----------------------------------------------------------------

import json                 # per scrivere il file GeoJSON (che è JSON)
from pathlib import Path    # per gestire i percorsi dei file in modo semplice

import requests             # per fare le richieste HTTP alla Regione


# --- Impostazioni -------------------------------------------------------------

# Indirizzo dell'API del dataset delle stazioni, in formato GeoJSON.
# (Lo stesso dataset si può avere anche in .json o .csv cambiando l'estensione.)
URL_API_STAZIONI = "https://www.dati.lombardia.it/resource/ib47-atvt.geojson"

# Sigla della provincia che ci interessa.
PROVINCIA = "BG"

# Nel dataset il campo "storico" vale "N" per i sensori attivi
# e "S" per quelli dismessi (storici). Teniamo solo gli attivi.
SOLO_ATTIVI = "N"

# Dove salvare il risultato (percorso relativo alla cartella del repository).
FILE_DI_USCITA = Path("data/stazioni_sensori.geojson")

# Quanti secondi aspettare la risposta del server prima di arrendersi.
TIMEOUT_SECONDI = 60


# --- 1. Scaricare i dati ------------------------------------------------------

def scarica_geojson_della_provincia(provincia):
    """
    Chiede alla Regione il GeoJSON con i sensori attivi di una provincia.
    Restituisce il GeoJSON così come arriva, senza modificarlo.
    """
    # Parametri della richiesta, scritti nel linguaggio di query di Socrata (SoQL):
    #   $where  -> filtro: solo i sensori della provincia scelta
    #              E solo quelli attivi (storico = 'N')
    #   $order  -> ordinamento: per stazione e poi per sensore
    #              (così il file cambia solo quando cambiano davvero i dati)
    #   $limit  -> numero massimo di sensori. Senza questo parametro il server
    #              ne restituisce al massimo 1000; la provincia ne ha circa 60,
    #              quindi 5000 è un margine abbondante.
    parametri = {
        "$where": f"provincia = '{provincia}' AND storico = '{SOLO_ATTIVI}'",
        "$order": "idstazione, idsensore",
        "$limit": 5000,
    }

    # Facciamo la richiesta GET al server.
    risposta = requests.get(URL_API_STAZIONI, params=parametri, timeout=TIMEOUT_SECONDI)

    # Se il server risponde con un errore (es. 404 o 500) lo script si ferma qui
    # con un messaggio chiaro: così la GitHub Action risulta "fallita"
    # e non sovrascriviamo il file buono con dati sbagliati.
    risposta.raise_for_status()

    # Trasformiamo il testo ricevuto in un oggetto Python (dizionario).
    return risposta.json()


# --- 2. Controllare che i dati abbiano senso ----------------------------------

def controlla_geojson(geojson, provincia):
    """
    Controllo di sicurezza prima di salvare: deve essere una FeatureCollection
    e deve contenere almeno un sensore. Se no, ferma lo script con un errore
    e il vecchio file resta com'era.
    Restituisce il numero di sensori trovati.
    """
    if geojson.get("type") != "FeatureCollection":
        raise RuntimeError("La risposta della Regione non è una FeatureCollection GeoJSON")

    sensori = geojson.get("features") or []
    if not sensori:
        raise RuntimeError(f"Nessun sensore trovato per la provincia {provincia}")

    return len(sensori)


# --- 3. Salvare il file -------------------------------------------------------

def salva_json(dati, percorso):
    """
    Scrive i dati in un file leggibile: indentato (una informazione per riga,
    comodo per vedere le differenze su GitHub) e con le lettere accentate
    scritte normalmente. Il contenuto resta identico a quello della Regione.
    """
    # Crea la cartella "data" se non esiste ancora.
    percorso.parent.mkdir(parents=True, exist_ok=True)

    with open(percorso, "w", encoding="utf-8") as file:
        json.dump(dati, file, ensure_ascii=False, indent=2)
        file.write("\n")   # una riga vuota finale, buona abitudine per git


# --- Programma principale -----------------------------------------------------

def main():
    print(f"Scarico stazioni e sensori della provincia {PROVINCIA}...")
    geojson = scarica_geojson_della_provincia(PROVINCIA)

    numero_sensori = controlla_geojson(geojson, PROVINCIA)
    print(f"  ricevuti {numero_sensori} sensori attivi")

    salva_json(geojson, FILE_DI_USCITA)
    print(f"Fatto! File salvato in {FILE_DI_USCITA}")


# Questa riga fa partire main() solo quando lo script viene lanciato
# direttamente (python scripts/scarica_stazioni.py), non quando viene importato.
if __name__ == "__main__":
    main()
