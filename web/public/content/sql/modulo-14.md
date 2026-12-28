# Módulo 14: Replicación y alta disponibilidad en PostgreSQL

**Vienes de:** [Módulo 13: Modelado dimensional para analítica: esquema estrella](/curso/sql/13).

**Sigues con:** [Módulo 15: Proyecto final master SQL: tablero analítico completo y auditoría de rendimiento](/curso/sql/15).

**Punto de partida:** necesitas Docker con Compose. En el tema 3 levantas un primario y dos réplicas reales de PostgreSQL 18 en `~/labs/sql/aurora/lecturas`. Los temas 1 y 2 explican la configuración equivalente en servidores.

## Aprende construyendo

### Tema 1: Replicación por streaming: primario y réplica · Integración · 40 min

#### Explicación

Un solo servidor es un único punto de fallo: si se cae, la aplicación se detiene. La **replicación** mantiene copias vivas en otros servidores mediante **streaming del WAL** (el registro de escritura anticipada).

El **primario** acepta escrituras y anota cada cambio en el WAL. Cada **réplica** (hot standby) recibe ese flujo y lo aplica sobre su propia copia, quedando en modo **solo lectura**.

La diferencia en tiempo o bytes entre el primario y la réplica se llama **lag de replicación**. Si crece sin parar, hay un cuello de botella de red o de disco.

#### Ejemplos

```animacion
sqlx14-streaming
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#e0f2fe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#0284c7', 'lineColor': '#334155', 'secondaryColor': '#fef3c7', 'tertiaryColor': '#dcfce7'}}}%%
flowchart LR
  APP["App (escrituras)"] --> P["Primario"]
  P -->|"stream del WAL"| R1["Réplica 1 (solo lectura)"]
  P -->|"stream del WAL"| R2["Réplica 2 (solo lectura)"]
  LEC["App (lecturas / reportes)"] --> R1
```

**Ejemplo 1 · Configuración de referencia en servidores**

```bash
# En el PRIMARIO: habilitar replicación en postgresql.conf
#   wal_level = replica
#   max_wal_senders = 10
# Permitir la conexión del replicador en pg_hba.conf:
#   host replication replicador 10.0.0.0/24 scram-sha-256

# En la RÉPLICA: clonar el primario y dejarla lista para arrancar (-R)
pg_basebackup -h 10.0.0.1 -U replicador -D /var/lib/postgresql/data -R -P

# Medir el retraso desde el PRIMARIO:
psql -c "SELECT client_addr, state, replay_lag FROM pg_stat_replication;"
```

```salida
 client_addr | state     | replay_lag
-------------+-----------+------------
 10.0.0.2    | streaming | 00:00:00.012
 10.0.0.3    | streaming | 00:00:00.040
```

#### Comprueba que funciona

1. En el laboratorio del tema 3, consulta `pg_stat_replication` en el primario y verifica que `state` dice `streaming` para ambas réplicas.
2. **Rompe y comprueba · 2 min:** ejecuta `UPDATE pedidos SET estado = 'x'` contra `replica1`. Debes ver `ERROR:  cannot execute UPDATE in a read-only transaction`.

**Si no ves eso:** si `pg_stat_replication` sale vacío, revisa que `pg_hba.conf` permita `replication` y que `replica.sh` haya terminado `pg_basebackup`.

