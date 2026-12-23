import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 16 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER16_ESCANEO: LiveCodeConfig = {
  title: 'Trivy: cambiar la base corrige más que subir una librería',
  steps: [
    {
      caption: 'Se corrige solo la librería de la aplicación y el total casi no baja: el problema grande es la base.',
      files: [f('Dockerfile', 'FROM python:3.9-slim-bullseye', 'RUN pip install --quiet flask==2.3.2')],
      active: 'Dockerfile',
      output: { cmd: 'bash escanear.sh', lines: ['190 graves, 7 críticas'] },
    },
    {
      caption: 'De dónde vienen: 186 del sistema base y 5 de Python. Ahí está la prioridad.',
      files: [f('terminal', 'jq -r \'.Results[] | select(.Vulnerabilities)', '  | "\\(.Type): \\(.Vulnerabilities|length)"\'')],
      active: 'terminal',
      output: { cmd: 'origen de los hallazgos', lines: ['debian: 186', 'python-pkg: 5'] },
    },
    {
      caption: 'Con una base pequeña y mantenida quedan cinco graves y ninguna crítica.',
      files: [f('Dockerfile', 'FROM python:3.14-alpine')],
      active: 'Dockerfile',
      output: { cmd: 'bash escanear.sh', lines: ['5 graves, 0 críticas, 5 con corrección'] },
    },
  ],
};

export const CIBER16_SECRETO: LiveCodeConfig = {
  title: 'Un secreto borrado sigue en la capa anterior',
  steps: [
    {
      caption: 'Se copia todo y luego se borra el .env. Dentro del contenedor ya no aparece.',
      files: [f('Dockerfile', 'COPY . .', 'RUN pip install --quiet flask==2.0.1 && rm .env')],
      active: 'Dockerfile',
      output: { cmd: 'docker run --rm aurora-facturas:mala ls -A /app', lines: ['Dockerfile', 'app.py'] },
    },
    {
      caption: 'Pero cada instrucción es una capa: rm solo pone una marca encima. El secreto se lee de la anterior.',
      files: [f('terminal', 'python3 capas.py informes/aurora-facturas-mala.tar .env')],
      active: 'terminal',
      output: { cmd: 'búsqueda por capas', lines: ['capa 8 de 9: app/.env -> CLAVE_PAGOS=…', 'capa 9 de 9: marca de borrado de .env'] },
    },
    {
      caption: 'Prestado con --mount y copiando solo app.py, no queda en ninguna capa.',
      files: [f('Dockerfile', 'RUN --mount=type=secret,id=clave_repo \\', '  test -s /run/secrets/clave_repo', 'COPY app.py .')],
      active: 'Dockerfile',
      output: { cmd: 'búsqueda por nombre y por contenido', lines: ['0 archivo(s) encontrados', '0 archivo(s) encontrados'] },
    },
  ],
};

export const CIBER16_EJECUCION: LiveCodeConfig = {
  title: 'Limitar lo que el contenedor puede hacer',
  steps: [
    {
      caption: 'Ejecución cómoda: quien tome la aplicación es administrador y puede cambiarla.',
      files: [f('compose.yaml', 'comoda:', '  image: aurora-facturas:mala')],
      active: 'compose.yaml',
      output: { cmd: 'bash revisar.sh comoda', lines: ['usuario: 0', 'cambiar la app: SÍ', 'instalar programas: SÍ'] },
    },
    {
      caption: 'Se niega todo: sin capacidades, disco de solo lectura y usuario sin privilegios.',
      files: [f('compose.yaml', 'segura:', '  image: aurora-facturas:buena', '  read_only: true', '  cap_drop: [ALL]', '  security_opt: ["no-new-privileges:true"]')],
      active: 'compose.yaml',
      output: { cmd: 'bash revisar.sh segura', lines: ['usuario: 10001', 'cambiar la app: no', 'instalar programas: no'] },
    },
    {
      caption: 'Y la aplicación sigue haciendo su trabajo, con su clave montada como archivo.',
      files: [f('compose.yaml', '  environment: { CLAVE_PAGOS_FILE: /run/secrets/clave_pagos }', '  secrets: [clave_pagos]')],
      active: 'compose.yaml',
      output: { cmd: 'petición a la aplicación', lines: ['facturas en marcha, usuario 10001, con clave'] },
    },
  ],
};

export const CIBER16_IAM: LiveCodeConfig = {
  title: 'IAM: probar también lo que NO puede',
  steps: [
    {
      caption: 'Con comodines, una clave filtrada lee la nómina y crea otro usuario para volver.',
      files: [f('amplia.json', '{ "Effect": "Allow",', '  "Action": "*",', '  "Resource": "*" }')],
      active: 'amplia.json',
      output: { cmd: 'filtrada.sh amplia', lines: ['leer la nómina    : PERMITIDO', 'crear otro usuario: PERMITIDO'] },
    },
    {
      caption: 'Limitar la acción pero no el recurso tampoco alcanza: la nómina sigue abierta.',
      files: [f('minima.json', '"Action": ["s3:GetObject"],', '"Resource": "*"')],
      active: 'minima.json',
      output: { cmd: 'filtrada.sh minima', lines: ['leer la nómina    : PERMITIDO', 'crear otro usuario: denegado'] },
    },
    {
      caption: 'Acción y recurso concretos: la aplicación funciona y la clave filtrada sirve para muy poco.',
      files: [f('minima.json', '"Action": ["s3:GetObject"],', '"Resource": "arn:aws:s3:::facturas-aurora/*"')],
      active: 'minima.json',
      output: { cmd: 'filtrada.sh minima', lines: ['leer una factura  : PERMITIDO', 'leer la nómina    : denegado', 'borrar una factura: denegado'] },
    },
  ],
};
