"""
scarica_misure.py
=================

Scarica da Regione Lombardia (portale Open Data) le misure dei sensori
della qualità dell'aria della provincia di Bergamo, per il MESE CORRENTE
e il MESE PRECEDENTE, e le salva in un file per ogni mese:

    data/misure/AAAA-MM.json      (esempio: data/misure/2026-11.json)

Quali sensori? Quelli elencati in data/stazioni_sensori.geojson
(il file creato da scarica_stazioni.py): così non c'è nessun numero
scritto a mano dentro questo script.

Perché riscaricare ogni volta tutti e due i mesi, e non solo i giorni nuovi?
Perché la Regione ricontrolla (valida) le misure anche settimane dopo:
un valore può cambiare, o passare da provvisorio a validato.
Riscaricando tutto il periodo, i nostri file sono sempre allineati.
I file dei mesi più vecchi NON vengono toccati né cancellati.

Formato di ogni file (compatto, ma leggibile):

    {
      "mese": "2026-11",
      "aggiornato": "2026-12-12T20:15",
      "colonne": ["data", "valore", "stato"],
      "sensori": {
        "10505": [
          ["2026-11-01T00:00", 26.6, "VA"],
          ["2026-11-01T01:00", 24.1, "VA"],
          ...
        ],
        "10506": [ ... ]
      }
    }

  - ogni sensore ha la sua lista di misure, in ordine di tempo;
  - ogni misura è [data e ora, valore, stato];
  - "stato" vale "VA" se il dato è validato, altrimenti è provvisorio;
  - le misure mancanti (valore -9999 nell'API) non vengono salvate;
  - funziona per qualunque frequenza: misure orarie (es. NO2),
    giornaliere (es. PM10) o rare (es. metalli).

Pensato per girare una volta al giorno dentro una GitHub Action.

Fonte dati: dataset "Dati sensori aria" (licenza CC0)
https://www.dati.lombardia.it/resource/nicp-bhqi.json

Uso:
    pip install requests
    python scripts/scarica_misure.py   (lanciato dalla cartella principale del repo)
"""

# --- Librerie -----------------------------------------------------------------

import json                         # per leggere e scrivere file JSON
from datetime import date, datetime # per calcolare le date dei mesi
from pathlib import Path            # per gestire i percorsi dei file
from zoneinfo import ZoneInfo       # per usare l'ora italiana

import requests                     # per fare le richieste HTTP alla Regione


# --- Impostazioni -------------------------------------------------------------

# Indirizzo dell'API delle misure dei sensori.
URL_API_MISURE = "https://www.dati.lombardia.it/resource/nicp-bhqi.json"

# File con l'elenco dei sensori (creato da scarica_stazioni.py).
FILE_SENSORI = Path("data/stazioni_sensori.geojson")

# Cartella dove salvare un file per ogni mese.
CARTELLA_MISURE = Path("data/misure")

# Quante righe chiedere al server per ogni "pagina" di risultati.
# Due mesi per circa 60 sensori sono circa 60.000 righe: servono più pagine.
RIGHE_PER_PAGINA = 50000

# Nell'API il valore -9999 significa "misura mancante".
VALORE_MANCANTE = -9999

# Quanti secondi aspettare la risposta del server prima di arrendersi.
TIMEOUT_SECONDI = 120

# Le date della Regione sono in ora italiana: usiamo lo stesso fuso orario
# per capire qual è "oggi" (e quindi il mese corrente).
FUSO_ITALIA = ZoneInfo("Europe/Rome")


# --- 1. Leggere l'elenco dei sensori ------------------------------------------

def leggi_id_sensori(percorso):
    """
    Legge il GeoJSON delle stazioni e restituisce la lista degli idsensore
    (come testi, es. ["10505", "10506", ...]), senza doppioni e in ordine.
    """
    with open(percorso, encoding="utf-8") as file:
        geojson = json.load(file)

    # Ogni Feature del GeoJSON è un sensore: prendiamo il suo idsensore.
    id_sensori = {sensore["properties"]["idsensore"] for sensore in geojson["features"]}

    if not id_sensori:
        raise RuntimeError(f"Nessun sensore trovato in {percorso}")

    # sorted() li mette in ordine, così le richieste sono sempre uguali.
    return sorted(id_sensori)


