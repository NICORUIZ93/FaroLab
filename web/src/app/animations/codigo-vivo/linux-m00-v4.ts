import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV00_UBICACION: LiveCodeConfig = {
  title: 'Moverse sin perderse',
  steps: [
    {
      caption: 'Dónde estoy.',
      files: [f('ubicacion.sh', 'pwd')],
      active: 'ubicacion.sh',
      output: { cmd: 'bash ubicacion.sh', lines: ['/root/labs/linux/aurora-sys'] },
    },
    {
      caption: 'Qué hay aquí, ocultos incluidos.',
      files: [f('ubicacion.sh', 'ls -a')],
      active: 'ubicacion.sh',
      output: { cmd: 'bash ubicacion.sh', lines: ['datos/respaldo.csv', '.env'] },
    },
  ],
};

export const LXV00_ARCHIVOS: LiveCodeConfig = {
  title: 'Copiar, renombrar y borrar',
  steps: [
    {
      caption: 'Cada orden deja su rastro.',
      files: [f('archivos.sh', 'cp datos/productos.csv datos/copia.csv', 'mv datos/copia.csv datos/respaldo.csv')],
      active: 'archivos.sh',
      output: { cmd: 'bash archivos.sh', lines: ['respaldo.csv'] },
    },
  ],
};

export const LXV00_LEER: LiveCodeConfig = {
  title: 'Solo lo que necesitas',
  steps: [
    {
      caption: 'El principio y el final.',
      files: [f('leer.sh', 'head -n 2 logs/aurora.log', 'tail -n 1 logs/aurora.log')],
      active: 'leer.sh',
      output: { cmd: 'bash leer.sh', lines: ['2026-01-10 08:00:01 INFO servidor iniciado', '2026-01-10 08:12:55 ERROR sin stock producto=4'] },
    },
  ],
};
