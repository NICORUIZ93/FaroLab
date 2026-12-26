import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL25_ELEGIR: LiveCodeConfig = {
  title: 'Tarea, aviso o historia',
  steps: [
    {
      caption: 'Una tarea se confirma y desaparece de la cola.',
      files: [f('trabajar.py', 'canal.basic_ack(metodo.delivery_tag)')],
      active: 'trabajar.py',
      output: { cmd: 'python trabajar.py $COLA', lines: ['enviando a luis', 'enviando a marta'] },
    },
    {
      caption: 'Una historia permanece y otro grupo la relee.',
      files: [f('leer.py', 'group_id=sys.argv[2]')],
      active: 'leer.py',
      output: { cmd: 'python leer.py $KAFKA auditoria', lines: ['auditoria leyó 4'] },
    },
  ],
};
