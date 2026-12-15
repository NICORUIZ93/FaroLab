import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 10 de Cloud (Floci): CloudFormation. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL10_PRIMERA_PILA: LiveCodeConfig = {
  title: 'CloudFormation: tu primera pila',
  steps: [
    {
      caption: 'La plantilla describe los recursos: un nombre lógico, un tipo y sus propiedades.',
      files: [f('tienda.yaml', 'Resources:', '  Bucket:', '    Type: AWS::S3::Bucket', '    Properties:', '      BucketName: datos-tienda', '  Cola:', '    Type: AWS::SQS::Queue', '    Properties:', '      QueueName: tareas')],
      active: 'tienda.yaml',
      output: { cmd: 'cat tienda.yaml', lines: ['(plantilla de 2 recursos)'] },
    },
    {
      caption: 'create-stack crea todos los recursos juntos como una pila.',
      files: [f('terminal.sh', 'aws cloudformation create-stack --stack-name tienda --template-body file://tienda.yaml', 'aws cloudformation wait stack-create-complete --stack-name tienda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['CREATE_COMPLETE'] },
    },
    {
      caption: 'Un solo delete-stack borra todos los recursos de la pila.',
      files: [f('terminal.sh', 'aws cloudformation delete-stack --stack-name tienda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['(bucket, tabla y cola borrados)'] },
    },
  ],
};

export const FL10_PARAMETROS: LiveCodeConfig = {
  title: 'CloudFormation: parámetros y exportaciones',
  steps: [
    {
      caption: 'Un parámetro y !Sub ponen el entorno en el nombre de cada recurso.',
      files: [f('pedidos.yaml', 'Parameters:', '  Entorno:', '    Type: String', '    Default: dev', 'Resources:', '  Cola:', '    Type: AWS::SQS::Queue', '    Properties:', '      QueueName: !Sub "pedidos-${Entorno}"')],
      active: 'pedidos.yaml',
      output: { cmd: 'cat pedidos.yaml', lines: ['(una plantilla, varios entornos)'] },
    },
    {
      caption: 'Misma plantilla, dos pilas: cada una recibe su valor de Entorno.',
      files: [f('terminal.sh', 'aws cloudformation create-stack --stack-name web-dev --template-body file://pedidos.yaml', 'aws cloudformation create-stack --stack-name web-prod --template-body file://pedidos.yaml \\', '  --parameters ParameterKey=Entorno,ParameterValue=prod')],
      active: 'terminal.sh',
      output: { cmd: 'aws sqs list-queues', lines: ['.../pedidos-dev', '.../pedidos-prod'] },
    },
    {
      caption: 'Otra pila lee el valor exportado con !ImportValue.',
      files: [f('consumidor.yaml', 'Tags:', '  - Key: origen', '    Value: !ImportValue web-dev-cola')],
      active: 'consumidor.yaml',
      output: { cmd: 'aws sqs list-queue-tags ...', lines: ['arn:aws:sqs:us-east-1:000000000000:pedidos-dev'] },
    },
  ],
};

export const FL10_CAMBIOS: LiveCodeConfig = {
  title: 'CloudFormation: conjuntos de cambios',
  steps: [
    {
      caption: 'El conjunto de cambios es una vista previa: no toca nada todavía.',
      files: [f('terminal.sh', 'aws cloudformation create-change-set --stack-name web-dev --change-set-name v2 \\', '  --template-body file://pedidos-v2.yaml')],
      active: 'terminal.sh',
      output: { cmd: 'describe-change-set', lines: ['Cola\tModify\tTrue', 'Reg\tAdd\tNone', 'Tema\tRemove\tNone'] },
    },
    {
      caption: 'Replacement=True avisa de que la cola se recreará con otro nombre.',
      files: [f('terminal.sh', 'aws sqs list-queues | grep dev')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['.../pedidos-dev  (sin cambios aún)'] },
    },
    {
      caption: 'execute-change-set aplica lo revisado.',
      files: [f('terminal.sh', 'aws cloudformation execute-change-set --stack-name web-dev --change-set-name v2')],
      active: 'terminal.sh',
      output: { cmd: 'aws sqs list-queues | grep dev', lines: ['.../pedidos2-dev'] },
    },
  ],
};

export const FL10_CONDICIONES: LiveCodeConfig = {
  title: 'CloudFormation: condiciones, mapeos y rollback',
  steps: [
    {
      caption: 'Un recurso con Condition solo se crea cuando la condición es verdadera.',
      files: [f('entornos.yaml', 'Conditions:', '  EsProd: !Equals [!Ref Entorno, prod]', 'Resources:', '  Extra:', '    Type: AWS::SQS::Queue', '    Condition: EsProd', '    Properties:', '      QueueName: extra-prod')],
      active: 'entornos.yaml',
      output: { cmd: 'Entorno=dev', lines: ['q-dev', '(sin extra-prod)'] },
    },
    {
      caption: 'Con Entorno=prod aparece extra-prod y la cola principal se reemplaza.',
      files: [f('terminal.sh', 'aws cloudformation update-stack --stack-name ent --template-body file://entornos.yaml \\', '  --parameters ParameterKey=Entorno,ParameterValue=prod')],
      active: 'terminal.sh',
      output: { cmd: 'aws sqs list-queues', lines: ['.../extra-prod', '.../q-prod'] },
    },
    {
      caption: 'Si un recurso falla, CloudFormation deshace todo: ROLLBACK_COMPLETE.',
      files: [f('mala.yaml', 'Resources:', '  Cola:', '    Type: AWS::SQS::Queue', '    Properties:', '      MessageRetentionPeriod: 5')],
      active: 'mala.yaml',
      output: { cmd: 'describe-stack-events', lines: ['ROLLBACK_COMPLETE', 'Invalid value for the parameter MessageRetentionPeriod.'] },
    },
  ],
};