**Para ir más allá:** [Streaming Replication en PostgreSQL](https://www.postgresql.org/docs/current/warm-standby.html) · [pg_stat_replication](https://www.postgresql.org/docs/current/monitoring-stats.html#MONITORING-PG-STAT-REPLICATION-VIEW).

### Tema 2: Failover: ascender una réplica cuando el primario muere · Integración · 35 min

#### Explicación

Un **failover** sustituye el primario caído promoviendo una réplica a primario. Al **promoverse**, deja de seguir el WAL anterior y pasa a aceptar escrituras.

Para que la aplicación no tenga que cambiar de dirección IP en cada caída, se conecta a un **punto de entrada estable** (una IP virtual, un balanceador TCP o un pooler como pgBouncer).

El peligro principal es el **split-brain**: dos nodos creyéndose primario a la vez. Por eso en producción se usa un orquestador (Patroni, repmgr) que aísla (*fencing*) al primario viejo antes de reincorporarlo.

#### Ejemplos

```animacion
sqlx14-failover
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#e0f2fe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#0284c7', 'lineColor': '#334155', 'secondaryColor': '#fee2e2', 'tertiaryColor': '#dcfce7'}}}%%
flowchart TD
  P["Primario (caído)"] -. "falla" .-> X(("x"))
  R1["Réplica 1"] -->|"promote"| NP["Nuevo primario"]
  APP["App"] --> VIP["Punto de entrada estable (VIP / pgBouncer)"]
  VIP --> NP
```

**Ejemplo 1 · Promoción manual y comprobación**

```bash
# Promover la réplica para que deje de seguir el WAL y acepte escrituras
pg_ctl promote -D /var/lib/postgresql/data

# Confirmar que ya NO está en modo recuperación (f = ya es primario)
psql -c "SELECT pg_is_in_recovery();"
```

```salida
 pg_is_in_recovery
-------------------
 f
```

#### Comprueba que funciona

1. Comprueba con `SELECT pg_is_in_recovery();` que una réplica devuelve `t` antes de promoverse y `f` después de ejecutar `pg_ctl promote`.
2. **Rompe y comprueba · 2 min:** imagina que vuelves a encender el primario viejo sin aislarlo ni reconstruirlo. Habría **split-brain**: dos servidores aceptando escrituras divergentes.

**Si no ves eso:** si `pg_is_in_recovery()` sigue en `t`, confirma que `pg_ctl promote` apuntó al mismo `PGDATA` que ejecuta el proceso de PostgreSQL.

**Para ir más allá:** [Failover en PostgreSQL](https://www.postgresql.org/docs/current/warm-standby-failover.html) · [Patroni](https://patroni.readthedocs.io/).

### Tema 3: Repartir las lecturas entre réplicas · Integración · 45 min

#### Explicación

Solo el primario acepta escrituras, así que añadir réplicas no acelera los `INSERT`. Las lecturas suelen ser mayoría y sí se pueden repartir entre las réplicas.

PostgreSQL usa su propio protocolo sobre TCP, no HTTP. Sirve un balanceador de capa 4 (HAProxy TCP o NLB), pero `libpq` (la librería de `psql`) ya reparte pasando varios hosts y dos opciones:

- `target_session_attrs`: `read-write` busca al primario; `prefer-standby` prefiere una réplica (y usa el primario si no quedan réplicas).
- `load_balance_hosts=random` (desde PostgreSQL 16): elige servidor al azar en vez de ir siempre al primero.

Al repartir aparece la **lectura atrasada**: si guardas un cambio y lees enseguida desde una réplica con lag, puedes no ver tu propio cambio. Por eso la confirmación de un pago lee del primario.

#### Ejemplos

```animacion
sqlx14-lecturas
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#e0f2fe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#0284c7', 'lineColor': '#334155', 'secondaryColor': '#fef3c7', 'tertiaryColor': '#dcfce7'}}}%%
flowchart LR
  APP["Aplicación"] -->|"escrituras: read-write"| P[("Primario")]
  APP -->|"lecturas: al azar"| R1[("Réplica 1")]
  APP -->|"lecturas: al azar"| R2[("Réplica 2")]
  P -. "WAL" .-> R1
  P -. "WAL" .-> R2
```

**Ejemplo 1 · Primario y dos réplicas reales en Docker**

`lecturas/primario.sh`

```bash
#!/bin/bash
# Se ejecuta una vez, al crear el primario: usuario de replicación y permiso en pg_hba.conf
set -e
psql -v ON_ERROR_STOP=1 -U postgres -c "CREATE ROLE replicador WITH REPLICATION LOGIN PASSWORD 'laboratorio'"
echo "host replication replicador all scram-sha-256" >> "$PGDATA/pg_hba.conf"
```

`lecturas/replica.sh`

```bash
#!/bin/bash
# Clona al primario y arranca como réplica (-R escribe la configuración de seguimiento)
set -e
export PGPASSWORD=laboratorio
until pg_basebackup -h primario -U replicador -D "$PGDATA" -R -X stream 2> /dev/null; do rm -rf "${PGDATA:?}"/*; sleep 1; done
chmod 700 "$PGDATA"
exec postgres
```

`lecturas/compose.yaml`

```yaml
name: aurora-lecturas
# Ancla compartida para mantener la misma versión y PGDATA en primario y réplicas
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
    # Sobrescribe el entrypoint oficial para clonar con pg_basebackup antes de iniciar
    entrypoint: []
    volumes: ["./replica.sh:/replica.sh:ro"]
    depends_on: [primario]
  replica2:
    <<: *replica
```

```bash
mkdir -p ~/labs/sql/aurora/lecturas && cd ~/labs/sql/aurora/lecturas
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

**Ejemplo 2 · Una dirección para escribir y otra para leer**

`lecturas/repartir.sh`

```bash
#!/bin/bash
# Se ejecuta dentro del primario: muestra a qué servidor llega cada tipo de conexión
export PGPASSWORD=laboratorio
servidores='host=primario,replica1,replica2 user=postgres dbname=postgres'
quien="SELECT CASE WHEN pg_is_in_recovery() THEN 'replica' ELSE 'primario' END || ' ' || inet_server_addr()"
echo "escribir: $(for i in $(seq 10); do psql "$servidores target_session_attrs=read-write" -Atc "$quien"; done | sort -u | cut -d' ' -f1)"
for i in $(seq 60); do psql "$servidores target_session_attrs=prefer-standby load_balance_hosts=random" -Atc "$quien"; done | sort | uniq -c > /tmp/lecturas
echo "leer: 60 conexiones a $(grep -c replica /tmp/lecturas) réplicas y $(grep -c primario /tmp/lecturas) al primario"
awk '{ok = ok && ($1 >= 15)} BEGIN {ok = 1} END {print "reparto razonable entre las dos: " (ok ? "sí" : "no")}' /tmp/lecturas
```

```bash
docker compose cp repartir.sh primario:/tmp/repartir.sh > /dev/null 2>&1
docker compose exec -T primario bash /tmp/repartir.sh
```

```salida
escribir: primario
leer: 60 conexiones a 2 réplicas y 0 al primario
reparto razonable entre las dos: sí
```

**Ejemplo 3 · Lectura atrasada y caída de una réplica**

```bash
docker compose exec -T primario psql -U postgres -qc "CREATE TABLE pedidos (id int, estado text); INSERT INTO pedidos VALUES (1, 'pendiente')"
sleep 1
docker compose exec -T replica1 psql -U postgres -qAtc "SELECT pg_wal_replay_pause()" > /dev/null
docker compose exec -T primario psql -U postgres -qc "UPDATE pedidos SET estado = 'pagado'"
sleep 1
for s in primario replica1 replica2; do echo "$s: $(docker compose exec -T $s psql -U postgres -Atc 'SELECT estado FROM pedidos')"; done
docker compose exec -T replica1 psql -U postgres -qAtc "SELECT pg_wal_replay_resume()" > /dev/null
docker compose exec -T replica1 psql -U postgres -c "UPDATE pedidos SET estado = 'x'" 2>&1 | head -1
docker compose stop replica2 > /dev/null 2>&1
docker compose exec -T primario bash /tmp/repartir.sh | sed -n 2p
docker compose down -v > /dev/null 2>&1
```

```salida
primario: pagado
replica1: pendiente
replica2: pagado
ERROR:  cannot execute UPDATE in a read-only transaction
leer: 60 conexiones a 1 réplicas y 0 al primario
```

#### Comprueba que funciona

1. En el ejemplo 2, las escrituras van siempre a `primario` y las 60 lecturas se reparten entre las dos réplicas.
2. En el ejemplo 3, `replica1` muestra `pendiente` mientras el primario ya dice `pagado` (lectura atrasada); al caer `replica2`, las 60 lecturas van a la réplica viva.
3. **Rompe y comprueba · 2 min:** antes de `docker compose down -v`, detén también `replica1` y repite `repartir.sh`. Con `prefer-standby` las 60 conexiones caen al primario; cambia a `target_session_attrs=standby` y verás que falla.

**Si no ves eso:** si el contenedor `replica1` no arranca, revisa que `primario.sh` tenga permisos de lectura y que hayas ejecutado `docker compose up -d` dentro de `~/labs/sql/aurora/lecturas`.

**Para ir más allá:** [Conexiones y load_balance_hosts en libpq](https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-PARAMKEYWORDS).

## Autoevaluación del capítulo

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
paso: Solo el primario acepta escrituras, así que una réplica no acelera los INSERT.
paso: Las réplicas descargan las consultas de lectura y sirven como respaldo vivo si cae el primario.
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
paso: Un único servidor detiene el sistema si falla.
paso: Con réplicas listas para promoción, el servicio continúa operando ante la caída de un nodo.
```
