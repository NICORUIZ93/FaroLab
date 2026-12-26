import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM19OP_CRD: LiveCodeConfig = {
  title: 'CRD: un tipo nuevo en la API',
  steps: [
    {
      caption: 'La API valida el esquema antes de guardar.',
      files: [f('crd.yaml', 'conservar: {type: integer, minimum: 1, maximum: 30}')],
      active: 'crd.yaml',
      output: { cmd: 'kubectl apply -f malo.yaml', lines: ['spec.conservar in body should be less than or equal to 30'] },
    },
    {
      caption: 'El objeto se guarda, pero nadie actúa todavía.',
      files: [f('pedidos.yaml', 'kind: Backup', 'spec: {base: pedidos, horario: "0 2 * * *"}')],
      active: 'pedidos.yaml',
      output: { cmd: 'kubectl get bk', lines: ['NAME      BASE      HORARIO     ESTADO', 'pedidos   pedidos   0 2 * * *'] },
    },
  ],
};

export const KM19OP_OPERATOR: LiveCodeConfig = {
  title: 'Reconciliar: deseado contra real',
  steps: [
    {
      caption: 'Falta el CronJob: el operador lo crea.',
      files: [f('operador.py', 'if hay is None:', '    pedir("POST", CRONJOBS, quiero)')],
      active: 'operador.py',
      output: { cmd: 'cat operador.log', lines: ['creado copia-pedidos'] },
    },
    {
      caption: 'Cambia lo deseado: corrige lo real.',
      files: [f('operador.py', 'pedir("PATCH", ..., {"spec": quiero["spec"]})')],
      active: 'operador.py',
      output: { cmd: 'kubectl get cronjob -o jsonpath=...', lines: ['30 3 * * *'] },
    },
  ],
};

export const KM19OP_RBAC: LiveCodeConfig = {
  title: 'Permisos mínimos para el operador',
  steps: [
    {
      caption: 'Solo los verbos que necesita.',
      files: [f('despliegue.yaml', 'resources: [cronjobs]', 'verbs: [get, create, patch]')],
      active: 'despliegue.yaml',
      output: { cmd: 'kubectl auth can-i ... --as=operador', lines: ['create cronjobs: yes', 'delete cronjobs: no', 'get secrets: no'] },
    },
  ],
};
