# Módulo 8: Índices B-Tree, compuestos, covering y lectura de EXPLAIN QUERY PLAN

**Objetivo:** leer el plan de una consulta y crear los índices que de verdad usa.

**Vienes de:** [Módulo 7: Funciones de ventana (Window Functions): ranking, acumulados y LAG/LEAD](/curso/sql/7).

**Sigues con:** [Módulo 9: Transacciones ACID, concurrencia, niveles de aislamiento y deadlocks](/curso/sql/9).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m08 && cd ~/labs/sql/aurora/m08
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m08/tienda.sql`

```sql
-- Precios en centavos enteros para evitar errores de punto flotante; CHECK impide valores negativos
CREATE TABLE productos (
  id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL, categoria TEXT NOT NULL,
  precio_centavos INTEGER NOT NULL CHECK (precio_centavos >= 0), stock INTEGER NOT NULL, descuento_pct INTEGER
);
INSERT INTO productos VALUES
  (1,'TEC-01','Teclado','Periféricos',9000,12,10), (2,'MOU-01','Mouse','Periféricos',4000,30,NULL),
  (3,'MON-01','Monitor','Pantallas',65000,5,0),     (4,'CAB-01','Cable HDMI','Accesorios',1500,0,NULL),
  (5,'LAP-01','Portátil','Equipos',250000,3,5),     (6,'SOP-01','Soporte','Accesorios',3500,8,NULL);

CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, email TEXT UNIQUE, ciudad TEXT);
INSERT INTO clientes VALUES (1,'Ana','ana@example.com','Bogotá'), (2,'Luis','luis@example.com','Medellín'),
  (3,'Sofía','sofia@example.com','Cali'), (4,'Mateo','mateo@example.com',NULL);

CREATE TABLE pedidos (id INTEGER PRIMARY KEY, cliente_id INTEGER NOT NULL REFERENCES clientes(id),
  fecha TEXT NOT NULL, estado TEXT NOT NULL);
INSERT INTO pedidos VALUES (1,1,'2026-01-15','PAGADO'), (2,2,'2026-01-20','PENDIENTE'),
  (3,1,'2026-02-03','PAGADO'), (4,3,'2026-02-10','PAGADO'), (5,1,'2026-03-01','CANCELADO');

-- Precio unitario congelado en la venta; PK compuesta impide duplicar el mismo producto en un pedido
CREATE TABLE items_pedido (pedido_id INTEGER NOT NULL REFERENCES pedidos(id),
  producto_id INTEGER NOT NULL REFERENCES productos(id), cantidad INTEGER NOT NULL,
  precio_unitario_centavos INTEGER NOT NULL, PRIMARY KEY (pedido_id, producto_id));
INSERT INTO items_pedido VALUES (1,1,1,9000), (1,2,2,4000), (2,3,1,65000), (3,5,1,250000),
  (3,6,1,3500), (4,2,1,4000), (4,3,2,65000), (5,4,3,1500);
```

```bash
rm -f aurora.db
sqlite3 aurora.db < tienda.sql
sqlite3 -box aurora.db "SELECT COUNT(*) AS productos FROM productos;"
```

```salida
┌───────────┐
│ productos │
├───────────┤
│ 6         │
└───────────┘
```

## Aprende construyendo

### Tema 1: Índice B-Tree y EXPLAIN QUERY PLAN · Integración · 45 min

#### Explicación

Sin índice, buscar obliga a leer **toda la tabla** (`SCAN`). Un **índice** es una copia ordenada de una columna que permite saltar al dato (`SEARCH`).

`EXPLAIN QUERY PLAN` muestra qué hará el motor sin ejecutar la consulta.

El índice no es gratis: ocupa disco y cada escritura lo actualiza. Créalo para búsquedas reales.

[Laboratorio visual de índices](/visuals/temas/sql/joins-e-indices.html)

#### Ejemplos

```animacion
sqlx08-plan
```

Este capítulo añade 50.000 eventos para que el plan importe.

`m08/eventos.sql`

```sql
CREATE TABLE eventos (id INTEGER PRIMARY KEY, cliente_id INTEGER, tipo TEXT, fecha TEXT, monto INTEGER);
-- Genera 50.000 filas deterministas para que el optimizador prefiera índices frente a SCAN
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 50000)
INSERT INTO eventos
SELECT i, i % 1000, CASE i % 5 WHEN 0 THEN 'compra' ELSE 'visita' END,
       date('2026-01-01', '+' || (i % 365) || ' days'), i % 997
FROM n;
```

```bash
sqlite3 aurora.db < eventos.sql
```

No imprime nada: las 50.000 filas quedaron guardadas.

`m08/plan.sql`

```sql
-- Sin índice sobre cliente_id, SQLite recorre toda la tabla (SCAN)
EXPLAIN QUERY PLAN
SELECT COUNT(*) FROM eventos WHERE cliente_id = 42;

CREATE INDEX ix_eventos_cliente ON eventos (cliente_id);

