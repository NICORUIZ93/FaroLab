# Módulo 6: Subconsultas, EXISTS y consultas legibles con CTEs (WITH y recursivas)

**Objetivo:** componer consultas complejas en pasos legibles, incluidas las recursivas.

**Vienes de:** [Módulo 5: Combinar tablas a fondo: INNER JOIN, LEFT JOIN, self-join y trampas de multiplicación](/curso/sql/5).

**Sigues con:** [Módulo 7: Funciones de ventana (Window Functions): ranking, acumulados y LAG/LEAD](/curso/sql/7).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m06 && cd ~/labs/sql/aurora/m06
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m06/tienda.sql`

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

### Tema 1: Subconsultas, EXISTS, IN y la trampa de NOT IN · Integración · 45 min

#### Explicación

Una **subconsulta** es un `SELECT` dentro de otro. Puede dar un valor, una lista o responder si hay filas.

`EXISTS` pregunta «¿hay al menos una?». `IN` compara con una lista.

Si la lista de `NOT IN` contiene un `NULL`, **no devuelve nada**: no puede asegurar que el valor no sea ese desconocido. `NOT EXISTS` no sufre ese problema.

#### Ejemplos

```animacion
sqlx06-notin
```

`m06/exists.sql`

```sql
CREATE TABLE destinos (ciudad TEXT);
INSERT INTO destinos VALUES ('Bogotá'), ('Pasto');          -- nadie vive en Pasto

SELECT 'con_not_in' AS forma, COUNT(*) AS sin_clientes FROM destinos
WHERE ciudad NOT IN (SELECT ciudad FROM clientes)
UNION ALL
SELECT 'con_not_exists', COUNT(*) FROM destinos d
WHERE NOT EXISTS (SELECT 1 FROM clientes c WHERE c.ciudad = d.ciudad);

SELECT nombre FROM productos WHERE precio_centavos > (SELECT AVG(precio_centavos) FROM productos);
```

```bash
sqlite3 -box aurora.db < exists.sql
```

```salida
┌────────────────┬──────────────┐
│     forma      │ sin_clientes │
├────────────────┼──────────────┤
│ con_not_in     │ 0            │
│ con_not_exists │ 1            │
└────────────────┴──────────────┘
┌──────────┐
│  nombre  │
├──────────┤
│ Monitor  │
│ Portátil │
└──────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: Mateo no tiene ciudad, y ese `NULL` rompe `NOT IN`.
2. Lista con `EXISTS` los clientes que tienen un pedido pagado.
3. **Rompe y comprueba · 2 min:** añade `WHERE ciudad IS NOT NULL` dentro de la subconsulta de `NOT IN` en `exists.sql`. Al excluir el `NULL` de Mateo, `con_not_in` pasa de `0` a `1` y coincide con `con_not_exists`, demostrando que el único fallo era el valor desconocido.

**Si no ves eso:** dentro de `EXISTS` la subconsulta usa columnas de la consulta de fuera.

### Tema 2: CTEs (WITH): pasos con nombre · Integración · 40 min

#### Explicación

`WITH nombre AS (...)` da nombre a un resultado y lo usa como si fuera una tabla.

Una consulta larga pasa a leerse en orden: primero el total por pedido, luego el total por cliente, al final el filtro.

Una CTE dura lo que dura la consulta.

#### Ejemplos

```animacion
sqlx06-cte
```

`m06/cte.sql`

```sql
-- Preagrega por pedido antes de unir con pedidos para evitar fan-out al sumar por cliente
WITH por_pedido AS (
  SELECT pedido_id, SUM(cantidad * precio_unitario_centavos) AS total
  FROM items_pedido GROUP BY pedido_id
), por_cliente AS (
  SELECT p.cliente_id, SUM(t.total) AS gastado
  FROM pedidos p JOIN por_pedido t ON t.pedido_id = p.id
  -- Excluye pedidos pendientes o cancelados antes de acumular ingresos
  WHERE p.estado = 'PAGADO'
  GROUP BY p.cliente_id
)
SELECT c.nombre, pc.gastado
FROM por_cliente pc JOIN clientes c ON c.id = pc.cliente_id
ORDER BY pc.gastado DESC;
```

```bash
sqlite3 -box aurora.db < cte.sql
```

```salida
┌────────┬─────────┐
│ nombre │ gastado │
├────────┼─────────┤
│ Ana    │ 270500  │
│ Sofía  │ 134000  │
└────────┴─────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Ejecuta solo la primera CTE cambiando la consulta final por `SELECT * FROM por_pedido`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CTEs (WITH): pasos con nombre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** las CTE se separan con coma y solo se escribe `WITH` una vez.

### Tema 3: CTEs recursivas: jerarquías y series · Experto · 50 min

#### Explicación

`WITH RECURSIVE` tiene una parte **base** y otra que se apoya en las filas anteriores, unidas con `UNION ALL`. Se repite hasta que no salen filas nuevas.

Sirve para árboles (categorías, jefes) y para generar series, como todos los meses aunque no tengan ventas.

Sin condición de parada no termina: limita siempre la profundidad.

#### Ejemplos

```animacion
sqlx06-recursiva
```

`m06/recursiva.sql`

```sql
CREATE TABLE categorias (id INTEGER PRIMARY KEY, nombre TEXT, padre_id INTEGER);
INSERT INTO categorias VALUES (1,'Tienda',NULL), (2,'Periféricos',1), (3,'Teclados',2), (4,'Pantallas',1);

