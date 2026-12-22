# Módulo 12: RDS y ElastiCache: bases de datos y cachés administradas

**Objetivo:** aprender **RDS** (una base de datos **PostgreSQL de verdad** que la nube crea y mantiene por ti) y **ElastiCache** (una **caché Redis** para respuestas rápidas), y juntarlas en el patrón más usado: mirar primero en la caché y solo si no está, ir a la base de datos.

Necesitas Docker, la AWS CLI v2 y dos clientes de línea de comandos: `psql` (PostgreSQL) y `redis-cli`. Instalación: en Mac `brew install libpq redis` (y `brew link --force libpq`); en Ubuntu/Debian `sudo apt install postgresql-client redis-tools`. Trabajas en `~/labs/cloud/aurora/bases`. Cada salida es la que dio Floci 2.7.0 al ejecutar el ejemplo.

> **Qué hace Floci aquí y qué no:** esta vez no hay simulación: Floci **arranca un PostgreSQL real** (y un Valkey, compatible con Redis) dentro de un contenedor Docker, así que tus `psql` y `redis-cli` hablan con motores de verdad. Por eso el archivo de Compose de este módulo **publica además los puertos 7001–7099 (bases de datos) y 6379–6399 (cachés)**, y por eso la primera vez Docker puede tardar en descargar las imágenes. Floci es más permisivo que AWS en algunas cosas que verás marcadas: no exige una instantánea final al borrar y no valida el largo de la contraseña.

**Vienes de:** [Módulo 11: Step Functions: flujos de trabajo con pasos, decisiones y reintentos](/curso/cloud/11).

**Sigues con:** [Módulo 13: Cognito: usuarios, inicio de sesión y tokens](/curso/cloud/13).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci con los puertos y las variables. `PGPASSWORD` es la contraseña de la base que usará `psql` para no preguntártela cada vez.

`bases/docker-compose.yml`

