import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL30_ENLACE: LiveCodeConfig = {
  title: 'Un enlace que vence',
  steps: [
    {
      caption: 'El enlace da acceso a un solo objeto.',
      files: [f('archivos.py', 'object_name="f1.txt", access_type="ObjectRead"')],
      active: 'archivos.py',
      output: { cmd: 'venv/bin/python archivos.py', lines: ['con el enlace: total 50000'] },
    },
    {
      caption: 'Pasada la fecha, deja de funcionar.',
      files: [f('archivos.py', 'time.sleep(3)', 'urllib.request.urlopen(url)')],
      active: 'archivos.py',
      output: { cmd: 'venv/bin/python archivos.py', lines: ['enlace vencido: 404'] },
    },
  ],
};

export const CL30_COLA: LiveCodeConfig = {
  title: 'Del reintento a la cola de muertos',
  steps: [
    {
      caption: 'Sin borrar, el mensaje vuelve.',
      files: [f('cola.py', 'dead_letter_queue_delivery_count=2')],
      active: 'cola.py',
      output: { cmd: 'venv/bin/python cola.py', lines: ["lectura 1 [('correo para ana', 1)]", "lectura 2 [('correo para ana', 2)]"] },
    },
    {
      caption: 'Agotadas las entregas, se aparta.',
      files: [f('cola.py', 'cola.get_stats(cola_id).data')],
      active: 'cola.py',
      output: { cmd: 'venv/bin/python cola.py', lines: ['lectura 3 []', 'en la cola: 0 | apartados: 1'] },
    },
  ],
};

export const CL30_NOSQL: LiveCodeConfig = {
  title: 'Escribir solo si no existe',
  steps: [
    {
      caption: 'La respuesta sin versión significa que no se escribió.',
      files: [f('pedidos.py', 'guardar("p1", "ana", 1, option="IF_ABSENT")')],
      active: 'pedidos.py',
      output: { cmd: 'venv/bin/python pedidos.py', lines: ['p1 otra vez: ya existía'] },
    },
  ],
};

export const CL30_DENY: LiveCodeConfig = {
  title: 'Leer sí, borrar no',
  steps: [
    {
      caption: 'La frase Deny se aplica al grupo.',
      files: [f('politica.py', '"Deny group apps to {OBJECT_DELETE} in tenancy"')],
      active: 'politica.py',
      output: { cmd: 'venv/bin/python politica.py', lines: ['leer: total 50000', 'borrar: 404 BucketNotFound'] },
    },
  ],
};
