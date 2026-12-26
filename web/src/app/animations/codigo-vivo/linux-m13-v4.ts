import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV13_MASTER: LiveCodeConfig = {
  title: 'Todo en un comando',
  steps: [
    {
      caption: 'En verde.',
      files: [f('master.sh', 'bash scripts/23_ops_master.sh')],
      active: 'master.sh',
      output: { cmd: 'bash master.sh', lines: ['ESTADO FINAL: OK'] },
    },
    {
      caption: 'Se detiene si algo va mal.',
      files: [f('master.sh', 'chmod 644 datos/secreto.env', 'bash scripts/23_ops_master.sh')],
      active: 'master.sh',
      output: { cmd: 'bash master.sh', lines: ['ALERTA permisos inseguros: datos/secreto.env'] },
    },
  ],
};

export const LXV13_RUNBOOK: LiveCodeConfig = {
  title: 'Un README que se puede probar',
  steps: [
    {
      caption: 'Comprobar que nombra lo que existe.',
      files: [f('runbook.sh', 'grep -o "scripts/[^ `]*" README.md')],
      active: 'runbook.sh',
      output: { cmd: 'bash runbook.sh', lines: ['existe: scripts/23_ops_master.sh'] },
    },
  ],
};

export const LXV13_TRIAJE: LiveCodeConfig = {
  title: 'Cinco preguntas en orden',
  steps: [
    {
      caption: 'El guion responde.',
      files: [f('triaje.sh', 'bash scripts/24_triaje_rapido.sh')],
      active: 'triaje.sh',
      output: { cmd: 'bash triaje.sh', lines: ['1) Últimos errores:', '2026-01-10 08:12:55 ERROR sin stock producto=4'] },
    },
  ],
};