```yaml
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports:
      - "4566:4566"
      - "6379-6399:6379-6399"
      - "7001-7099:7001-7099"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

```bash
cd ~/labs/cloud/aurora/bases
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test PGPASSWORD=secreto123
aws sts get-caller-identity --query Account --output text
psql --version | cut -d' ' -f1-2
redis-cli --version | cut -d' ' -f1
```

```salida
000000000000
psql (PostgreSQL)
redis-cli
```

La cuenta de Floci y los dos clientes responden: puedes seguir. Si falta alguno, instálalo como se indicó arriba.

## Aprende construyendo

### Tema 1: Una base de datos PostgreSQL con RDS · Básico · 50 min

#### Explicación

Instalar una base de datos, actualizarla, hacer copias y vigilarla es mucho trabajo. **RDS** (*Relational Database Service*) lo hace por ti: tú pides «una base PostgreSQL» y la nube te da una dirección y un puerto para conectarte como a cualquier PostgreSQL. Conceptos:

- **Instancia** (`db-instance`): la base de datos en marcha, con un nombre (`tienda-db`).
- **Clase** (`db.t3.micro`): el tamaño de la máquina (más grande = más memoria y más caro).
- **Motor** (`--engine postgres`): qué base de datos es (PostgreSQL, MySQL...).
- **Usuario y contraseña maestros**: con los que entras la primera vez.
- **Endpoint**: dirección y puerto para conectarte. En Floci es `localhost` con el puerto 7001, 7002...

Crear una instancia **tarda**: pasa por los estados `creating` y luego `available` (disponible). Se espera con `aws rds wait`.

#### Ejemplos

```animacion
fl12-rds
```

![Captura real: create-db-instance, espera a available y una sesión de psql que crea una tabla, inserta una fila y la consulta](./figures/m12-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Identificador | Nombre único de la instancia | No puedes referirte a ella |
| Usuario y contraseña maestros | Entrada inicial a la base | Nadie puede conectarse |
| `--db-name` | Crea la base de datos inicial | Hay que crearla a mano después |
| `wait db-instance-available` | Espera a que esté lista | Te conectas antes de tiempo y falla |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Pedir la instancia**

```bash
aws rds create-db-instance --db-instance-identifier tienda-db --db-instance-class db.t3.micro --engine postgres --master-username admin --master-user-password secreto123 --allocated-storage 20 --db-name tienda --query 'DBInstance.DBInstanceStatus' --output text
```

```salida
creating
```

La respuesta es inmediata: la instancia está en `creating`. `--allocated-storage 20` son 20 GB de disco.

**Ejemplo 2 · Esperar y ver el endpoint**

```bash
aws rds wait db-instance-available --db-instance-identifier tienda-db
aws rds describe-db-instances --db-instance-identifier tienda-db --query 'DBInstances[0].[DBInstanceStatus,Engine,DBName,Endpoint.Port]' --output text
```

```salida
available	postgres	tienda	7001
```

Ya está `available`, con el motor `postgres`, la base `tienda` y el puerto `7001`. Nos conectamos a `localhost:7001`.

**Ejemplo 3 · Conectarte y usar SQL**

```bash
psql -h localhost -p 7001 -U admin -d tienda -tAc "create table pedidos(id int primary key, texto text)"
psql -h localhost -p 7001 -U admin -d tienda -tAc "insert into pedidos values (1, 'hola')"
psql -h localhost -p 7001 -U admin -d tienda -tAc "select * from pedidos"
```

```salida
CREATE TABLE
INSERT 0 1
1|hola
```

Es un PostgreSQL de verdad: SQL normal. `-tA` pide la salida simple (sin adornos) y `-c` ejecuta una instrucción.

**Ejemplo 4 · Contraseña equivocada**

```bash
PGPASSWORD=mala psql -h localhost -p 7001 -U admin -d tienda -tAc "select 1" 2>&1 | grep -o "password authentication failed"
```

```salida
password authentication failed
password authentication failed
```

La base **rechaza** la contraseña incorrecta, como cualquier PostgreSQL.

#### Comprueba que funciona

1. Inserta una segunda fila en `pedidos` y comprueba con `select count(*)` que hay 2.
2. Mira el estado de la instancia con `describe-db-instances`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si te conectas con un usuario que no existe (`-U nadie`). PostgreSQL responde con un error de autenticación y no entras. Compruébalo.

**Si no ves eso:** si `psql` dice «Connection refused», la instancia aún no está `available` o el Compose no publica los puertos 7001–7099 (revisa el archivo y haz `docker compose up -d` de nuevo); la primera vez, Docker descarga la imagen de PostgreSQL y puede tardar un par de minutos.

### Tema 2: Instantáneas, restaurar y apagar · Intermedio · 55 min

#### Explicación

Lo que distingue a una base administrada es lo que haces **sin pelearte con el motor**:

- **Instantánea** (*snapshot*): una copia de la base en un momento dado.
- **Restaurar**: crear una instancia **nueva** a partir de una instantánea. La original no se toca.
- **Parar y arrancar** (`stop` / `start`): apagas la base para no gastar cuando no la usas; los **datos se conservan**.
- **Borrar** (`delete-db-instance`): elimina la instancia. En AWS real exige además decidir si se guarda una **instantánea final** (`--final-db-snapshot-identifier`) o se omite (`--skip-final-snapshot`).

Es la red de seguridad de producción: «el martes a las 3 hubo un error en los datos, vuelvo al lunes».

#### Ejemplos

```animacion
fl12-instantaneas
```

![Captura real: la instantánea guarda 1 fila; después se inserta otra y la instancia restaurada solo tiene 1; al parar la base no hay conexión y al arrancar los datos siguen](./figures/m12-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Instantánea | Punto al que volver | Un error en los datos es irreversible |
| Restaurar a instancia nueva | Recuperas sin tocar la original | Pisarías datos buenos |
| `stop` / `start` | No pagar por una base que no usas | Dejarías la base encendida siempre |
| Instantánea final | Último respaldo antes de borrar | Borrar por error sería definitivo |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una instantánea**

La base tiene la fila 1 del tema anterior. Tomamos la instantánea:

```bash
aws rds create-db-snapshot --db-instance-identifier tienda-db --db-snapshot-identifier lunes > /dev/null
aws rds wait db-snapshot-available --db-snapshot-identifier lunes
aws rds describe-db-snapshots --query 'DBSnapshots[].[DBSnapshotIdentifier,Status]' --output text
```

```salida
lunes	available
```

(Si empiezas aquí sin el tema 1, crea la instancia `tienda-db` y la tabla `pedidos` con la fila 1.)

**Ejemplo 2 · Cambiar los datos y restaurar**

Después de la instantánea añadimos una fila; luego restauramos «el lunes» en una instancia nueva:

```bash
psql -h localhost -p 7001 -U admin -d tienda -tAc "insert into pedidos values (2, 'despues')"
aws rds restore-db-instance-from-db-snapshot --db-instance-identifier tienda-lunes --db-snapshot-identifier lunes > /dev/null
aws rds wait db-instance-available --db-instance-identifier tienda-lunes
aws rds describe-db-instances --query 'DBInstances[].[DBInstanceIdentifier,Endpoint.Port]' --output text | sort
```

```salida
INSERT 0 1
tienda-db	7001
tienda-lunes	7002
```

(`INSERT 0 1` confirma la fila nueva.) Hay dos instancias: la original en el puerto 7001 y la restaurada en el 7002.

**Ejemplo 3 · Comparar los datos**

```bash
psql -h localhost -p 7001 -U admin -d tienda -tAc "select count(*) from pedidos"
psql -h localhost -p 7002 -U admin -d tienda -tAc "select count(*) from pedidos"
```

```salida
2
1
```

La original tiene **2** filas; la restaurada solo **1**: volvió al momento de la instantánea. Así se recupera una base «hasta antes del error».

**Ejemplo 4 · Parar, arrancar y limpiar**

```bash
aws rds stop-db-instance --db-instance-identifier tienda-db > /dev/null
for i in $(seq 30); do s=$(aws rds describe-db-instances --db-instance-identifier tienda-db --query 'DBInstances[0].DBInstanceStatus' --output text); [ "$s" = stopped ] && break; sleep 2; done; echo $s
psql -h localhost -p 7001 -U admin -d tienda -tAc "select 1" > /dev/null 2>&1 && echo conecta || echo sin conexion
aws rds start-db-instance --db-instance-identifier tienda-db > /dev/null
aws rds wait db-instance-available --db-instance-identifier tienda-db
for i in $(seq 30); do psql -h localhost -p 7001 -U admin -d tienda -tAc "select count(*) from pedidos" 2>/dev/null && break; sleep 1; done
```

```salida
stopped
sin conexion
2
```

Parada, la base no acepta conexiones; al arrancar de nuevo, las **2 filas siguen ahí**. Para terminar el tema, borramos las dos instancias y la instantánea:

```bash
aws rds delete-db-instance --db-instance-identifier tienda-lunes --skip-final-snapshot > /dev/null
aws rds delete-db-instance --db-instance-identifier tienda-db --skip-final-snapshot > /dev/null
aws rds delete-db-snapshot --db-snapshot-identifier lunes > /dev/null
for i in $(seq 30); do n=$(aws rds describe-db-instances --query 'length(DBInstances)' --output text); [ "$n" = 0 ] && break; sleep 2; done; echo $n
```

```salida
0
```

#### Comprueba que funciona

1. Crea una instantánea llamada `martes` y comprueba que aparece en la lista (con una instancia nueva; la del ejemplo ya se borró).
2. Restaura `martes` en una instancia nueva y consulta sus datos.
3. **Rompe y comprueba · 2 min:** predice qué pasa si borras una instancia **sin** `--skip-final-snapshot` ni `--final-db-snapshot-identifier`. En AWS real **te lo impediría**; Floci es permisivo y la borra **sin guardar ninguna instantánea final**. Compruébalo con `describe-db-snapshots`: no queda nada. Por eso, en AWS real, pide siempre la instantánea final salvo que la base sea de pruebas.

**Si no ves eso:** si `wait db-snapshot-available` o `restore` fallan, comprueba que el identificador de la instantánea está bien escrito; si `psql` no conecta tras `start`, espera unos segundos más (el bucle `for` reintenta).

### Tema 3: Caché con ElastiCache y Redis · Intermedio · 45 min

#### Explicación

Una base de datos es **fiable**, pero cada consulta cuesta tiempo. Si mil usuarios piden el mismo dato (los productos más vistos), no tiene sentido preguntar mil veces a la base. Una **caché** guarda las respuestas **en memoria**, mucho más rápida. **ElastiCache** te da una caché administrada con **Redis** (o Valkey, su descendiente compatible); Floci arranca un Valkey real que responde a `redis-cli`.

Redis es un almacén de **clave → valor**. Comandos básicos:

- `SET clave valor` y `GET clave`: guardar y leer.
- `SETEX clave segundos valor`: guardar **con caducidad** (TTL): pasado el tiempo, el dato desaparece solo. Es clave: una caché que nunca caduca sirve datos viejos.
- `TTL clave`: cuántos segundos le quedan.
- `INCR clave`: suma 1 (ideal para contadores como visitas).

#### Ejemplos

```animacion
fl12-redis
```

![Captura real: se crea el clúster, redis-cli guarda y lee una clave, un dato con caducidad muestra su TTL y INCR cuenta visitas](./figures/m12-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Clúster de caché | El servidor Redis administrado | No hay dónde guardar en memoria |
| `SET` / `GET` | Guardar y leer rápido | No hay caché |
| TTL / `SETEX` | Caducidad automática | La caché sirve datos viejos para siempre |
| `INCR` | Contador atómico | Dos usuarios a la vez pisan la cuenta |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el clúster**

```bash
aws elasticache create-cache-cluster --cache-cluster-id cache1 --engine redis --cache-node-type cache.t3.micro --num-cache-nodes 1 --query 'CacheCluster.Engine' --output text
aws elasticache wait cache-cluster-available --cache-cluster-id cache1
aws elasticache describe-cache-clusters --cache-cluster-id cache1 --show-cache-node-info --query 'CacheClusters[0].[CacheClusterStatus,CacheNodes[0].Endpoint.Port]' --output text
```

```salida
redis
available	6379
```

Un nodo, disponible, en el puerto 6379 (el puerto normal de Redis).

**Ejemplo 2 · Guardar y leer**

```bash
redis-cli -p 6379 ping
redis-cli -p 6379 set producto:1 "Camiseta"
redis-cli -p 6379 get producto:1
redis-cli -p 6379 get producto:99
```

```salida
PONG
OK
Camiseta
```

`PONG` confirma que responde. Leer una clave que **no existe** devuelve vacío (la línea en blanco): eso es un **fallo de caché** (*cache miss*).

**Ejemplo 3 · Caducidad**

```bash
redis-cli -p 6379 setex oferta 60 "20 por ciento"
redis-cli -p 6379 ttl oferta | awk '{ if ($1 > 0 && $1 <= 60) print "caduca en menos de 60 s"; else print "otro" }'
redis-cli -p 6379 get oferta
```

```salida
OK
caduca en menos de 60 s
20 por ciento
```

La oferta se guardó con vida de 60 segundos; mientras no caduque, `GET` la devuelve. Pasado el minuto, `GET` devolvería vacío sola.

**Ejemplo 4 · Un contador**

```bash
redis-cli -p 6379 incr visitas
redis-cli -p 6379 incr visitas
redis-cli -p 6379 incr visitas
```

```salida
1
2
3
```

Cada `INCR` (que responde con el valor nuevo) suma 1 de forma **atómica**: aunque lleguen mil visitas a la vez, ninguna se pierde. Terminamos borrando el clúster:

```bash
aws elasticache delete-cache-cluster --cache-cluster-id cache1 > /dev/null
for i in $(seq 30); do n=$(aws elasticache describe-cache-clusters --query 'length(CacheClusters)' --output text); [ "$n" = 0 ] && break; sleep 2; done; echo $n
```

```salida
0
```

#### Comprueba que funciona

1. Crea el clúster `cache2`, guarda `usuario:1` con el valor `ana` y léelo.
2. Guarda una clave con `SETEX` de 2 segundos, espera 3 y comprueba que `GET` devuelve vacío.
3. **Rompe y comprueba · 2 min:** predice qué pasa con `redis-cli` si el clúster está **borrado**. No conecta (`Connection refused` o `Connection reset`) y los datos desaparecieron con él: una caché **no es una base de datos**, no guarda nada importante. Compruébalo tras `delete-cache-cluster`.

**Si no ves eso:** si `redis-cli` no conecta, el clúster no está `available` o el Compose no publica los puertos 6379–6399; si el puerto no es 6379, mira el valor de `Endpoint.Port` en `describe-cache-clusters`.

### Tema 4: El patrón clásico: caché delante de la base de datos · Experto · 60 min

#### Explicación

Juntamos las dos piezas con el patrón **cache-aside** («caché a un lado»), el más usado del mundo:

1. La aplicación pide un dato: **primero mira en la caché**.
2. Si está (*hit*): lo devuelve. Rapidísimo, la base ni se entera.
3. Si no está (*miss*): lo lee de **la base de datos**, lo **guarda en la caché con caducidad** y lo devuelve.

La primera consulta es lenta; las siguientes son instantáneas. El precio es un problema clásico: **datos viejos**. Si la base cambia pero la caché aún guarda el valor anterior, la aplicación enseña el dato desactualizado hasta que caduque o lo **invalidas** (borras la clave).

#### Ejemplos

```animacion
fl12-cache-aside
```

![Captura real: la primera búsqueda lee la base de datos y llena la caché; la segunda responde desde la caché; tras cambiar la base, la caché sigue con el valor viejo hasta invalidarla](./figures/m12-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Mirar primero la caché | Evitar la consulta lenta | Cada petición golpea la base de datos |
| Guardar tras un miss | La próxima vez será un hit | La caché nunca se llena |
| TTL | Limitar cuánto dura un dato viejo | Datos desactualizados indefinidamente |
| Invalidar al cambiar | Evitar datos viejos tras un cambio | La caché miente hasta que caduque |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Preparar la base y la caché**

Una base nueva (el puerto vuelve a ser 7001) con un pedido, y un clúster nuevo:

```bash
aws rds create-db-instance --db-instance-identifier tienda-db --db-instance-class db.t3.micro --engine postgres --master-username admin --master-user-password secreto123 --allocated-storage 20 --db-name tienda > /dev/null
aws rds wait db-instance-available --db-instance-identifier tienda-db
aws elasticache create-cache-cluster --cache-cluster-id cache1 --engine redis --cache-node-type cache.t3.micro --num-cache-nodes 1 > /dev/null
aws elasticache wait cache-cluster-available --cache-cluster-id cache1
for i in $(seq 30); do psql -h localhost -p 7001 -U admin -d tienda -tAc "create table pedidos(id int primary key, texto text)" 2>/dev/null && break; sleep 1; done
psql -h localhost -p 7001 -U admin -d tienda -tAc "insert into pedidos values (1, 'camiseta roja')"
```

```salida
CREATE TABLE
INSERT 0 1
```

**Ejemplo 2 · El programa de búsqueda**

`bases/buscar.sh`

```bash
#!/bin/bash
# Uso: ./buscar.sh <id>   -> mira primero la caché y, si falta, la base de datos
id=$1
valor=$(redis-cli -p 6379 get "pedido:$id")
if [ -n "$valor" ]; then
  echo "cache: $valor"
  exit 0
