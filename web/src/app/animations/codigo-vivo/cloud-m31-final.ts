import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL31_CIMIENTOS: LiveCodeConfig = {
  title: 'Protecciones desde el principio',
  steps: [
    {
      caption: 'La tabla publica cada cambio y guarda historia.',
      files: [f('cimientos.sh', '--stream-specification StreamEnabled=true,...', 'PointInTimeRecoveryEnabled=true')],
      active: 'cimientos.sh',
      output: { cmd: 'bash cimientos.sh', lines: ['pedidos', 'ENABLED'] },
    },
    {
      caption: 'La cola aparta lo que falla tres veces.',
      files: [f('cimientos.sh', '"maxReceiveCount":"3"')],
      active: 'cimientos.sh',
      output: { cmd: 'bash cimientos.sh', lines: ['muertos', 'facturar'] },
    },
  ],
};

export const CL31_FLUJO: LiveCodeConfig = {
  title: 'Del pedido pagado a la factura',
  steps: [
    {
      caption: 'La tubería solo deja pasar lo pagado.',
      files: [f('filtro.json', '"estado": {"S": ["pagado"]}')],
      active: 'filtro.json',
      output: { cmd: 'bash flujo.sh', lines: ['pagados'] },
    },
    {
      caption: 'La factura se escribe solo si no existe.',
      files: [f('facturar.py', 's3.put_object(..., IfNoneMatch="*")')],
      active: 'facturar.py',
      output: { cmd: 'bash flujo.sh', lines: ['facturar', 'ReportBatchItemFailures'] },
    },
  ],
};

export const CL31_ACEPTACION: LiveCodeConfig = {
  title: 'Probar lo que pidió el cliente',
  steps: [
    {
      caption: 'Un pago repetido no cambia nada.',
      files: [f('verificar.py', 'guardar("p1", "pagado", 50001)')],
      active: 'verificar.py',
      output: { cmd: 'venv/bin/python verificar.py', lines: ['OK    3. repetido: una factura y un correo'] },
    },
    {
      caption: 'El dato roto se aparta y el bueno pasa.',
      files: [f('verificar.py', 'guardar("p2", "pagado", "gratis")', 'guardar("p3", "pagado", 8000)')],
      active: 'verificar.py',
      output: { cmd: 'venv/bin/python verificar.py', lines: ['OK    4. el bueno pasa', 'OK    4. el roto queda apartado'] },
    },
  ],
};

export const CL31_ACCIDENTE: LiveCodeConfig = {
  title: 'Recuperar sin pisar',
  steps: [
    {
      caption: 'Se restaura en una tabla nueva.',
      files: [f('rescate.sh', 'restore-table-to-point-in-time', '  --target-table-name pedidos-antes')],
      active: 'rescate.sh',
      output: { cmd: 'bash rescate.sh', lines: ['quedan: p1 p2', 'pedidos-antes'] },
    },
    {
      caption: 'Volver a guardar no duplica facturas.',
      files: [f('rescate.sh', 'aws dynamodb put-item --item file://p3.json')],
      active: 'rescate.sh',
      output: { cmd: 'bash rescate.sh', lines: ['quedan: p1 p2 p3', 'facturas: 2'] },
    },
  ],
};
