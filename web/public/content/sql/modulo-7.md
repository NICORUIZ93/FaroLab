# Módulo 7: Funciones de ventana (Window Functions): ranking, acumulados y LAG/LEAD

**Objetivo:** calcular rankings, acumulados y comparaciones sin perder el detalle.

**Vienes de:** [Módulo 6: Subconsultas, EXISTS y consultas legibles con CTEs (WITH y recursivas)](/curso/sql/6).

**Sigues con:** [Módulo 8: Índices B-Tree, compuestos, covering y lectura de EXPLAIN QUERY PLAN](/curso/sql/8).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m07 && cd ~/labs/sql/aurora/m07
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m07/tienda.sql`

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

### Tema 1: OVER (PARTITION BY): agregar sin colapsar filas · Integración · 40 min

#### Explicación

`GROUP BY` deja una fila por grupo. Una **función de ventana** calcula sobre el grupo y **conserva cada fila**.

`SUM(x) OVER (PARTITION BY categoria)` pone en cada fila el total de su categoría. `OVER ()` vacío usa todo el resultado.

Se calculan después de `WHERE` y `GROUP BY`, así que no puedes filtrar por ellas en `WHERE`: envuelve la consulta en una CTE.

#### Ejemplos

```animacion
sqlx07-over
```

`m07/ventana.sql`

```sql
-- OVER calcula sobre la partición sin colapsar filas; 100.0 evita truncar el porcentaje entero
SELECT nombre, categoria, stock,
       SUM(stock) OVER (PARTITION BY categoria)          AS de_su_categoria,
       -- OVER () vacío abarca todo el conjunto tras aplicar WHERE/GROUP BY
       ROUND(100.0 * stock / SUM(stock) OVER (), 1)      AS pct_total
FROM productos
ORDER BY categoria, nombre;
```

```bash
sqlite3 -box aurora.db < ventana.sql
```

```salida
┌────────────┬─────────────┬───────┬─────────────────┬───────────┐
│   nombre   │  categoria  │ stock │ de_su_categoria │ pct_total │
├────────────┼─────────────┼───────┼─────────────────┼───────────┤
│ Cable HDMI │ Accesorios  │ 0     │ 8               │ 0.0       │
│ Soporte    │ Accesorios  │ 8     │ 8               │ 13.8      │
│ Portátil   │ Equipos     │ 3     │ 3               │ 5.2       │
│ Monitor    │ Pantallas   │ 5     │ 5               │ 8.6       │
│ Mouse      │ Periféricos │ 30    │ 42              │ 51.7      │
│ Teclado    │ Periféricos │ 12    │ 42              │ 20.7      │
└────────────┴─────────────┴───────┴─────────────────┴───────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: siguen las 6 filas.
2. Añade `AVG(precio_centavos) OVER (PARTITION BY categoria)`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «OVER (PARTITION BY): agregar sin colapsar filas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** las ventanas existen en SQLite desde la versión 3.25.

### Tema 2: Top N por grupo: ROW_NUMBER, RANK y DENSE_RANK · Integración · 45 min

#### Explicación

Las tres numeran filas dentro de cada partición según `ORDER BY`. Se diferencian en los **empates**.

`ROW_NUMBER` da números distintos; `RANK` repite y **salta**; `DENSE_RANK` repite sin saltar.

Para el Top 2 de cada grupo, numera en una CTE y filtra fuera. Con `ROW_NUMBER` añade un desempate para que el resultado no cambie entre ejecuciones.

#### Ejemplos

```animacion
sqlx07-rank
```

`m07/ranking.sql`

```sql
CREATE TEMP TABLE ventas (vendedor TEXT, equipo TEXT, monto INTEGER);
INSERT INTO ventas VALUES ('Ana','norte',90), ('Beto','norte',90), ('Caro','sur',80), ('Dani','norte',70);

-- Segundo criterio (vendedor) en ROW_NUMBER fija un desempate determinista entre ejecuciones
SELECT vendedor, monto,
       ROW_NUMBER() OVER (ORDER BY monto DESC, vendedor) AS row_number,
       RANK()       OVER (ORDER BY monto DESC)           AS rank,
       DENSE_RANK() OVER (ORDER BY monto DESC)           AS dense_rank
FROM ventas;

-- Las funciones de ventana no pueden usarse en WHERE; la CTE permite filtrar puesto = 1 fuera
WITH numeradas AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY equipo ORDER BY monto DESC, vendedor) AS puesto FROM ventas
)
SELECT equipo, vendedor, monto FROM numeradas WHERE puesto = 1;
```

