import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 11 de Docker: cadena de suministro. Probado el 15 dic 2026 con Docker Engine 29.10.1,
// Hadolint 2.16.1, Trivy 0.77.0, Syft 1.57.2 y Cosign 2.6.6: salidas reales (los CVE cambian a diario).

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK11_HADOLINT: LiveCodeConfig = {
  title: 'Docker: revisar el Dockerfile con Hadolint',
  steps: [
    {
      caption: 'Error típico: un Dockerfile descuidado. Hadolint marca cuatro malas prácticas y termina con código 1.',
      files: [f('Dockerfile.descuidado', 'FROM node:latest', 'RUN apk add curl', 'WORKDIR /app', 'COPY server.mjs .', 'CMD node server.mjs')],
      active: 'Dockerfile.descuidado',
      output: {
        cmd: 'hadolint --no-color - < Dockerfile.descuidado; echo "código de salida: $?"',
        lines: ['-:2 DL3007 warning: Using latest is prone to errors if the image will ever update. …', '-:3 DL3018 warning: Pin versions in apk add. …', '-:3 DL3019 info: Use the `--no-cache` switch …', '-:6 DL3025 warning: Use arguments JSON notation for CMD and ENTRYPOINT arguments', 'código de salida: 1'],
      },
    },
    {
      caption: 'Versión fija, USER numérico y CMD en forma exec: sin avisos y código 0.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY --chown=node:node server.mjs .', 'USER 1000', 'EXPOSE 3000', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile',
      output: { cmd: 'hadolint --no-color - < Dockerfile; echo "código de salida: $?"', lines: ['código de salida: 0'] },
    },
    {
      caption: 'Una excepción documentada en la propia línea, con su razón.',
      files: [f('Dockerfile.excepcion', 'FROM node:26-alpine', '# curl solo se usa en el healthcheck', '# hadolint ignore=DL3018', 'RUN apk add --no-cache curl', 'USER 1000')],
      active: 'Dockerfile.excepcion',
      output: { cmd: 'hadolint --no-color - < Dockerfile.excepcion; echo "código de salida: $?"', lines: ['código de salida: 0'] },
    },
  ],
};

export const DK11_TRIVY: LiveCodeConfig = {
  title: 'Docker: vulnerabilidades con Trivy y su corrección',
  steps: [
    {
      caption: 'Error típico: publicar sin escanear. La imagen trae CVE HIGH que ya tienen corrección.',
      files: [f('Dockerfile', 'FROM nginx:1.30-alpine', 'COPY index.html /usr/share/nginx/html/index.html')],
      active: 'Dockerfile',
      output: { cmd: 'trivy image --input web-1.0.tar --severity HIGH,CRITICAL', lines: ['Total: 3 (HIGH: 3, CRITICAL: 0)', '│ busybox │ CVE-2026-140044 │ HIGH │ fixed │ 1.37.0-r31 │ 1.37.0-r32 │ …'] },
    },
    {
      caption: 'apk upgrade instala las versiones corregidas: cero vulnerabilidades graves.',
      files: [f('Dockerfile', 'FROM nginx:1.30-alpine', '# Versiones corregidas de los paquetes del sistema', 'RUN apk upgrade --no-cache', 'COPY index.html /usr/share/nginx/html/index.html')],
      active: 'Dockerfile',
      output: { cmd: 'trivy image --input web-1.1.tar --severity HIGH,CRITICAL', lines: ['│ /trabajo/web-1.1.tar (alpine 3.24.4) │ alpine │        0        │    -    │'] },
    },
    {
      caption: '--exit-code 1 convierte el escaneo en una puerta: la 1.0 se frena, la 1.1 pasa.',
      files: [f('terminal.sh', 'trivy image --input web-1.0.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1; echo "1.0 → código $?"', 'trivy image --input web-1.1.tar --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1; echo "1.1 → código $?"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1.0 → código 1', '1.1 → código 0'] },
    },
  ],
};

export const DK11_SBOM: LiveCodeConfig = {
  title: 'Docker: el SBOM con Syft',
  steps: [
    {
      caption: 'Error típico: darle a Syft un archivo que no es una imagen exportada.',
      files: [f('terminal.sh', 'syft docker-archive:index.html')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["ERROR could not determine source: an error occurred attempting to resolve 'index.html': docker-archive: unable to provide image from tarball: unexpected EOF"] },
    },
    {
      caption: 'Con el .tar de docker save, Syft lista cada paquete y genera el SBOM en SPDX 2.3.',
      files: [f('terminal.sh', 'syft docker-archive:web-1.1.tar -q | head -n 4', 'syft docker-archive:web-1.1.tar -o spdx-json=sbom.spdx.json -q', "grep -o '\"spdxVersion\": *\"[^\"]*\"' sbom.spdx.json")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['NAME                       VERSION           TYPE', 'alpine-baselayout          3.7.2-r1          apk', 'alpine-keys                2.6-r0            apk', '"spdxVersion":"SPDX-2.3"'] },
    },
    {
      caption: 'Trivy escanea el SBOM CycloneDX sin la imagen: encuentra la vulnerabilidad de busybox.',
      files: [f('terminal.sh', 'syft docker-archive:web-1.0.tar -o cyclonedx-json=sbom-1.0.cdx.json -q', 'trivy sbom sbom-1.0.cdx.json --severity HIGH,CRITICAL')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['│ /trabajo/sbom-1.0.cdx.json (alpine 3.24.4) │ alpine │        1        │', 'Total: 1 (HIGH: 1, CRITICAL: 0)'] },
    },
  ],
};

export const DK11_COSIGN: LiveCodeConfig = {
  title: 'Docker: firmar y verificar imágenes con Cosign',
  steps: [
    {
      caption: 'Error típico: verificar con una llave pública que no es la del par que firmó.',
      files: [f('terminal.sh', 'cosign verify --key otra/cosign.pub --insecure-ignore-tlog --allow-http-registry "$imagen"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Error: no matching signatures: invalid signature when validating ASN.1 encoded signature'] },
    },
    {
      caption: 'Firmamos el digest exacto con la llave privada y verificamos con la pública.',
      files: [f('terminal.sh', 'cosign generate-key-pair', 'cosign sign --yes --key cosign.key --tlog-upload=false --allow-http-registry "$imagen"', 'cosign verify --key cosign.pub --insecure-ignore-tlog --allow-http-registry "$imagen"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Private key written to cosign.key', 'Public key written to cosign.pub', 'Pushing signature to: localhost:5000/aurora/web', '  - The signatures were verified against the specified public key'] },
    },
    {
      caption: 'Si alguien reemplaza la imagen de la etiqueta, el contenido nuevo no tiene firma y se rechaza.',
      files: [f('terminal.sh', 'docker build -q -f Dockerfile.ataque -t localhost:5000/aurora/web:1.1 .', 'docker push -q localhost:5000/aurora/web:1.1', 'cosign verify --key cosign.pub --insecure-ignore-tlog --allow-http-registry localhost:5000/aurora/web:1.1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['localhost:5000/aurora/web:1.1', 'Error: no signatures found'] },
    },
  ],
};