fi
valor=$(psql -h localhost -p 7001 -U admin -d tienda -tAc "select texto from pedidos where id=$id")
redis-cli -p 6379 setex "pedido:$id" 30 "$valor" > /dev/null
echo "base de datos: $valor"
```

Mira la caché; si hay valor, lo imprime y termina. Si no, consulta PostgreSQL, guarda el resultado 30 segundos y lo imprime.

**Ejemplo 3 · Miss y luego hit**

```bash
chmod +x buscar.sh
./buscar.sh 1
./buscar.sh 1
redis-cli -p 6379 ttl pedido:1 | awk '{ print ($1 > 0 && $1 <= 30) ? "con caducidad" : "otro" }'
```

```salida
base de datos: camiseta roja
cache: camiseta roja
con caducidad
```

La primera búsqueda fue a la **base de datos** y llenó la caché; la segunda salió de la **caché**, y la clave tiene caducidad (30 s).

**Ejemplo 4 · El problema de los datos viejos**

Cambiamos el pedido directamente en la base:

```bash
psql -h localhost -p 7001 -U admin -d tienda -tAc "update pedidos set texto='camiseta azul' where id=1"
./buscar.sh 1
redis-cli -p 6379 del pedido:1
./buscar.sh 1
```

```salida
UPDATE 1
cache: camiseta roja
1
base de datos: camiseta azul
```

(`UPDATE 1` confirma el cambio y el `1` es lo que responde `del`: borró una clave.) Tras el cambio, la búsqueda sigue diciendo **«camiseta roja»**: la caché guarda el valor viejo. Al **invalidar** (`del`), la siguiente búsqueda vuelve a la base y trae «camiseta azul». Por eso las aplicaciones reales borran la clave de la caché **cada vez que cambian el dato**. Para terminar, limpiamos:

```bash
aws rds delete-db-instance --db-instance-identifier tienda-db --skip-final-snapshot > /dev/null
aws elasticache delete-cache-cluster --cache-cluster-id cache1 > /dev/null
for i in $(seq 30); do n=$(aws rds describe-db-instances --query 'length(DBInstances)' --output text); [ "$n" = 0 ] && break; sleep 2; done; echo $n
```

```salida
0
```

#### Comprueba que funciona

1. Busca un `id` que no existe (`./buscar.sh 99`) y observa qué guarda la caché (una cadena vacía): piensa qué problema tendría guardar «no existe».
2. Cambia el TTL del programa a 2 segundos, busca dos veces seguidas y, tras 3 segundos, otra vez: debe volver a ir a la base.
3. **Rompe y comprueba · 2 min:** predice qué pasa si apagas la caché (`delete-cache-cluster`) y buscas. `redis-cli` muestra errores de conexión, pero como `get` devuelve vacío el programa cae a la base de datos y **responde igual** (`base de datos: ...`): la aplicación sigue funcionando, solo más lenta y con ruido en pantalla. En una aplicación real se decide a propósito qué hacer cuando la caché cae; lo normal es **ir directo a la base de datos** y no romper la aplicación. Compruébalo.

**Si no ves eso:** si `buscar.sh` dice «Permission denied», faltó `chmod +x`; si siempre responde «base de datos», la caché no está guardando (revisa que el clúster está `available` y usa el puerto de `describe-cache-clusters`).

**Para ir más allá:** [Guía de RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html) · [Instantáneas de RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_CommonTasks.BackupRestore.html) · [Guía de ElastiCache](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/WhatIs.html) · [Estrategias de caché](https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl12-rds
pregunta: RDS es...
opciones:
- Una cola
- [x] Una base de datos relacional ADMINISTRADA (backups, parches, réplicas los hace AWS)
- Almacenamiento de objetos
- Una función
pista: SQL administrado por AWS.
paso: Montar y mantener PostgreSQL/MySQL a mano es trabajo operativo.
paso: RDS lo administra (backups, parches, alta disponibilidad) por ti.
```

```practica
id: cl12-elasticache
pregunta: ElastiCache (Redis) se usa para...
opciones:
- Guardar archivos grandes
- [x] Una caché en memoria que acelera lecturas frecuentes y descarga la base de datos
- Enviar correos
- Autenticar
pista: Caché en memoria, muy rápida.
paso: Pegar a la BD en cada lectura repetida es costoso.
paso: ElastiCache guarda en memoria lo caliente y responde al instante.
```