-- COUNT(*) filtrado solo por la columna indexada se resuelve sin tocar la tabla (COVERING)
EXPLAIN QUERY PLAN
SELECT COUNT(*) FROM eventos WHERE cliente_id = 42;
SELECT COUNT(*) AS del_cliente_42 FROM eventos WHERE cliente_id = 42;
```

```bash
sqlite3 -box aurora.db < plan.sql
```

```salida
QUERY PLAN
`--SCAN eventos
QUERY PLAN
`--SEARCH eventos USING COVERING INDEX ix_eventos_cliente (cliente_id=?)
┌────────────────┐
│ del_cliente_42 │
├────────────────┤
│ 50             │
└────────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y compara los dos planes.
2. Borra el índice con `DROP INDEX` y vuelve a mirar el plan.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Índice B-Tree y EXPLAIN QUERY PLAN», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `eventos.sql` se carga una sola vez; repite el punto de partida si ya existía.

### Tema 2: Índices compuestos y consultas sargables · Experto · 50 min

#### Explicación

Un índice `(cliente_id, fecha)` está ordenado primero por cliente y, dentro, por fecha. Sirve si filtras por `cliente_id`, o por los dos. **Solo por `fecha` no**: es la regla del prefijo izquierdo.

Una condición es **sargable** si el índice puede usarse. Envolver la columna en una función (`substr(fecha,1,7)`) lo impide; escribe un rango.

Orden habitual: primero las columnas con igualdad, después la de rango.

#### Ejemplos

```animacion
sqlx08-compuesto
```

`m08/compuesto.sql`

```sql
DROP INDEX IF EXISTS ix_eventos_cliente;
-- Regla del prefijo izquierdo: columna de igualdad primero y rango después
CREATE INDEX ix_cliente_fecha ON eventos (cliente_id, fecha);

EXPLAIN QUERY PLAN
SELECT * FROM eventos WHERE cliente_id = 42 AND fecha >= '2026-06-01';
EXPLAIN QUERY PLAN
SELECT * FROM eventos WHERE fecha = '2026-06-01';
-- Envolver la columna en una función impide aprovechar el orden del B-Tree (no sargable)
EXPLAIN QUERY PLAN
SELECT * FROM eventos WHERE substr(fecha, 1, 7) = '2026-06';
CREATE INDEX ix_fecha ON eventos (fecha);
EXPLAIN QUERY PLAN
SELECT * FROM eventos WHERE fecha >= '2026-06-01' AND fecha < '2026-07-01';
```

```bash
sqlite3 -box aurora.db < compuesto.sql
```

```salida
QUERY PLAN
`--SEARCH eventos USING INDEX ix_cliente_fecha (cliente_id=? AND fecha>?)
QUERY PLAN
`--SCAN eventos
QUERY PLAN
`--SCAN eventos
QUERY PLAN
`--SEARCH eventos USING INDEX ix_fecha (fecha>? AND fecha<?)
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y lee los cuatro planes en orden.
2. Explica por qué el segundo no usa el índice compuesto.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Índices compuestos y consultas sargables», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** con estadísticas (`ANALYZE`) el motor puede elegir otro plan válido.

### Tema 3: Covering index: responder sin tocar la tabla · Experto · 40 min

#### Explicación

Si el índice contiene **todas** las columnas que pide la consulta, el motor no necesita ir a la tabla: el plan dice `COVERING INDEX`.

Por eso `SELECT *` sale caro: obliga a leer la fila entera.

No metas todas las columnas en un índice; hazlo para las pocas consultas muy frecuentes.

#### Ejemplos

```animacion
sqlx08-covering
```

`m08/covering.sql`

```sql
EXPLAIN QUERY PLAN
SELECT fecha, monto FROM eventos WHERE cliente_id = 42;
-- Incluir todas las columnas del SELECT y WHERE evita saltar del índice a la tabla
CREATE INDEX ix_cubre ON eventos (cliente_id, fecha, monto);
EXPLAIN QUERY PLAN
SELECT fecha, monto FROM eventos WHERE cliente_id = 42;
```

```bash
sqlite3 -box aurora.db < covering.sql
```

```salida
QUERY PLAN
`--SEARCH eventos USING INDEX ix_cliente_fecha (cliente_id=?)
QUERY PLAN
`--SEARCH eventos USING COVERING INDEX ix_cubre (cliente_id=?)
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** cambia la última consulta a `SELECT *`. Desaparece `COVERING`.

**Si no ves eso:** ejecuta antes los temas 1 y 2, que crean los índices anteriores.

### Tema 4: VACUUM y el espacio muerto · Experto · 40 min

#### Explicación

PostgreSQL no sobrescribe una fila al actualizarla: crea una **versión nueva** y la vieja queda **muerta** (así quien está leyendo no se bloquea). Si nadie limpia, la tabla crece sin parar y las consultas se vuelven lentas.

**`VACUUM`** marca ese espacio como reutilizable. El **autovacuum** lo hace solo; aquí está apagado para verlo. `VACUUM` no suele devolver disco al sistema: `VACUUM FULL` sí, pero **bloquea la tabla** y no se usa a la ligera. Una transacción abierta durante horas impide limpiar.

#### Ejemplos

```animacion
sqlx-vacuum
```

**Preparación** (con el contenedor `ex-pg` encendido, carpeta `vacuum`)

