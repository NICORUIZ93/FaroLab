import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV01_SERVICIO: LiveCodeConfig = {
  title: 'Una petición recorre el servicio',
  steps: [
    {
      caption: 'server.ts abre el puerto 3000 y el programa queda esperando.',
      files: [f('src/server.ts', "import { app } from './app.ts';", 'app.listen(3000, ...);')],
      active: 'src/server.ts',
      output: { cmd: 'cat servidor.log', lines: ['pedidos escuchando en el puerto 3000'] },
    },
    {
      caption: 'GET /pedidos ejecuta la función de esa ruta, que responde la lista.',
      files: [f('src/app.ts', "app.get('/pedidos', (_req, res) => {", '  res.json(pedidos);', '});')],
      active: 'src/app.ts',
      output: { cmd: 'curl -s localhost:3000/pedidos', lines: ['[{"id":1,"cliente":"Ana","total":45000}]'] },
    },
    {
      caption: 'El :id de la ruta llega como texto en req.params; si no hay pedido, 404.',
      files: [f('src/app.ts', "app.get('/pedidos/:id', (req, res) => {", '  const pedido = pedidos.find((p) => p.id === Number(req.params.id));', '  if (!pedido) return void res.status(404).json({ ... });')],
      active: 'src/app.ts',
      output: { cmd: 'curl -s localhost:3000/pedidos/9', lines: ['{"error":"pedido no encontrado"}  -> 404'] },
    },
  ],
};

export const SAV01_VALIDACION: LiveCodeConfig = {
  title: 'El cuerpo se revisa antes de la ruta',
  steps: [
    {
      caption: 'Las reglas describen un pedido aceptable.',
      files: [f('src/validar.ts', "body('cliente').isString().bail().trim().notEmpty(),", "body('total').isInt({ min: 1 }),")],
      active: 'src/validar.ts',
      output: { cmd: 'POST {"cliente":"Luis","total":30000}', lines: ['{"id":2,"cliente":"Luis","total":30000}  -> 201'] },
    },
    {
      caption: 'Con un campo malo se responde 400 y se corta ahí.',
      files: [f('src/validar.ts', 'if (errores.isEmpty()) return next();', 'res.status(400).json({ errores: ... });')],
      active: 'src/validar.ts',
      output: { cmd: 'POST {"cliente":"","total":-5}', lines: ['{"campo":"total","mensaje":"debe ser un entero mayor que 0"}'] },
    },
  ],
};

export const SAV01_ERRORES: LiveCodeConfig = {
  title: 'Todos los errores terminan en el mismo sitio',
  steps: [
    {
      caption: 'Un pedido inexistente lanza AppError(404).',
      files: [f('src/app.ts', "if (!pedido) throw new AppError(404, 'pedido no encontrado');")],
      active: 'src/app.ts',
      output: { cmd: 'curl -s localhost:3000/pedidos/9', lines: ['{"error":"pedido no encontrado"}  -> 404'] },
    },
    {
      caption: 'Un fallo no previsto se vuelve un 500 sin detalles.',
      files: [f('src/errores.ts', "console.error('ERROR NO PREVISTO:', err.message);", "res.status(500).json({ error: 'error interno' });")],
      active: 'src/errores.ts',
      output: { cmd: 'curl -s localhost:3000/reporte', lines: ['{"error":"error interno"}  -> 500'] },
    },
    {
      caption: 'El detalle real queda solo en el registro del servidor.',
      files: [f('src/errores.ts', "console.error('ERROR NO PREVISTO:', err.message);")],
      active: 'src/errores.ts',
      output: { cmd: 'cat servidor.log', lines: ['ERROR NO PREVISTO: la base de datos no responde'] },
    },
  ],
};
