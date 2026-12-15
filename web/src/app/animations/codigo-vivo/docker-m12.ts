import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 12 de Docker: BuildKit. Probado el 15 dic 2026 con Docker Engine 29.10.1, Buildx y
// BuildKit 0.35.1 en una máquina amd64 sin emulación: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK12_CACHE_MOUNT: LiveCodeConfig = {
  title: 'Docker: montajes de caché con RUN --mount=type=cache',
  steps: [
    {
      caption: 'Error típico: sin montaje, al cambiar package.json npm vuelve a descargar los 16 paquetes.',
      files: [f('Dockerfile.sin-cache', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY package.json package-lock.json ./', 'RUN npm ci --no-audit --no-fund --loglevel=http')],
      active: 'Dockerfile.sin-cache',
      output: { cmd: "docker build --progress=plain --no-cache -f Dockerfile.sin-cache . 2>&1 | grep -c 'GET 200'", lines: ['16'] },
    },
    {
      caption: 'Con el montaje, la caché de npm sobrevive: solo se descarga la dependencia nueva.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY package.json package-lock.json ./', '# La caché de npm sobrevive entre construcciones y no entra en la imagen', 'RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund --loglevel=http')],
      active: 'Dockerfile',
      output: { cmd: "docker build --progress=plain -t aurora/bk:con-cache . 2>&1 | grep -c 'GET 200'", lines: ['1'] },
    },
    {
      caption: 'El montaje no queda en la imagen: /root/.npm no existe dentro.',
      files: [f('terminal.sh', "docker run --rm aurora/bk:con-cache sh -c 'ls /root/.npm 2>&1 | head -n 1'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ls: /root/.npm: No such file or directory'] },
    },
  ],
};

export const DK12_SECRETOS: LiveCodeConfig = {
  title: 'Docker: secretos al construir sin dejar rastro',
  steps: [
    {
      caption: 'Error típico: el token por ARG queda completo en la historia de la imagen.',
      files: [f('Dockerfile.arg', 'FROM alpine:3.25', 'ARG TOKEN', 'RUN echo "usando el token: ${TOKEN:0:4}…" > /descarga.log')],
      active: 'Dockerfile.arg',
      output: { cmd: "docker history aurora/bk:arg --no-trunc --format '{{.CreatedBy}}' | grep -o 'TOKEN=[^ ]*'", lines: ['TOKEN=tok-aurora-12345'] },
    },
    {
      caption: 'Con --mount=type=secret el RUN usa el token, pero la historia no lo contiene.',
      files: [f('Dockerfile.secreto', 'FROM alpine:3.25', 'RUN --mount=type=secret,id=token,env=TOKEN \\', '    echo "usando el token: $(echo "$TOKEN" | cut -c 1-4)…" > /descarga.log')],
      active: 'Dockerfile.secreto',
      output: { cmd: "docker build -q -f Dockerfile.secreto --secret id=token,src=token.txt -t aurora/bk:secreto . && docker history aurora/bk:secreto --no-trunc | grep -c 'tok-aurora'", lines: ['0'] },
    },
    {
      caption: 'required=true hace que olvidar el secreto falle en vez de construir sin él.',
      files: [f('Dockerfile.requerido', 'FROM alpine:3.25', 'RUN --mount=type=secret,id=token,env=TOKEN,required=true echo "$TOKEN"')],
      active: 'Dockerfile.requerido',
      output: { cmd: 'docker build -f Dockerfile.requerido .', lines: ['ERROR: failed to build: failed to solve: secret token: not found'] },
    },
  ],
};

export const DK12_MULTIPLATAFORMA: LiveCodeConfig = {
  title: 'Docker: una imagen para amd64 y arm64',
  steps: [
    {
      caption: 'Compilación cruzada: la etapa build corre nativa; la final solo copia.',
      files: [f('Dockerfile', 'FROM --platform=$BUILDPLATFORM alpine:3.25 AS build', 'ARG BUILDPLATFORM TARGETPLATFORM TARGETARCH', 'RUN echo "construida en $BUILDPLATFORM para $TARGETPLATFORM ($TARGETARCH)" > /arquitectura.txt', '', 'FROM alpine:3.25', 'COPY --from=build /arquitectura.txt /arquitectura.txt', 'CMD ["cat", "/arquitectura.txt"]')],
      active: 'Dockerfile',
      output: { cmd: 'docker buildx build --platform linux/amd64,linux/arm64 -t aurora/multi:1.0 . && docker run --rm aurora/multi:1.0', lines: ['#11 exporting manifest list sha256:e059d697d937… done', 'construida en linux/amd64 para linux/amd64 (amd64)'] },
    },
    {
      caption: 'En el registro queda un índice con un manifiesto por plataforma.',
      files: [f('terminal.sh', "docker buildx imagetools inspect localhost:5000/aurora/multi:1.0 | grep -E 'MediaType|Platform'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['MediaType: application/vnd.oci.image.index.v1+json', '  Platform:    linux/amd64', '  Platform:    linux/arm64', '  Platform:    unknown/unknown'] },
    },
    {
      caption: 'Error típico: ejecutar la variante arm64 en una máquina amd64 sin emulación.',
      files: [f('terminal.sh', 'docker run --rm --platform linux/arm64 localhost:5000/aurora/multi:1.0')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['exec /bin/cat: exec format error'] },
    },
  ],
};

export const DK12_BAKE: LiveCodeConfig = {
  title: 'Docker: bake, caché exportada y atestaciones',
  steps: [
    {
      caption: 'Todas las construcciones en docker-bake.hcl; VERSION cambia las etiquetas.',
      files: [f('docker-bake.hcl', 'variable "VERSION" { default = "1.0" }', 'group "default" { targets = ["api", "multi"] }', 'target "api" {', '  context = "."', '  tags    = ["aurora/bk:${VERSION}"]', '}', 'target "multi" {', '  context   = "multi"', '  tags      = ["aurora/multi:${VERSION}"]', '  platforms = ["linux/amd64", "linux/arm64"]', '}')],
      active: 'docker-bake.hcl',
      output: { cmd: "VERSION=1.1 docker buildx bake --print | grep aurora/", lines: ['        "aurora/bk:1.1"', '        "aurora/multi:1.1"'] },
    },
    {
      caption: 'Caché exportada: tras borrar la caché local, importarla deja cada paso en CACHED.',
      files: [f('terminal.sh', "docker buildx bake --set '*.cache-to=type=local,dest=.cache-buildkit,mode=max'", 'docker builder prune -af', "docker buildx bake --set '*.cache-from=type=local,src=.cache-buildkit' api")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['#5 importing cache manifest from local:…', '#8 CACHED', '#9 CACHED'] },
    },
    {
      caption: 'Error típico: el grupo nombra un target que no existe.',
      files: [f('docker-bake.hcl', 'group "default" { targets = ["api", "mlti"] }')],
      active: 'docker-bake.hcl',
      output: { cmd: 'docker buildx bake --print', lines: ['ERROR: failed to find target mlti'] },
    },
  ],
};