WITH RECURSIVE arbol(id, nombre, nivel) AS (
  SELECT id, nombre, 0 FROM categorias WHERE padre_id IS NULL
  UNION ALL
  SELECT c.id, c.nombre, a.nivel + 1 FROM categorias c JOIN arbol a ON c.padre_id = a.id
  WHERE a.nivel < 10                                    -- freno ante ciclos
)
SELECT nombre, nivel FROM arbol ORDER BY nivel, nombre;

WITH RECURSIVE meses(mes) AS (
  SELECT '2026-01-01'
  UNION ALL
  SELECT date(mes, '+1 month') FROM meses WHERE mes < '2026-04-01'
)
SELECT strftime('%Y-%m', m.mes) AS mes, COUNT(p.id) AS pedidos
FROM meses m LEFT JOIN pedidos p ON strftime('%Y-%m', p.fecha) = strftime('%Y-%m', m.mes)
GROUP BY m.mes ORDER BY m.mes;
```

```bash
sqlite3 -box aurora.db < recursiva.sql
```

```salida
┌─────────────┬───────┐
│   nombre    │ nivel │
├─────────────┼───────┤
│ Tienda      │ 0     │
│ Pantallas   │ 1     │
│ Periféricos │ 1     │
│ Teclados    │ 2     │
└─────────────┴───────┘
┌─────────┬─────────┐
│   mes   │ pedidos │
├─────────┼─────────┤
│ 2026-01 │ 2       │
│ 2026-02 │ 2       │
│ 2026-03 │ 1       │
│ 2026-04 │ 0       │
└─────────┴─────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: abril aparece con 0.
2. Añade una subcategoría de «Teclados» y comprueba que sale con nivel 3.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CTEs recursivas: jerarquías y series», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la palabra `RECURSIVE` va una vez, tras `WITH`.

### Tema 4: LATERAL: una subconsulta por cada fila · Experto · 35 min

#### Explicación

Una subconsulta normal en el `FROM` no puede mirar las columnas de las otras tablas. Con **`LATERAL`** sí: se ejecuta **una vez por cada fila** de la izquierda, usando sus valores. Resuelve limpio el «los N mejores de cada grupo», por ejemplo los dos pedidos más altos de cada cliente.

`LEFT JOIN LATERAL ... ON true` conserva a quien no tiene resultados. Para que sea rápido conviene un índice por `(cliente_id, total)`.

#### Ejemplos

```animacion
sqlx-lateral
```

**Preparación** (PostgreSQL en Docker; sirve para todos los temas de PostgreSQL)

```bash
mkdir -p ~/labs/sql/extra && cd ~/labs/sql/extra
docker rm -f ex-pg 2>/dev/null
docker run -d --rm --name ex-pg -e POSTGRES_PASSWORD=practica postgres:18-alpine -c shared_preload_libraries=pg_stat_statements
sleep 5
```

`lateral.sql`

```sql
CREATE TABLE cliente (id int PRIMARY KEY, nombre text);
CREATE TABLE pedido (id int PRIMARY KEY, cliente_id int, total int);
INSERT INTO cliente VALUES (1,'Ana'), (2,'Luis'), (3,'Sofía');
INSERT INTO pedido VALUES (1,1,90), (2,1,300), (3,1,120), (4,2,50);

-- Los 2 pedidos más altos de CADA cliente
SELECT c.nombre, p.id AS pedido, p.total
FROM cliente c
LEFT JOIN LATERAL (
  SELECT id, total FROM pedido
  WHERE cliente_id = c.id          -- usa la fila de fuera
  ORDER BY total DESC LIMIT 2
) p ON true
ORDER BY c.id, p.total DESC;
```

```bash
docker exec ex-pg psql -U postgres -c "drop database if exists p" -c "create database p" -c "drop role if exists app"
docker exec -i ex-pg psql -U postgres -d p -q < lateral.sql
```

```salida
nombre | pedido | total
--------+--------+-------
 Ana    |      2 |   300
 Ana    |      3 |   120
 Luis   |      4 |    50
 Sofía  |        |
(4 rows)
```

#### Comprueba que funciona

1. Ana tiene tres pedidos y salen los dos mayores; Sofía aparece vacía.
2. **Rompe y comprueba · 3 min:** cambia `LEFT JOIN LATERAL` por `JOIN LATERAL`: Sofía, que no tiene pedidos, desaparece.

**Si no ves eso:** el error `invalid reference to FROM-clause entry` significa que falta la palabra `LATERAL`.

## Autoevaluación del capítulo

```practica
id: sql6-notin
pregunta: La lista de un NOT IN contiene un NULL. ¿Cuántas filas devuelve?
texto: 0
paso: Ninguna comparación puede ser verdadera.
paso: Respuesta: 0.
```

```practica
id: sql6-base
pregunta: En una CTE recursiva, ¿con qué operador se unen la parte base y la recursiva?
texto: UNION ALL
paso: Se acumulan filas.
paso: Respuesta: UNION ALL.
```

## Qué sigue

En el [módulo 7](/curso/sql/7) calculas sobre grupos sin perder las filas.