```bash
sqlite3 -box aurora.db < ranking.sql
```

```salida
┌──────────┬───────┬────────────┬──────┬────────────┐
│ vendedor │ monto │ row_number │ rank │ dense_rank │
├──────────┼───────┼────────────┼──────┼────────────┤
│ Ana      │ 90    │ 1          │ 1    │ 1          │
│ Beto     │ 90    │ 2          │ 1    │ 1          │
│ Caro     │ 80    │ 3          │ 3    │ 2          │
│ Dani     │ 70    │ 4          │ 4    │ 3          │
└──────────┴───────┴────────────┴──────┴────────────┘
┌────────┬──────────┬───────┐
│ equipo │ vendedor │ monto │
├────────┼──────────┼───────┤
│ norte  │ Ana      │ 90    │
│ sur    │ Caro     │ 80    │
└────────┴──────────┴───────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y mira la fila de Caro: 3, 3 y 2.
2. Cambia a Top 2 por equipo.
3. **Rompe y comprueba · 2 min:** en la CTE `numeradas` de `ranking.sql`, cambia `ROW_NUMBER()` por `RANK()` y quita `, vendedor` del `ORDER BY`. Como Ana y Beto empatan con `90` en `norte`, ahora salen 3 filas en lugar de 2; decide siempre si un empate debe incluir a todos.

**Si no ves eso:** `TEMP` borra la tabla al cerrar, por eso puedes repetirlo.

### Tema 3: Acumulados, LAG y LEAD · Experto · 45 min

#### Explicación

`SUM(x) OVER (ORDER BY fecha)` es un **acumulado**: cada fila suma las anteriores y ella.

`LAG` mira la fila anterior y `LEAD` la siguiente; sirven para variaciones. La primera fila no tiene anterior y da `NULL`.

El marco por defecto junta las filas **empatadas** en el orden. Para un acumulado fila a fila usa `ROWS UNBOUNDED PRECEDING` y un orden único.

#### Ejemplos

```animacion
sqlx07-lag
```

`m07/acumulado.sql`

```sql
-- Preagrega por mes para garantizar una clave única antes de calcular acumulados y LAG
WITH mensual AS (
  SELECT strftime('%Y-%m', p.fecha) AS mes, SUM(i.cantidad * i.precio_unitario_centavos) AS total
  FROM pedidos p JOIN items_pedido i ON i.pedido_id = p.id
  WHERE p.estado = 'PAGADO'
  GROUP BY mes
)
SELECT mes, total,
       -- ROWS UNBOUNDED PRECEDING acumula fila a fila en vez de agrupar empates del marco RANGE
       SUM(total) OVER (ORDER BY mes ROWS UNBOUNDED PRECEDING) AS acumulado,
       total - LAG(total) OVER (ORDER BY mes)                  AS variacion
FROM mensual;
```

```bash
sqlite3 -box aurora.db < acumulado.sql
```

```salida
┌─────────┬────────┬───────────┬───────────┐
│   mes   │ total  │ acumulado │ variacion │
├─────────┼────────┼───────────┼───────────┤
│ 2026-01 │ 17000  │ 17000     │           │
│ 2026-02 │ 387500 │ 404500    │ 370500    │
└─────────┴────────┴───────────┴───────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: enero no tiene variación.
2. Añade `LEAD(total)` para ver el mes siguiente.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Acumulados, LAG y LEAD», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** solo cuentan los pedidos pagados.

## Autoevaluación del capítulo

```practica
id: sql7-rank
pregunta: Dos filas empatan en el puesto 1. ¿Qué número da RANK a la siguiente?
texto: 3
paso: RANK salta los puestos ocupados.
paso: 1, 1 y luego 3.
```

```practica
id: sql7-lag
pregunta: ¿Qué función mira la fila anterior?
texto: LAG
paso: LEAD mira hacia delante.
paso: Respuesta: LAG.
```

## Qué sigue

En el [módulo 8](/curso/sql/8) haces que las consultas sean rápidas.
