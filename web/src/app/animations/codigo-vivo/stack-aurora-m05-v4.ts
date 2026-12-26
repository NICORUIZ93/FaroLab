import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV05_EVENTOS: LiveCodeConfig = {
  title: 'Un hecho, varios interesados',
  steps: [
    {
      caption: 'Cada consumidor se apunta al evento.',
      files: [f('src/bus.ts', "bus.on('pedido.pagado', facturar);", "bus.on('pedido.pagado', enviar);")],
      active: 'src/bus.ts',
      output: { cmd: 'npx tsx src/bus.ts', lines: ['pedidos: publico pedido.pagado'] },
    },
    {
      caption: 'El productor emite una vez y reaccionan los dos.',
      files: [f('src/bus.ts', "bus.emit('pedido.pagado', { pedidoId: 7, total: 45000 });")],
      active: 'src/bus.ts',
      output: { cmd: 'npx tsx src/bus.ts', lines: ['facturación: factura del pedido 7', 'envíos: preparar pedido 7', 'oyentes: 2'] },
    },
  ],
};

export const SAV05_KAFKA: LiveCodeConfig = {
  title: 'Grupos independientes, orden por clave',
  steps: [
    {
      caption: 'El productor escribe con la clave del pedido.',
      files: [f('src/producir.ts', "{ key: '7', value: 'pagado' }")],
      active: 'src/producir.ts',
      output: { cmd: 'npx tsx src/producir.ts', lines: ['4 eventos publicados'] },
    },
    {
      caption: 'Cada grupo lee los cuatro, sin estorbarse.',
      files: [f('src/consumir.ts', 'const consumidor = kafka.consumer({ groupId: grupo });')],
      active: 'src/consumir.ts',
      output: { cmd: 'consumir.ts facturacion / envios', lines: ['facturacion: 4 eventos', 'envios: 4 eventos'] },
    },
    {
      caption: 'Los eventos del pedido 7 llegan en orden porque van a una sola partición.',
      files: [f('src/consumir.ts', "const del7 = recibidos.filter((m) => m.key === '7');")],
      active: 'src/consumir.ts',
      output: { cmd: 'npx tsx src/consumir.ts envios', lines: ['  pedido 7: creado -> pagado -> enviado | particiones usadas: 1'] },
    },
  ],
};

export const SAV05_WEBSOCKET: LiveCodeConfig = {
  title: 'El servidor empuja solo a la sala correcta',
  steps: [
    {
      caption: 'Cada cliente entra en la sala de su pedido.',
      files: [f('src/vivo.ts', "socket.on('seguir', (id) => socket.join(`pedido:${id}`));")],
      active: 'src/vivo.ts',
      output: { cmd: 'npx tsx src/vivo.ts', lines: ['conectados: 2'] },
    },
    {
      caption: 'El servidor envía tres estados a la sala del 7: solo Ana los recibe.',
      files: [f('src/vivo.ts', "servidor.to('pedido:7').emit('estado', estado);")],
      active: 'src/vivo.ts',
      output: { cmd: 'npx tsx src/vivo.ts', lines: ['Ana recibe: pagado', 'Ana recibe: en camino', 'Ana recibe: entregado'] },
    },
  ],
};
