import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL23_QUIEN: LiveCodeConfig = {
  title: 'Cada acción tiene nombre',
  steps: [
    {
      caption: 'Una persona, un usuario, sus claves.',
      files: [f('como.sh', 'aws "$@"')],
      active: 'como.sh',
      output: { cmd: 'bash como.sh carlos s3 rb s3://aurora-facturas', lines: ['remove_bucket: aurora-facturas'] },
    },
    {
      caption: 'CloudTrail responde quién fue.',
      files: [f('quien.py', 'quien = identidad.get("userName", identidad["type"])')],
      active: 'quien.py',
      output: { cmd: 'python3 quien.py DeleteBucket', lines: ['carlos DeleteBucket aurora-facturas'] },
    },
  ],
};

export const CL23_RASTRO: LiveCodeConfig = {
  title: 'El rastro guardado',
  steps: [
    {
      caption: 'El rastro deja archivos comprimidos en S3, que se pueden revisar meses después.',
      files: [f('investigar.py', 'if e["eventName"].startswith("Delete")')],
      active: 'investigar.py',
      output: { cmd: 'python3 investigar.py', lines: ['carlos: DeleteBucket en s3.amazonaws.com'] },
    },
  ],
};

export const CL23_PERMISOS: LiveCodeConfig = {
  title: 'Un forbid gana siempre',
  steps: [
    {
      caption: 'La dueña y soporte pueden; Luis no tiene regla.',
      files: [f('reglas.py', 'permit(principal in Grupo::"soporte", ...)')],
      active: 'reglas.py',
      output: { cmd: 'python3 puede.py no', lines: ['ana ALLOW', 'luis DENY', 'sofia ALLOW'] },
    },
    {
      caption: 'Archivado: la prohibición anula los permisos.',
      files: [f('reglas.py', 'forbid(principal, action, resource)', 'when { resource.archivado };')],
      active: 'reglas.py',
      output: { cmd: 'python3 puede.py si', lines: ['ana DENY', 'luis DENY', 'sofia DENY'] },
    },
  ],
};

export const CL23_CUMPLIMIENTO: LiveCodeConfig = {
  title: 'Sin datos no es cumplir',
  steps: [
    {
      caption: 'Floci guarda la regla de Config, pero no la evalúa.',
      files: [f('terminal', 'aws configservice describe-compliance-by-config-rule')],
      active: 'terminal',
      output: { cmd: 'respuesta', lines: ['INSUFFICIENT_DATA'] },
    },
    {
      caption: 'Tu propia comprobación sí mira cada bucket.',
      files: [f('cumple.sh', 'else echo "NO CUMPLE $b"; fallos=1; fi')],
      active: 'cumple.sh',
      output: { cmd: 'bash cumple.sh', lines: ['NO CUMPLE aurora-fotos', 'NO CUMPLE aurora-rastro'] },
    },
  ],
};
