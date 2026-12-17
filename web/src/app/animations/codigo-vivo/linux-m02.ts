import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 2 de Linux: grep (patrones), sed (transformar texto) y awk (columnas y sumas).
// Usa logs/aurora.log y datos/productos.csv del proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX02_GREP: LiveCodeConfig = {
  title: 'Linux: buscar patrones en un log con grep y expresiones regulares',
  steps: [
    {
      caption: 'Error típico: `grep ERROR` encuentra solo los errores y se te escapan los avisos (WARN) que también importan.',
      files: [f('terminal.sh', 'grep ERROR logs/aurora.log')],
      active: 'terminal.sh',
      output: {
        cmd: 'grep ERROR logs/aurora.log',
        lines: [
          '2026-03-01 10:00:05 ERROR POST /api/pagos 503 1502ms timeout',
          '2026-03-01 10:00:09 ERROR POST /api/pagos 500 88ms db_error',
        ],
      },
    },
    {
      caption: '`-E` activa regex extendida: `ERROR|WARN` captura ambos; `-n` añade el número de línea para ubicarlos en el archivo.',
      files: [f('05_grep_errores.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'grep -En "ERROR|WARN" logs/aurora.log')],
      active: '05_grep_errores.sh',
      output: {
        cmd: 'bash scripts/05_grep_errores.sh',
        lines: [
          '3:2026-03-01 10:00:05 ERROR POST /api/pagos 503 1502ms timeout',
          '4:2026-03-01 10:00:07 WARN  GET /api/stock 429 3ms rate_limit',
          '5:2026-03-01 10:00:09 ERROR POST /api/pagos 500 88ms db_error',
        ],
      },
    },
  ],
};

export const LX02_SED: LiveCodeConfig = {
  title: 'Linux: transformar texto con sed (y por qué no toca el archivo)',
  steps: [
    {
      caption: '`sed` trabaja sobre un flujo: imprime el texto cambiado en pantalla, pero el archivo original NO cambia. Es lo que confunde a casi todos.',
      files: [f('06_sed_limpieza.sh', '#!/usr/bin/env bash', 'set -euo pipefail', "sed 's/Tecnologia/Tech/g' datos/productos.csv")],
      active: '06_sed_limpieza.sh',
      output: {
        cmd: 'bash scripts/06_sed_limpieza.sh',
        lines: [
          'sku,nombre,categoria,precio,stock',
          'CAF-001,Cafe Origen,Bebidas,14.90,40',
          'TAZ-002,Taza Ceramica,Hogar,29.90,15',
          'TEC-003,Teclado Mecanico,Tech,89.90,8',
          'RAT-004,Raton Inalambrico,Tech,34.50,22',
        ],
      },
    },
    {
      caption: 'Para guardar el cambio en el archivo se usa `-i` (in-place). Sin `-i`, el CSV sigue diciendo "Tecnologia".',
      files: [f('terminal.sh', "sed -i 's/Tecnologia/Tech/g' datos/productos.csv", 'grep -c Tech datos/productos.csv')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2'] },
    },
  ],
};

export const LX02_AWK: LiveCodeConfig = {
  title: 'Linux: sumar y calcular por columnas con awk',
  steps: [
    {
      caption: 'Error típico: querer totalizar con `cut`. `cut` extrae columnas pero no sabe sumar: no hace aritmética.',
      files: [f('terminal.sh', '# cut saca la columna 5 (stock), pero no puede sumarla', 'tail -n +2 datos/productos.csv | cut -d, -f5')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['40', '15', '8', '22', '(cuatro números sueltos, sin total)'] },
    },
    {
      caption: '`awk` recorre fila por fila (`NR>1` salta la cabecera), acumula unidades y valor, e imprime el total en `END`.',
      files: [f('07_awk_inventario.sh', '#!/usr/bin/env bash', 'set -euo pipefail', "awk -F, 'NR > 1 { unidades += $5; valor += $4 * $5 }", 'END { printf "Unidades: %d | Valor total: $%.2f\\n", unidades, valor }\' datos/productos.csv')],
      active: '07_awk_inventario.sh',
      output: { cmd: 'bash scripts/07_awk_inventario.sh', lines: ['Unidades: 85 | Valor total: $2522.70'] },
    },
  ],
};
