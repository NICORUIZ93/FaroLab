import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL15_ECS_TAREA: LiveCodeConfig = {
  title: 'La definición de tarea es una receta, no un contenedor',
  steps: [
    {
      caption: 'Una memoria que Fargate no admite se rechaza al registrar.',
      files: [f('tarea.json', '"cpu": "256",', '"memory": "300"')],
      active: 'tarea.json',
      output: { cmd: 'register-task-definition', lines: ['No Fargate configuration exists', 'for given values.'] },
    },
    {
      caption: 'Con valores válidos queda registrada con su revisión. Todavía no corre nada.',
      files: [f('tarea.json', '"cpu": "256",', '"memory": "512"')],
      active: 'tarea.json',
      output: { cmd: 'register-task-definition', lines: ['tienda  1  ACTIVE', 'tareas en ejecución: 0'] },
    },
    {
      caption: 'Una tarea suelta corre y, si la detienes, nadie la repone.',
      files: [f('terminal', 'aws ecs run-task --task-definition tienda:1 …', 'aws ecs stop-task --task $tarea')],
      active: 'terminal',
      output: { cmd: 'estado', lines: ['RUNNING  FARGATE  256  512', 'tareas en ejecución: 0'] },
    },
  ],
};

export const CL15_ECS_FARGATE: LiveCodeConfig = {
  title: 'El servicio repone y registra solo',
  steps: [
    {
      caption: 'Pides dos copias: el servicio las arranca y las anota en el balanceador.',
      files: [f('terminal', 'aws ecs create-service --service-name tienda \\', '  --task-definition tienda:1 --desired-count 2 \\', '  --load-balancers targetGroupArn=$destinos,…')],
      active: 'terminal',
      output: { cmd: 'bash contar.sh 20', lines: ['destinos sanos: 2', 'version-1=20 · copias distintas: 2'] },
    },
    {
      caption: 'Matas una. El servicio compara lo que hay con lo que pediste y arranca otra.',
      files: [f('terminal', 'aws ecs stop-task --cluster aurora --task $victima')],
      active: 'terminal',
      output: { cmd: '25 segundos después', lines: ['destinos sanos: 2', 'la copia detenida sigue ahí: no'] },
    },
  ],
};

export const CL15_ECS_DESPLIEGUE: LiveCodeConfig = {
  title: 'Versión nueva sin cortar el servicio',
  steps: [
    {
      caption: 'Una imagen que no existe: las copias viejas siguen atendiendo mientras la nueva no arranca.',
      files: [f('tarea.json', '"image": "traefik/whoami:no-existe"')],
      active: 'tarea.json',
      output: { cmd: 'bash contar.sh 20', lines: ['version-1=20 · copias distintas: 2', 'despliegue: IN_PROGRESS'] },
    },
    {
      caption: 'A los cinco segundos de un cambio correcto conviven las dos versiones y cuatro copias.',
      files: [f('terminal', 'aws ecs update-service --task-definition tienda:2 \\', '  --deployment-configuration \\', '  "minimumHealthyPercent=100,maximumPercent=200"')],
      active: 'terminal',
      output: { cmd: 'bash contar.sh 6', lines: ['version-1=2 version-2=4 · copias distintas: 4'] },
    },
    {
      caption: 'Al terminar solo queda la nueva, y ninguna de las 200 peticiones falló.',
      files: [f('terminal', 'bash esperar.sh 2', 'bash contar.sh 20')],
      active: 'terminal',
      output: { cmd: 'resultado', lines: ['version-2=20 · copias distintas: 2', 'peticiones durante el cambio que fallaron: 0'] },
    },
  ],
};
