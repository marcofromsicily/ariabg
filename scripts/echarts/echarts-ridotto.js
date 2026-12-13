// echarts-ridotto.js: una versione "su misura" di Apache ECharts per questo sito.
// Il file completo di ECharts pesa circa 1,1 MB; qui prendiamo solo i pezzi che usiamo
// (grafico a linee, griglia, fumetto, zoom) e il file finale pesa circa la metà.
//
// Per rigenerare vendor/echarts/echarts.min.js, da questa cartella:
//   npm install
//   npm run build
// Il codice di ECharts non viene modificato: viene solo "ritagliato".
// Licenza di ECharts: Apache 2.0 (vedi vendor/echarts/LICENSE e NOTICE).

import * as echarts from 'echarts/core';                       // il nucleo di ECharts
import { LineChart } from 'echarts/charts';                    // solo i grafici a linee
import { GridComponent, TooltipComponent, DataZoomComponent } from 'echarts/components';  // assi, fumetto, zoom
import { CanvasRenderer } from 'echarts/renderers';            // disegno su <canvas>
import langIT from 'echarts/lib/i18n/langIT.js';                // mesi e giorni in italiano

// Diciamo a ECharts quali pezzi abbiamo incluso
echarts.use([LineChart, GridComponent, TooltipComponent, DataZoomComponent, CanvasRenderer]);
// Registriamo l'italiano con il nome 'IT' (lo usa js/grafici.js)
echarts.registerLocale('IT', langIT);
// Rendiamo ECharts disponibile alle pagine come variabile globale "echarts"
window.echarts = echarts;
