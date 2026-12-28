# Módulo 15: Proyecto final master SQL: tablero analítico completo y auditoría de rendimiento

**Objetivo:** entregar un tablero de ventas verificado, con análisis de clientes y auditoría.

**Vienes de:** [Módulo 14: Replicación y alta disponibilidad en PostgreSQL](/curso/sql/14).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m15 && cd ~/labs/sql/aurora/m15
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m15/tienda.sql`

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

### Tema 1: Tablero ejecutivo: ingresos, ticket medio y participación · Experto · 60 min

#### Explicación

Aquí juntas todo: JOINs, CTE, agregados y ventanas en **una sola fuente de verdad**.

Define antes las reglas: solo pedidos `PAGADO`, precio histórico de `items_pedido` y dinero en centavos enteros.

**Ticket medio** es ingresos divididos entre pedidos, no entre líneas. La participación usa `SUM(...) OVER ()`.

**Entrega:** vista, consulta y una comprobación de que las partes suman el total.

#### Ejemplos

```animacion
sqlx15-tablero
```

`m15/tablero.sql`

```sql
-- Fuente única de verdad: solo pedidos PAGADO y precio histórico congelado en items_pedido
CREATE VIEW ventas_pagadas AS
SELECT p.id AS pedido_id, p.cliente_id, p.fecha, pr.categoria,
       i.cantidad, i.cantidad * i.precio_unitario_centavos AS total
FROM pedidos p
JOIN items_pedido i ON i.pedido_id = p.id
JOIN productos pr   ON pr.id = i.producto_id
WHERE p.estado = 'PAGADO';

WITH por_categoria AS (
  SELECT categoria, SUM(cantidad) AS unidades, SUM(total) AS ingresos FROM ventas_pagadas GROUP BY categoria
)
SELECT categoria, unidades, ingresos,
       ROUND(100.0 * ingresos / SUM(ingresos) OVER (), 1) AS pct
FROM por_categoria ORDER BY ingresos DESC;

-- Ticket medio divide por pedidos distintos, no por líneas, para no sesgar con carritos múltiples
SELECT COUNT(DISTINCT pedido_id) AS pedidos, SUM(total) AS ingresos,
       SUM(total) / COUNT(DISTINCT pedido_id) AS ticket_medio
FROM ventas_pagadas;

SELECT CASE WHEN (SELECT SUM(total) FROM ventas_pagadas) =
                 (SELECT SUM(i.cantidad * i.precio_unitario_centavos) FROM items_pedido i
                  JOIN pedidos p ON p.id = i.pedido_id WHERE p.estado = 'PAGADO')
            THEN 'cuadra' ELSE 'NO CUADRA' END AS control;
```

```bash
sqlite3 -box aurora.db < tablero.sql
```

```salida
┌─────────────┬──────────┬──────────┬──────┐
│  categoria  │ unidades │ ingresos │ pct  │
├─────────────┼──────────┼──────────┼──────┤
│ Equipos     │ 1        │ 250000   │ 61.8 │
│ Pantallas   │ 2        │ 130000   │ 32.1 │
│ Periféricos │ 4        │ 21000    │ 5.2  │
│ Accesorios  │ 1        │ 3500     │ 0.9  │
└─────────────┴──────────┴──────────┴──────┘
┌─────────┬──────────┬──────────────┐
│ pedidos │ ingresos │ ticket_medio │
├─────────┼──────────┼──────────────┤
│ 3       │ 404500   │ 134833       │
└─────────┴──────────┴──────────────┘
┌─────────┐
│ control │
├─────────┤
│ cuadra  │
└─────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el control dice `cuadra`.
2. Añade el ticket medio por mes.
3. **Rompe y comprueba · 2 min:** cambia el `ticket_medio` en `tablero.sql` a `SUM(total) / COUNT(*)` (por línea en vez de por pedido). El resultado baja de `134833` a `67416` (6 líneas en 3 pedidos pagados), un error clásico que subestima el valor real de cada venta.

**Si no ves eso:** si la vista ya existe, repite el punto de partida.

### Tema 2: Retención y recurrencia: RFM simplificado · Experto · 60 min

#### Explicación

**RFM** resume a cada cliente con tres números: **Recencia** (días desde su última compra), **Frecuencia** (cuántas compras) y **Monto** (cuánto gastó).

Parte de `clientes` con `LEFT JOIN`: quien nunca compró también es información.

