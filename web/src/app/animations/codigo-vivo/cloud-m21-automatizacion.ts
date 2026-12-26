import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL21_HORARIO: LiveCodeConfig = {
  title: 'Un horario que llama a un destino',
  steps: [
    {
      caption: 'Una vez, en una fecha exacta. Después se borra solo.',
      files: [f('terminal', '--schedule-expression "at(…)"', '--action-after-completion DELETE')],
      active: 'terminal',
      output: { cmd: 'bash leer.sh tareas', lines: ['recordar-carrito'] },
    },
    {
      caption: 'Repetido: cada minuto hasta que lo pauses.',
      files: [f('terminal', '--schedule-expression "rate(1 minute)"')],
      active: 'terminal',
      output: { cmd: 'bash leer.sh tareas', lines: ['revisar-stock'] },
    },
  ],
};

export const CL21_MUERTOS: LiveCodeConfig = {
  title: 'Lo que falla queda en la cola de muertos',
  steps: [
    {
      caption: 'El destino no existe. El horario se rinde.',
      files: [f('terminal', '"RetryPolicy": {…0},', '"DeadLetterConfig": {…fallidos}')],
      active: 'terminal',
      output: { cmd: 'cola fallidos', lines: ['The specified queue does not exist.'] },
    },
  ],
};

export const CL21_PIPE: LiveCodeConfig = {
  title: 'Filtrar y transformar sin programar',
  steps: [
    {
      caption: 'Entran dos pedidos: 40.000 y 250.000.',
      files: [f('origen.json', '"total": [{"numeric": [">", 100000]}]')],
      active: 'origen.json',
      output: { cmd: 'bash leer.sh grandes', lines: ['{"pedido": 2, "valor": 250000}'] },
    },
    {
      caption: 'El pequeño se retira de la cola y no llega a nadie.',
      files: [f('terminal', 'ApproximateNumberOfMessages')],
      active: 'terminal',
      output: { cmd: 'pedidos pendientes', lines: ['0'] },
    },
  ],
};

export const CL21_CORREO: LiveCodeConfig = {
  title: 'Correo con remitente verificado y plantilla',
  steps: [
    {
      caption: 'Sin verificar el remitente, SES rechaza.',
      files: [f('terminal', 'aws ses send-email --from tienda@aurora.co …')],
      active: 'terminal',
      output: { cmd: 'respuesta', lines: ['Email address is not verified'] },
    },
    {
      caption: 'El pedido grande recorre el pipe y sale el correo.',
      files: [f('avisar.py', 'ses.send_email(… Template: "pedido" …)')],
      active: 'avisar.py',
      output: { cmd: 'bash bandeja.sh', lines: ['ventas@aurora.co | Pedido 4 recibido'] },
    },
  ],
};
