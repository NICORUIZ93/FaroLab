import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL29_GENERACION: LiveCodeConfig = {
  title: 'Escribir solo si nadie cambió',
  steps: [
    {
      caption: 'Cada escritura crea una generación nueva.',
      files: [f('archivos.py', 'archivo.upload_from_string("100")', 'archivo.upload_from_string("120")')],
      active: 'archivos.py',
      output: { cmd: 'venv/bin/python archivos.py', lines: ['actual: 120', 'anterior: 100'] },
    },
    {
      caption: 'La condición usa la generación vieja: se rechaza.',
      files: [f('archivos.py', 'upload_from_string("90", if_generation_match=leida)')],
      active: 'archivos.py',
      output: { cmd: 'venv/bin/python archivos.py', lines: ['rechazado: alguien cambió el archivo desde que lo leíste'] },
    },
  ],
};

export const CL29_PUBSUB: LiveCodeConfig = {
  title: 'Copias, filtro y mensajes muertos',
  steps: [
    {
      caption: 'El filtro deja pasar solo lo pagado.',
      files: [f('mensajes.py', 'suscribir("correo", filter=\'attributes.estado="pagado"\')')],
      active: 'mensajes.py',
      output: { cmd: 'venv/bin/python mensajes.py', lines: ["correo recibió ['p2']", "analitica recibió ['p1', 'p2']"] },
    },
    {
      caption: 'Tras cinco fallos, el mensaje se aparta.',
      files: [f('mensajes.py', 'dead_letter_policy={..., "max_delivery_attempts": 5}')],
      active: 'mensajes.py',
      output: { cmd: 'venv/bin/python mensajes.py', lines: ['intentos: [1, 2, 3, 4, 5]', "apartado: ['dato-roto']"] },
    },
  ],
};

export const CL29_FIRESTORE: LiveCodeConfig = {
  title: 'Crear una sola vez',
  steps: [
    {
      caption: 'create falla si el documento ya existe.',
      files: [f('pedidos.py', 'base.collection("pagos").document("p1").create(...)')],
      active: 'pedidos.py',
      output: { cmd: 'venv/bin/python pedidos.py', lines: ['intento 1 cobrado', 'intento 2 ya estaba cobrado'] },
    },
  ],
};

export const CL29_PERMISOS: LiveCodeConfig = {
  title: 'Leer sí, escribir no',
  steps: [
    {
      caption: 'Sin rol, la cuenta de servicio no lee.',
      files: [f('secretos.py', 'pedir(leer, token=token)')],
      active: 'secretos.py',
      output: { cmd: 'venv/bin/python secretos.py', lines: ['sin rol, leer: 403'] },
    },
    {
      caption: 'Con el rol sobre ese secreto, solo lee.',
      files: [f('secretos.py', '"role": "roles/secretmanager.secretAccessor"')],
      active: 'secretos.py',
      output: { cmd: 'venv/bin/python secretos.py', lines: ['con rol, leer: 200 primera', 'con rol, escribir: 403'] },
    },
  ],
};