# --- 2. Calcolare il periodo da scaricare -------------------------------------

def primo_giorno_mese_precedente(oggi):
    """
    Restituisce il primo giorno del mese prima di "oggi".
    Esempio: oggi = 12/12/2026  ->  01/11/2026
             oggi = 15/01/2027  ->  01/12/2026  (cambia anche l'anno)
    """
    if oggi.month == 1:
        return date(oggi.year - 1, 12, 1)
    return date(oggi.year, oggi.month - 1, 1)


# --- 3. Scaricare le misure ---------------------------------------------------

def scarica_misure(id_sensori, dal_giorno):
    """
    Chiede alla Regione tutte le misure dei sensori indicati, dal giorno
    indicato in poi. Il server restituisce i risultati a pagine:
    continuiamo a chiedere pagine finché non arriva una pagina incompleta.
    Restituisce la lista di tutte le righe ricevute.
    """
    # Trasformiamo ["10505", "10506"] nel testo "'10505', '10506'"
    # da mettere dentro il filtro "idsensore in (...)".
    elenco_id = ", ".join(f"'{id_sensore}'" for id_sensore in id_sensori)

    # Data di inizio nel formato usato dalla Regione: 2026-11-01T00:00:00
    data_inizio = f"{dal_giorno.isoformat()}T00:00:00"

    tutte_le_righe = []
    pagina = 0

    while True:
        # Parametri della richiesta, nel linguaggio di query di Socrata (SoQL):
        #   $where  -> solo i nostri sensori E solo dal giorno di inizio
        #   $order  -> ordine fisso (sensore, data): indispensabile perché
        #              le pagine non si sovrappongano né saltino righe
        #   $limit  -> quante righe per pagina
        #   $offset -> quante righe saltare (quelle delle pagine precedenti)
        parametri = {
            "$where": f"idsensore in ({elenco_id}) AND data >= '{data_inizio}'",
            "$order": "idsensore, data, idoperatore",
            "$limit": RIGHE_PER_PAGINA,
            "$offset": pagina * RIGHE_PER_PAGINA,
        }

        risposta = requests.get(URL_API_MISURE, params=parametri, timeout=TIMEOUT_SECONDI)

        # Se il server risponde con un errore lo script si ferma qui:
        # la GitHub Action risulta "fallita" e i file vecchi restano com'erano.
        risposta.raise_for_status()

        righe = risposta.json()
        tutte_le_righe.extend(righe)
        print(f"  pagina {pagina + 1}: {len(righe)} righe")

        # Se la pagina non è piena, era l'ultima.
        if len(righe) < RIGHE_PER_PAGINA:
            break
        pagina += 1

    if not tutte_le_righe:
        raise RuntimeError("La Regione non ha restituito nessuna misura: non salvo niente")

    return tutte_le_righe


# --- 4. Riorganizzare le misure per mese e per sensore ------------------------

def raggruppa_per_mese(righe):
    """
    Trasforma la lista di righe della Regione, ad esempio
        {"idsensore": "10505", "data": "2026-11-01T00:00:00.000",
         "valore": "26.6", "stato": "VA", "idoperatore": "1"}
    in un dizionario fatto così:
        { "2026-11": { "10505": [["2026-11-01T00:00", 26.6, "VA"], ...] } }
    Le misure mancanti (-9999) vengono scartate.
    """
    per_mese = {}

    for riga in righe:
        valore = float(riga["valore"])        # da testo "26.6" a numero 26.6
        if valore == VALORE_MANCANTE:
            continue                          # misura mancante: la saltiamo

        data_ora = riga["data"][:16]          # "2026-11-01T00:00:00.000" -> "2026-11-01T00:00"
        mese = data_ora[:7]                   # "2026-11-01T00:00"        -> "2026-11"
        id_sensore = riga["idsensore"]
        stato = riga.get("stato", "")         # "VA" = validato

        # setdefault crea il mese (o il sensore) la prima volta che lo incontra.
        sensori_del_mese = per_mese.setdefault(mese, {})
        misure_del_sensore = sensori_del_mese.setdefault(id_sensore, [])
        misure_del_sensore.append([data_ora, valore, stato])

    return per_mese


