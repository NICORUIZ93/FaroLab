import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL28_POLITICA: LiveCodeConfig = {
  title: 'La política actúa al crear',
  steps: [
    {
      caption: 'La regla niega lo que no tiene la etiqueta.',
      files: [f('terminal', '"if": {"field": "tags[equipo]", "exists": "false"},', '"then": {"effect": "deny"}')],
      active: 'terminal',
      output: { cmd: 'bash arm.sh resourcegroups/sin-dueno', lines: ['403 "RequestDisallowedByPolicy"'] },
    },
    {
      caption: 'Con la etiqueta, el grupo se crea.',
      files: [f('terminal', '"tags": {"equipo": "datos"}')],
      active: 'terminal',
      output: { cmd: 'bash arm.sh resourcegroups/con-dueno', lines: ['201'] },
    },
  ],
};

export const CL28_SAS: LiveCodeConfig = {
  title: 'Un enlace que caduca',
  steps: [
    {
      caption: 'La firma fija archivo, permiso y vencimiento.',
      files: [f('factura.py', 'generate_blob_sas(..., ', '  permission=BlobSasPermissions(read=True), expiry=vence)')],
      active: 'factura.py',
      output: { cmd: 'entorno/bin/python factura.py', lines: ['enlace de 5 minutos: total 50000', 'enlace vencido: rechazado (403)'] },
    },
  ],
};

export const CL28_COLA: LiveCodeConfig = {
  title: 'Si no se borra, vuelve',
  steps: [
    {
      caption: 'El mensaje queda escondido un momento.',
      files: [f('cola.py', 'cola.receive_message(visibility_timeout=2)')],
      active: 'cola.py',
      output: { cmd: 'recibir', lines: ['recibido: correo para ana | intento 1', 'mientras tanto: None'] },
    },
    {
      caption: 'Pasado el tiempo reaparece con otro intento.',
      files: [f('cola.py', 'time.sleep(3)')],
      active: 'cola.py',
      output: { cmd: 'recibir', lines: ['de nuevo: correo para ana | intento 2'] },
    },
  ],
};

export const CL28_SECRETO: LiveCodeConfig = {
  title: 'Sin token no hay secreto',
  steps: [
    {
      caption: 'Primero identidad, después lectura.',
      files: [f('secreto.sh', 'curl -s -H "authorization: Bearer $TOKEN" ...')],
      active: 'secreto.sh',
      output: { cmd: 'bash secreto.sh', lines: ['sin token: 401', 'vigente: segunda', 'versiones: 2'] },
    },
  ],
};
