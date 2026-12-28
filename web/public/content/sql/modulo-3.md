# Módulo 3: Resumir datos con agregaciones: COUNT, SUM, AVG, GROUP BY y HAVING

**Objetivo:** convertir filas sueltas en reportes por grupo.

**Vienes de:** [Módulo 2: El misterio de NULL, funciones de texto/fecha y lógica con CASE](/curso/sql/2).

**Sigues con:** [Módulo 4: Diseño relacional desde cero: normalización (1FN–3FN) y claves foráneas](/curso/sql/4).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m03 && cd ~/labs/sql/aurora/m03
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m03/tienda.sql`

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

### Tema 1: COUNT, SUM, AVG, MIN y MAX · Aplicación · 40 min

#### Explicación

Una **agregación** convierte muchas filas en un valor.

`COUNT(*)` cuenta filas. `COUNT(columna)` cuenta las que **no** son `NULL`. `SUM`, `AVG`, `MIN` y `MAX` también ignoran los `NULL`.

Por eso `AVG(descuento_pct)` promedia solo los que tienen descuento. Si sin descuento significa 0, dilo con `COALESCE`.

Sobre cero filas, `SUM` da `NULL`, no 0.

#### Ejemplos

```animacion
sqlx03-conteo
```

`m03/agregados.sql`

```sql
-- COUNT(col) y AVG(col) ignoran NULL; COALESCE(col, 0) hace explícito si ausencia significa 0
SELECT COUNT(*) AS filas, COUNT(descuento_pct) AS con_descuento FROM productos;
SELECT AVG(descuento_pct) AS promedio_de_los_que_tienen,
       AVG(COALESCE(descuento_pct, 0)) AS promedio_de_todos FROM productos;
SELECT MIN(precio_centavos) AS menor, MAX(precio_centavos) AS mayor,
       SUM(precio_centavos * stock) / 100.0 AS valor_inventario FROM productos;
-- Sobre cero filas, SUM devuelve NULL y no 0; COALESCE preserva el contrato numérico
SELECT SUM(stock) AS suma, COALESCE(SUM(stock), 0) AS suma_segura FROM productos WHERE categoria = 'Nada';
```

```bash
sqlite3 -box aurora.db < agregados.sql
```

```salida
┌───────┬───────────────┐
│ filas │ con_descuento │
├───────┼───────────────┤
│ 6     │ 3             │
└───────┴───────────────┘
┌────────────────────────────┬───────────────────┐
│ promedio_de_los_que_tienen │ promedio_de_todos │
├────────────────────────────┼───────────────────┤
│ 5.0                        │ 2.5               │
└────────────────────────────┴───────────────────┘
┌───────┬────────┬──────────────────┐
│ menor │ mayor  │ valor_inventario │
├───────┼────────┼──────────────────┤
│ 1500  │ 250000 │ 13310.0          │
└───────┴────────┴──────────────────┘
┌──────┬─────────────┐
│ suma │ suma_segura │
├──────┼─────────────┤
│      │ 0           │
└──────┴─────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y compara los dos promedios.
2. Cuenta cuántos clientes tienen ciudad.
3. **Rompe y comprueba · 2 min:** quita `COALESCE(..., 0)` en `AVG(COALESCE(descuento_pct, 0))` y en `COALESCE(SUM(stock), 0)` de `agregados.sql`. El promedio sube de `2.5` a `5.0` al ignorar los 3 productos sin descuento, y la suma sobre `'Nada'` vuelve a salir vacía (`NULL`) en vez de `0`.

**Si no ves eso:** una celda vacía es `NULL`.

### Tema 2: Agrupar con GROUP BY · Aplicación · 45 min

#### Explicación

`GROUP BY` hace un grupo por cada valor distinto y calcula la agregación **dentro de cada uno**.

Regla: cada columna del `SELECT` está en el `GROUP BY` o va dentro de una agregación. SQLite permite saltársela y devuelve un valor cualquiera; PostgreSQL lo rechaza.

Para agrupar por mes, agrupa por la expresión que lo calcula.

#### Ejemplos

```animacion
sqlx03-grupos
```

`m03/grupos.sql`

```sql
-- Segundo criterio por categoria desempata grupos con las mismas unidades de forma determinista
SELECT categoria, COUNT(*) AS productos, SUM(stock) AS unidades
FROM productos GROUP BY categoria ORDER BY unidades DESC, categoria;

-- WHERE filtra pedidos no pagados antes de agrupar para reducir trabajo y evitar grupos vacíos
SELECT strftime('%Y-%m', fecha) AS mes, COUNT(*) AS pedidos
FROM pedidos WHERE estado = 'PAGADO' GROUP BY mes ORDER BY mes;
```

```bash
sqlite3 -box aurora.db < grupos.sql
```

```salida
┌─────────────┬───────────┬──────────┐
│  categoria  │ productos │ unidades │
├─────────────┼───────────┼──────────┤
│ Periféricos │ 2         │ 42       │
│ Accesorios  │ 2         │ 8        │
│ Pantallas   │ 1         │ 5        │
│ Equipos     │ 1         │ 3        │
└─────────────┴───────────┴──────────┘
┌─────────┬─────────┐
│   mes   │ pedidos │
├─────────┼─────────┤
│ 2026-01 │ 1       │
│ 2026-02 │ 2       │
└─────────┴─────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Agrupa los pedidos por `estado`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Agrupar con GROUP BY», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** una categoría sin productos no aparece: no hay filas que agrupar.

### Tema 3: WHERE frente a HAVING · Aplicación · 40 min

#### Explicación

`WHERE` filtra **filas antes** de agrupar. `HAVING` filtra **grupos después**.

Una condición sobre una columna suelta va en `WHERE`; una sobre una agregación, en `HAVING`.

Filtrar pronto es más barato: se agrupan menos filas.

#### Ejemplos

```animacion
sqlx03-having
```

`m03/having.sql`

```sql
SELECT categoria, SUM(stock) AS unidades FROM productos
WHERE precio_centavos < 100000          -- filas: fuera los equipos caros
GROUP BY categoria
HAVING SUM(stock) > 5                   -- grupos: solo con existencias
ORDER BY unidades DESC;

SELECT categoria FROM productos WHERE SUM(stock) > 5 GROUP BY categoria;   -- error a propósito
```

```bash
sqlite3 -box aurora.db < having.sql
```

```salida
┌─────────────┬──────────┐
│  categoria  │ unidades │
├─────────────┼──────────┤
│ Periféricos │ 42       │
│ Accesorios  │ 8        │
└─────────────┴──────────┘
Parse error near line 7: misuse of aggregate: SUM()
  SELECT categoria FROM productos WHERE SUM(stock) > 5 GROUP BY categoria;   -- 
                          error here ---^
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el error del final es intencionado.
2. Lista las categorías con más de un producto.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «WHERE frente a HAVING», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el orden es `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`.

## Autoevaluación del capítulo

```practica
id: sql3-count
pregunta: La tabla tiene 6 filas y 3 con descuento NULL. ¿Cuánto da COUNT(descuento_pct)?
texto: 3
paso: COUNT de una columna ignora NULL.
paso: 6 menos 3.
```

```practica
id: sql3-having
pregunta: ¿Qué cláusula filtra por SUM(stock)?
texto: HAVING
paso: Es una condición sobre el grupo.
paso: Respuesta: HAVING.
```

## Qué sigue

En el [módulo 4](/curso/sql/4) diseñas tablas relacionadas.
