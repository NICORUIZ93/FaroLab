import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 14 de Cloud (Floci): proyecto final. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL14_DISENO: LiveCodeConfig = {
  title: 'Proyecto final: el diseño y los datos',
  steps: [
    {
      caption: 'Recorrido de un pedido: sesión (Cognito) → API → función → tabla y cola → segunda función.',
      files: [f('diseno.txt', 'Cognito --token--> API HTTP --> Lambda pedidos', '                                  |--> DynamoDB Pedidos (nuevo)', '                                  |--> SQS pedidos --> Lambda procesar (procesado)', 'Registros JSON --> CloudWatch --> alarma --> SNS --> equipo')],
      active: 'diseno.txt',
      output: { cmd: 'cat diseno.txt', lines: ['(el plano de la tienda)'] },
    },
    {
      caption: 'Los datos se declaran en una plantilla: tabla, colas con reenvío y tema de avisos.',
      files: [f('base.yaml', 'Resources:', '  Tabla: { Type: AWS::DynamoDB::Table, ... }', '  Fallidos: { Type: AWS::SQS::Queue, ... }', '  Cola: { Type: AWS::SQS::Queue, RedrivePolicy: ... }', '  Avisos: { Type: AWS::SNS::Topic, ... }')],
      active: 'base.yaml',
      output: { cmd: 'describe-stack-resources', lines: ['Avisos\tCREATE_COMPLETE', 'Cola\tCREATE_COMPLETE', 'Fallidos\tCREATE_COMPLETE', 'Tabla\tCREATE_COMPLETE'] },
    },
    {
      caption: 'Los usuarios los gestiona Cognito: una usuaria confirmada.',
      files: [f('terminal.sh', 'aws cognito-idp sign-up ... --username ana@ejemplo.com', 'aws cognito-idp admin-confirm-sign-up ...')],
      active: 'terminal.sh',
      output: { cmd: 'admin-get-user', lines: ['CONFIRMED'] },
    },
  ],
};

export const FL14_FUNCIONES: LiveCodeConfig = {
  title: 'Proyecto final: las dos funciones',
  steps: [
    {
      caption: 'pedidos valida el token con Cognito antes de hacer nada.',
      files: [f('pedidos.py', 'email = quien(event)', 'if email is None:', '    registrar("WARN", "sin_token")', '    return responder(401, {"error": "no autorizado"})')],
      active: 'pedidos.py',
      output: { cmd: 'invoke sin token', lines: ['{"statusCode":401,...}'] },
    },
    {
      caption: 'Un POST válido guarda el pedido y deja un mensaje en la cola.',
      files: [f('pedidos.py', 'tabla.put_item(Item=pedido)', 'cola.send_message(QueueUrl=os.environ["COLA"], MessageBody=pedido["id"])', 'registrar("INFO", "pedido_creado", id=pedido["id"])', 'return responder(201, pedido)')],
      active: 'pedidos.py',
      output: { cmd: 'POST /pedidos', lines: ['estado: nuevo'] },
    },
    {
      caption: 'procesar se activa con cada mensaje y marca el pedido como procesado.',
      files: [f('procesar.py', 'for registro in event["Records"]:', '    tabla.update_item(Key={"id": registro["body"]},', '        UpdateExpression="SET estado = :e",', '        ExpressionAttributeValues={":e": "procesado"})')],
      active: 'procesar.py',
      output: { cmd: 'event-source-mapping', lines: ['Enabled'] },
    },
  ],
};

export const FL14_API: LiveCodeConfig = {
  title: 'Proyecto final: la API y la prueba de punta a punta',
  steps: [
    {
      caption: 'Sin token la API responde 401.',
      files: [f('terminal.sh', 'curl -s -w " %{http_code}\\n" $url')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"error": "no autorizado"} 401'] },
    },
    {
      caption: 'Con el token de ana se crea el pedido: estado nuevo.',
      files: [f('terminal.sh', 'curl -X POST -H "Authorization: Bearer $ac" -d \'{"producto":"camiseta"}\' $url')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"producto":"camiseta","estado":"nuevo"}'] },
    },
    {
      caption: 'Unos segundos después, la otra función ya lo procesó sola.',
      files: [f('terminal.sh', 'sleep 8', 'curl -H "Authorization: Bearer $ac" $url')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"producto":"camiseta","estado":"procesado"}'] },
    },
  ],
};

export const FL14_OBSERVABILIDAD: LiveCodeConfig = {
  title: 'Proyecto final: vigilar y limpiar',
  steps: [
    {
      caption: 'Un filtro de métrica cuenta los ERROR y una alarma avisa por SNS.',
      files: [f('terminal.sh', "aws logs put-metric-filter --log-group-name /aws/lambda/pedidos --filter-pattern '{ $.nivel = \"ERROR\" }' ...", 'aws cloudwatch put-metric-alarm --alarm-name pedidos-con-errores ... --alarm-actions $t')],
      active: 'terminal.sh',
      output: { cmd: 'describe-alarms', lines: ['arn:aws:sns:...:avisos-ops'] },
    },
    {
      caption: 'Un pedido sin producto: la función registra ERROR y responde 400; la alarma salta.',
      files: [f('terminal.sh', 'curl -X POST ... -d \'{}\' $url')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['400', 'ALARM', 'ALARM: "pedidos-con-errores"'] },
    },
    {
      caption: 'Al terminar se borra todo en orden inverso: no queda nada.',
      files: [f('terminal.sh', 'aws apigatewayv2 delete-api ...', 'aws lambda delete-function ...', 'aws cloudformation delete-stack --stack-name base')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['0', '0', '0'] },
    },
  ],
};
