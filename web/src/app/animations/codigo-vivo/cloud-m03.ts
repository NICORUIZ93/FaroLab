import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 3 de Cloud (Floci): SQS. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL03_MENSAJES: LiveCodeConfig = {
  title: 'SQS: enviar, recibir y borrar',
  steps: [
    {
      caption: 'send-message deja el mensaje en la cola.',
      files: [f('terminal.sh', "q=$(aws sqs create-queue --queue-name pedidos --query QueueUrl --output text)", "aws sqs send-message --queue-url $q --message-body '{\"pedido\":1}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ApproximateNumberOfMessages: 1'] },
    },
    {
      caption: 'receive-message no lo quita: lo esconde y da un recibo.',
      files: [f('terminal.sh', 'aws sqs receive-message --queue-url $q --attribute-names All')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"pedido":1}  (recepción n.º 1)', 'NotVisible: 1'] },
    },
    {
      caption: 'delete-message con el recibo confirma que ya lo procesaste.',
      files: [f('terminal.sh', 'aws sqs delete-message --queue-url $q --receipt-handle "$r"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Mensajes: 0   NotVisible: 0'] },
    },
  ],
};

export const FL03_VISIBILIDAD: LiveCodeConfig = {
  title: 'SQS: tiempo de visibilidad',
  steps: [
    {
      caption: 'Recibido sin borrar, el mensaje se esconde.',
      files: [f('terminal.sh', 'aws sqs create-queue --queue-name rapida --attributes VisibilityTimeout=1', 'aws sqs receive-message --queue-url $q2 --query "Messages[0].Body" --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['tarea1', '(otra recepción inmediata: None)'] },
    },
    {
      caption: 'Vence el plazo y reaparece, con 2 recepciones.',
      files: [f('terminal.sh', 'sleep 2', 'aws sqs receive-message --queue-url $q2 --attribute-names All --query "Messages[0].[Body,Attributes.ApproximateReceiveCount]" --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['tarea1\t2'] },
    },
    {
      caption: 'El envío en lote manda hasta 10 mensajes por llamada.',
      files: [f('terminal.sh', 'aws sqs send-message-batch --queue-url $q --entries Id=1,MessageBody=a Id=2,MessageBody=b Id=3,MessageBody=c')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['3 mensajes enviados en una llamada'] },
    },
  ],
};

export const FL03_DLQ: LiveCodeConfig = {
  title: 'SQS: cola de mensajes muertos',
  steps: [
    {
      caption: 'La cola principal apunta a la DLQ con su ARN y un máximo de recepciones.',
      files: [f('atributos.json', '{', '  "VisibilityTimeout": "1",', '  "RedrivePolicy": "{\\"deadLetterTargetArn\\":\\"arn:aws:sqs:us-east-1:000000000000:ordenes-dlq\\",\\"maxReceiveCount\\":\\"2\\"}"', '}')],
      active: 'atributos.json',
      output: { cmd: 'aws sqs create-queue --queue-name ordenes --attributes file://atributos.json', lines: ['http://localhost:4566/000000000000/ordenes'] },
    },
    {
      caption: 'Un mensaje que nunca se borra se recibe dos veces...',
      files: [f('terminal.sh', 'for i in 1 2 3; do', '  aws sqs receive-message --queue-url $q3 --query "Messages[0].Body" --output text', '  sleep 2', 'done')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['venenoso', 'venenoso', 'None'] },
    },
    {
      caption: '...y a la tercera ya está en la DLQ.',
      files: [f('terminal.sh', 'aws sqs receive-message --queue-url $dlq --query "Messages[0].Body" --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['venenoso'] },
    },
  ],
};

export const FL03_FIFO: LiveCodeConfig = {
  title: 'SQS: colas FIFO',
  steps: [
    {
      caption: 'El nombre termina en .fifo y se activa la deduplicación.',
      files: [f('terminal.sh', 'aws sqs create-queue --queue-name cobros.fifo \\', '  --attributes FifoQueue=true,ContentBasedDeduplication=true')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['http://localhost:4566/000000000000/cobros.fifo'] },
    },
    {
      caption: 'Dos envíos idénticos dejan un solo mensaje.',
      files: [f('terminal.sh', 'aws sqs send-message --queue-url $f --message-body cobro-100 --message-group-id cliente-ana', 'aws sqs send-message --queue-url $f --message-body cobro-100 --message-group-id cliente-ana')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ApproximateNumberOfMessages: 1'] },
    },
    {
      caption: 'Dentro del grupo, salen en el orden en que entraron.',
      files: [f('terminal.sh', 'aws sqs receive-message --queue-url $f --max-number-of-messages 10 --query "Messages[].Body" --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['cobro-100\tuno\tdos\ttres'] },
    },
  ],
};
