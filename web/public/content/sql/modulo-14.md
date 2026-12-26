# Módulo 14: Replicación y alta disponibilidad en PostgreSQL

**Vienes de:** [Módulo 13: Modelado dimensional para analítica: esquema estrella](/curso/sql/13).

**Sigues con:** [Módulo 15: Proyecto final master SQL: tablero analítico completo y auditoría de rendimiento](/curso/sql/15).

Un solo servidor es un único punto de fallo: si se cae, la aplicación se cae. La **replicación** mantiene copias vivas de la base en otros servidores; la **alta disponibilidad** (HA) usa esas copias para seguir operando cuando el principal falla. En PostgreSQL esto se hace con **replicación por streaming** del WAL (el registro de escritura anticipada que ya viste en backups).

> **Nota:** los comandos de los temas 1 y 2 son los de un montaje en servidores y sirven de referencia. En el tema 3 levantas un primario y dos réplicas reales con Docker, con la salida de la ejecución; ahí puedes probar también lo de los dos primeros.

**Si usas Mac:** al pegar comandos, la Terminal no ignora lo que va después de `#` y lo trata como parte del comando. Antes de empezar, ejecuta `setopt interactivecomments` en cada ventana que abras; así los comentarios no se ejecutan.

## Aprende construyendo

### Tema 1: Replicación por streaming: primario y réplica · Avanzado · 40 min

#### Objetivos
Al terminar sabrás:
- qué es el WAL y cómo la réplica lo aplica en continuo.
- preparar un primario para replicar y crear una réplica con `pg_basebackup`.
- consultar el retraso (lag) de la réplica.

#### Cómo funciona

```mermaid
flowchart LR
  APP["App (escrituras)"] --> P["Primario"]
  P -->|"stream del WAL"| R1["Réplica 1 (solo lectura)"]
  P -->|"stream del WAL"| R2["Réplica 2 (solo lectura)"]
  LEC["App (lecturas / reportes)"] --> R1
```

El primario acepta escrituras y va anotando cada cambio en el **WAL**. Cada réplica se conecta al primario, recibe ese flujo de WAL y lo aplica sobre su propia copia, quedando casi al día (segundos o menos). Las réplicas son de **solo lectura**: sirven para repartir la carga de reportes (como el tablero del módulo 13) y para ascender a primario si el original muere.

#### Conceptos clave
- **WAL (Write-Ahead Log):** registro secuencial de todos los cambios; es lo que se transmite a las réplicas.
- **Réplica de solo lectura (hot standby):** copia viva que atiende consultas de lectura mientras sigue al primario.
- **Lag de replicación:** cuánto tiempo/bytes va por detrás la réplica; si crece, hay un problema de red o de carga.

#### Implementación paso a paso

```bash
# En el PRIMARIO: habilitar replicación en postgresql.conf
#   wal_level = replica
#   max_wal_senders = 10
# y permitir la conexión del replicador en pg_hba.conf:
#   host replication replicador 10.0.0.0/24 scram-sha-256

# En la RÉPLICA: clonar el primario (deja la réplica lista para arrancar)
pg_basebackup -h 10.0.0.1 -U replicador -D /var/lib/postgresql/data -R -P

# Ya en marcha, medir el retraso desde el PRIMARIO:
psql -c "SELECT client_addr, state, replay_lag FROM pg_stat_replication;"
```

```text
 client_addr | state     | replay_lag
-------------+-----------+------------
 10.0.0.2    | streaming | 00:00:00.012
 10.0.0.3    | streaming | 00:00:00.040
```

#### Ejercicio verificable 1
En un par primario/réplica, inserta una fila en el primario y consúltala en la réplica un segundo después: debe aparecer. Luego intenta escribir en la réplica: PostgreSQL lo rechaza con `cannot execute INSERT in a read-only transaction`. Eso confirma que la réplica sigue al primario y es de solo lectura.

### Tema 2: Failover: ascender una réplica cuando el primario muere · Avanzado · 35 min

#### Objetivos
Al terminar sabrás:
- qué es un **failover** y la diferencia entre promoción manual y automática.
- promover una réplica a primario con `pg_ctl promote`.
- por qué hace falta un punto de entrada estable (VIP o pgBouncer) para que la app no cambie de dirección.

#### Cómo funciona

```mermaid
flowchart TD
  P["Primario (caído)"] -. "falla" .-> X((x))
  R1["Réplica 1"] -->|"promote"| NP["Nuevo primario"]
  APP["App"] --> VIP["Punto de entrada estable (VIP / pgBouncer)"]
  VIP --> NP
```

Si el primario muere, una réplica se **promueve** a primario: deja de seguir el WAL de nadie y empieza a aceptar escrituras. La promoción puede ser manual o la decide un orquestador (Patroni, repmgr). La clave es que la aplicación no debe conocer la IP de cada servidor: apunta a un **punto de entrada estable** (una IP virtual o un pooler como pgBouncer) que se redirige al primario vigente.

