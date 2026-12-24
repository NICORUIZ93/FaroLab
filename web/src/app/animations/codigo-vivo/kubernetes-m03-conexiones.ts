import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM03_CONEXIONES: LiveCodeConfig = {
  title: 'Un Service reparte conexiones, no peticiones',
  steps: [
    {
      caption: 'Treinta peticiones por una sola conexión: todas al mismo Pod, aunque haya tres.',
      files: [f('terminal', 'curl -s $(for i in $(seq 30); do', '  echo http://reparto:8080; done)')],
      active: 'terminal',
      output: { cmd: 'respuestas', lines: ['30 respuestas de 1 Pod(s)'] },
    },
    {
      caption: 'Escalar a seis réplicas no cambia nada: el Pod se elige al abrir la conexión.',
      files: [f('terminal', 'kubectl scale deployment reparto --replicas=6')],
      active: 'terminal',
      output: { cmd: 'respuestas por la misma conexión', lines: ['30 respuestas de 1 Pod(s)'] },
    },
    {
      caption: 'Un Ingress trabaja en capa 7: recibe la conexión y reparte cada petición.',
      files: [f('reparto-ingress.yaml', 'rules:', '  - host: reparto.localhost', '    http:', '      paths:', '        - path: /', '          backend:', '            service: { name: reparto, port: { number: 8080 } }')],
      active: 'reparto-ingress.yaml',
      output: { cmd: '1 conexión, por Ingress', lines: ['30 respuestas de 3 Pod(s)'] },
    },
  ],
};
