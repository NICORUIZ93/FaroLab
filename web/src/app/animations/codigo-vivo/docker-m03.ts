import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 3 de Docker: capas, caché, .dockerignore y multi-stage. Probado el 15 dic 2026 con
// Docker Engine 29.10.1 (BuildKit), alpine:3.25, node:26-alpine y TypeScript 7.0.2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK03_CAPAS: LiveCodeConfig = {
  title: 'Docker: borrar en otro RUN no achica la imagen',
  steps: [
    {
      caption: 'Error típico: crear un archivo en un RUN y borrarlo en el siguiente. La capa del primero lo guarda para siempre.',
      files: [f('Dockerfile.mal', 'FROM alpine:3.25', '# ✘ 50 MiB guardados en esta capa…', 'RUN dd if=/dev/zero of=/instalador.bin bs=1M count=50', '# ✘ …y este borrado solo los oculta', 'RUN rm /instalador.bin')],
      active: 'Dockerfile.mal',
      output: { cmd: "docker history aurora/capas:mal --format '{{.Size}}\\t{{.CreatedBy}}'", lines: ['4.1kB   RUN /bin/sh -c rm /instalador.bin', '52.4MB  RUN /bin/sh -c dd if=/dev/zero of=/instalado…', '0B      CMD ["/bin/sh"]', '9.12MB  ADD alpine-minirootfs-3.25.0-x86_64.tar.gz /…'] },
    },
    {
      caption: 'Crear y borrar en el mismo RUN: el archivo nunca queda guardado en una capa.',
      files: [f('Dockerfile.bien', 'FROM alpine:3.25', '# Crear, usar y borrar en el MISMO RUN', 'RUN dd if=/dev/zero of=/instalador.bin bs=1M count=50 && rm /instalador.bin')],
      active: 'Dockerfile.bien',
      output: { cmd: "docker images aurora/capas --format '{{.Tag}} · {{.Size}}'", lines: ['mal · 65.5MB', 'bien · 13MB'] },
    },
    {
      caption: 'Lo «borrado» sigue en la imagen: docker save lo encuentra en la capa del dd, con la marca .wh. encima.',
      files: [f('terminal.sh', 'docker save aurora/capas:mal -o capas-mal.tar', 'tar -xf capas-mal.tar -C exportada', '# Busca el archivo en cada capa')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['4d2f7c52e6fb:.wh.instalador.bin', '8e902d138e38:instalador.bin'] },
    },
  ],
};

export const DK03_CACHE: LiveCodeConfig = {
  title: 'Docker: el orden del Dockerfile decide qué sale de la caché',
  steps: [
    {
      caption: 'Error típico: COPY . . antes de instalar. Cambiar una palabra del código vuelve a ejecutar npm ci entero.',
      files: [f('Dockerfile.lento', 'FROM node:26-alpine', 'WORKDIR /app', '# ✘ Cualquier cambio en src/ invalida este paso y todo lo de abajo', 'COPY . .', 'RUN npm ci', 'RUN npm run build', 'CMD ["node", "dist/server.js"]')],
      active: 'Dockerfile.lento',
      output: { cmd: 'docker build … (tras cambiar src/server.ts)', lines: ['#6 [2/5] WORKDIR /app', '#6 CACHED', '#7 [3/5] COPY . .', '#8 [4/5] RUN npm ci', '#9 [5/5] RUN npm run build'] },
    },
    {
      caption: 'Dependencias primero, código después: el mismo cambio deja CACHED la instalación y solo recompila.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY package.json package-lock.json ./', 'RUN npm ci --no-audit --no-fund', 'COPY tsconfig.json ./', 'COPY src ./src', 'RUN npm run build', 'CMD ["node", "dist/server.js"]')],
      active: 'Dockerfile',
      output: { cmd: 'docker build … (tras cambiar src/server.ts)', lines: ['#6 [4/7] RUN npm ci --no-audit --no-fund', '#6 CACHED', '#7 [3/7] COPY package.json package-lock.json ./', '#7 CACHED', '#10 [6/7] COPY src ./src', '#11 [7/7] RUN npm run build'] },
    },
    {
      caption: 'npm ci exige que package.json y package-lock.json coincidan: el lockfile protege la reproducibilidad.',
      files: [f('package.json', '"devDependencies": {', '  "@types/node": "26.6.11",', '  "typescript": "7.0.2"', '}')],
      active: 'package.json',
      output: { cmd: 'docker build -t aurora/api:2.0 .', lines: ['npm error code EUSAGE', 'npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync.'] },
    },
  ],
};

