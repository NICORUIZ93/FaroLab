import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 0 de Cloud (Floci): primer servicio, credenciales, Compose y diagnóstico. Probado el 15 dic 2026 con Floci 2.7.0: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL00_PRIMER_SERVICIO: LiveCodeConfig = {
  title: 'Floci: tu primer servicio de nube',
  steps: [
    {
      caption: 'Un comando levanta toda la «nube» en un contenedor.',
      files: [f('terminal.sh', 'docker run -d --name floci -p 4566:4566 floci/floci:2.7.0')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['(Floci arranca en menos de un segundo)'] },
    },
    {
      caption: 'El puerto 4566 es la puerta única de todos los servicios.',
      files: [f('terminal.sh', 'curl -s localhost:4566/_floci/health')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"status":"UP","cloud":"aws","services":{"s3":"running","sqs":"running", ...}}'] },
    },
    {
      caption: 'Más de cien servicios de AWS, listos y gratis.',
      files: [f('terminal.sh', "curl -s localhost:4566/_floci/health | python3 -c \"import json, sys; d = json.load(sys.stdin); print('estado:', d['status'], '· versión:', d['version'], '· servicios:', len(d['services']))\"")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['estado: UP · versión: 2.7.0 · servicios: 139'] },
    },
  ],
};

export const FL00_CREDENCIALES: LiveCodeConfig = {
  title: 'AWS CLI: a dónde llamar y como quién',
  steps: [
    {
      caption: 'Cuatro variables le dicen a la CLI el destino y la identidad.',
      files: [f('terminal.sh', 'export AWS_ENDPOINT_URL=http://localhost:4566', 'export AWS_DEFAULT_REGION=us-east-1', 'export AWS_ACCESS_KEY_ID=test', 'export AWS_SECRET_ACCESS_KEY=test')],
      active: 'terminal.sh',
      output: { cmd: 'source terminal.sh', lines: [] },
    },
    {
      caption: 'La primera pregunta de AWS: ¿con qué identidad me ves?',
      files: [f('terminal.sh', 'aws sts get-caller-identity')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{', '    "UserId": "000000000000",', '    "Account": "000000000000",', '    "Arn": "arn:aws:iam::000000000000:root"', '}'] },
    },
    {
      caption: 'Una clave de 12 dígitos se convierte en tu número de cuenta.',
      files: [f('terminal.sh', 'AWS_ACCESS_KEY_ID=123456789012 aws sts get-caller-identity --query Account --output text')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['123456789012'] },
    },
  ],
};

export const FL00_COMPOSE: LiveCodeConfig = {
  title: 'Compose y persistencia',
  steps: [
    {
      caption: 'Sin volumen, el reinicio lo borra todo.',
      files: [f('docker-compose.yml', 'services:', '  floci:', '    image: floci/floci:2.7.0', '    ports: ["4566:4566"]')],
      active: 'docker-compose.yml',
      output: { cmd: 'aws s3 ls   # tras docker compose restart', lines: ['(vacío: los buckets se perdieron)'] },
    },
    {
      caption: 'El modo persistent escribe los datos en el disco.',
      files: [f('docker-compose.yml', 'services:', '  floci:', '    image: floci/floci:2.7.0', '    ports: ["4566:4566"]', '    environment:', '      FLOCI_STORAGE_MODE: persistent')],
      active: 'docker-compose.yml',
      output: { cmd: 'docker compose up -d', lines: ['Container floci Started'] },
    },
    {
      caption: 'El volumen deja esos datos en tu carpeta ./data.',
      files: [f('docker-compose.yml', 'services:', '  floci:', '    image: floci/floci:2.7.0', '    ports: ["4566:4566"]', '    volumes:', '      - ./data:/app/data', '    environment:', '      FLOCI_STORAGE_MODE: persistent')],
      active: 'docker-compose.yml',
      output: { cmd: 'aws s3 ls   # tras docker compose restart', lines: ['2026-12-15 16:02:02 tienda-aurora'] },
    },
  ],
};

export const FL00_DIAGNOSTICO: LiveCodeConfig = {
  title: 'Floci: cómo diagnosticar un fallo',
  steps: [
    {
      caption: 'Primero, el mensaje de error completo de la CLI.',
      files: [f('terminal.sh', 'aws s3 ls s3://no-existe')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['An error occurred (NoSuchBucket) when calling the ListObjectsV2 operation:', 'The specified bucket does not exist'] },
    },
    {
      caption: 'Después, los logs: qué recibió Floci de verdad.',
      files: [f('terminal.sh', 'aws s3 mb s3://rastro', 'docker logs floci --tail 40 | grep rastro')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['make_bucket: rastro', 'INFO  [...S3Service] Created bucket: rastro in region: us-east-1'] },
    },
    {
      caption: 'Y la salud: ¿está vivo el servicio?',
      files: [f('terminal.sh', 'curl -s localhost:4566/_floci/health')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"status":"UP", ...}'] },
    },
  ],
};
