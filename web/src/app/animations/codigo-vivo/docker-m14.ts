import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 14 de Docker: CI/CD con GitHub Actions. Los flujos se revisaron con actionlint 1.7.12 y
// los scripts que llaman se ejecutaron con Docker Engine 29.10.1 el 15 dic 2026: salidas reales.
// La ejecución dentro de GitHub no se muestra.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK14_CI: LiveCodeConfig = {
  title: 'Docker: el primer flujo de CI con una prueba de humo',
  steps: [
    {
      caption: 'La lógica vive en un script: construye, arranca y comprueba /productos.',
      files: [f('scripts/prueba-humo.sh', '#!/bin/sh', 'set -eu', 'IMAGEN="${1:-aurora/ci:prueba}"', 'docker build -q -t "$IMAGEN" . > /dev/null', 'docker run -d --name aurora-ci-humo -p 3999:3000 "$IMAGEN" > /dev/null', "trap 'docker rm -f aurora-ci-humo > /dev/null' EXIT", 'for _ in $(seq 20); do curl -sf localhost:3999/salud > /dev/null && break; sleep 1; done', 'respuesta=$(curl -sf localhost:3999/productos)', 'echo "$respuesta" | grep -q \'"nombre"\' || { echo "✘ /productos no devolvió productos"; exit 1; }', 'echo "✔ prueba de humo superada"')],
      active: 'scripts/prueba-humo.sh',
      output: { cmd: './scripts/prueba-humo.sh; echo "código de salida: $?"', lines: ['respuesta: [{"id":1,"nombre":"Café de origen","precio":32000}]', '✔ prueba de humo superada', 'código de salida: 0'] },
    },
    {
      caption: 'El flujo de GitHub solo descarga el código y llama al mismo script.',
      files: [f('.github/workflows/ci.yml', 'name: ci', 'on:', '  push:', '    branches: [main]', '  pull_request:', 'jobs:', '  prueba:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v7', '      - name: Prueba de humo de la imagen', '        run: ./scripts/prueba-humo.sh aurora/ci:${{ github.sha }}')],
      active: '.github/workflows/ci.yml',
      output: { cmd: 'docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12; echo "actionlint: código $?"', lines: ['actionlint: código 0'] },
    },
    {
      caption: 'Error típico: la API cambia su respuesta. La prueba falla con código 1 y el commit quedaría en rojo.',
      files: [f('server.mjs', "const productos = [{ id: 1, titulo: 'Café de origen', precio: 32000 }];")],
      active: 'server.mjs',
      output: { cmd: './scripts/prueba-humo.sh; echo "rc=$?"', lines: ['respuesta: [{"id":1,"titulo":"Café de origen","precio":32000}]', '✘ /productos no devolvió productos', 'rc=1'] },
    },
  ],
};

export const DK14_PUBLICAR: LiveCodeConfig = {
  title: 'Docker: publicar en GHCR con etiquetas automáticas',
  steps: [
    {
      caption: 'Permisos mínimos, login con GITHUB_TOKEN y etiquetas calculadas por metadata-action.',
      files: [f('.github/workflows/publicar.yml', 'permissions:', '  contents: read', '  packages: write', '...', '      - uses: docker/login-action@v4', '        if: github.event_name != \'pull_request\'', '        with:', '          registry: ghcr.io', '          username: ${{ github.actor }}', '          password: ${{ secrets.GITHUB_TOKEN }}', '      - id: meta', '        uses: docker/metadata-action@v6', '        with:', '          images: ghcr.io/${{ github.repository_owner }}/aurora-ci', '          tags: |', '            type=ref,event=branch', '            type=ref,event=pr', '            type=sha', '      - uses: docker/build-push-action@v7', '        with:', "          push: ${{ github.event_name != 'pull_request' }}", '          tags: ${{ steps.meta.outputs.tags }}')],
      active: '.github/workflows/publicar.yml',
      output: { cmd: 'actionlint', lines: ['actionlint: código 0'] },
    },
    {
      caption: 'Las mismas etiquetas en un registro local: la rama y sha- del commit.',
      files: [f('terminal.sh', 'sha=$(git rev-parse --short=7 HEAD)', 'for etiqueta in main "sha-$sha"; do', '  docker tag aurora/ci:prueba "localhost:5000/aurora-ci:$etiqueta"', '  docker push -q "localhost:5000/aurora-ci:$etiqueta"', 'done', 'curl -s localhost:5000/v2/aurora-ci/tags/list')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['{"name":"aurora-ci","tags":["main","sha-a690080"]}'] },
    },
    {
      caption: 'Error típico: una entrada mal escrita. GitHub la ignoraría y la imagen no se publicaría; actionlint la detecta.',
      files: [f('.github/workflows/publicar.yml', '      - uses: docker/build-push-action@v7', '        with:', "          pushh: ${{ github.event_name != 'pull_request' }}")],
      active: '.github/workflows/publicar.yml',
      output: { cmd: 'actionlint', lines: ['.github/workflows/publicar-roto.yml:46:11: input "pushh" is not defined in action "docker/build'] },
    },
  ],
};

