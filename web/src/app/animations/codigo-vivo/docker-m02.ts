import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 2 de Docker: tu primer Dockerfile. Probado el 15 dic 2026 con Docker Engine 29.10.1
// (BuildKit), alpine:3.25, node:26-alpine (Node 26.15.0) y node:26-slim: cada salida es la real.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

const SALUDO = f('Dockerfile',
  '# Partimos de Alpine 3.25',
  'FROM alpine:3.25',
  '# RUN se ejecuta al construir',
  'RUN echo "Bienvenido a la Tienda Aurora" > /saludo.txt',
  '# CMD se ejecuta al arrancar cada contenedor',
  'CMD ["cat", "/saludo.txt"]',
);

export const DK02_PRIMERA_IMAGEN: LiveCodeConfig = {
  title: 'Docker: FROM, RUN y CMD en tu primera imagen',
  steps: [
    {
      caption: 'Error típico: escribir mal una instrucción. El Dockerfile no se puede leer y no se crea ninguna imagen.',
      files: [f('Dockerfile', 'FROM alpine:3.25', '# ✘ RNU no es una instrucción', 'RNU echo "Bienvenido a la Tienda Aurora" > /saludo.txt', 'CMD ["cat", "/saludo.txt"]')],
      active: 'Dockerfile',
      output: { cmd: 'docker build -t aurora/saludo:1.0 .', lines: ['ERROR: failed to build: failed to solve: dockerfile parse error on line 3: unknown instruction: RNU (did you mean ENV?)'] },
    },
    {
      caption: 'Con RUN bien escrito, el constructor ejecuta cada paso y nombra la imagen aurora/saludo:1.0.',
      files: [SALUDO],
      active: 'Dockerfile',
      output: {
        cmd: 'docker build --progress=plain -t aurora/saludo:1.0 .',
        lines: ['#4 [1/2] FROM docker.io/library/alpine:3.25@sha256:6944…', '#5 [2/2] RUN echo "Bienvenido a la Tienda Aurora" > /saludo.txt', '#5 DONE 0.1s', '#6 naming to docker.io/aurora/saludo:1.0 done'],
      },
    },
    {
      caption: 'CMD corre al arrancar; lo que escribes tras la imagen lo reemplaza, y el archivo creado con RUN sigue ahí.',
      files: [SALUDO, f('terminal.sh', 'docker run --rm aurora/saludo:1.0', 'docker run --rm aurora/saludo:1.0 wc -c /saludo.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Bienvenido a la Tienda Aurora', '30 /saludo.txt'] },
    },
  ],
};

const DOCKERFILE_API = f('Dockerfile',
  'FROM node:26-alpine',
  'WORKDIR /app',
  'COPY server.mjs .',
  'EXPOSE 3000',
  'CMD ["node", "server.mjs"]',
);

export const DK02_API_AURORA: LiveCodeConfig = {
  title: 'Docker: la API de la Tienda Aurora en una imagen',
  steps: [
    {
      caption: 'Error típico: el servidor escucha en 127.0.0.1, el loopback del contenedor. El túnel de -p nunca llega ahí.',
      files: [f('server.mjs', "// ✘ Solo el propio contenedor puede llegar a 127.0.0.1", "server.listen(PORT, '127.0.0.1', () => console.log(`escuchando en ${PORT}`));"), DOCKERFILE_API],
      active: 'server.mjs',
      output: { cmd: 'curl http://localhost:3000/', lines: ['curl: (56) Recv failure: Connection reset by peer'] },
    },
    {
      caption: 'Con 0.0.0.0 escucha en todas las interfaces del contenedor. WORKDIR, COPY y CMD empaquetan la API.',
      files: [f('server.mjs', '// 0.0.0.0: todas las interfaces del contenedor', "server.listen(PORT, '0.0.0.0', () => console.log(`${TIENDA} escuchando en el puerto ${PORT}`));"), DOCKERFILE_API],
      active: 'Dockerfile',
      output: { cmd: 'docker build -q -t aurora/api:1.0 . && docker run -d --name aurora-api -p 3000:3000 aurora/api:1.0', lines: ['sha256:c050f361748e…', '207d73e2c0bbca27…'] },
    },
    {
      caption: 'La API responde desde el contenedor y docker logs muestra cada petición.',
      files: [f('terminal.sh', 'curl -s http://localhost:3000/productos', 'docker logs aurora-api')],
      active: 'terminal.sh',
      output: {
        cmd: 'bash terminal.sh',
        lines: ['[{"id":1,"nombre":"Café de Huila 500 g","precio":18900},{"id":2,…},{"id":3,…}]', 'Tienda Aurora escuchando en el puerto 3000', 'GET /productos'],
      },
    },
  ],
};