def avvisa_se_doppioni(per_mese):
    """
    Ogni sensore dovrebbe avere una sola misura per ogni data e ora.
    Se ne trova di più (ad esempio due "idoperatore" diversi per lo stesso
    sensore) lo scrive nel registro della Action, così ce ne accorgiamo.
    """
    for mese, sensori in per_mese.items():
        for id_sensore, misure in sensori.items():
            date_ore = [misura[0] for misura in misure]
            if len(date_ore) != len(set(date_ore)):
                print(f"  ATTENZIONE: il sensore {id_sensore} ha più misure "
                      f"con la stessa data e ora nel mese {mese}")


# --- 5. Salvare i file --------------------------------------------------------

def salva_mese(mese, sensori, aggiornato, cartella):
    """
    Scrive il file AAAA-MM.json di un mese.
    Una misura per riga: il file resta compatto ma si legge facilmente,
    e su GitHub si vede bene quali valori sono cambiati da un giorno all'altro.
    """
    cartella.mkdir(parents=True, exist_ok=True)
    percorso = cartella / f"{mese}.json"

    # Prepariamo le righe del file una alla volta.
    # json.dumps(...) trasforma un valore Python nel suo testo JSON.
    righe = [
        "{",
        f'  "mese": {json.dumps(mese)},',
        f'  "aggiornato": {json.dumps(aggiornato)},',
        '  "colonne": ["data", "valore", "stato"],',
        '  "sensori": {',
    ]

    id_ordinati = sorted(sensori)
    for numero, id_sensore in enumerate(id_ordinati):
        righe.append(f"    {json.dumps(id_sensore)}: [")

        misure = sensori[id_sensore]
        for posizione, misura in enumerate(misure):
            # Virgola dopo ogni misura tranne l'ultima (regola del JSON).
            virgola = "," if posizione < len(misure) - 1 else ""
            righe.append(f"      {json.dumps(misura, ensure_ascii=False)}{virgola}")

        virgola = "," if numero < len(id_ordinati) - 1 else ""
        righe.append(f"    ]{virgola}")

    righe.append("  }")
    righe.append("}")

    with open(percorso, "w", encoding="utf-8") as file:
        file.write("\n".join(righe) + "\n")

    return percorso


# --- Programma principale -----------------------------------------------------

def main():
    id_sensori = leggi_id_sensori(FILE_SENSORI)
    print(f"Sensori da scaricare: {len(id_sensori)}")

    oggi = datetime.now(FUSO_ITALIA).date()
    dal_giorno = primo_giorno_mese_precedente(oggi)
    print(f"Scarico le misure dal {dal_giorno} a oggi ({oggi})...")

    righe = scarica_misure(id_sensori, dal_giorno)
    print(f"  ricevute {len(righe)} righe in totale")

    per_mese = raggruppa_per_mese(righe)
    avvisa_se_doppioni(per_mese)

    # Data e ora dell'aggiornamento, in ora italiana (es. "2026-12-12T20:15").
    aggiornato = datetime.now(FUSO_ITALIA).strftime("%Y-%m-%dT%H:%M")

    # Salviamo solo i mesi che hanno almeno una misura.
    # (Il giorno 1 del mese, di notte, il mese corrente può essere ancora vuoto.)
    for mese in sorted(per_mese):
        sensori = per_mese[mese]
        percorso = salva_mese(mese, sensori, aggiornato, CARTELLA_MISURE)
        numero_misure = sum(len(misure) for misure in sensori.values())
        print(f"  salvato {percorso}: {len(sensori)} sensori, {numero_misure} misure")

    print("Fatto!")


# Questa riga fa partire main() solo quando lo script viene lanciato
# direttamente (python scripts/scarica_misure.py), non quando viene importato.
if __name__ == "__main__":
    main()
