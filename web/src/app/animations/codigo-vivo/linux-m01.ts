import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 1 de Linux: stdin/stdout/stderr y redirecciones, pipes (cut/sort/uniq) y find.
// Comandos, scripts y salidas del proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX01_REDIRECCIONES: LiveCodeConfig = {
  title: 'Linux: separar stdout (1) de stderr (2) con > , >> y 2>',
  steps: [
    {
      caption: 'Error típico: redirigir solo la salida normal con `>`. El error viaja por stderr (2) y sigue apareciendo en pantalla, no en el archivo.',
      files: [f('terminal.sh', 'ls carpeta_inexistente > salida.txt', 'cat salida.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ls: cannot access \'carpeta_inexistente\': No such file or directory', '(salida.txt quedó vacío: el error no era stdout)'] },
    },
    {
      caption: '`2>` captura el canal de errores por separado; así los registros y los errores no se mezclan.',
      files: [f('terminal.sh', 'ls carpeta_inexistente 2> logs/errores.txt', 'cat logs/errores.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ls: cannot access \'carpeta_inexistente\': No such file or directory'] },
    },
    {
      caption: '`>` crea o reemplaza; `>>` agrega al final. El reporte junta un título y el conteo de líneas del CSV.',
      files: [f('02_redirecciones.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'echo "Reporte generado:" > logs/resumen.txt', 'wc -l datos/productos.csv >> logs/resumen.txt', 'cat logs/resumen.txt')],
      active: '02_redirecciones.sh',
      output: { cmd: 'bash scripts/02_redirecciones.sh', lines: ['Reporte generado:', '5 datos/productos.csv'] },
    },
  ],
};

export const LX01_PIPES: LiveCodeConfig = {
  title: 'Linux: encadenar herramientas con pipes (cut, sort, uniq)',
  steps: [
    {
      caption: 'Error típico: contar categorías sin saltar la cabecera. `cut` incluye la palabra "categoria" del encabezado como si fuera un dato.',
      files: [f('terminal.sh', 'cut -d, -f3 datos/productos.csv | sort | uniq -c')],
      active: 'terminal.sh',
      output: { cmd: 'cut -d, -f3 datos/productos.csv | sort | uniq -c', lines: ['1 Bebidas', '1 categoria', '1 Hogar', '2 Tecnologia'] },
    },
    {
      caption: '`tail -n +2` salta la cabecera; el pipe conecta cut → sort → uniq -c → sort -nr para el ranking real de categorías.',
      files: [f('03_pipeline_categorias.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'tail -n +2 datos/productos.csv | cut -d, -f3 | sort | uniq -c | sort -nr')],
      active: '03_pipeline_categorias.sh',
      output: { cmd: 'bash scripts/03_pipeline_categorias.sh', lines: ['2 Tecnologia', '1 Hogar', '1 Bebidas'] },
    },
  ],
};

export const LX01_FIND: LiveCodeConfig = {
  title: 'Linux: buscar archivos por nombre con find (no solo la carpeta actual)',
  steps: [
    {
      caption: 'Error típico: `ls *.csv` solo mira la carpeta actual; no encuentra los archivos que están dentro de subcarpetas como datos/ o logs/.',
      files: [f('terminal.sh', 'ls *.csv')],
      active: 'terminal.sh',
      output: { cmd: 'ls *.csv', lines: ['ls: no matches found: *.csv'] },
    },
    {
      caption: '`find` recorre el árbol de carpetas; con `-name` y `-o` (o lógico) encuentra CSV y logs estén donde estén.',
      files: [f('04_buscar_archivos.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'find . -maxdepth 2 -type f \\( -name "*.csv" -o -name "*.log" \\) | sort')],
      active: '04_buscar_archivos.sh',
      output: { cmd: 'bash scripts/04_buscar_archivos.sh', lines: ['./datos/productos.csv', './logs/aurora.log'] },
    },
  ],
};
