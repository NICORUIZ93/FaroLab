import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV01_CANALES: LiveCodeConfig = {
  title: 'Cada canal a su sitio',
  steps: [
    {
      caption: 'El error no va al mismo sitio.',
      files: [f('canales.sh', 'ls datos nada > ok.txt 2> mal.txt')],
      active: 'canales.sh',
      output: { cmd: 'bash canales.sh', lines: ["ls: cannot access 'nada': No such file or directory", 'productos.csv'] },
    },
  ],
};

export const LXV01_PIPE: LiveCodeConfig = {
  title: 'Contar productos por categoría',
  steps: [
    {
      caption: 'Cuatro programas en fila.',
      files: [f('pipe.sh', 'tail -n +2 datos/productos.csv | cut -d, -f3', '  | sort | uniq -c | sort -nr')],
      active: 'pipe.sh',
      output: { cmd: 'bash pipe.sh', lines: ['      2 Tecnologia', '      1 Hogar'] },
    },
  ],
};

export const LXV01_FIND: LiveCodeConfig = {
  title: 'Encontrar y procesar',
  steps: [
    {
      caption: 'Cuenta líneas de cada hallazgo.',
      files: [f('buscar.sh', 'find . -name "*.csv" -print0', '  | xargs -0 wc -l')],
      active: 'buscar.sh',
      output: { cmd: 'bash buscar.sh', lines: ['./datos/ventas enero.csv', '  6 total'] },
    },
  ],
};
