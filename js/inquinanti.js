// inquinanti.js: l'elenco degli inquinanti misurati in provincia (inquinanti.html).
// Ogni voce apre la pagina dell'inquinante con un grafico per stazione.

async function avviaInquinanti() {
  const sensori = await caricaSensori();
  const tipi = raggruppaPerInquinante(sensori);  // { nometiposensore: [sensori...] }

  const elenco = document.getElementById('elenco-inquinanti');
  const nomi = Object.keys(tipi).sort(function (a, b) {
    return ordineInquinante(a) - ordineInquinante(b);
  });
  for (const tipo of nomi) {
    const quante = tipi[tipo].length;  // un sensore per stazione
    const voce = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'bottone-elenco';
    link.href = 'inquinante.html?id=' + perNomeFile(tipo);
    const nome = document.createElement('strong');
    nome.textContent = nomeInquinante(tipo);
    const dettagli = document.createElement('span');
    dettagli.textContent = 'Misurato in ' + quante + (quante === 1 ? ' stazione' : ' stazioni');
    link.append(nome, dettagli);
    voce.appendChild(link);
    elenco.appendChild(voce);
  }
}

avviaInquinanti();