export const DK03_DOCKERIGNORE: LiveCodeConfig = {
  title: 'Docker: .dockerignore deja fuera node_modules y secretos',
  steps: [
    {
      caption: 'Error típico: COPY . . sin .dockerignore. Viajan 33 MB de node_modules y la contraseña del .env queda en la imagen.',
      files: [f('Dockerfile.todo', 'FROM node:26-alpine', 'WORKDIR /app', '# ✘ Copia todo el contexto, sin filtro', 'COPY . .', 'CMD ["node", "dist/server.js"]')],
      active: 'Dockerfile.todo',
      output: { cmd: 'docker build … && docker run --rm aurora/api:todo cat .env', lines: ['#5 transferring context: 33.23MB 0.4s done', '# Contraseña local de pruebas: NUNCA debe terminar en una imagen', 'DB_PASSWORD=aurora-local-123'] },
    },
    {
      caption: 'Con .dockerignore el contexto baja a bytes y el .env no existe para el constructor.',
      files: [f('.dockerignore', 'node_modules', 'dist', '.env', '*.log', '.git', 'Dockerfile*', '.dockerignore')],
      active: '.dockerignore',
      output: { cmd: 'docker build … && docker run --rm aurora/api:todo cat .env', lines: ['#5 transferring context: 160B 0.1s done', "cat: can't open '.env': No such file or directory"] },
    },
    {
      caption: 'Si ignoras algo que el Dockerfile necesita, el COPY no lo encuentra.',
      files: [f('.dockerignore', 'node_modules', 'dist', '.env', '# ✘ El Dockerfile copia src/', 'src')],
      active: '.dockerignore',
      output: { cmd: 'docker build -t aurora/api:2.0 .', lines: ['ERROR: failed to build: failed to solve: failed to compute cache key: … "/src": not found'] },
    },
  ],
};

export const DK03_MULTISTAGE: LiveCodeConfig = {
  title: 'Docker: multi-stage, compilar en grande y publicar en pequeño',
  steps: [
    {
      caption: 'Error típico: la etapa final no copia el compilado. Cada etapa empieza vacía: solo tiene lo que copias.',
      files: [f('Dockerfile.multi', 'FROM node:26-alpine AS build', '# … npm ci y npm run build …', '', 'FROM node:26-alpine AS runtime', 'WORKDIR /app', 'COPY package.json ./', '# ✘ Falta COPY --from=build /app/dist ./dist', 'CMD ["node", "dist/server.js"]')],
      active: 'Dockerfile.multi',
      output: { cmd: 'docker run --rm aurora/api:rota', lines: ["Error: Cannot find module '/app/dist/server.js'"] },
    },
    {
      caption: 'COPY --from=build trae solo dist/. La imagen final no lleva TypeScript, fuentes ni node_modules.',
      files: [f('Dockerfile.multi', 'FROM node:26-alpine AS build', 'WORKDIR /app', 'COPY package.json package-lock.json ./', 'RUN npm ci --no-audit --no-fund', 'COPY tsconfig.json ./', 'COPY src ./src', 'RUN npm run build', '', 'FROM node:26-alpine AS runtime', 'ENV NODE_ENV=production', 'WORKDIR /app', 'COPY package.json ./', 'COPY --from=build /app/dist ./dist', 'EXPOSE 3000', 'CMD ["node", "dist/server.js"]')],
      active: 'Dockerfile.multi',
      output: { cmd: "docker images aurora/api --format '{{.Tag}} · {{.Size}}'", lines: ['2.1 · 252MB', '2.0 · 323MB'] },
    },
    {
      caption: 'La imagen final responde igual y se apaga en orden.',
      files: [f('terminal.sh', 'docker run -d --name aurora-api21 -p 3000:3000 aurora/api:2.1', 'curl -s http://localhost:3000/', 'docker run --rm aurora/api:2.1 ls')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['5ba34ccc16bb…', '{"tienda":"Tienda Aurora","version":"2.0.0"}', 'dist', 'package.json'] },
    },
  ],
};
