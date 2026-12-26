import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL27_ETIQUETAS: LiveCodeConfig = {
  title: 'El recurso sin dueño',
  steps: [
    {
      caption: 'La revisión compara lo que existe con lo etiquetado.',
      files: [f('sin_dueno.py', '"--tag-filters", "Key=equipo"')],
      active: 'sin_dueno.py',
      output: { cmd: 'python3 sin_dueno.py', lines: ['con dueño  correos', 'con dueño  facturas', 'SIN DUEÑO  pruebas-viejas'] },
    },
  ],
};

export const CL27_COSTO: LiveCodeConfig = {
  title: 'El mes antes de gastarlo',
  steps: [
    {
      caption: 'Horas por precio, más gigas por precio.',
      files: [f('estimar.py', 'computo = SERVIDORES * HORAS * precio(...)', 'almacen = GIGAS * precio(...)')],
      active: 'estimar.py',
      output: { cmd: 'python3 estimar.py 2 100', lines: ['servidores: 15.18 USD', 'almacenamiento: 2.30 USD', 'total al mes: 17.48 USD'] },
    },
  ],
};

export const CL27_RECUPERAR: LiveCodeConfig = {
  title: 'Volver a antes del borrado',
  steps: [
    {
      caption: 'Se borra un pedido por error.',
      files: [f('terminal', 'aws dynamodb delete-item ... p2')],
      active: 'terminal',
      output: { cmd: 'scan pedidos', lines: ['p1  p3'] },
    },
    {
      caption: 'La restauración crea otra tabla con el pasado.',
      files: [f('terminal', 'aws dynamodb restore-table-to-point-in-time', '  --restore-date-time $ANTES')],
      active: 'terminal',
      output: { cmd: 'scan pedidos-antes', lines: ['p1  p2  p3'] },
    },
  ],
};

export const CL27_CANDADO: LiveCodeConfig = {
  title: 'La versión que no se deja borrar',
  steps: [
    {
      caption: 'El borrado normal solo deja una marca.',
      files: [f('terminal', 'aws s3 rm s3://aurora-respaldos/copia.txt')],
      active: 'terminal',
      output: { cmd: 'get-object --version-id', lines: ['pedidos del mes'] },
    },
    {
      caption: 'Borrar la versión protegida se rechaza.',
      files: [f('terminal', 'aws s3api delete-object ... --version-id $VERSION')],
      active: 'terminal',
      output: { cmd: 'respuesta', lines: ['object protected by object lock'] },
    },
  ],
};
