import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 5 de Docker: redes. Probado el 15 dic 2026 con Docker Engine 29.10.1, alpine:3.25,
// nginx:1.30-alpine y postgres:18-alpine: cada salida es la real.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK05_BRIDGE: LiveCodeConfig = {
  title: 'Docker: la red bridge por defecto no resuelve nombres',
  steps: [
    {
      caption: 'Error típico: llamar a otro contenedor por su nombre en la red por defecto. Nadie traduce ese nombre.',
      files: [f('terminal.sh', 'docker run -d --name web-uno nginx:1.30-alpine', '# ✘ Red bridge por defecto: sin DNS de contenedores', 'docker run --rm alpine:3.25 wget -qO- -T 3 http://web-uno')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['923c48faae1f…', "wget: bad address 'web-uno'"] },
    },
    {
      caption: 'Por IP sí llega, pero la IP cambia cuando el contenedor se recrea: no sirve para configurar.',
      files: [f('terminal.sh', "ip_web=$(docker inspect web-uno --format '{{.NetworkSettings.Networks.bridge.IPAddress}}')", 'echo $ip_web', 'docker run --rm alpine:3.25 wget -qO- "http://$ip_web" | grep \'<h1>\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['172.17.0.2', '<h1>Welcome to nginx!</h1>'] },
    },
    {
      caption: 'Con --network none el contenedor solo tiene su loopback: no habla con nadie.',
      files: [f('terminal.sh', 'docker run --rm --network none alpine:3.25 ip -4 addr', 'docker run --rm --network none alpine:3.25 wget -qO- -T 3 http://example.com')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 …', '    inet 127.0.0.1/8 scope host lo', "wget: bad address 'example.com'"] },
    },
  ],
};

export const DK05_DNS: LiveCodeConfig = {
  title: 'Docker: una red propia trae DNS interno',
  steps: [
    {
      caption: 'Error típico: el cliente no está en la red de la base. Desde la red por defecto, «aurora-db» no existe.',
      files: [f('terminal.sh', '# ✘ Falta --network aurora-net', 'docker run --rm -e PGPASSWORD=aurora-dev postgres:18-alpine \\', '  psql -h aurora-db -U postgres -d tienda -tAc "SELECT 1"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['psql: error: could not translate host name "aurora-db" to address: Name does not resolve'] },
    },
    {
      caption: 'En aurora-net, el DNS de Docker (127.0.0.11) traduce los nombres de los contenedores.',
      files: [f('terminal.sh', 'docker network create aurora-net', 'docker run -d --name aurora-web --network aurora-net nginx:1.30-alpine', "docker run --rm --network aurora-net alpine:3.25 sh -c 'grep nameserver /etc/resolv.conf; wget -qO- http://aurora-web | grep \"<h1>\"'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['f4c52ee0233e…', 'add13ee01644…', 'nameserver 127.0.0.11', '<h1>Welcome to nginx!</h1>'] },
    },
    {
      caption: 'psql llega a la base por su nombre, sin IP y sin puerto publicado.',
      files: [f('terminal.sh', 'docker run --rm --network aurora-net -e PGPASSWORD=aurora-dev postgres:18-alpine \\', "  psql -h aurora-db -U postgres -d tienda -tAc \"SELECT 'Conectado a ' || current_database()\"", 'docker port aurora-db')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Conectado a tienda'] },
    },
  ],
};

export const DK05_AISLAMIENTO: LiveCodeConfig = {
  title: 'Docker: redes frontend, backend e internas',
  steps: [
    {
      caption: 'Error típico: conectar el proxy a la red de la base. Un proxy comprometido tendría camino directo a los datos.',
      files: [f('terminal.sh', '# ✘ El proxy no debería estar en aurora-back', 'docker network connect aurora-back aurora-proxy', "docker exec aurora-proxy sh -c 'nc -z -w 2 aurora-db 5432 && echo \"proxy → base: conecta\"'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['proxy → base: conecta'] },
    },
    {
      caption: 'La API en las dos redes, el proxy solo adelante, la base solo atrás: el proxy no llega a la base.',
      files: [f('terminal.sh', 'docker network create aurora-front', 'docker network create --internal aurora-back', 'docker run -d --name aurora-db --network aurora-back … postgres:18-alpine', 'docker run -d --name aurora-api --network aurora-front alpine:3.25 sleep 3600', 'docker network connect aurora-back aurora-api', 'docker run -d --name aurora-proxy --network aurora-front -p 127.0.0.1:8080:80 nginx:1.30-alpine')],
      active: 'terminal.sh',
      output: { cmd: 'nc desde cada contenedor', lines: ['API → base: conecta', 'API → proxy: conecta', "nc: bad address 'aurora-db'", 'proxy → base: NO llega'] },
    },
    {
      caption: '--internal deja a la base sin internet, y -p 127.0.0.1 publica el proxy solo para tu computador.',
      files: [f('terminal.sh', "docker exec aurora-db sh -c 'wget -qO- -T 3 http://example.com > /dev/null || echo \"base → internet: bloqueado\"'", 'docker port aurora-proxy')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["wget: bad address 'example.com'", 'base → internet: bloqueado', '80/tcp -> 127.0.0.1:8080'] },
    },
  ],
};

export const DK05_DIAGNOSTICO: LiveCodeConfig = {
  title: 'Docker: diagnosticar nombre, puerto y red',
  steps: [
    {
      caption: 'Error típico: nombre mal escrito o red equivocada. nc ni siquiera resuelve el nombre.',
      files: [f('terminal.sh', "docker run --rm --network aurora-net alpine:3.25 sh -c 'nc -z -w 2 aurora-bd 5432 || echo \"1) nombre mal escrito\"'", "docker run --rm alpine:3.25 sh -c 'nc -z -w 2 aurora-db 5432 || echo \"3) otra red\"'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["nc: bad address 'aurora-bd'", '1) nombre mal escrito', "nc: bad address 'aurora-db'", '3) otra red'] },
    },
    {
      caption: 'Nombre bien pero puerto equivocado: resuelve, pero nadie escucha en el 5433.',
      files: [f('terminal.sh', "docker run --rm --network aurora-net alpine:3.25 sh -c 'nc -z -w 2 aurora-db 5433 || echo \"2) puerto equivocado\"'", "docker run --rm --network aurora-net alpine:3.25 sh -c 'nc -z -w 2 aurora-db 5432 && echo \"bien\"'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2) puerto equivocado', 'bien'] },
    },
    {
      caption: 'Con --network container:aurora-db, un Alpine ve la pila de red de la base: PostgreSQL escucha en 0.0.0.0:5432.',
      files: [f('terminal.sh', "docker run --rm --network container:aurora-db alpine:3.25 sh -c 'hostname; netstat -tln 2>/dev/null | grep 5432'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['676de7630656', 'tcp        0      0 0.0.0.0:5432            0.0.0.0:*               LISTEN'] },
    },
  ],
};
