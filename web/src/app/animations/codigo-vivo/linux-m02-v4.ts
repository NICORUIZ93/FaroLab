import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV02_GREP: LiveCodeConfig = {
  title: 'Encontrar lo que importa',
  steps: [
    {
      caption: 'Errores y avisos con su línea.',
      files: [f('grep.sh', "grep -En 'ERROR|WARN' logs/aurora.log")],
      active: 'grep.sh',
      output: { cmd: 'bash grep.sh', lines: ['2:2026-01-10 08:05:12 WARN disco al 81%', '5:2026-01-10 08:12:55 ERROR sin stock producto=4'] },
    },
  ],
};

export const LXV02_SED: LiveCodeConfig = {
  title: 'Sustituir sin dañar',
  steps: [
    {
      caption: 'Primero mira.',
      files: [f('sed.sh', "sed 's/Tecnologia/Tech/g' datos/productos.csv")],
      active: 'sed.sh',
      output: { cmd: 'bash sed.sh', lines: ['1,Teclado,Tech,90,12'] },
    },
    {
      caption: 'Luego edita con copia.',
      files: [f('sed.sh', "sed -i.bak 's/Oficina/Office/' datos/productos.csv")],
      active: 'sed.sh',
      output: { cmd: 'bash sed.sh', lines: ['datos/productos.csv.bak'] },
    },
  ],
};

export const LXV02_AWK: LiveCodeConfig = {
  title: 'Totales del inventario',
  steps: [
    {
      caption: 'Acumula y al final imprime.',
      files: [f('awk.sh', 'NR>1 { u += $5; v += $4*$5 }', 'END { print u, v }')],
      active: 'awk.sh',
      output: { cmd: 'bash awk.sh', lines: ['Unidades: 55 | Valor total: $3510'] },
    },
  ],
};
