import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL17_ATHENA: LiveCodeConfig = {
  title: 'Athena: SQL sobre archivos',
  steps: [
    {
      caption: 'La tabla solo describe una carpeta de S3. No se copia ni se mueve ningún dato.',
      files: [f('ventas.sql', 'CREATE EXTERNAL TABLE ventas (', '  id int, ciudad string, valor int)', 'LOCATION \'s3://aurora-lago/ventas/\'')],
      active: 'ventas.sql',
      output: { cmd: 'catálogo de Glue', lines: ['s3://aurora-lago/ventas/', 'id, ciudad, valor'] },
    },
    {
      caption: 'Preguntas con SQL y lee el archivo en ese momento.',
      files: [f('consulta', 'SELECT ciudad, sum(valor) AS total', 'FROM ventas GROUP BY ciudad')],
      active: 'consulta',
      output: { cmd: 'resultado', lines: ['Bogotá|60000', 'Medellín|52000', 'Cali|48000'] },
    },
    {
      caption: 'Agregas otro archivo a la carpeta y la consulta ya lo incluye.',
      files: [f('terminal', 'aws s3 cp - s3://aurora-lago/ventas/ventas-2.csv')],
      active: 'terminal',
      output: { cmd: 'misma consulta, primera fila', lines: ['Cali|148000'] },
    },
  ],
};

export const CL17_PARTICIONES: LiveCodeConfig = {
  title: 'Particiones: cero filas sin ningún error',
  steps: [
    {
      caption: 'Los archivos están en S3, pero el catálogo no conoce las carpetas.',
      files: [f('pedidos.sql', 'PARTITIONED BY (dia string)', 'LOCATION \'s3://aurora-lago/pedidos/\'')],
      active: 'pedidos.sql',
      output: { cmd: 'SELECT count(*) FROM pedidos', lines: ['filas: 0'] },
    },
    {
      caption: 'Al registrarlas aparecen todos.',
      files: [f('consulta', 'MSCK REPAIR TABLE pedidos')],
      active: 'consulta',
      output: { cmd: 'SELECT dia, count(*) …', lines: ['2026-12-01|100', '2026-12-02|100', '2026-12-03|100'] },
    },
    {
      caption: 'Filtrar por día evita abrir las demás carpetas.',
      files: [f('consulta', 'SELECT ciudad, sum(valor) FROM pedidos', 'WHERE dia = \'2026-12-02\' GROUP BY ciudad')],
      active: 'consulta',
      output: { cmd: 'cuánto hay que leer', lines: ['por leer: 33 % de los datos'] },
    },
  ],
};

export const CL17_KINESIS: LiveCodeConfig = {
  title: 'Kinesis: la clave decide el shard',
  steps: [
    {
      caption: 'La misma clave cae siempre en el mismo shard: ahí se conserva el orden.',
      files: [f('terminal', 'bash enviar.sh pedido-1 creado', 'bash enviar.sh pedido-3 creado', 'bash enviar.sh pedido-1 pagado')],
      active: 'terminal',
      output: { cmd: 'dónde quedó', lines: ['pedido-1 creado -> shard 0', 'pedido-3 creado -> shard 1', 'pedido-1 pagado -> shard 0'] },
    },
    {
      caption: 'Leer no borra: el segundo lector recibe los mismos eventos.',
      files: [f('terminal', 'bash leer.sh 0   # facturación', 'bash leer.sh 0   # analítica')],
      active: 'terminal',
      output: { cmd: 'eventos en cada lectura', lines: ['6', '6'] },
    },
    {
      caption: 'Una sola clave para todo satura un shard y el otro descansa.',
      files: [f('terminal', 'for i in $(seq 20); do', '  bash enviar.sh bogota venta; done')],
      active: 'terminal',
      output: { cmd: 'reparto', lines: ['20 bogota venta -> shard 0'] },
    },
  ],
};

export const CL17_FIREHOSE: LiveCodeConfig = {
  title: 'Firehose: junta eventos y los deja en S3',
  steps: [
    {
      caption: 'Escribe cuando se cumple lo primero: tamaño o tiempo.',
      files: [f('destino.json', '"BufferingHints": {', '  "SizeInMBs": 1,', '  "IntervalInSeconds": 5', '}')],
      active: 'destino.json',
      output: { cmd: '51 eventos enviados', lines: ['archivos: 1'] },
    },
    {
      caption: 'Entrega al menos una vez: cuenta por identificador para no sumar repetidos.',
      files: [f('consulta', 'SELECT count(*) AS recibidas,', '  count(DISTINCT id) AS reales', 'FROM visitas')],
      active: 'consulta',
      output: { cmd: 'resultado', lines: ['51|50'] },
    },
  ],
};
