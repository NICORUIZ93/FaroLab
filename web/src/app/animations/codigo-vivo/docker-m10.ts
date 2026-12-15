import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 10 de Docker: seguridad I. Probado el 15 dic 2026 con Docker Engine 29.10.1, node:26-alpine,
// nginx:1.30-alpine, nginxinc/nginx-unprivileged:1.30-alpine, alpine:3.25 y docker:29-cli: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK10_SIN_ROOT: LiveCodeConfig = {
  title: 'Docker: USER para no correr como root',
  steps: [
    {
      caption: 'Error típico: sin USER el proceso es root y puede cambiar cualquier archivo del contenedor.',
      files: [f('Dockerfile.root', '# ✘ Sin USER: el proceso corre como root', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY server.mjs .', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile.root',
      output: { cmd: 'docker run --rm aurora/api-root:1.0 sh -c "whoami; echo 127.0.0.1 banco.com >> /etc/hosts && echo modificado"', lines: ['root', 'modificado'] },
    },
    {
      caption: 'Con USER node el proceso es uid 1000 y el sistema le impide tocar /etc.',
      files: [f('Dockerfile', 'FROM node:26-alpine', 'WORKDIR /app', 'COPY --chown=node:node server.mjs .', 'USER node', 'EXPOSE 3000', 'CMD ["node", "server.mjs"]')],
      active: 'Dockerfile',
      output: { cmd: 'docker run --rm aurora/api-segura:1.0 sh -c "whoami; echo 127.0.0.1 banco.com >> /etc/hosts"', lines: ['node', "sh: line 0: can't create /etc/hosts: Permission denied"] },
    },
    {
      caption: 'La API responde igual, corriendo como node.',
      files: [f('terminal.sh', 'docker run -d --name api-segura -p 3000:3000 aurora/api-segura:1.0', 'curl -s http://localhost:3000/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['d694e16bf3a2…', '{"tienda":"Tienda Aurora","usuario":"node","uid":1000}'] },
    },
  ],
};

export const DK10_CAPABILITIES: LiveCodeConfig = {
  title: 'Docker: --cap-drop ALL y devolver solo lo justo',
  steps: [
    {
      caption: 'Error típico: quitar todas las capabilities a una imagen que las necesita. Nginx no puede hacer chown.',
      files: [f('terminal.sh', 'docker run --rm --cap-drop ALL nginx:1.30-alpine')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['[emerg] 1#1: chown("/var/cache/nginx/client_temp", 101) failed (1: Operation not permitted)'] },
    },
    {
      caption: 'Devolviendo solo CHOWN, SETUID y SETGID, Nginx arranca y responde.',
      files: [f('terminal.sh', 'docker run -d --name web-justo --cap-drop ALL \\', '  --cap-add CHOWN --cap-add SETUID --cap-add SETGID -p 8081:80 nginx:1.30-alpine', "curl -s -o /dev/null -w 'HTTP %{http_code}\\n' http://localhost:8081/")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['e114768e2d28…', 'HTTP 200'] },
    },
    {
      caption: 'Mejor aún: nginx-unprivileged no necesita ninguna. CapEff en cero.',
      files: [f('terminal.sh', 'docker run -d --name web-sin-privilegios --cap-drop ALL -p 8082:8080 nginxinc/nginx-unprivileged:1.30-alpine', "docker exec web-sin-privilegios sh -c 'whoami; grep CapEff /proc/1/status'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['7f09cd454ec3…', 'nginx', 'CapEff:\t0000000000000000'] },
    },
  ],
};

export const DK10_SOLO_LECTURA: LiveCodeConfig = {
  title: 'Docker: --read-only con tmpfs donde hace falta',
  steps: [
    {
      caption: 'Error típico: --read-only sin dar dónde escribir. Nginx no puede crear su caché.',
      files: [f('terminal.sh', 'docker run --rm --read-only nginx:1.30-alpine')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['[emerg] 1#1: mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)'] },
    },
    {
      caption: 'Con tmpfs en /var/cache/nginx y /run, arranca; la página no se puede alterar.',
      files: [f('terminal.sh', 'docker run -d --name web-ro --read-only --tmpfs /var/cache/nginx --tmpfs /run -p 8083:80 nginx:1.30-alpine', "docker exec web-ro sh -c 'echo hackeado > /usr/share/nginx/html/index.html'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Solo lectura: HTTP 200', "sh: can't create /usr/share/nginx/html/index.html: Read-only file system"] },
    },
    {
      caption: 'En Compose, los candados quedan escritos junto al servicio.',
      files: [f('compose.yaml', 'services:', '  api:', '    image: aurora/api-segura:1.0', '    read_only: true', '    tmpfs:', '      - /tmp', '    cap_drop: [ALL]', '    security_opt:', '      - no-new-privileges:true')],
      active: 'compose.yaml',
      output: { cmd: 'docker inspect seguridad-api-1 …', lines: ['Solo lectura: true · Capabilities quitadas: [ALL] · Opciones: [no-new-privileges:true]'] },
    },
  ],
};

export const DK10_PRIVILEGIOS: LiveCodeConfig = {
  title: 'Docker: no-new-privileges, docker.sock y --privileged',
  steps: [
    {
      caption: 'Error típico: un binario setuid olvidado en la imagen convierte al usuario 1000 en root.',
      files: [f('Dockerfile.setuid', 'FROM node:26-alpine', '# ✘ Copia de node con el bit setuid de root', 'RUN cp /usr/local/bin/node /usr/local/bin/node-root && chmod u+s /usr/local/bin/node-root', 'USER node')],
      active: 'Dockerfile.setuid',
      output: { cmd: 'docker run --rm aurora/setuid:prueba …', lines: ['usuario: 1000', 'node-root corre con uid efectivo 0'] },
    },
    {
      caption: 'Con no-new-privileges el setuid no tiene efecto: sigue siendo 1000.',
      files: [f('terminal.sh', 'docker run --rm --security-opt no-new-privileges aurora/setuid:prueba \\', '  sh -c \'node-root -e "console.log(process.geteuid())"\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['usuario: 1000', 'node-root corre con uid efectivo 1000'] },
    },
    {
      caption: 'Con el socket de Docker montado, un contenedor lee la contraseña de otro: equivale a root de la máquina.',
      files: [f('terminal.sh', '# ✘ Nunca montes el socket en una aplicación', 'docker run --rm -v /var/run/docker.sock:/var/run/docker.sock docker:29-cli \\', "  docker inspect base-privada --format '{{range .Config.Env}}{{println .}}{{end}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['POSTGRES_PASSWORD=clave-super-secreta'] },
    },
  ],
};