```bash
mkdir -p ~/labs/sql/extra && cd ~/labs/sql/extra
docker rm -f ex-pg 2>/dev/null
docker run -d --rm --name ex-pg -e POSTGRES_PASSWORD=practica postgres:18-alpine -c shared_preload_libraries=pg_stat_statements
sleep 5
```

`vacuum.sql`

```sql
CREATE TABLE evento (id int, dato text) WITH (autovacuum_enabled = false);
INSERT INTO evento SELECT g, repeat('x', 100) FROM generate_series(1, 50000) g;
SELECT pg_size_pretty(pg_relation_size('evento')) AS inicial;
UPDATE evento SET dato = repeat('y', 100);
SELECT pg_size_pretty(pg_relation_size('evento')) AS tras_actualizar;
VACUUM evento;
UPDATE evento SET dato = repeat('z', 100);
SELECT pg_size_pretty(pg_relation_size('evento')) AS con_vacuum;
```

```bash
docker exec ex-pg psql -U postgres -c "drop database if exists p" -c "create database p" -c "drop role if exists app"
docker exec -i ex-pg psql -U postgres -d p -q < vacuum.sql
```

```salida
inicial
---------
 6904 kB
(1 row)

 tras_actualizar
-----------------
 13 MB
(1 row)

 con_vacuum
------------
 13 MB
(1 row)
```

#### Comprueba que funciona

1. De 6,9 MB pasa a 13 MB al actualizar, y tras `VACUUM` la siguiente actualización ya no la hace crecer.
2. **Rompe y comprueba · 3 min:** borra la línea `VACUUM evento;`: el tamaño final sube a unos 20 MB en lugar de quedarse en 13.

**Si no ves eso:** las cifras exactas pueden variar un poco; lo importante es que la tercera no crezca.

### Tema 5: Encontrar consultas lentas con pg_stat_statements · Experto · 40 min

#### Explicación

`EXPLAIN` analiza **una** consulta que ya sospechas. Para saber **cuáles** gastan el tiempo del servidor está la extensión **`pg_stat_statements`**: agrupa las consultas iguales (cambia los valores por `$1`) y suma llamadas y tiempo.

Se empieza por la de mayor tiempo **total**, no por la más lenta aislada: una consulta de 5 ms llamada un millón de veces pesa más. Necesita cargarse al arrancar (`shared_preload_libraries`).

#### Ejemplos

```animacion
sqlx-pgss
```

**Preparación** (con el contenedor `ex-pg` encendido, carpeta `lentas`)

```bash
mkdir -p ~/labs/sql/extra && cd ~/labs/sql/extra
docker rm -f ex-pg 2>/dev/null
docker run -d --rm --name ex-pg -e POSTGRES_PASSWORD=practica postgres:18-alpine -c shared_preload_libraries=pg_stat_statements
sleep 5
```

`lentas.sql`

```sql
CREATE EXTENSION pg_stat_statements;
CREATE TABLE cliente (id int, ciudad text);
INSERT INTO cliente SELECT g, 'c' || (g % 500) FROM generate_series(1, 200000) g;
SELECT pg_stat_statements_reset() \g /dev/null

SELECT count(*) FROM cliente WHERE ciudad = 'c7' \g /dev/null
SELECT count(*) FROM cliente WHERE ciudad = 'c9' \g /dev/null
SELECT count(*) FROM cliente WHERE id = 5 \g /dev/null

SELECT calls, round(total_exec_time) > 0 AS tardo, query
FROM pg_stat_statements
WHERE query LIKE '%FROM cliente%'
ORDER BY total_exec_time DESC;
```

```bash
docker exec ex-pg psql -U postgres -c "drop database if exists p" -c "create database p" -c "drop role if exists app"
docker exec -i ex-pg psql -U postgres -d p -q < lentas.sql
```

```salida
calls | tardo |                     query
-------+-------+------------------------------------------------
     2 | t     | SELECT count(*) FROM cliente WHERE ciudad = $1
     1 | t     | SELECT count(*) FROM cliente WHERE id = $1
(2 rows)
```

#### Comprueba que funciona

1. Las dos búsquedas por ciudad aparecen como una sola con 2 llamadas, arriba.
2. **Rompe y comprueba · 3 min:** agrega otra línea `SELECT count(*) FROM cliente WHERE ciudad = 'c1' \g /dev/null`: la primera fila pasa a 3 llamadas.

**Si no ves eso:** si dice que debe cargarse con `shared_preload_libraries`, vuelve a crear el contenedor con la orden de la preparación.

## Autoevaluación del capítulo

```practica
id: sql8-prefijo
pregunta: Con un índice (a, b), ¿sirve para filtrar solo por b? Responde sí o no.
texto: no
paso: El índice está ordenado primero por a.
paso: Respuesta: no.
```

```practica
id: sql8-scan
pregunta: ¿Qué palabra del plan indica que se recorre toda la tabla?
texto: SCAN
paso: SEARCH usa el índice.
paso: Respuesta: SCAN.
```

## Qué sigue

En el [módulo 9](/curso/sql/9) varias conexiones escriben a la vez.
