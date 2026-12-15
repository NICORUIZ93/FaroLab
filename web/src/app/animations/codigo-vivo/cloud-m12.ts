import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 12 de Cloud (Floci): RDS y ElastiCache. Probado el 15 dic 2026 con Floci 2.7.0 y AWS CLI v2: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const FL12_RDS: LiveCodeConfig = {
  title: 'RDS: una base PostgreSQL administrada',
  steps: [
    {
      caption: 'Pides una instancia: motor, clase, usuario maestro y base inicial.',
      files: [f('terminal.sh', 'aws rds create-db-instance --db-instance-identifier tienda-db \\', '  --db-instance-class db.t3.micro --engine postgres \\', '  --master-username admin --master-user-password secreto123 \\', '  --allocated-storage 20 --db-name tienda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['creating'] },
    },
    {
      caption: 'Esperas a available y miras el endpoint: localhost y el puerto 7001.',
      files: [f('terminal.sh', 'aws rds wait db-instance-available --db-instance-identifier tienda-db', 'aws rds describe-db-instances --db-instance-identifier tienda-db')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['available\tpostgres\ttienda\t7001'] },
    },
    {
      caption: 'Es un PostgreSQL de verdad: te conectas con psql y usas SQL normal.',
      files: [f('terminal.sh', 'psql -h localhost -p 7001 -U admin -d tienda -tAc "create table pedidos(id int primary key, texto text)"', 'psql ... -tAc "insert into pedidos values (1, \'hola\')"', 'psql ... -tAc "select * from pedidos"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['CREATE TABLE', 'INSERT 0 1', '1|hola'] },
    },
  ],
};

export const FL12_INSTANTANEAS: LiveCodeConfig = {
  title: 'RDS: instantáneas, restaurar y parar',
  steps: [
    {
      caption: 'La instantánea guarda la base en este momento (1 fila).',
      files: [f('terminal.sh', 'aws rds create-db-snapshot --db-instance-identifier tienda-db --db-snapshot-identifier lunes')],
      active: 'terminal.sh',
      output: { cmd: 'describe-db-snapshots', lines: ['lunes\tavailable'] },
    },
    {
      caption: 'Restaurar crea una instancia nueva; la original no se toca.',
      files: [f('terminal.sh', 'aws rds restore-db-instance-from-db-snapshot \\', '  --db-instance-identifier tienda-lunes --db-snapshot-identifier lunes')],
      active: 'terminal.sh',
      output: { cmd: 'describe-db-instances', lines: ['tienda-db\t7001', 'tienda-lunes\t7002'] },
    },
    {
      caption: 'La original tiene 2 filas; la restaurada volvió a 1.',
      files: [f('terminal.sh', 'psql -h localhost -p 7001 ... "select count(*) from pedidos"', 'psql -h localhost -p 7002 ... "select count(*) from pedidos"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['2', '1'] },
    },
  ],
};

export const FL12_REDIS: LiveCodeConfig = {
  title: 'ElastiCache: Redis para respuestas rápidas',
  steps: [
    {
      caption: 'Crear el clúster de caché: un nodo Redis en el puerto 6379.',
      files: [f('terminal.sh', 'aws elasticache create-cache-cluster --cache-cluster-id cache1 \\', '  --engine redis --cache-node-type cache.t3.micro --num-cache-nodes 1')],
      active: 'terminal.sh',
      output: { cmd: 'describe-cache-clusters', lines: ['available\t6379'] },
    },
    {
      caption: 'SET y GET: clave → valor. Una clave que no existe es un miss.',
      files: [f('terminal.sh', 'redis-cli -p 6379 set producto:1 "Camiseta"', 'redis-cli -p 6379 get producto:1', 'redis-cli -p 6379 get producto:99')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['OK', 'Camiseta', '(vacío)'] },
    },
    {
      caption: 'SETEX guarda con caducidad; INCR cuenta de forma atómica.',
      files: [f('terminal.sh', 'redis-cli -p 6379 setex oferta 60 "20 por ciento"', 'redis-cli -p 6379 incr visitas', 'redis-cli -p 6379 incr visitas')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['OK', '1', '2'] },
    },
  ],
};

export const FL12_CACHE_ASIDE: LiveCodeConfig = {
  title: 'Caché delante de la base de datos',
  steps: [
    {
      caption: 'Mirar primero la caché; si falta, ir a la base y guardar 30 segundos.',
      files: [f('buscar.sh', 'valor=$(redis-cli -p 6379 get "pedido:$id")', 'if [ -n "$valor" ]; then echo "cache: $valor"; exit 0; fi', 'valor=$(psql ... "select texto from pedidos where id=$id")', 'redis-cli -p 6379 setex "pedido:$id" 30 "$valor"', 'echo "base de datos: $valor"')],
      active: 'buscar.sh',
      output: { cmd: './buscar.sh 1 ; ./buscar.sh 1', lines: ['base de datos: camiseta roja', 'cache: camiseta roja'] },
    },
    {
      caption: 'Si la base cambia, la caché sigue con el valor viejo hasta que caduca.',
      files: [f('terminal.sh', 'psql ... "update pedidos set texto=\'camiseta azul\' where id=1"', './buscar.sh 1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['UPDATE 1', 'cache: camiseta roja'] },
    },
    {
      caption: 'Invalidar la clave (del) fuerza a leer de nuevo la base.',
      files: [f('terminal.sh', 'redis-cli -p 6379 del pedido:1', './buscar.sh 1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1', 'base de datos: camiseta azul'] },
    },
  ],
};