#### Conceptos clave
- **Failover:** sustituir el primario caído por una réplica promovida.
- **Promoción:** la réplica deja de ser de solo lectura y pasa a aceptar escrituras.
- **Split-brain:** el error a evitar: dos servidores creyéndose primario a la vez; por eso el viejo primario debe quedar aislado (fencing) antes de reincorporarse.

#### Implementación paso a paso

```bash
# Promover la réplica a primario (promoción manual)
pg_ctl promote -D /var/lib/postgresql/data

# Confirmar que ya NO está en modo recuperación (false = es primario)
psql -c "SELECT pg_is_in_recovery();"
```

```text
 pg_is_in_recovery
-------------------
 f
```

#### Ejercicio verificable 2
En un laboratorio con primario y una réplica, detén el primario y promueve la réplica con `pg_ctl promote`. Comprueba con `SELECT pg_is_in_recovery();` que devuelve `f` (ya es primario) y que ahora acepta una escritura. Describe qué pasaría si vuelves a encender el viejo primario sin aislarlo: tendrías split-brain. Esa es la razón por la que producción usa un orquestador que hace fencing automático.

### Tema 3: Repartir las lecturas entre réplicas · Avanzado · 45 min

#### Objetivos
Al terminar sabrás:
- por qué las lecturas se pueden repartir y las escrituras no.
- pedirle al propio cliente que balancee, sin instalar nada más.
- reconocer la lectura atrasada, el problema que aparece al repartir.

#### Cómo funciona

```mermaid
flowchart LR
  APP["Aplicación"] -->|"escrituras: read-write"| P[("Primario")]
  APP -->|"lecturas: al azar"| R1[("Réplica 1")]
  APP -->|"lecturas: al azar"| R2[("Réplica 2")]
  P -. "WAL" .-> R1
  P -. "WAL" .-> R2
```

Solo el **primario** acepta escrituras, así que agregar réplicas no acelera los `INSERT`. Las lecturas, en cambio, suelen ser la mayoría y cualquier réplica puede atenderlas.

PostgreSQL habla su propio protocolo sobre TCP: no es HTTP. Un balanceador web de capa 7 no lo entiende; sirve uno de **capa 4**, como HAProxy en modo TCP o un NLB. Pero `libpq`, la librería que usan `psql` y muchos lenguajes, ya sabe repartir. Le das varios servidores y dos opciones:

- `target_session_attrs`: qué tipo de servidor buscas. `read-write` encuentra al primario, esté donde esté; `prefer-standby` busca una réplica.
- `load_balance_hosts=random` (desde PostgreSQL 16): elige al azar en vez de empezar siempre por el primero.

#### Conceptos clave
- **Reparto por conexión:** se elige servidor al conectar. Con un *pool* de conexiones largas, el reparto queda fijo hasta que se renuevan.
- **Lectura atrasada:** la réplica va unos milisegundos detrás. Si guardas y lees enseguida, puede que no veas tu propio cambio.
- **Leer lo propio:** después de escribir, lee del primario, o espera a que la réplica alcance esa posición del WAL.

#### Implementación paso a paso

**1. Un primario y dos réplicas de verdad.** Crea la carpeta `~/labs/sql/aurora/lecturas` con estos archivos:

`lecturas/primario.sh`

```bash
#!/bin/bash
# Se ejecuta una vez, al crear el primario: usuario de replicación y permiso para conectarse
set -e
psql -v ON_ERROR_STOP=1 -U postgres -c "CREATE ROLE replicador WITH REPLICATION LOGIN PASSWORD 'laboratorio'"
echo "host replication replicador all scram-sha-256" >> "$PGDATA/pg_hba.conf"
```

`lecturas/replica.sh`

```bash
#!/bin/bash
# Clona al primario y arranca como réplica (-R escribe la configuración que la mantiene conectada)
set -e
export PGPASSWORD=laboratorio
until pg_basebackup -h primario -U replicador -D "$PGDATA" -R -X stream 2> /dev/null; do rm -rf "${PGDATA:?}"/*; sleep 1; done
chmod 700 "$PGDATA"
exec postgres
```

**Nombres que aparecen aquí por primera vez:**

- `sleep`: espera los segundos indicados.
- `chmod`: cambia quién puede leer, escribir o ejecutar un archivo.
- `exec`: reemplaza el guion por otro programa.
- `until`: repite un bloque hasta que un comando salga bien.
- `export`: define una variable que heredan los programas que lances después.

`lecturas/compose.yaml`

```yaml
name: aurora-lecturas
x-pg: &pg
  image: postgres:18-alpine
  environment: { POSTGRES_PASSWORD: laboratorio, PGDATA: /var/lib/postgresql/datos }
services:
  primario:
    <<: *pg
    volumes: ["./primario.sh:/docker-entrypoint-initdb.d/primario.sh:ro"]
  replica1: &replica
    <<: *pg
    user: postgres
    command: bash /replica.sh
    entrypoint: []
    volumes: ["./replica.sh:/replica.sh:ro"]
    depends_on: [primario]
  replica2:
    <<: *replica
```

