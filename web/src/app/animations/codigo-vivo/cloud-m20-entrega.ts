import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL20_ALIAS: LiveCodeConfig = {
  title: 'Versiones fijas y un alias que se mueve',
  steps: [
    {
      caption: 'Publicas una versión: una foto del código que ya no cambia.',
      files: [f('terminal', 'aws lambda publish-version \\', '  --function-name tarifa')],
      active: 'terminal',
      output: { cmd: 'versión', lines: ['1'] },
    },
    {
      caption: 'Los clientes llaman al alias prod, no a un número.',
      files: [f('probar.sh', 'aws lambda invoke \\', '  --function-name tarifa:prod …')],
      active: 'probar.sh',
      output: { cmd: 'bash probar.sh', lines: ['{"precio": 11000}'] },
    },
  ],
};

export const CL20_CODEBUILD: LiveCodeConfig = {
  title: 'Las pruebas deciden si un cambio avanza',
  steps: [
    {
      caption: 'Alguien escribe 150 donde iba 1500. El programa corre, pero cobra mal.',
      files: [f('tarifa.py', 'return {"precio": 8000 + 150 * kg}')],
      active: 'tarifa.py',
      output: { cmd: 'bash compilar.sh', lines: ['FAILED', 'AssertionError: 8300 != 11000'] },
    },
    {
      caption: 'Con la tarifa correcta, la misma prueba pasa.',
      files: [f('tarifa.py', 'return {"precio": 8000 + 1500 * kg}')],
      active: 'tarifa.py',
      output: { cmd: 'bash compilar.sh', lines: ['SUCCEEDED'] },
    },
  ],
};

export const CL20_CANARIO: LiveCodeConfig = {
  title: 'Canario: primero unos pocos',
  steps: [
    {
      caption: 'El alias sigue en la 1 y el 10 % del tráfico va a la 2.',
      files: [f('terminal', 'bash desplegar.sh 1 2', 'bash alias.sh')],
      active: 'terminal',
      output: { cmd: 'canario', lines: ['["1",{"2":0.1}]'] },
    },
    {
      caption: 'Pasada la espera, todo el tráfico queda en la 2.',
      files: [f('terminal', 'bash alias.sh')],
      active: 'terminal',
      output: { cmd: 'después', lines: ['["2",null]'] },
    },
  ],
};

export const CL20_VALIDADOR: LiveCodeConfig = {
  title: 'Un validador cancela el despliegue',
  steps: [
    {
      caption: 'Antes de mover tráfico, CodeDeploy pregunta a tu función.',
      files: [f('validar.py', 'sano = 0 < precio(1) < precio(10)')],
      active: 'validar.py',
      output: { cmd: 'el validador dice', lines: ['precios sin sentido'] },
    },
    {
      caption: 'El despliegue falla y producción ni se entera.',
      files: [f('terminal', 'bash desplegar.sh 2 3 \\', '  CodeDeployHook_validar')],
      active: 'terminal',
      output: { cmd: 'resultado', lines: ['Failed', '["2",null]'] },
    },
  ],
};

export const CL20_PIPELINE: LiveCodeConfig = {
  title: 'Cuatro etapas en orden',
  steps: [
    {
      caption: 'La prueba no coincide: el pipeline se detiene en la segunda etapa.',
      files: [f('terminal', 'bash etapas.sh')],
      active: 'terminal',
      output: { cmd: 'etapas', lines: ['Fuente    Succeeded', 'Pruebas   Failed', 'Despliegue  None'] },
    },
    {
      caption: 'Con la prueba corregida, espera a que una persona apruebe.',
      files: [f('terminal', 'bash etapas.sh')],
      active: 'terminal',
      output: { cmd: 'etapas', lines: ['Pruebas     Succeeded', 'Aprobacion  InProgress'] },
    },
    {
      caption: 'Apruebas y el cambio llega a producción.',
      files: [f('terminal', 'bash probar.sh')],
      active: 'terminal',
      output: { cmd: 'producción', lines: ['{"precio": 12500}'] },
    },
  ],
};
