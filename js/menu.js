// menu.js: il menù ad hamburger e i riquadri apribili. Serve a tutte le pagine.

// 1. Il tasto ☰ apre e chiude il menù
const tastoMenu = document.querySelector('.tasto-menu');
const menu = document.getElementById('menu');
tastoMenu.addEventListener('click', function () {
  const aperto = tastoMenu.getAttribute('aria-expanded') === 'true';
  tastoMenu.setAttribute('aria-expanded', String(!aperto));  // per i lettori di schermo
  menu.hidden = aperto;                                       // mostra o nasconde le voci
});

// 2. Evidenziamo la voce della pagina in cui siamo.
// Le pagine di una stazione e di un inquinante contano come "Stazioni" e "Inquinanti".
const paginaAttuale = window.location.pathname.split('/').pop() || 'index.html';
const vocePerPagina = {
  'index.html': 'index.html',
  'stazioni.html': 'stazioni.html',
  'stazione.html': 'stazioni.html',
  'inquinanti.html': 'inquinanti.html',
  'inquinante.html': 'inquinanti.html'
};
for (const link of menu.querySelectorAll('a')) {
  if (link.dataset.pagina === vocePerPagina[paginaAttuale]) {
    link.setAttribute('aria-current', 'page');
  }
}

// 3. I riquadri apribili (<details>) con la classe "aperto-su-schermo-largo"
// sono già aperti su computer e tablet, e chiusi sul telefono (dove occupano troppo spazio).
if (window.matchMedia('(min-width: 700px)').matches) {
  for (const riquadro of document.querySelectorAll('details.aperto-su-schermo-largo')) {
    riquadro.open = true;
  }
}
