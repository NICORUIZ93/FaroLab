import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 4 de Cloud (Floci): SNS y EventBridge. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL04_SNS: LiveCodeConfig = {
  title: 'SNS: un aviso, varias colas',
  steps: [
    {
      caption: 'Un tema es un canal: quien publica no sabe quién escucha.',
      files: [f('terminal.sh', 'aws sns create-topic --name avisos --query TopicArn --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['arn:aws:sns:us-east-1:000000000000:avisos'] },
    },
    {
      caption: 'Cada cola se suscribe con su ARN.',
      files: [f('terminal.sh', 'aws sns subscribe --topic-arn $t --protocol sqs --notification-endpoint $arn_bodega', 'aws sns subscribe --topic-arn $t --protocol sqs --notification-endpoint $arn_facturacion')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2 suscripciones de tipo sqs'] },
    },
    {
      caption: 'Una sola publicación llega a las dos colas.',
      files: [f('terminal.sh', 'aws sns publish --topic-arn $t --message "Pedido 1001 recibido" --subject "Nuevo pedido"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['bodega:       Notification  Nuevo pedido  Pedido 1001 recibido', 'facturacion:  Notification  Nuevo pedido  Pedido 1001 recibido'] },
    },
  ],
};

export const FL04_FILTROS: LiveCodeConfig = {
  title: 'SNS: filtros y entrega cruda',
  steps: [
    {
      caption: 'La suscripción lleva su política de filtro.',
      files: [f('filtro.json', '{', '  "FilterPolicy": "{\\"tipo\\":[\\"urgente\\"]}",', '  "RawMessageDelivery": "true"', '}')],
      active: 'filtro.json',
      output: { cmd: 'aws sns subscribe ... --attributes file://filtro.json', lines: ['arn:aws:sns:...:incidentes:<id>'] },
    },
    {
      caption: 'Se publica con un atributo que el filtro puede mirar.',
      files: [f('terminal.sh', 'aws sns publish --topic-arn $t2 --message "Respaldo lento" \\', "  --message-attributes 'tipo={DataType=String,StringValue=normal}'", 'aws sns publish --topic-arn $t2 --message "Base de datos caida" \\', "  --message-attributes 'tipo={DataType=String,StringValue=urgente}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2 mensajes publicados'] },
    },
    {
      caption: 'Cada cola se queda con lo suyo.',
      files: [f('terminal.sh', 'aws sqs receive-message --queue-url $qu --query "Messages[].Body" --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['urgentes: Base de datos caida', 'todo: 2 mensajes'] },
    },
  ],
};

export const FL04_EVENTBRIDGE: LiveCodeConfig = {
  title: 'EventBridge: bus, regla y destino',
  steps: [
    {
      caption: 'El patrón describe qué eventos interesan.',
      files: [f('patron.json', '{', '  "source": ["tienda.pedidos"],', '  "detail": { "total": [{ "numeric": [">", 100000] }] }', '}')],
      active: 'patron.json',
      output: { cmd: 'aws events put-rule --name pedidos-grandes --event-bus-name tienda --event-pattern file://patron.json', lines: ['regla creada: ENABLED'] },
    },
    {
      caption: 'Una cola SQS recibirá los eventos que coincidan.',
      files: [f('terminal.sh', 'aws events put-targets --rule pedidos-grandes --event-bus-name tienda \\', '  --targets "Id=cola-grandes,Arn=$arn_grandes"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['FailedEntryCount: 0'] },
    },
    {
      caption: 'Entran dos eventos; solo pasa el de total mayor a 100000.',
      files: [f('eventos.json', '[', '  {"Source": "tienda.pedidos", ..., "Detail": "{\\"pedido\\": 1, \\"total\\": 50000}"},', '  {"Source": "tienda.pedidos", ..., "Detail": "{\\"pedido\\": 2, \\"total\\": 250000}"}', ']')],
      active: 'eventos.json',
      output: { cmd: 'aws events put-events --entries file://eventos.json', lines: ['cola: ["tienda.pedidos","pedido-creado",{"pedido":2,"total":250000}]'] },
    },
  ],
};

export const FL04_PATRONES: LiveCodeConfig = {
  title: 'EventBridge: probar patrones',
  steps: [
    {
      caption: 'Una lista acepta cualquiera de sus valores.',
      files: [f('terminal.sh', "aws events test-event-pattern --event-pattern '{\"detail\":{\"pais\":[\"CO\",\"MX\"]}}' --event file://evento.json")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['true'] },
    },
    {
      caption: 'Los operadores filtran por prefijo, exclusión o rango.',
      files: [f('terminal.sh', "aws events test-event-pattern --event-pattern '{\"detail\":{\"estado\":[{\"prefix\":\"PAG\"}]}}' --event file://evento.json", "aws events test-event-pattern --event-pattern '{\"detail\":{\"total\":[{\"numeric\":[\">=\",100,\"<\",200]}]}}' --event file://evento.json")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['true', 'false'] },
    },
    {
      caption: 'Una regla también puede dispararse por reloj.',
      files: [f('terminal.sh', 'aws events put-rule --name cada-cinco --schedule-expression "rate(5 minutes)"', 'aws events put-rule --name cada-dia --schedule-expression "cron(0 8 * * ? *)"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['cada-cinco  rate(5 minutes)', 'cada-dia    cron(0 8 * * ? *)'] },
    },
  ],
};
