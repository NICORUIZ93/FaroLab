import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 7 de Cloud (Floci): Lambda. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL07_FUNCION: LiveCodeConfig = {
  title: 'Lambda: tu primera función',
  steps: [
    {
      caption: 'La función recibe un evento y un contexto, y devuelve la respuesta.',
      files: [f('handler.py', 'def lambda_handler(event, context):', '    nombre = event.get("nombre", "mundo")', '    return {"mensaje": f"Hola, {nombre}", "funcion": context.function_name}')],
      active: 'handler.py',
      output: { cmd: 'zip -q handler.zip handler.py', lines: [] },
    },
    {
      caption: 'Se crea con su runtime, su handler y un rol.',
      files: [f('terminal.sh', 'aws lambda create-function --function-name saludo \\', '  --runtime python3.12 --handler handler.lambda_handler \\', '  --zip-file fileb://handler.zip \\', '  --role arn:aws:iam::000000000000:role/rol-lambda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['saludo\tpython3.12\tActive'] },
    },
    {
      caption: 'invoke ejecuta la función; la respuesta queda en un archivo.',
      files: [f('terminal.sh', "aws lambda invoke --function-name saludo --payload '{\"nombre\":\"Ana\"}' respuesta.json", 'cat respuesta.json')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['200\tNone', '{"mensaje": "Hola, Ana", "funcion": "saludo"}'] },
    },
  ],
};

export const FL07_CONFIGURACION: LiveCodeConfig = {
  title: 'Lambda: configuración y errores',
  steps: [
    {
      caption: 'Las variables de entorno cambian el comportamiento sin tocar el código.',
      files: [f('terminal.sh', "aws lambda update-function-configuration --function-name conf \\", "  --environment 'Variables={ENTORNO=prod}'")],
      active: 'terminal.sh',
      output: { cmd: 'invoke conf', lines: ['{"entorno": "prod", "memoria": "256"}'] },
    },
    {
      caption: 'Si el código falla, el estado sigue siendo 200: mira FunctionError.',
      files: [f('roto.py', 'def lambda_handler(event, context):', '    return 1 / 0')],
      active: 'roto.py',
      output: { cmd: 'aws lambda invoke --function-name roto ...', lines: ['200\tUnhandled', 'ZeroDivisionError\tdivision by zero'] },
    },
    {
      caption: 'Lo que la función imprime va a los registros.',
      files: [f('terminal.sh', 'aws lambda invoke --function-name registro --payload \'{"pedido":7}\' \\', '  --log-type Tail --query LogResult --output text | base64 -d')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["procesando {'pedido': 7}"] },
    },
  ],
};

export const FL07_VERSIONES: LiveCodeConfig = {
  title: 'Lambda: versiones y alias',
  steps: [
    {
      caption: 'Una versión es una foto inmutable; el alias es un nombre que apunta a ella.',
      files: [f('terminal.sh', 'aws lambda publish-version --function-name saludo', 'aws lambda create-alias --function-name saludo --name estable --function-version 1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1', 'estable\t1'] },
    },
    {
      caption: 'Se cambia $LATEST: el alias estable sigue en la versión 1.',
      files: [f('terminal.sh', 'aws lambda update-function-code --function-name saludo --zip-file fileb://handler.zip')],
      active: 'terminal.sh',
      output: { cmd: 'invoke saludo  /  invoke saludo:estable', lines: ['Buenas, Luis', 'Hola, Luis'] },
    },
    {
      caption: 'Mover el alias promueve la versión nueva, o regresa a la anterior.',
      files: [f('terminal.sh', 'aws lambda update-alias --function-name saludo --name estable --function-version 2', 'aws lambda update-alias --function-name saludo --name estable --function-version 1   # retroceso')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2', '1'] },
    },
  ],
};

export const FL07_DISPARADORES: LiveCodeConfig = {
  title: 'Lambda: disparadores',
  steps: [
    {
      caption: 'Un mapeo conecta una cola con la función: Lambda lee la cola por ti.',
      files: [f('terminal.sh', 'aws lambda create-event-source-mapping --function-name registro \\', '  --event-source-arn $qarn --batch-size 5')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Enabled\t5'] },
    },
    {
      caption: 'Un mensaje en la cola ejecuta la función y se borra al terminar bien.',
      files: [f('terminal.sh', "aws sqs send-message --queue-url $q --message-body '{\"trabajo\":1}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['registros de la función: 1 línea con «trabajo»', 'cola: 0 esperando, 0 en proceso'] },
    },
    {
      caption: 'Una URL de función convierte la función en una API web.',
      files: [f('terminal.sh', 'aws lambda create-function-url-config --function-name web --auth-type NONE', 'curl -s "$u?nombre=Ana"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"mensaje": "Hola, Ana"}'] },
    },
  ],
};
