# Módulo 14: Replicación y alta disponibilidad en PostgreSQL

**Vienes de:** [Módulo 13: Modelado dimensional para analítica: esquema estrella](/curso/sql/13).

**Sigues con:** [Módulo 15: Proyecto final master SQL: tablero analítico completo y auditoría de rendimiento](/curso/sql/15).

Un solo servidor es un único punto de fallo: si se cae, la aplicación se cae. La **replicación** mantiene copias vivas de la base en otros servidores; la **alta disponibilidad** (HA) usa esas copias para seguir operando cuando el principal falla. En PostgreSQL esto se hace con **replicación por streaming** del WAL (el registro de escritura anticipada que ya viste en backups).

> **Nota:** este módulo necesita dos o más servidores PostgreSQL. En este entorno de un solo contenedor no se puede levantar el par primario/réplica; los comandos y la configuración mostrados son los de un montaje real y sirven de referencia para reproducirlo en tus servidores.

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

## Qué sigue

En el **Módulo 15** cierras el curso: el tablero analítico completo con auditoría de rendimiento, ya sobre una base modelada para analítica (módulo 13) y preparada para no caerse (este módulo).

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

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
