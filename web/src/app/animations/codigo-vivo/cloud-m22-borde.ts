import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL22_ORIGENES: LiveCodeConfig = {
  title: 'Un dominio, dos orígenes',
  steps: [
    {
      caption: 'Lo que no es API sale del bucket del sitio.',
      files: [f('config.py', '"DefaultCacheBehavior": comportamiento("sitio")')],
      active: 'config.py',
      output: { cmd: 'bash pedir.sh /', lines: ['<h1>Aurora</h1> [200]'] },
    },
    {
      caption: 'Lo que empieza por /api/ sale del otro origen.',
      files: [f('config.py', '"PathPattern": "/api/*"')],
      active: 'config.py',
      output: { cmd: 'bash pedir.sh /api/precio.json', lines: ['{"precio": 12500} [200]'] },
    },
  ],
};

export const CL22_RUTAS: LiveCodeConfig = {
  title: 'Que recargar no dé error',
  steps: [
    {
      caption: 'La ruta no es un archivo: el almacenamiento responde 404.',
      files: [f('terminal', 'bash pedir.sh /pedidos/7')],
      active: 'terminal',
      output: { cmd: 'respuesta', lines: ['[404]'] },
    },
    {
      caption: 'CloudFront entrega la página y la aplicación decide.',
      files: [f('config.py', '"ErrorCode": 404,', '"ResponsePagePath": "/index.html"')],
      active: 'config.py',
      output: { cmd: 'bash pedir.sh /pedidos/7', lines: ['<h1>Aurora</h1> [200]'] },
    },
  ],
};

export const CL22_CABECERAS: LiveCodeConfig = {
  title: 'Cabeceras de seguridad sin tocar la aplicación',
  steps: [
    {
      caption: 'Una política administrada las añade a cada respuesta.',
      files: [f('config.py', '"ResponseHeadersPolicyId": "67f7…"')],
      active: 'config.py',
      output: { cmd: 'bash cabeceras.sh', lines: ['Strict-Transport-Security: max-age=31536000', 'X-Content-Type-Options: nosniff', 'X-Frame-Options: SAMEORIGIN'] },
    },
  ],
};

export const CL22_CERTIFICADOS: LiveCodeConfig = {
  title: 'El certificado que nadie renueva',
  steps: [
    {
      caption: 'ACM renueva los suyos. El importado es tu problema.',
      files: [f('vencimiento.py', 'c["Type"] == "IMPORTED" and dias < 30')],
      active: 'vencimiento.py',
      output: { cmd: 'python3 vencimiento.py', lines: ['interno.aurora.co: IMPORTED, quedan 9 días', 'tienda.aurora.co: AMAZON_ISSUED, más de 30 días'] },
    },
    {
      caption: 'En Floci la regla se guarda, pero nadie la aplica.',
      files: [f('reglas.json', '"RateBasedStatement": { "Limit": 100 }')],
      active: 'reglas.json',
      output: { cmd: '150 peticiones, respuestas 200', lines: ['150'] },
    },
  ],
};
