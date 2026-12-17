import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 0 de Linux: primer contacto con la terminal (pwd/ls/cd, cp/mv/rm, cat/head/tail/man).
// Comandos y salidas tomados del proyecto del curso ~/labs/linux/aurora-sys (Tienda Aurora Sys).

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX00_UBICACION: LiveCodeConfig = {
  title: 'Linux: saber siempre dónde estás con pwd, ls y cd',
  steps: [
    {
      caption: 'Error típico: escribir la carpeta con barra inicial. `/datos` busca en la raíz del disco, no dentro de donde estás.',
      files: [f('terminal.sh', '# Estás en ~/labs/linux/aurora-sys', 'cd /datos')],
      active: 'terminal.sh',
      output: { cmd: 'cd /datos', lines: ['bash: cd: /datos: No such file or directory'] },
    },
    {
      caption: '`pwd` (print working directory) imprime la ruta absoluta exacta donde estás parado.',
      files: [f('terminal.sh', 'pwd')],
      active: 'terminal.sh',
      output: { cmd: 'pwd', lines: ['/home/aurora/labs/linux/aurora-sys'] },
    },
    {
      caption: '`ls -la` lista todo lo que hay, incluidos archivos ocultos y los permisos de cada uno.',
      files: [f('terminal.sh', 'ls -la')],
      active: 'terminal.sh',
      output: {
        cmd: 'ls -la',
        lines: [
          'total 20',
          'drwxr-xr-x 5 aurora aurora 4096 dic 17 13:30 .',
          'drwxr-xr-x 3 aurora aurora 4096 dic 17 13:28 ..',
          'drwxr-xr-x 2 aurora aurora 4096 dic 17 13:30 datos',
          'drwxr-xr-x 2 aurora aurora 4096 dic 17 13:30 logs',
          'drwxr-xr-x 2 aurora aurora 4096 dic 17 13:30 scripts',
        ],
      },
    },
    {
      caption: '`cd datos` (sin barra inicial) entra a la subcarpeta de donde estás; `pwd` confirma el cambio.',
      files: [f('terminal.sh', 'cd datos', 'pwd')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/home/aurora/labs/linux/aurora-sys/datos'] },
    },
  ],
};

export const LX00_ARCHIVOS: LiveCodeConfig = {
  title: 'Linux: copiar, mover y borrar con cp, mv y rm sin accidentes',
  steps: [
    {
      caption: 'Error típico: correr `rm -rf *` sin mirar primero dónde estás. Borra todo lo de la carpeta actual sin preguntar ni papelera.',
      files: [f('terminal.sh', '# ¿En qué carpeta estoy? No lo comprobé...', 'rm -rf *')],
      active: 'terminal.sh',
      output: { cmd: 'rm -rf *', lines: ['(sin salida: borró todo lo de la carpeta actual, sin vuelta atrás)'] },
    },
    {
      caption: 'Hábito seguro: comprobar siempre con `pwd` antes de un borrado, y probar el patrón con `ls` antes del `rm`.',
      files: [f('terminal.sh', 'pwd', 'ls *.tmp')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/home/aurora/labs/linux/aurora-sys', 'prueba.tmp  viejo.tmp'] },
    },
    {
      caption: '`cp` copia, `mv` mueve o renombra, `rm` borra. En cadena: copio productos.csv, renombro la copia y borro la temporal.',
      files: [f('terminal.sh', 'cp datos/productos.csv datos/copia.csv', 'mv datos/copia.csv datos/respaldo.csv', 'rm datos/respaldo.csv', 'ls -1 datos/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['productos.csv'] },
    },
  ],
};

export const LX00_LEER: LiveCodeConfig = {
  title: 'Linux: leer archivos con cat, head, tail y pedir ayuda con man',
  steps: [
    {
      caption: 'Aquí el log tiene 5 líneas, pero en un servidor real tendría millones: `cat` las volcaría todas y te pasaría lo que buscabas.',
      files: [f('terminal.sh', 'cat logs/aurora.log')],
      active: 'terminal.sh',
      output: {
        cmd: 'cat logs/aurora.log',
        lines: [
          '2026-03-01 10:00:01 INFO  GET /api/productos 200 12ms',
          '2026-03-01 10:00:02 INFO  POST /api/pedidos 201 45ms',
          '2026-03-01 10:00:05 ERROR POST /api/pagos 503 1502ms timeout',
          '2026-03-01 10:00:07 WARN  GET /api/stock 429 3ms rate_limit',
          '2026-03-01 10:00:09 ERROR POST /api/pagos 500 88ms db_error',
        ],
      },
    },
    {
      caption: '`head -n 2` muestra el inicio, `tail -n 2` el final y `wc -l` cuenta las líneas: ves solo lo que necesitas.',
      files: [f('terminal.sh', 'head -n 2 logs/aurora.log && echo "---" && tail -n 2 logs/aurora.log && wc -l logs/aurora.log')],
      active: 'terminal.sh',
      output: {
        cmd: 'bash terminal.sh',
        lines: [
          '2026-03-01 10:00:01 INFO  GET /api/productos 200 12ms',
          '2026-03-01 10:00:02 INFO  POST /api/pedidos 201 45ms',
          '---',
          '2026-03-01 10:00:07 WARN  GET /api/stock 429 3ms rate_limit',
          '2026-03-01 10:00:09 ERROR POST /api/pagos 500 88ms db_error',
          '5 logs/aurora.log',
        ],
      },
    },
    {
      caption: '`tail -f` sigue el archivo en vivo: cada línea nueva que el servidor escribe aparece sola. Se sale con Ctrl+C.',
      files: [f('terminal.sh', 'tail -f logs/aurora.log')],
      active: 'terminal.sh',
      output: {
        cmd: 'tail -f logs/aurora.log',
        lines: [
          '2026-03-01 10:00:09 ERROR POST /api/pagos 500 88ms db_error',
          '2026-03-01 10:00:14 INFO  GET /api/productos 200 9ms',
          '(sigue esperando líneas nuevas... Ctrl+C para salir)',
        ],
      },
    },
  ],
};
