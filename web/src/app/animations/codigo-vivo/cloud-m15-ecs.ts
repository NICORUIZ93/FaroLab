import { LiveCodeConfig } from './codigo-vivo-model';

export const CL15_ECS_TAREA: LiveCodeConfig = {
  title: 'ECS: una definición de tarea para tu contenedor',
  steps: [
    {
      caption: 'Punto de partida: tienes una imagen de contenedor, pero ¿cómo le dice uno a AWS "corre esto, con esta CPU/memoria, este puerto y estas variables"?',
      files: [{
        name: 'duda.txt',
        code: '# docker run anda en tu máquina, pero en la nube:\n# ¿quién arranca el contenedor, con qué recursos y dónde?',
      }],
      active: 'duda.txt',
      output: {
        cmd: 'sin definición',
        lines: ['la imagen existe, pero nada la ejecuta en AWS'],
      },
    },
    {
      caption: 'Solución: una task definition de ECS describe el contenedor: imagen, CPU, memoria, puerto y variables. Es el "docker run" declarativo de la nube.',
      files: [{
        name: 'task-def.json',
        code: '{\n  "family": "pedidos-api",\n  "networkMode": "awsvpc",\n  "requiresCompatibilities": ["FARGATE"],\n  "cpu": "256", "memory": "512",\n  "containerDefinitions": [{\n    "name": "api",\n    "image": "123456789.dkr.ecr.us-east-1.amazonaws.com/pedidos:1.0",\n    "portMappings": [{ "containerPort": 8080 }],\n    "environment": [{ "name": "SPRING_PROFILES_ACTIVE", "value": "prod" }]\n  }]\n}',
      }],
      active: 'task-def.json',
      output: {
        cmd: 'aws ecs register-task-definition --cli-input-json file://task-def.json',
        lines: [
          '"taskDefinitionArn": ".../pedidos-api:1"',
          '"status": "ACTIVE"',
        ],
      },
    },
  ],
};

export const CL15_ECS_FARGATE: LiveCodeConfig = {
  title: 'Fargate: ejecutar la tarea sin administrar servidores',
  steps: [
    {
      caption: 'Pregunta: ¿sobre qué máquina corre la tarea? Con EC2 tendrías que crear, parchar y escalar servidores tú mismo.',
      files: [{
        name: 'opciones.txt',
        code: '# ECS tiene dos modos de cómputo:\n#   EC2:     tú administras las máquinas (parches, escalado)\n#   Fargate: AWS pone y administra el cómputo por ti',
      }],
      active: 'opciones.txt',
      output: {
        cmd: 'comparar',
        lines: ['con EC2 cargas con el mantenimiento del servidor'],
      },
    },
    {
      caption: 'Solución: lanzar la tarea en Fargate. No hay servidores que administrar: declaras el servicio con N réplicas en subredes privadas y AWS las ejecuta y las mantiene.',
      files: [{
        name: 'servicio.txt',
        code: 'aws ecs create-service \\\n  --cluster aurora \\\n  --service-name pedidos \\\n  --task-definition pedidos-api:1 \\\n  --desired-count 2 \\\n  --launch-type FARGATE \\\n  --network-configuration "awsvpcConfiguration={subnets=[subnet-priv],securityGroups=[sg-api]}"',
      }],
      active: 'servicio.txt',
      output: {
        cmd: 'aws ecs describe-services --services pedidos --query "services[0].{run:runningCount,desired:desiredCount}"',
        lines: ['{ "run": 2, "desired": 2 }'],
      },
    },
  ],
};
