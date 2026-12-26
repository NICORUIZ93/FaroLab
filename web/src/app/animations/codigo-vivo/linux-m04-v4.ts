import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV04_SENALES: LiveCodeConfig = {
  title: 'Pedir o forzar',
  steps: [
    {
      caption: 'TERM deja limpiar.',
      files: [f('senales.sh', 'kill -TERM $PID')],
      active: 'senales.sh',
      output: { cmd: 'bash senales.sh', lines: ['guardando antes de salir'] },
    },
    {
      caption: 'KILL no.',
      files: [f('senales.sh', 'kill -KILL $PID')],
      active: 'senales.sh',
      output: { cmd: 'bash senales.sh', lines: ['código 137'] },
    },
  ],
};

export const LXV04_RECURSOS: LiveCodeConfig = {
  title: 'Tres preguntas',
  steps: [
    {
      caption: 'Quién ocupa el disco.',
      files: [f('recursos.sh', 'du -sh datos logs scripts | sort -h')],
      active: 'recursos.sh',
      output: { cmd: 'bash recursos.sh', lines: ['12K\tscripts'] },
    },
  ],
};

export const LXV04_TMUX: LiveCodeConfig = {
  title: 'Sigue viva sin ti',
  steps: [
    {
      caption: 'Lanzar, salir y leer.',
      files: [f('tmux.sh', 'tmux new-session -d -s tarea', 'tmux capture-pane -p -t tarea')],
      active: 'tmux.sh',
      output: { cmd: 'bash tmux.sh', lines: ['paso 3'] },
    },
  ],
};
