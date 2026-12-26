import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LXV06_PUERTOS: LiveCodeConfig = {
  title: 'Quién escucha y dónde',
  steps: [
    {
      caption: 'Solo local.',
      files: [f('puertos.sh', 'ss -ltn')],
      active: 'puertos.sh',
      output: { cmd: 'bash puertos.sh', lines: ['LISTEN 127.0.0.1:8080'] },
    },
  ],
};

export const LXV06_CURL: LiveCodeConfig = {
  title: 'Leer la respuesta',
  steps: [
    {
      caption: 'Código de un archivo y de uno que no existe.',
      files: [f('curl.sh', "curl -s -o /dev/null -w '%{http_code}' URL")],
      active: 'curl.sh',
      output: { cmd: 'bash curl.sh', lines: ['productos.csv 200', 'nada 404'] },
    },
  ],
};

export const LXV06_DNS: LiveCodeConfig = {
  title: 'Un nombre inventado',
  steps: [
    {
      caption: 'Lo resuelve el archivo local.',
      files: [f('dns.sh', 'echo "127.0.0.1 tienda.test" >> /etc/hosts', 'getent hosts tienda.test')],
      active: 'dns.sh',
      output: { cmd: 'bash dns.sh', lines: ['127.0.0.1       tienda.test'] },
    },
  ],
};
