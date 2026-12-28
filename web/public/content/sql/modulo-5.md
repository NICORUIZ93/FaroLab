# Módulo 5: Combinar tablas a fondo: INNER JOIN, LEFT JOIN, self-join y trampas de multiplicación

**Objetivo:** volver a unir las tablas sin perder filas ni inflar totales.

**Vienes de:** [Módulo 4: Diseño relacional desde cero: normalización (1FN–3FN) y claves foráneas](/curso/sql/4).

**Sigues con:** [Módulo 6: Subconsultas, EXISTS y consultas legibles con CTEs (WITH y recursivas)](/curso/sql/6).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m05 && cd ~/labs/sql/aurora/m05
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m05/tienda.sql`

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

### Tema 1: INNER JOIN de varias tablas · Aplicación · 45 min

#### Explicación

`JOIN` combina filas de dos tablas cuando se cumple la condición de `ON`, casi siempre clave foránea igual a clave primaria.

`INNER JOIN` solo devuelve las parejas que **existen** en ambos lados.

Usa alias cortos (`p`, `c`) y escribe siempre de qué tabla viene cada columna. Si olvidas el `ON`, obtienes todas las combinaciones.

[Laboratorio visual de JOIN e índices](/visuals/temas/sql/joins-e-indices.html)

#### Ejemplos

```animacion
sqlx05-inner
```

`m05/factura.sql`

```sql
SELECT c.nombre AS cliente, pr.nombre AS producto, i.cantidad,
       i.cantidad * i.precio_unitario_centavos AS subtotal
FROM pedidos p
JOIN clientes c      ON c.id = p.cliente_id
JOIN items_pedido i  ON i.pedido_id = p.id
JOIN productos pr    ON pr.id = i.producto_id
WHERE p.id = 1;

SELECT COUNT(*) AS sin_on FROM clientes, pedidos;      -- todas las combinaciones
```

```bash
sqlite3 -box aurora.db < factura.sql
```

```salida
┌─────────┬──────────┬──────────┬──────────┐
│ cliente │ producto │ cantidad │ subtotal │
├─────────┼──────────┼──────────┼──────────┤
│ Ana     │ Teclado  │ 1        │ 9000     │
│ Ana     │ Mouse    │ 2        │ 8000     │
└─────────┴──────────┴──────────┴──────────┘
┌────────┐
│ sin_on │
├────────┤
│ 20     │
└────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: 4 clientes por 5 pedidos dan 20 combinaciones.
2. Muestra la factura del pedido 3.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «INNER JOIN de varias tablas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** «ambiguous column name» significa que falta el alias delante.

### Tema 2: LEFT JOIN y encontrar lo que falta · Aplicación · 40 min

#### Explicación

`LEFT JOIN` conserva **todas** las filas de la izquierda; donde no hay pareja, las columnas de la derecha quedan en `NULL`.

Filtrar `WHERE derecha.id IS NULL` devuelve las que no tienen pareja: el *anti-join*.

Cuidado: una condición sobre la tabla derecha en `WHERE` convierte el `LEFT JOIN` en `INNER`. Ponla en el `ON`.

#### Ejemplos

```animacion
sqlx05-left
```

`m05/left.sql`

```sql
-- Anti-join: la columna derecha solo es NULL cuando no existe pareja en pedidos
SELECT c.nombre AS sin_pedidos FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.id IS NULL;

-- Filtrar la tabla derecha en WHERE descarta los NULL y degrada el LEFT JOIN a INNER JOIN
SELECT 'con_where' AS forma, COUNT(DISTINCT c.id) AS clientes
FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id WHERE p.estado = 'PAGADO'
UNION ALL
SELECT 'con_on', COUNT(DISTINCT c.id)
FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.estado = 'PAGADO';
```

```bash
sqlite3 -box aurora.db < left.sql
```

```salida
┌─────────────┐
│ sin_pedidos │
├─────────────┤
│ Mateo       │
└─────────────┘
┌───────────┬──────────┐
│   forma   │ clientes │
├───────────┼──────────┤
│ con_where │ 2        │
│ con_on    │ 4        │
└───────────┴──────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Encuentra los productos que nunca se han vendido.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «LEFT JOIN y encontrar lo que falta», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba con una columna que nunca sea `NULL`, como el `id`.

### Tema 3: Multiplicación de totales (fan-out) y self-join · Integración · 50 min

#### Explicación

Si unes un pedido con sus ítems, la fila del pedido se **repite** por cada ítem. Sumar entonces una columna del pedido la cuenta varias veces.

Regla: agrega **antes** de unir, o suma solo columnas del lado «muchos».

Un **self-join** une una tabla consigo misma con dos alias: por ejemplo, empleados y sus jefes.

#### Ejemplos

```animacion
sqlx05-fanout
```

`m05/fanout.sql`

```sql
CREATE TABLE envios (pedido_id INTEGER, envio INTEGER);
INSERT INTO envios VALUES (1, 1000);

-- Unir 1:N antes de sumar multiplica e.envio por cada ítem del pedido (fan-out)
SELECT 'inflado' AS forma, SUM(e.envio) AS envio
FROM envios e JOIN items_pedido i ON i.pedido_id = e.pedido_id
UNION ALL
-- Preagregar items_pedido a una fila por pedido conserva el grano de envios
SELECT 'correcto', SUM(e.envio)
FROM envios e
JOIN (SELECT pedido_id, SUM(cantidad) AS unidades FROM items_pedido GROUP BY pedido_id) t
  ON t.pedido_id = e.pedido_id;

CREATE TABLE empleados (id INTEGER PRIMARY KEY, nombre TEXT, jefe_id INTEGER);
INSERT INTO empleados VALUES (1, 'Marta', NULL), (2, 'Iván', 1), (3, 'Rosa', 1);
SELECT e.nombre AS empleado, j.nombre AS jefe
FROM empleados e LEFT JOIN empleados j ON j.id = e.jefe_id;
```

```bash
sqlite3 -box aurora.db < fanout.sql
```

```salida
┌──────────┬───────┐
│  forma   │ envio │
├──────────┼───────┤
│ inflado  │ 2000  │
│ correcto │ 1000  │
└──────────┴───────┘
┌──────────┬───────┐
│ empleado │ jefe  │
├──────────┼───────┤
│ Marta    │       │
│ Iván     │ Marta │
│ Rosa     │ Marta │
└──────────┴───────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el pedido 1 tiene dos ítems y por eso el envío salía doble.
2. Muestra solo quienes dependen de Marta.
3. **Rompe y comprueba · 2 min:** añade otro ítem al pedido 1 en una copia de prueba y vuelve a ejecutar `fanout.sql`. La consulta `inflado` sube a `3000` (un envío extra por cada ítem), mientras que `correcto` permanece en `1000` porque preagrega antes de unir.

**Si no ves eso:** borra `aurora.db` y repite el punto de partida.

## Autoevaluación del capítulo

```practica
id: sql5-left
pregunta: ¿Qué JOIN conserva las filas sin pareja de la tabla izquierda?
texto: LEFT JOIN
paso: INNER las descarta.
paso: Respuesta: LEFT JOIN.
```

```practica
id: sql5-fanout
pregunta: Un pedido con envío 1000 tiene 3 ítems. Si unes y sumas el envío, ¿cuánto sale?
texto: 3000
paso: La fila del pedido se repite 3 veces.
paso: 3 por 1000.
```

## Qué sigue

En el [módulo 6](/curso/sql/6) anidas consultas y las nombras.
