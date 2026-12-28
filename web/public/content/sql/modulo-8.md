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
