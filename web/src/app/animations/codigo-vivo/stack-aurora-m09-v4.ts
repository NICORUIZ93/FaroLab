import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV09_LOGS: LiveCodeConfig = {
  title: 'Una línea, un hecho',
  steps: [
    {
      caption: 'debug no aparece porque el nivel es info.',
      files: [f('src/demo.ts', "log.debug('detalle...');", "log.info({ pedidoId: 7, total: 45000 }, 'pedido creado');")],
      active: 'src/demo.ts',
      output: { cmd: 'npx tsx src/demo.ts', lines: ['{"level":30,"servicio":"pedidos","pedidoId":7,"total":45000,"msg":"pedido creado"}'] },
    },
    {
      caption: 'La clave se sustituye antes de escribirse.',
      files: [f('src/log.ts', "redact: ['usuario.clave', '*.token'],")],
      active: 'src/log.ts',
      output: { cmd: 'npx tsx src/demo.ts', lines: ['"clave":"[Redacted]"'] },
    },
  ],
};

export const SAV09_METRICAS: LiveCodeConfig = {
  title: 'Contar y medir cada petición',
  steps: [
    {
      caption: 'El contador separa por ruta y por código.',
      files: [f('src/metricas.ts', 'peticiones.inc({ ruta: req.route?.path, codigo: res.statusCode });')],
      active: 'src/metricas.ts',
      output: { cmd: 'curl -s localhost:3000/metrics', lines: ['http_peticiones_total{ruta="/pedidos/:id",codigo="200"} 3', 'http_peticiones_total{ruta="/pedidos/:id",codigo="404"} 1'] },
    },
    {
      caption: 'El histograma revela que una petición fue lenta.',
      files: [f('src/metricas.ts', 'buckets: [0.1, 0.5, 1],')],
      active: 'src/metricas.ts',
      output: { cmd: 'curl -s localhost:3000/metrics', lines: ['http_duracion_segundos_bucket{le="0.1"} 3', 'http_duracion_segundos_bucket{le="0.5"} 4'] },
    },
  ],
};

export const SAV09_TRAZAS: LiveCodeConfig = {
  title: 'El mismo id en los dos servicios',
  steps: [
    {
      caption: 'pedidos anota el id que llegó y lo reenvía.',
      files: [f('src/traza.ts', 'contexto.run(id, next);', "headers: { 'x-request-id': contexto.getStore()! }")],
      active: 'src/traza.ts',
      output: { cmd: 'curl -H "x-request-id: compra-001" /comprar', lines: ['{"servicio":"pedidos","req":"compra-001","msg":"pedido recibido"}'] },
    },
    {
      caption: 'pagos registra el mismo id: ya se puede unir la historia.',
      files: [f('src/traza.ts', "const id = req.header('x-request-id') ?? randomUUID();")],
      active: 'src/traza.ts',
      output: { cmd: 'grep compra-001 servidor.log', lines: ['{"servicio":"pagos","req":"compra-001","msg":"cobro aprobado"}', '{"servicio":"pedidos","req":"compra-001","msg":"pedido confirmado"}'] },
    },
  ],
};