export const DK02_ENV_ARG: LiveCodeConfig = {
  title: 'Docker: ENV, ARG y LABEL para configurar la imagen',
  steps: [
    {
      caption: 'Error típico: creer que un ARG llega al contenedor. Muere al terminar la construcción.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'ARG VERSION=dev', '# ✘ Falta copiar el ARG a un ENV', 'WORKDIR /app', 'COPY server.mjs .', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile',
      output: { cmd: 'docker run --rm aurora/api:prueba printenv VERSION; echo "código: $?"', lines: ['código: 1'] },
    },
    {
      caption: 'ENV copia el ARG: la versión entra con --build-arg y la API la lee en process.env.VERSION.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'ARG VERSION=dev', 'ENV VERSION=${VERSION} \\', '    TIENDA="Tienda Aurora" \\', '    PORT=3000', 'LABEL org.opencontainers.image.version="${VERSION}"', 'WORKDIR /app', 'COPY server.mjs .', 'EXPOSE ${PORT}', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile',
      output: { cmd: 'docker build -q --build-arg VERSION=1.1 -t aurora/api:1.1 . && … && curl -s http://localhost:3000/', lines: ['{"tienda":"Tienda Aurora","version":"1.1"}'] },
    },
    {
      caption: 'La misma imagen, otra configuración: -e cambia TIENDA y PORT solo para ese contenedor.',
      files: [f('terminal.sh', 'docker run -d --name aurora-api-medellin \\', '  -e TIENDA="Aurora Medellín" -e PORT=4000 -p 4000:4000 aurora/api:1.1', 'curl -s http://localhost:4000/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['053f0c4cc3ab…', '{"tienda":"Aurora Medellín","version":"1.1"}'] },
    },
  ],
};

export const DK02_PID1: LiveCodeConfig = {
  title: 'Docker: forma exec, SIGTERM y ENTRYPOINT',
  steps: [
    {
      caption: 'Error típico: forma shell en node:26-slim. sh queda como PID 1, ignora el SIGTERM y Docker mata todo a los 10 s.',
      files: [f('Dockerfile.shell', 'FROM node:26-slim', 'WORKDIR /app', 'COPY server.mjs .', '# ✘ Forma shell: /bin/sh -c "..." es el PID 1', 'CMD echo "Arrancando la API" && node server.mjs')],
      active: 'Dockerfile.shell',
      output: { cmd: 'docker stop api-shell', lines: ['PID   COMMAND', '3123  /bin/sh -c echo "Arrancando la API" && node server.mjs', '3140  node server.mjs', 'docker stop tardó 10 s', 'Código de salida: 137'] },
    },
    {
      caption: 'Forma exec más el manejador de SIGTERM: node es el PID 1, cierra en orden y sale con 0.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY server.mjs .', '# Forma exec: node es el PID 1', 'CMD ["node", "server.mjs"]'), f('server.mjs', "process.on('SIGTERM', () => {", "  console.log('SIGTERM recibido: cerrando');", '  server.close(() => process.exit(0));', '});')],
      active: 'Dockerfile',
      output: { cmd: 'docker stop aurora-api', lines: ['docker stop tardó 0 s', 'Código de salida: 0', 'SIGTERM recibido: cerrando'] },
    },
    {
      caption: 'ENTRYPOINT fija el programa; CMD es el argumento por defecto que docker run puede cambiar.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY precio.mjs .', 'ENTRYPOINT ["node", "precio.mjs"]', 'CMD ["1"]')],
      active: 'Dockerfile',
      output: { cmd: 'docker run --rm aurora/precio:1.0 && docker run --rm aurora/precio:1.0 3', lines: ['Producto 1: $18.900', 'Producto 3: $9.800'] },
    },
  ],
};
