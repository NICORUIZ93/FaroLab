import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 8 de Docker: registros. Probado el 15 dic 2026 con Docker Engine 29.10.1, registry:3
// (distribution 3.1.4), nginx:1.30-alpine y httpd:2.4-alpine (htpasswd): salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK08_NOMBRES: LiveCodeConfig = {
  title: 'Docker: nombre completo, etiquetas y docker tag',
  steps: [
    {
      caption: 'Error típico: mayúsculas en el nombre del repositorio. Los repositorios van en minúsculas.',
      files: [f('terminal.sh', '# ✘ Repositorio con mayúsculas', 'docker tag aurora/web:1.0.0 Aurora/Web:1.0.0')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['error parsing reference: "Aurora/Web:1.0.0" is not a valid repository/tag: invalid reference format: repository name (Web) must be lowercase'] },
    },
    {
      caption: 'Sin registro ni espacio, Docker completa el nombre: nginx es docker.io/library/nginx.',
      files: [f('terminal.sh', 'docker pull -q nginx:1.30-alpine')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['docker.io/library/nginx:1.30-alpine'] },
    },
    {
      caption: 'docker tag da varios nombres a la misma imagen: cuatro etiquetas, un solo IMAGE ID.',
      files: [f('terminal.sh', 'docker tag aurora/web:1.0.0 aurora/web:1.0', 'docker tag aurora/web:1.0.0 aurora/web:1', 'docker tag aurora/web:1.0.0 aurora/web:latest', "docker images aurora/web --format 'table {{.Repository}}\\t{{.Tag}}\\t{{.ID}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['REPOSITORY   TAG       IMAGE ID', 'aurora/web   1         780b4c487a83', 'aurora/web   1.0       780b4c487a83', 'aurora/web   1.0.0     780b4c487a83', 'aurora/web   latest    780b4c487a83'] },
    },
  ],
};

export const DK08_REGISTRO: LiveCodeConfig = {
  title: 'Docker: push y pull con un registro propio',
  steps: [
    {
      caption: 'Error típico: push sin el registro en el nombre. Docker intenta subir a Docker Hub, a un espacio que no es tuyo.',
      files: [f('terminal.sh', '# ✘ Sin localhost:5000/ el destino es docker.io/aurora/web', 'docker push aurora/web:1.0.0')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['push access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed'] },
    },
    {
      caption: 'Con el nombre localhost:5000/…, push sube al registro local y la API lo confirma.',
      files: [f('terminal.sh', 'docker run -d --name aurora-registro -p 127.0.0.1:5000:5000 -v registro-datos:/var/lib/registry registry:3', 'docker tag aurora/web:1.0.0 localhost:5000/aurora/web:1.0.0', 'docker push -q localhost:5000/aurora/web:1.0.0', 'curl -s http://localhost:5000/v2/_catalog')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['637bbf1068e6…', 'localhost:5000/aurora/web:1.0.0', '{"repositories":["aurora/web"]}'] },
    },
    {
      caption: 'Sin copias locales, pull la trae del registro como lo haría otro servidor.',
      files: [f('terminal.sh', 'docker rmi aurora/web:1.0.0 … localhost:5000/aurora/web:1.0.0', 'docker pull -q localhost:5000/aurora/web:1.0.0', 'docker run --rm localhost:5000/aurora/web:1.0.0 grep Versión /usr/share/nginx/html/index.html')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['localhost:5000/aurora/web:1.0.0', '<p>Versión 1.0.0</p>'] },
    },
  ],
};

export const DK08_DIGEST: LiveCodeConfig = {
  title: 'Docker: el digest no se mueve aunque la etiqueta cambie',
  steps: [
    {
      caption: 'Error típico: confiar en una etiqueta. Alguien sube otra imagen como 1.0.0 y el contenido cambia sin aviso.',
      files: [f('terminal.sh', "sed -i 's/Versión 1.0.0/Versión 1.0.0 (cambiada a escondidas)/' index.html", 'docker build -q -t localhost:5000/aurora/web:1.0.0 .', 'docker push -q localhost:5000/aurora/web:1.0.0', 'docker run --rm localhost:5000/aurora/web:1.0.0 grep Versión /usr/share/nginx/html/index.html')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['sha256:3145a0f8f333…', 'localhost:5000/aurora/web:1.0.0', '<p>Versión 1.0.0 (cambiada a escondidas)</p>'] },
    },
    {
      caption: 'Pedida por su digest original, el registro entrega exactamente el contenido de antes.',
      files: [f('terminal.sh', 'docker pull -q "localhost:5000/aurora/web@$digest_v1"', 'docker run --rm "localhost:5000/aurora/web@$digest_v1" grep Versión /usr/share/nginx/html/index.html')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['localhost:5000/aurora/web@sha256:780b4c487a83…', '<p>Versión 1.0.0</p>'] },
    },
    {
      caption: 'Un digest que no existe no se parece a nada: el registro no lo encuentra.',
      files: [f('terminal.sh', '# Último carácter cambiado', 'docker pull localhost:5000/aurora/web@sha256:780b…b4d85c')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Error response from daemon: failed to resolve reference "localhost:5000/aurora/web@sha256:780b…b4d85c": … not found'] },
    },
  ],
};

export const DK08_LOGIN: LiveCodeConfig = {
  title: 'Docker: docker login con --password-stdin',
  steps: [
    {
      caption: 'Error típico: subir a un registro privado sin iniciar sesión.',
      files: [f('terminal.sh', 'docker push localhost:5001/aurora/web:1.0.0')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['push access denied, repository does not exist or may require authorization: authorization failed: no basic auth credentials'] },
    },
    {
      caption: 'Con una contraseña equivocada, login responde 401 y no guarda nada.',
      files: [f('terminal.sh', "printf 'otra' | docker login localhost:5001 -u aurora --password-stdin")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Error response from daemon: login attempt to http://localhost:5001/v2/ failed with status: 401 Unauthorized'] },
    },
    {
      caption: '--password-stdin evita dejar la clave en el historial; después del login, push funciona.',
      files: [f('terminal.sh', "printf 'clave-de-prueba' | docker login localhost:5001 -u aurora --password-stdin", 'docker push -q localhost:5001/aurora/web:1.0.0', 'docker logout localhost:5001')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Login Succeeded', 'localhost:5001/aurora/web:1.0.0', 'Removing login credentials for localhost:5001'] },
    },
  ],
};