```bash
cd ~/labs/sql/aurora/lecturas
docker compose up -d > /dev/null 2>&1
for i in $(seq 60); do [ "$(docker compose exec -T primario psql -U postgres -Atc 'SELECT count(*) FROM pg_stat_replication' 2> /dev/null)" = 2 ] && break; sleep 1; done
docker compose exec -T primario psql -U postgres -c "SELECT count(*) AS replicas, bool_and(state = 'streaming') AS al_dia FROM pg_stat_replication"
```

```salida
 replicas | al_dia 
----------+--------
        2 | t
(1 row)
```

**2. Una dirección para escribir y otra para leer.** Las dos llevan los mismos tres servidores; cambia lo que piden.

`lecturas/repartir.sh`

```bash
#!/bin/bash
# Se ejecuta dentro del primario. Muestra a qué servidor llega cada tipo de conexión
export PGPASSWORD=laboratorio
servidores='host=primario,replica1,replica2 user=postgres dbname=postgres'
quien="SELECT CASE WHEN pg_is_in_recovery() THEN 'replica' ELSE 'primario' END || ' ' || inet_server_addr()"
echo "escribir: $(for i in $(seq 10); do psql "$servidores target_session_attrs=read-write" -Atc "$quien"; done | sort -u | cut -d' ' -f1)"
for i in $(seq 60); do psql "$servidores target_session_attrs=prefer-standby load_balance_hosts=random" -Atc "$quien"; done | sort | uniq -c > /tmp/lecturas
echo "leer: 60 conexiones a $(grep -c replica /tmp/lecturas) réplicas y $(grep -c primario /tmp/lecturas) al primario"
awk '{ok = ok && ($1 >= 15)} BEGIN {ok = 1} END {print "reparto razonable entre las dos: " (ok ? "sí" : "no")}' /tmp/lecturas
```

**Nombres que aparecen aquí por primera vez:**

- `awk`: procesa texto por columnas.

```bash
docker compose cp repartir.sh primario:/tmp/repartir.sh > /dev/null 2>&1
docker compose exec -T primario bash /tmp/repartir.sh
```

```salida
escribir: primario
leer: 60 conexiones a 2 réplicas y 0 al primario
reparto razonable entre las dos: sí
```

**3. La lectura atrasada.** Pausamos la aplicación de cambios en una réplica para ver, sin prisa, algo que en producción dura milisegundos.

```bash
docker compose exec -T primario psql -U postgres -qc "CREATE TABLE pedidos (id int, estado text); INSERT INTO pedidos VALUES (1, 'pendiente')"
sleep 1
docker compose exec -T replica1 psql -U postgres -qAtc "SELECT pg_wal_replay_pause()" > /dev/null
docker compose exec -T primario psql -U postgres -qc "UPDATE pedidos SET estado = 'pagado'"
sleep 1
for s in primario replica1 replica2; do echo "$s: $(docker compose exec -T $s psql -U postgres -Atc 'SELECT estado FROM pedidos')"; done
docker compose exec -T replica1 psql -U postgres -qAtc "SELECT pg_wal_replay_resume()" > /dev/null
docker compose exec -T replica1 psql -U postgres -c "UPDATE pedidos SET estado = 'x'" 2>&1 | head -1
```

```salida
primario: pagado
replica1: pendiente
replica2: pagado
ERROR:  cannot execute UPDATE in a read-only transaction
```

El cliente pagó y, si su siguiente consulta cae en `replica1`, verá «pendiente». Por eso no todas las lecturas se reparten: un reporte sí; la confirmación de un pago, no.

**4. Cae una réplica.** El cliente prueba con otro servidor de la lista, sin cambiar nada:

```bash
docker compose stop replica2 > /dev/null 2>&1
docker compose exec -T primario bash /tmp/repartir.sh | sed -n 2p
docker compose down -v > /dev/null 2>&1
```

```salida
leer: 60 conexiones a 1 réplicas y 0 al primario
```

#### Ejercicio verificable 3
Detén también `replica1` y repite el paso 4: `prefer-standby` significa «mejor una réplica, pero si no hay, el primario», así que las 60 conexiones llegan al primario. Cambia a `target_session_attrs=standby` y repite: ahora falla. Decide cuál conviene en cada caso: el primero protege la disponibilidad; el segundo evita que un reporte pesado termine cargando al primario.

## Qué sigue

En el **Módulo 15** cierras el curso: el tablero analítico completo con auditoría de rendimiento, ya sobre una base modelada para analítica (módulo 13) y preparada para no caerse (este módulo).

## Autoevaluación interactiva

```practica
id: sqm14-replica
pregunta: Una réplica de solo lectura sirve para…
opciones:
- [x] repartir las lecturas y dar alta disponibilidad
- acelerar los INSERT
- borrar datos
- crear índices
pista: Lecturas y HA.
solucion: Copia que atiende consultas de lectura y puede sustituir al primario si cae.
```

```practica
id: sqm14-ha
pregunta: «Alta disponibilidad» significa…
opciones:
- [x] que el servicio sigue aunque falle un nodo
- que es muy rápido
- que ocupa poco
- que no necesita backups
pista: Tolerancia a fallos.
solucion: Hay redundancia para que una caída no detenga el servicio.
```
