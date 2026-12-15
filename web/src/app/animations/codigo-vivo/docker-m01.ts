import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 1 de Docker: ciclo de vida. Probado el 15 dic 2026 con Docker Engine 29.10.1 y
// nginx:1.30-alpine (nginx 1.30.9) / alpine:3.25: cada salida es la real.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });
const PS = "docker ps -a --filter name=aurora-web --format '{{.Names}} · {{.Status}}'";

export const DK01_ESTADOS: LiveCodeConfig = {
  title: 'Docker: Created, Up, Exited y borrado',
  steps: [
    {
      caption: 'Error típico: intentar borrar un contenedor encendido. Docker se niega para no matar algo vivo por accidente.',
      files: [f('terminal.sh', '# aurora-web está Up', 'docker rm aurora-web')],
      active: 'terminal.sh',
      output: { cmd: 'docker rm aurora-web', lines: ['Error response from daemon: cannot remove container "aurora-web": container is running: stop the container before removing or force remove'] },
    },
    {
      caption: 'create lo prepara (Created) sin arrancarlo; start lo enciende (Up).',
      files: [f('terminal.sh', 'docker create --name aurora-web -p 8080:80 nginx:1.30-alpine', PS, 'docker start aurora-web', PS)],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1f120cfdca2928d19ed1ddd241fdcc8608e5921f36a3ff22d2ddd06fbf167357', 'aurora-web · Created', 'aurora-web', 'aurora-web · Up Less than a second'] },
    },
    {
      caption: 'stop manda SIGTERM: queda Exited (0) pero sigue existiendo. Ahora sí se puede borrar.',
      files: [f('terminal.sh', 'docker stop aurora-web', PS, 'docker rm aurora-web')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['aurora-web', 'aurora-web · Exited (0) Less than a second ago', 'aurora-web'] },
    },
  ],
};

export const DK01_MIRAR_ADENTRO: LiveCodeConfig = {
  title: 'Docker: logs, exec, top e inspect en un contenedor vivo',
  steps: [
    {
      caption: 'Error típico: hacer exec en un contenedor detenido. exec necesita un proceso principal vivo donde meterse.',
      files: [f('terminal.sh', 'docker stop aurora-web', 'docker exec aurora-web ls')],
      active: 'terminal.sh',
      output: { cmd: 'docker exec aurora-web ls', lines: ['Error response from daemon: container 7003036db598… is not running'] },
    },
    {
      caption: 'logs muestra lo que Nginx imprimió: la petición que funcionó (200) y la que no (404).',
      files: [f('terminal.sh', 'docker start aurora-web', 'curl -s -o /dev/null http://localhost:8080/', 'curl -s -o /dev/null http://localhost:8080/no-existe', 'docker logs --tail 2 aurora-web')],
      active: 'terminal.sh',
      output: {
        cmd: 'docker logs --tail 2 aurora-web',
        lines: ['172.17.0.1 - - [15/Dec/2026:01:57:30 +0000] "GET / HTTP/1.1" 200 896 …', '172.17.0.1 - - [15/Dec/2026:01:57:30 +0000] "GET /no-existe HTTP/1.1" 404 153 …'],
      },
    },
    {
      caption: 'exec corre comandos dentro del contenedor vivo: cambiamos la página en caliente.',
      files: [f('terminal.sh', 'docker exec aurora-web nginx -v', "docker exec aurora-web sh -c 'echo \"<h1>Tienda Aurora</h1>\" > /usr/share/nginx/html/index.html'", 'curl -s http://localhost:8080/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['nginx version: nginx/1.30.9', '<h1>Tienda Aurora</h1>'] },
    },
    {
      caption: 'inspect saca datos exactos de la configuración: el comando que arrancó y el puerto publicado.',
      files: [f('terminal.sh', "docker inspect aurora-web --format 'Comando: {{json .Config.Cmd}} · Puertos: {{json .HostConfig.PortBindings}}'")],
      active: 'terminal.sh',
      output: { cmd: 'docker inspect …', lines: ['Comando: ["nginx","-g","daemon off;"] · Puertos: {"80/tcp":[{"HostIp":"","HostPort":"8080"}]}'] },
    },
  ],
};

export const DK01_CP_DIFF: LiveCodeConfig = {
  title: 'Docker: docker cp y docker diff',
  steps: [
    {
      caption: 'Error típico: creer que lo copiado a mano sobrevive. Un contenedor nuevo arranca limpio desde la imagen: 404.',
      files: [f('terminal.sh', 'docker rm -f aurora-web', 'docker run -d --name aurora-web -p 8080:80 nginx:1.30-alpine', "curl -s -o /dev/null -w '%{http_code}\\n' http://localhost:8080/ofertas.html")],
      active: 'terminal.sh',
      output: { cmd: 'curl … /ofertas.html', lines: ['404'] },
    },
    {
      caption: 'docker cp mete el archivo en la capa escribible y Nginx lo sirve al instante.',
      files: [f('ofertas.html', '<h1>Ofertas de la semana</h1>', '<p>Café de Huila 500 g: $18.900</p>'), f('terminal.sh', 'docker cp ofertas.html aurora-web:/usr/share/nginx/html/', 'curl -s http://localhost:8080/ofertas.html')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['<h1>Ofertas de la semana</h1>', '<p>Café de Huila 500 g: $18.900</p>'] },
    },
    {
      caption: 'docker diff lista lo que cambió frente a la imagen: A = agregado, C = cambiado.',
      files: [f('terminal.sh', 'docker diff aurora-web | grep html')],
      active: 'terminal.sh',
      output: { cmd: 'docker diff aurora-web | grep html', lines: ['C /usr/share/nginx/html', 'C /usr/share/nginx/html/index.html', 'A /usr/share/nginx/html/ofertas.html'] },
    },
  ],
};

export const DK01_REINICIO: LiveCodeConfig = {
  title: 'Docker: --restart on-failure y unless-stopped',
  steps: [
    {
      caption: 'Error típico: sin política de reinicio, si el proceso principal muere el sitio queda caído.',
      files: [f('terminal.sh', 'docker run -d --name aurora-web -p 8080:80 nginx:1.30-alpine', '# Simula una caída', 'docker exec aurora-web kill 1', "docker ps -a --filter name=aurora-web --format '{{.Status}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['…', 'Exited (0) Less than a second ago'] },
    },
    {
      caption: 'on-failure:3 reintenta tres veces un programa que falla y luego se rinde.',
      files: [f('terminal.sh', "docker run -d --name inestable --restart on-failure:3 alpine:3.25 sh -c 'echo \"arranco $(date +%T)\"; exit 1'", 'sleep 4', "docker inspect inestable --format 'Reinicios: {{.RestartCount}} · Estado: {{.State.Status}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['c3c08ea655f0…', 'Reinicios: 3 · Estado: exited'] },
    },
    {
      caption: 'unless-stopped revive el servidor tras la caída, pero respeta tu docker stop.',
      files: [f('terminal.sh', 'docker run -d --name aurora-web --restart unless-stopped -p 8080:80 nginx:1.30-alpine', 'docker exec aurora-web kill 1; sleep 2', "docker inspect aurora-web --format 'Reinicios: {{.RestartCount}} · Estado: {{.State.Status}}'", 'docker stop aurora-web; sleep 2', "docker inspect aurora-web --format 'Estado: {{.State.Status}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ca3a77f1c8cd…', 'Reinicios: 1 · Estado: running', 'aurora-web', 'Estado: exited'] },
    },
  ],
};
