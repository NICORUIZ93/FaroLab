import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL19_ECR: LiveCodeConfig = {
  title: 'ECR: una versión publicada no se reescribe',
  steps: [
    {
      caption: 'Construyes, etiquetas y subes a tu registro privado.',
      files: [f('terminal', 'bash publicar.sh 1.0', 'bash publicar.sh 2.0')],
      active: 'terminal',
      output: { cmd: 'resultado', lines: ['publicada 1.0', 'publicada 2.0'] },
    },
    {
      caption: 'Alguien cambia el programa y usa la misma etiqueta. El registro lo rechaza.',
      files: [f('terminal', '--image-tag-mutability IMMUTABLE')],
      active: 'terminal',
      output: { cmd: 'bash publicar.sh 1.0', lines: ['rechazada 1.0: the tag is immutable'] },
    },
  ],
};

export const CL19_EKS: LiveCodeConfig = {
  title: 'EKS: entrar y desplegar son dos permisos',
  steps: [
    {
      caption: 'El clúster está activo, pero con claves que no son de nadie no entras.',
      files: [f('terminal', 'aws eks update-kubeconfig --name aurora', 'kubectl get nodes')],
      active: 'terminal',
      output: { cmd: 'respuesta', lines: ['You must be logged in to the server', '(Unauthorized)'] },
    },
    {
      caption: 'Con una usuaria de la cuenta, kubectl pide una ficha temporal y entra.',
      files: [f('terminal', '. ./dev.env', 'kubectl get nodes')],
      active: 'terminal',
      output: { cmd: 'nodo', lines: ['Ready'] },
    },
    {
      caption: 'Los Pods descargan la imagen de tu registro privado.',
      files: [f('terminal', 'kubectl set image deployment/tienda \\', '  tienda=$(cat repo.txt):2.0')],
      active: 'terminal',
      output: { cmd: 'la página responde', lines: ['Name: tienda-2.0'] },
    },
  ],
};

export const CL19_AUTOESCALADO: LiveCodeConfig = {
  title: 'Seguir un objetivo: CPU cerca del 50 %',
  steps: [
    {
      caption: 'Reposo: una copia, que es el mínimo.',
      files: [f('objetivo.json', '"TargetValue": 50,', '"PredefinedMetricType":', '  "ECSServiceAverageCPUUtilization"')],
      active: 'objetivo.json',
      output: { cmd: 'bash copias.sh', lines: ['pedidas: 1 · corriendo: 1'] },
    },
    {
      caption: 'Llega la promoción. Crece hasta el máximo y no pasa de ahí.',
      files: [f('terminal', 'bash cpu.sh 95')],
      active: 'terminal',
      output: { cmd: 'bash copias.sh', lines: ['pedidas: 4 · corriendo: 4', 'AlarmHigh'] },
    },
  ],
};

export const CL19_GRUPO: LiveCodeConfig = {
  title: 'Un grupo que repone sus máquinas',
  steps: [
    {
      caption: 'Pides dos y el grupo las crea con la plantilla.',
      files: [f('terminal', 'aws autoscaling create-auto-scaling-group \\', '  --min-size 1 --max-size 3 \\', '  --desired-capacity 2 …')],
      active: 'terminal',
      output: { cmd: 'bash maquinas.sh', lines: ['en servicio: 2'] },
    },
    {
      caption: 'Muere una. El grupo compara lo que hay con lo que pediste y crea otra.',
      files: [f('terminal', 'aws ec2 terminate-instances \\', '  --instance-ids $victima')],
      active: 'terminal',
      output: { cmd: 'segundos después', lines: ['en servicio: 2 · la que murió sigue: no'] },
    },
  ],
};
