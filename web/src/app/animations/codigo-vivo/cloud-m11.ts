import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 11 de Cloud (Floci): Step Functions. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL11_PRIMERA_MAQUINA: LiveCodeConfig = {
  title: 'Step Functions: tu primera máquina de estados',
  steps: [
    {
      caption: 'Una máquina de estados es un JSON: dónde empieza y qué estados hay.',
      files: [f('hola.json', '{', '  "StartAt": "Saludar",', '  "States": {', '    "Saludar": { "Type": "Pass", "Result": { "msg": "hola" }, "Next": "Fin" },', '    "Fin": { "Type": "Succeed" }', '  }', '}')],
      active: 'hola.json',
      output: { cmd: 'cat hola.json', lines: ['(2 estados: Saludar → Fin)'] },
    },
    {
      caption: 'Cada ejecución corre la máquina con una entrada y termina con una salida.',
      files: [f('terminal.sh', 'aws stepfunctions create-state-machine --name hola --definition file://hola.json --role-arn $r', 'aws stepfunctions start-execution --state-machine-arn $sm:hola --input \'{"x":1}\'')],
      active: 'terminal.sh',
      output: { cmd: 'describe-execution', lines: ['SUCCEEDED\t{"msg":"hola"}'] },
    },
    {
      caption: 'El historial deja un evento de entrada y de salida por cada estado.',
      files: [f('terminal.sh', 'aws stepfunctions get-execution-history --execution-arn $e')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ExecutionStarted', 'PassStateEntered', 'PassStateExited', 'SucceedStateEntered', 'SucceedStateExited', 'ExecutionSucceeded'] },
    },
  ],
};

export const FL11_DECISIONES: LiveCodeConfig = {
  title: 'Step Functions: decisiones, esperas y errores',
  steps: [
    {
      caption: 'Choice elige el camino según los datos; Default cubre el resto.',
      files: [f('revisar.json', '"Revisar": {', '  "Type": "Choice",', '  "Choices": [', '    { "Variable": "$.total", "NumericGreaterThan": 100, "Next": "Grande" }', '  ],', '  "Default": "Normal"', '}')],
      active: 'revisar.json',
      output: { cmd: 'total=50 / total=500', lines: ['"pedido normal"', '"pedido grande"'] },
    },
    {
      caption: 'Wait pausa el flujo; Fail termina con un error con nombre.',
      files: [f('espera.json', '"Esperar": { "Type": "Wait", "Seconds": 2, "Next": "Error" },', '"Error": { "Type": "Fail", "Error": "Roto", "Cause": "falla de prueba" }')],
      active: 'espera.json',
      output: { cmd: 'describe-execution', lines: ['RUNNING', 'FAILED\tRoto\tfalla de prueba'] },
    },
    {
      caption: 'Parameters arma datos nuevos; ResultPath los añade sin perder la entrada.',
      files: [f('forma.json', '"Armar": {', '  "Type": "Pass",', '  "Parameters": { "para.$": "$.cliente", "mensaje": "tu pedido está listo" },', '  "ResultPath": "$.aviso",', '  "End": true', '}')],
      active: 'forma.json',
      output: { cmd: 'describe-execution', lines: ['{"cliente":"ana","total":30,"aviso":{"para":"ana","mensaje":"tu pedido está listo"}}'] },
    },
  ],
};

export const FL11_LAMBDA_REINTENTOS: LiveCodeConfig = {
  title: 'Step Functions: Lambda, Retry y Catch',
  steps: [
    {
      caption: 'Una Task llama a la función y guarda su resultado en $.r.',
      files: [f('tarea.json', '"Doblar": {', '  "Type": "Task",', '  "Resource": "arn:aws:lambda:...:function:doble",', '  "ResultPath": "$.r",', '  "Next": "Fin"', '}')],
      active: 'tarea.json',
      output: { cmd: 'describe-execution', lines: ['SUCCEEDED\t{"n":21,"r":{"doble":42}}'] },
    },
    {
      caption: 'Retry reintenta; Catch manda el flujo al plan B si sigue fallando.',
      files: [f('robusto.json', '"Retry": [{ "ErrorEquals": ["States.ALL"], "IntervalSeconds": 1, "MaxAttempts": 2 }],', '"Catch": [{ "ErrorEquals": ["States.ALL"], "ResultPath": "$.error", "Next": "PlanB" }]')],
      active: 'robusto.json',
      output: { cmd: 'describe-execution', lines: ['SUCCEEDED\t"recuperado"'] },
    },
    {
      caption: 'El historial prueba los intentos: 1 inicial + 2 reintentos.',
      files: [f('terminal.sh', 'aws stepfunctions get-execution-history --execution-arn $e | grep -c LambdaFunctionFailed')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['3'] },
    },
  ],
};

export const FL11_PARALELO_MAP: LiveCodeConfig = {
  title: 'Step Functions: Parallel, Map e integraciones directas',
  steps: [
    {
      caption: 'Parallel ejecuta ramas a la vez y devuelve una lista.',
      files: [f('paralelo.json', '"Par": {', '  "Type": "Parallel",', '  "Branches": [ { rama A }, { rama B } ],', '  "End": true', '}')],
      active: 'paralelo.json',
      output: { cmd: 'describe-execution', lines: ['["a","b"]'] },
    },
    {
      caption: 'Map repite los pasos para cada elemento de la lista.',
      files: [f('mapa.json', '"Mapa": {', '  "Type": "Map",', '  "ItemsPath": "$.items",', '  "ItemProcessor": { ... },', '  "End": true', '}')],
      active: 'mapa.json',
      output: { cmd: 'entrada {"items":[1,2,3]}', lines: ['[{"numero":1},{"numero":2},{"numero":3}]'] },
    },
    {
      caption: 'Una integración directa envía a SQS sin escribir una Lambda.',
      files: [f('enviar.json', '"Resource": "arn:aws:states:::sqs:sendMessage",', '"Parameters": {', '  "QueueUrl": ".../cola-flujo",', '  "MessageBody.$": "$.texto"', '}')],
      active: 'enviar.json',
      output: { cmd: 'aws sqs receive-message', lines: ['desde el flujo'] },
    },
  ],
};
