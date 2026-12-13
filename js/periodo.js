// periodo.js: i bottoni "Ultimi 10 giorni" / "Ultimi 30 giorni"
// delle pagine di una stazione e di un inquinante.
// Quando si sceglie un periodo, carica i file delle misure che servono
// e chiama la funzione della pagina che ridisegna grafici e CSV.

// - disegna: la funzione della pagina, riceve (fileMesi, giorni)
async function avviaSceltaPeriodo(disegna) {
  const gruppo = document.getElementById('periodo');
  const info = document.getElementById('info-dati');

  // Creiamo un bottone per ogni periodo previsto in dati.js (PERIODI)
  const bottoni = [];
  for (const giorni of PERIODI) {
    const bottone = document.createElement('button');
    bottone.type = 'button';
    bottone.textContent = 'Ultimi ' + giorni + ' giorni';
    bottone.addEventListener('click', function () { scegli(giorni); });
    gruppo.appendChild(bottone);
    bottoni.push({ giorni: giorni, bottone: bottone });
  }

  // Cosa succede quando si sceglie un periodo
  async function scegli(giorni) {
    // Il bottone scelto resta "premuto" (aria-pressed lo dice anche ai lettori di schermo)
    for (const b of bottoni) b.bottone.setAttribute('aria-pressed', String(b.giorni === giorni));
    info.textContent = 'Caricamento dei dati…';
    const fileMesi = await caricaMisure(giorni);  // scarica solo i mesi che mancano
    info.textContent = testoPeriodo(giorni, fileMesi);
    disegna(fileMesi, giorni);
  }

  // All'apertura della pagina: il primo periodo (10 giorni)
  await scegli(PERIODI[0]);
}
