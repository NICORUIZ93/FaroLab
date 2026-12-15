import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 4 de Docker: volúmenes, bind mounts y tmpfs. Probado el 15 dic 2026 con Docker Engine
// 29.10.1, alpine:3.25, nginx:1.30-alpine y postgres:18-alpine (PostgreSQL 18.7): salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });
const RUN_DB = 'docker run -d --name aurora-db -e POSTGRES_PASSWORD=aurora-dev -e POSTGRES_DB=tienda \\';

export const DK04_VOLUMEN: LiveCodeConfig = {
  title: 'Docker: los datos sobreviven en un volumen',
  steps: [
    {
      caption: 'Error típico: guardar datos en la capa escribible. docker rm se los lleva con el contenedor.',
      files: [f('terminal.sh', '# ✘ Sin volumen', "docker run --name temporal alpine:3.25 sh -c 'echo \"pedido 1\" >> /datos.txt'", 'docker rm temporal', 'docker run --rm alpine:3.25 cat /datos.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['temporal', "cat: can't open '/datos.txt': No such file or directory"] },
    },
    {
      caption: 'Con -v aurora-datos:/datos, tres contenedores efímeros comparten los pedidos.',
      files: [f('terminal.sh', 'docker volume create aurora-datos', "docker run --rm -v aurora-datos:/datos alpine:3.25 sh -c 'echo \"pedido 1: café\" >> /datos/pedidos.txt'", "docker run --rm -v aurora-datos:/datos alpine:3.25 sh -c 'echo \"pedido 2: panela\" >> /datos/pedidos.txt'", 'docker run --rm -v aurora-datos:/datos alpine:3.25 cat /datos/pedidos.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['aurora-datos', 'pedido 1: café', 'pedido 2: panela'] },
    },
    {
      caption: 'El volumen lo administra el motor; solo se borra cuando tú lo pides.',
      files: [f('terminal.sh', "docker volume inspect aurora-datos --format '{{.Mountpoint}}'", 'docker volume rm aurora-datos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/var/lib/docker/volumes/aurora-datos/_data', 'aurora-datos'] },
    },
  ],
};

export const DK04_POSTGRES: LiveCodeConfig = {
  title: 'Docker: PostgreSQL 18 con su volumen',
  steps: [
    {
      caption: 'Error típico: copiar la ruta de los tutoriales viejos. Desde la 18 el volumen va en /var/lib/postgresql.',
      files: [f('terminal.sh', '# ✘ Ruta de PostgreSQL 17 y anteriores', 'docker run -d --name db-vieja -e POSTGRES_PASSWORD=x \\', '  -v db-vieja:/var/lib/postgresql/data postgres:18-alpine', 'docker logs db-vieja')],
      active: 'terminal.sh',
      output: { cmd: 'docker logs db-vieja', lines: ['Error: in 18+, these Docker images are configured to store database data in a', '       format which is compatible with "pg_ctlcluster" (specifically, using', '       major-version-specific directory names).'] },
    },
    {
      caption: 'Con el volumen en /var/lib/postgresql la base arranca y guarda los productos.',
      files: [f('terminal.sh', RUN_DB, '  -v aurora-pg:/var/lib/postgresql postgres:18-alpine', 'docker exec -i aurora-db psql -U postgres -d tienda < db/productos.sql', "docker exec aurora-db psql -U postgres -d tienda -tAc 'SELECT count(*) FROM productos'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['fa38d8aabdc3…', 'CREATE TABLE', 'INSERT 0 3', '3'] },
    },
    {
      caption: 'Borramos el contenedor y creamos otro con el mismo volumen: la base sigue ahí y no se reinicializa.',
      files: [f('terminal.sh', 'docker rm -f aurora-db', RUN_DB, '  -v aurora-pg:/var/lib/postgresql postgres:18-alpine', "docker exec aurora-db psql -U postgres -d tienda -tAc 'SELECT count(*) FROM productos'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['aurora-db', '338daf208cb4…', '3', 'PostgreSQL Database directory appears to contain a database; Skipping initialization'] },
    },
  ],
};

export const DK04_BIND: LiveCodeConfig = {
  title: 'Docker: bind mounts para editar en vivo',
  steps: [
    {
      caption: 'Error típico: olvidar la ruta absoluta. «sitio» sin $PWD/ es un volumen nuevo, y Nginx sirve su página de bienvenida.',
      files: [f('terminal.sh', '# ✘ Sin $PWD/: Docker entiende un volumen llamado sitio', 'docker run -d --name aurora-web -p 8080:80 -v sitio:/usr/share/nginx/html:ro nginx:1.30-alpine', 'curl -s http://localhost:8080/ | grep h1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['…', '<h1>Welcome to nginx!</h1>'] },
    },
    {
      caption: 'Con la ruta absoluta, tu carpeta es la del contenedor: un cambio en el archivo se ve en la siguiente petición.',
      files: [f('terminal.sh', 'docker run -d --name aurora-web -p 8080:80 -v "$PWD/sitio":/usr/share/nginx/html:ro nginx:1.30-alpine', "sed -i 's/\\$18.900/$17.500/' sitio/index.html", 'curl -s http://localhost:8080/ | grep Ofertas')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2f465098bd10…', '<p>Ofertas de la semana: café de Huila a $17.500</p>'] },
    },
    {
      caption: ':ro protege tus archivos: el contenedor no puede escribir en tu carpeta.',
      files: [f('terminal.sh', "docker exec aurora-web sh -c 'echo hackeado > /usr/share/nginx/html/index.html'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["sh: can't create /usr/share/nginx/html/index.html: Read-only file system"] },
    },
  ],
};

export const DK04_RESPALDO: LiveCodeConfig = {
  title: 'Docker: tmpfs, respaldo con tar y con pg_dump',
  steps: [
    {
      caption: 'Error típico: un tmpfs sin límite puede comerse la memoria. Con size=1m, escribir 5 MB falla.',
      files: [f('terminal.sh', 'docker run --rm --tmpfs /tmp:size=1m alpine:3.25 \\', '  dd if=/dev/zero of=/tmp/lleno bs=1M count=5')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["dd: error writing '/tmp/lleno': No space left on device"] },
    },
    {
      caption: 'Respaldo con tar: un contenedor de un solo uso monta el volumen (solo lectura) y tu carpeta, con la base detenida.',
      files: [f('terminal.sh', 'docker stop aurora-db', 'docker run --rm -v aurora-pg:/origen:ro -v "$PWD/respaldos":/respaldo alpine:3.25 \\', '  tar -czf /respaldo/aurora-pg.tar.gz -C /origen .', 'docker start aurora-db')],
      active: 'terminal.sh',
      output: { cmd: 'ls -lh respaldos', lines: ['6.7M aurora-pg.tar.gz'] },
    },
    {
      caption: 'pg_dump saca un respaldo consistente con la base encendida y se restaura en una base nueva.',
      files: [f('terminal.sh', 'docker exec aurora-db pg_dump -U postgres -d tienda > respaldos/tienda.sql', 'docker exec aurora-db createdb -U postgres tienda_prueba', 'docker exec -i aurora-db psql -q -U postgres -d tienda_prueba < respaldos/tienda.sql > /dev/null', "docker exec aurora-db psql -U postgres -d tienda_prueba -tAc 'SELECT count(*) FROM productos'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['3'] },
    },
  ],
};
