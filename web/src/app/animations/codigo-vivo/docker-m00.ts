import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 0 de Docker: qué es un contenedor y el primer docker run. Probado el 15 dic 2026 con
// Docker Engine 29.10.1 (containerd 2.4.2, runc 1.5.3) y Compose v5.8.1: cada salida es la real.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK00_IMAGEN_CONTENEDOR: LiveCodeConfig = {
  title: 'Docker: el cliente, el motor y una imagen que da dos contenedores',
  steps: [
    {
      caption: 'Error típico: el cliente docker está instalado, pero el motor (dockerd) no está encendido. El cliente no tiene a quién pedirle nada.',
      files: [f('terminal.sh', '# Docker Desktop cerrado (o el servicio docker apagado en Linux)', 'docker version')],
      active: 'terminal.sh',
      output: {
        cmd: 'docker version',
        lines: [
          'Client: Docker Engine - Community',
          ' Version:           29.10.1',
          ' ...',
          'failed to connect to the docker API at unix:///var/run/docker.sock;',
          'check if the path is correct and if the daemon is running',
        ],
      },
    },
    {
      caption: 'Con el motor encendido responden los dos: Client (tu comando) y Server (el motor).',
      files: [f('terminal.sh', '# Motor encendido: responden el cliente y el servidor', "docker version --format 'Cliente: {{.Client.Version}} · Motor: {{.Server.Version}}'")],
      active: 'terminal.sh',
      output: { cmd: 'docker version --format …', lines: ['Cliente: 29.10.1 · Motor: 29.10.1'] },
    },
    {
      caption: 'De una misma imagen salen dos contenedores distintos: cada uno tiene su propio nombre de máquina.',
      files: [f('terminal.sh', '# Una imagen (alpine:3.25), dos contenedores aislados', 'docker run --rm alpine:3.25 hostname', 'docker run --rm alpine:3.25 hostname')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['7778f70ef1a9', '272c908603c7'] },
    },
  ],
};

export const DK00_HELLO_WORLD: LiveCodeConfig = {
  title: 'Docker: docker run hello-world, primero descarga y luego usa la caché',
  steps: [
    {
      caption: 'Error típico: escribir mal el nombre. El motor no la encuentra en tu máquina, la busca en Docker Hub y tampoco existe.',
      files: [f('terminal.sh', '# Falta una «l» en hello', 'docker run helo-world')],
      active: 'terminal.sh',
      output: {
        cmd: 'docker run helo-world',
        lines: ["Unable to find image 'helo-world:latest' locally", 'docker: Error response from daemon: … helo-world:latest: not found'],
      },
    },
    {
      caption: 'La primera vez: no está en tu máquina, la descarga (pull), crea el contenedor y lo arranca.',
      files: [f('terminal.sh', '# La imagen de prueba oficial', 'docker run hello-world')],
      active: 'terminal.sh',
      output: {
        cmd: 'docker run hello-world',
        lines: [
          "Unable to find image 'hello-world:latest' locally",
          'latest: Pulling from library/hello-world',
          '4f55086f7dd0: Pull complete',
          'Status: Downloaded newer image for hello-world:latest',
          '',
          'Hello from Docker!',
          'This message shows that your installation appears to be working correctly.',
        ],
      },
    },
    {
      caption: 'La segunda vez la imagen sale de la caché: no hay líneas de descarga.',
      files: [f('terminal.sh', '# Ya está guardada en tu máquina', 'docker run hello-world | head -n 2')],
      active: 'terminal.sh',
      output: { cmd: 'docker run hello-world | head -n 2', lines: ['', 'Hello from Docker!'] },
    },
  ],
};

export const DK00_INTERACTIVO: LiveCodeConfig = {
  title: 'Docker: entrar a un contenedor con -it y salir con exit',
  steps: [
    {
      caption: 'Error típico: pedir la consola sin -it. sh no tiene de dónde leer comandos, termina al instante y el contenedor se apaga.',
      files: [f('terminal.sh', '# Sin -i ni -t: vuelves a tu terminal enseguida', 'docker run --rm alpine:3.25 sh')],
      active: 'terminal.sh',
      output: { cmd: 'docker run --rm alpine:3.25 sh', lines: ['(no imprime nada y termina en 0,2 s)'] },
    },
    {
      caption: 'Con -it el prompt cambia a «/ #»: estás dentro. ps solo ve dos procesos y sh es el PID 1.',
      files: [f('terminal.sh', '# -i recibe lo que escribes, -t te da la terminal', 'docker run -it --rm alpine:3.25 sh', 'cat /etc/alpine-release', 'ps', 'exit')],
      active: 'terminal.sh',
      output: {
        cmd: 'docker run -it --rm alpine:3.25 sh',
        lines: ['/ # cat /etc/alpine-release', '3.25.0', '/ # ps', 'PID   USER     TIME  COMMAND', '    1 root      0:00 sh', '    8 root      0:00 ps', '/ # exit'],
      },
    },
    {
      caption: 'Cada contenedor arranca limpio desde la imagen: la nota del primero no existe en el segundo.',
      files: [f('terminal.sh', '# Escribe en un contenedor y busca en otro', "docker run --rm alpine:3.25 sh -c 'echo secreto > /nota.txt; cat /nota.txt'", 'docker run --rm alpine:3.25 cat /nota.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['secreto', "cat: can't open '/nota.txt': No such file or directory"] },
    },
  ],
};

export const DK00_SERVIDOR: LiveCodeConfig = {
  title: 'Docker: Nginx en segundo plano con -d y el puerto publicado con -p',
  steps: [
    {
      caption: 'Error típico: invertir el puerto. -p 80:8080 abre el 80 de tu máquina hacia un 8080 del contenedor donde nadie escucha.',
      files: [f('terminal.sh', '# Izquierda = tu máquina, derecha = contenedor (aquí al revés)', 'docker run -d --name web -p 80:8080 nginx:1.30-alpine', 'curl http://localhost:8080')],
      active: 'terminal.sh',
      output: { cmd: 'curl http://localhost:8080', lines: ["curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server"] },
    },
    {
      caption: 'Con -p 8080:80 el túnel va bien: el 8080 de tu máquina entra al 80 donde escucha Nginx.',
      files: [f('terminal.sh', '# -d: segundo plano · --name: nombre fijo · -p 8080:80: túnel', 'docker run -d --name web -p 8080:80 nginx:1.30-alpine', "docker ps --filter name=web --format 'table {{.Names}}\\t{{.Status}}\\t{{.Ports}}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['bd9d251e98df8207567efa7244999df85612f8eeda78fbb4ee0fb3662f7eb677', 'NAMES     STATUS        PORTS', 'web       Up 1 second   0.0.0.0:8080->80/tcp'] },
    },
    {
      caption: 'La página responde 200 OK desde el Nginx de adentro; logs muestra la petición, stop lo apaga y rm lo borra.',
      files: [f('terminal.sh', '# Probar, leer el registro, apagar y borrar', 'curl -si http://localhost:8080 | head -n 2', 'docker logs --tail 1 web', 'docker stop web && docker rm web')],
      active: 'terminal.sh',
      output: {
        cmd: 'bash terminal.sh',
        lines: ['HTTP/1.1 200 OK', 'Server: nginx/1.30.9', '172.17.0.1 - - [15/Dec/2026:01:51:46 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"', 'web', 'web'],
      },
    },
  ],
};
