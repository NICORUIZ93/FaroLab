import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV04_DOMINIOS: LiveCodeConfig = {
  title: 'Pedidos pregunta, no invade',
  steps: [
    {
      caption: 'Pedidos solo conoce el identificador y pide el nombre a su dueño.',
      files: [f('src/pedidos.ts', 'const { data } = await usuarios.get(`/usuarios/${pedido.usuarioId}`);')],
      active: 'src/pedidos.ts',
      output: { cmd: 'curl -s localhost:3000/pedidos/1', lines: ['{"id":1,"usuarioId":"u1","total":45000,"cliente":"Ana"}'] },
    },
    {
      caption: 'Con usuarios apagado, pedidos sigue respondiendo y lo dice.',
      files: [f('src/pedidos.ts', '} catch {', "  res.json({ ...pedido, cliente: null, aviso: 'usuarios no disponible' });")],
      active: 'src/pedidos.ts',
      output: { cmd: 'curl -s localhost:3000/pedidos/1', lines: ['{"id":1,"usuarioId":"u1","total":45000,"cliente":null,"aviso":"usuarios no disponible"}'] },
    },
  ],
};

export const SAV04_REINTENTOS: LiveCodeConfig = {
  title: 'Reintentar con cabeza',
  steps: [
    {
      caption: 'El servicio responde 503 dos veces; cada reintento espera más.',
      files: [f('src/reintentos.ts', 'retries: 3,', 'retryDelay: (n) => n * 100,')],
      active: 'src/reintentos.ts',
      output: { cmd: 'npx tsx src/reintentos.ts', lines: ['reintento 1 tras 503', 'reintento 2 tras 503', 'respondió en el intento 3'] },
    },
    {
      caption: 'De diez tareas nunca corren más de tres a la vez.',
      files: [f('src/reintentos.ts', 'await pMap(tareas, trabajo, { concurrency: 3 });')],
      active: 'src/reintentos.ts',
      output: { cmd: 'npx tsx src/reintentos.ts', lines: ['10 tareas, máximo a la vez: 3'] },
    },
  ],
};

export const SAV04_ACL: LiveCodeConfig = {
  title: 'Un solo sitio traduce al proveedor',
  steps: [
    {
      caption: 'El formato externo entra y sale en el idioma de tu dominio.',
      files: [f('src/acl.ts', 'return { id: p.txn_id, montoCop: monto, estado };')],
      active: 'src/acl.ts',
      output: { cmd: 'npx tsx src/usar-acl.ts', lines: ['{"id":"AP-9","montoCop":45000,"estado":"aprobado"}'] },
    },
    {
      caption: 'Lo desconocido se rechaza, no se supone.',
      files: [f('src/acl.ts', 'if (!estado) throw new Error(`estado desconocido: ${p.st}`);')],
      active: 'src/acl.ts',
      output: { cmd: 'npx tsx src/usar-acl.ts', lines: ['error: estado desconocido: REV', 'error: monto inválido: 45,000'] },
    },
  ],
};