Usa una fecha de corte fija. Con `'now'` el informe cambiaría cada día y no podrías comprobarlo.

#### Ejemplos

```animacion
sqlx15-rfm
```

`m15/rfm.sql`

```sql
-- Fecha de corte fija para que la recencia sea reproducible en auditorías y pruebas
WITH resumen AS (
  SELECT c.nombre,
         CAST(julianday('2026-03-01') - julianday(MAX(v.fecha)) AS INTEGER) AS recencia_dias,
         COUNT(DISTINCT v.pedido_id) AS frecuencia,
         COALESCE(SUM(v.total), 0)   AS monto
  -- LEFT JOIN desde clientes conserva y clasifica también a quienes nunca compraron
  FROM clientes c LEFT JOIN ventas_pagadas v ON v.cliente_id = c.id
  GROUP BY c.id, c.nombre
)
SELECT *,
       CASE WHEN frecuencia = 0 THEN 'sin compras'
            WHEN frecuencia > 1 THEN 'recurrente'
            ELSE 'una compra' END AS segmento
FROM resumen ORDER BY monto DESC, nombre;
```

```bash
sqlite3 -box aurora.db < rfm.sql
```

```salida
┌────────┬───────────────┬────────────┬────────┬─────────────┐
│ nombre │ recencia_dias │ frecuencia │ monto  │  segmento   │
├────────┼───────────────┼────────────┼────────┼─────────────┤
│ Ana    │ 26            │ 2          │ 270500 │ recurrente  │
│ Sofía  │ 19            │ 1          │ 134000 │ una compra  │
│ Luis   │               │ 0          │ 0      │ sin compras │
│ Mateo  │               │ 0          │ 0      │ sin compras │
└────────┴───────────────┴────────────┴────────┴─────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: hay 4 clientes, también los que no compraron.
2. Cambia `LEFT JOIN` por `JOIN` y mira quién desaparece.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Retención y recurrencia: RFM simplificado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** este tema usa la vista `ventas_pagadas` del tema 1.

### Tema 3: Auditoría final: integridad, plan y entrega · Experto · 60 min

#### Explicación

Antes de entregar, demuestra tres cosas: los datos son **íntegros**, las consultas usan **índices** y alguien más puede repetirlo.

`PRAGMA integrity_check` revisa el archivo y `foreign_key_check` busca filas huérfanas. Con `EXPLAIN QUERY PLAN` mides antes y después de indexar.

**Entrega del proyecto:** los archivos `.sql`, sus salidas y un README que diga cómo reproducirlo.

#### Ejemplos

```animacion
sqlx15-auditoria
```

`m15/auditoria.sql`

```sql
PRAGMA foreign_key_check;          -- sin salida: no hay filas huérfanas
PRAGMA integrity_check;

EXPLAIN QUERY PLAN SELECT id FROM pedidos WHERE cliente_id = 1 AND estado = 'PAGADO';
CREATE INDEX ix_pedidos_cliente ON pedidos (cliente_id, estado);
EXPLAIN QUERY PLAN SELECT id FROM pedidos WHERE cliente_id = 1 AND estado = 'PAGADO';
```

```bash
sqlite3 -box aurora.db < auditoria.sql
```

```salida
┌─────────────────┐
│ integrity_check │
├─────────────────┤
│ ok              │
└─────────────────┘
QUERY PLAN
`--SCAN pedidos
QUERY PLAN
`--SEARCH pedidos USING COVERING INDEX ix_pedidos_cliente (cliente_id=? AND estado=?)
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y compara los dos planes.
2. Desde una carpeta nueva, sigue tu README: debes obtener las mismas cifras.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Auditoría final: integridad, plan y entrega», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `integrity_check` distinto de `ok` indica un archivo dañado: restaura el backup.

## Autoevaluación del capítulo

```practica
id: sql15-ticket
pregunta: El ticket medio divide los ingresos entre el número de ...
texto: pedidos
paso: No entre líneas de pedido.
paso: Respuesta: pedidos.
```

```practica
id: sql15-left
pregunta: ¿Qué JOIN conserva a los clientes sin compras? Responde con dos palabras.
texto: LEFT JOIN
paso: INNER JOIN los elimina.
paso: Respuesta: LEFT JOIN.
```

## Qué sigue

Has terminado SQL. Sigue con la [ruta de cursos](/curso/sql/0) y aplica este tablero a tus propios datos.
