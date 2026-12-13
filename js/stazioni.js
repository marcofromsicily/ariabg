// stazioni.js: la pagina con tutte le stazioni della provincia (stazioni.html).
// Mappa delle stazioni e, sotto, un bottone per aprire i dati di ciascuna.

async function avviaStazioni() {
  const sensori = await caricaSensori();
  const stazioni = stazioniInOrdine(raggruppaPerStazione(sensori));

  // 1. La mappa: il nome compare passando sul pallino, il fumetto ha il link alla stazione
  disegnaMappa('mappa-leaflet', stazioni, { nomiFissi: false, conLink: true });

  // 2. Un bottone per stazione
  const elenco = document.getElementById('elenco-stazioni');
  for (const st of stazioni) {
    const voce = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'bottone-elenco';
    link.href = 'stazione.html?id=' + st.id;
    link.style.borderLeft = '6px solid ' + coloreStazione(st.id);  // il colore della stazione
    const nome = document.createElement('strong');
    nome.textContent = st.nome;
    const dettagli = document.createElement('span');
    dettagli.textContent = 'Comune di ' + st.comune + ' · ' + st.sensori.length +
      (st.sensori.length === 1 ? ' sensore' : ' sensori');
    link.append(nome, dettagli);
    voce.appendChild(link);
    elenco.appendChild(voce);
  }
}

avviaStazioni();