export const DK14_ESCANEO: LiveCodeConfig = {
  title: 'Docker: la puerta de seguridad con Trivy en CI',
  steps: [
    {
      caption: 'Error típico: publicar sin escanear. La puerta encuentra 22 HIGH en el npm incluido en la imagen base.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY server.mjs .', 'USER node', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile',
      output: { cmd: './scripts/escanear.sh aurora/ci:prueba; echo "código de salida: $?"', lines: ['Total: 22 (HIGH: 22, CRITICAL: 0)', '│ tar (package.json)', 'código de salida: 1'] },
    },
    {
      caption: 'La API no usa npm para correr: se quita de la imagen final y la puerta se abre.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \\', '           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack', 'WORKDIR /app', 'COPY server.mjs .', 'USER node', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile',
      output: { cmd: './scripts/escanear.sh aurora/ci:prueba; echo "código de salida: $?"', lines: ['│ /imagen.tar (alpine 3.25.0) │ alpine │        0        │    -    │', 'código de salida: 0'] },
    },
    {
      caption: 'En el flujo: prueba, puerta y luego publicación con caché de GitHub Actions.',
      files: [f('.github/workflows/publicar.yml', '      - name: Prueba de humo', '        run: ./scripts/prueba-humo.sh aurora/ci:prueba', '      - name: Puerta de seguridad (Trivy)', '        run: ./scripts/escanear.sh aurora/ci:prueba', '...', '      - uses: docker/build-push-action@v7', '        with:', '          cache-from: type=gha', '          cache-to: type=gha,mode=max')],
      active: '.github/workflows/publicar.yml',
      output: { cmd: 'actionlint', lines: ['actionlint: código 0'] },
    },
  ],
};

export const DK14_RELEASE: LiveCodeConfig = {
  title: 'Docker: versiones con etiquetas de Git',
  steps: [
    {
      caption: 'Una etiqueta v1.0.0 dispara el flujo; type=semver produce 1.0.0 y 1.0.',
      files: [f('.github/workflows/version.yml', 'on:', '  push:', '    tags: ["v*"]', 'concurrency:', '  group: version-${{ github.ref }}', '  cancel-in-progress: true', '...', '      - uses: docker/setup-qemu-action@v4', '      - id: meta', '        uses: docker/metadata-action@v6', '        with:', '          tags: |', '            type=semver,pattern={{version}}', '            type=semver,pattern={{major}}.{{minor}}', '      - uses: docker/build-push-action@v7', '        with:', '          platforms: linux/amd64,linux/arm64')],
      active: '.github/workflows/version.yml',
      output: { cmd: 'actionlint', lines: ['actionlint: código 0'] },
    },
    {
      caption: 'En local: de git tag v1.0.0 salen las etiquetas 1.0.0 y 1.0.',
      files: [f('terminal.sh', 'git tag v1.0.0', 'version=$(git describe --tags); version=${version#v}', 'echo "versión: $version y ${version%.*}"', 'curl -s localhost:5000/v2/aurora-ci/tags/list')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['versión: 1.0.0 y 1.0', '{"name":"aurora-ci","tags":["1.0","1.0.0","main","sha-04ace63"]}'] },
    },
    {
      caption: 'Error típico: github.ref_nme. En GitHub sería texto vacío; actionlint lo detecta.',
      files: [f('.github/workflows/version.yml', '      - name: Resumen', '        run: echo "Publicada la versión ${{ github.ref_nme }}" >> "$GITHUB_STEP_SUMMARY"')],
      active: '.github/workflows/version.yml',
      output: { cmd: 'actionlint', lines: ['.github/workflows/version.yml:57:46: property "ref_nme" is not defined'] },
    },
  ],
};
