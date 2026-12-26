import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV08_ESTRICTO: LiveCodeConfig = {
  title: 'Fallar pronto',
  steps: [
    {
      caption: 'Sin modo estricto sigue.',
      files: [f('estricto.sh', 'false | true; echo $?')],
      active: 'estricto.sh',
      output: { cmd: 'bash estricto.sh', lines: ['sin pipefail: 0', 'con pipefail: 1'] },
    },
  ],
};

export const LXV08_TRAP: LiveCodeConfig = {
  title: 'Limpiar pase lo que pase',
  steps: [
    {
      caption: 'El temporal desaparece aunque falle.',
      files: [f('trap.sh', 'trap \'rm -f "$tmp"\' EXIT')],
      active: 'trap.sh',
      output: { cmd: 'bash trap.sh', lines: ['temporal borrado'] },
    },
  ],
};

export const LXV08_JQ: LiveCodeConfig = {
  title: 'Filtrar y sumar',
  steps: [
    {
      caption: 'Solo los pagados.',
      files: [f('jq.sh', 'jq -r \'.[] | select(.estado == "PAGADO") | .id\'')],
      active: 'jq.sh',
      output: { cmd: 'bash jq.sh', lines: ['total pagado: 250'] },
    },
  ],
};
