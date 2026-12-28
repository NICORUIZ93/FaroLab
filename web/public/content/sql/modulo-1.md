# Módulo 1: Filtrar, ordenar y paginar resultados: WHERE, ORDER BY y LIMIT

**Objetivo:** quedarte solo con las filas que necesitas, en el orden correcto y por páginas.

**Vienes de:** [Módulo 0: Qué es una base de datos, tablas y tus primeros datos en SQLite](/curso/sql/0).

**Sigues con:** [Módulo 2: El misterio de NULL, funciones de texto/fecha y lógica con CASE](/curso/sql/2).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m01 && cd ~/labs/sql/aurora/m01
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m01/tienda.sql`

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

### Tema 1: Condiciones con WHERE, AND, OR y paréntesis · Fundamentos · 40 min

#### Explicación

`WHERE` deja pasar solo las filas cuya condición es verdadera. Se combinan con `AND`, `OR` y `NOT`.

![Orden lógico de ejecución de una consulta SQL](/content/figures/editorial/sql-orden-ejecucion.svg)

Observa que aunque escribas SELECT primero, el motor SQL ejecuta FROM y WHERE antes de agrupar y proyectar columnas.

`AND` se evalúa **antes** que `OR`. Sin paréntesis, `a OR b AND c` significa `a OR (b AND c)`. Ponlos siempre que mezcles.

Atajos: `BETWEEN` (rango que incluye los extremos), `IN` (lista) y `LIKE` (`%` cualquier texto, `_` un carácter).

#### Ejemplos

```animacion
sqlx01-parentesis
```

`m01/filtros.sql`

```sql
-- Sin paréntesis, AND une más fuerte que OR y deja pasar 'Periféricos' sin filtrar stock ni precio
SELECT group_concat(nombre, ', ') AS sin_parentesis FROM productos
WHERE categoria = 'Periféricos' OR categoria = 'Accesorios' AND stock > 0 AND precio_centavos < 5000;

-- Los paréntesis agrupan el OR para aplicar el filtro de stock y precio a ambas categorías
SELECT group_concat(nombre, ', ') AS con_parentesis FROM productos
WHERE (categoria = 'Periféricos' OR categoria = 'Accesorios') AND stock > 0 AND precio_centavos < 5000;

SELECT nombre, precio_centavos FROM productos WHERE precio_centavos BETWEEN 4000 AND 9000;
SELECT nombre FROM productos WHERE categoria IN ('Equipos', 'Pantallas');
SELECT nombre FROM productos WHERE sku LIKE 'M__-%';
```

```bash
sqlite3 -box aurora.db < filtros.sql
```

```salida
┌─────────────────────────┐
│     sin_parentesis      │
├─────────────────────────┤
│ Teclado, Mouse, Soporte │
└─────────────────────────┘
┌────────────────┐
│ con_parentesis │
├────────────────┤
│ Mouse, Soporte │
└────────────────┘
┌─────────┬─────────────────┐
│ nombre  │ precio_centavos │
├─────────┼─────────────────┤
│ Teclado │ 9000            │
│ Mouse   │ 4000            │
└─────────┴─────────────────┘
┌──────────┐
│  nombre  │
├──────────┤
│ Monitor  │
│ Portátil │
└──────────┘
┌─────────┐
│ nombre  │
├─────────┤
│ Mouse   │
│ Monitor │
└─────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y explica por qué el Teclado (9000) sale sin paréntesis y no con ellos.
2. Busca los productos sin stock o de más de 50.000 centavos.
3. **Rompe y comprueba · 2 min:** cambia `AND stock > 0` por `OR stock = 0` en la consulta con paréntesis de `filtros.sql`. Como `AND` tiene mayor precedencia que `OR`, vuelven a colarse `Teclado` y `Cable HDMI` aunque superen 5000 centavos o estén agotados.

**Si no ves eso:** comprueba las comillas simples alrededor de los textos.

### Tema 2: Ordenar y paginar · Fundamentos · 40 min

#### Explicación

Sin `ORDER BY` el orden de las filas **no está garantizado**. `ASC` sube y `DESC` baja; con varios criterios, el segundo desempata.

`LIMIT n OFFSET m` salta `m` filas y devuelve `n`: la base de la paginación.

Para paginar de forma estable, el orden debe terminar en una columna única como `id`. Con millones de filas, `OFFSET` lee y descarta: es más rápido pedir «los siguientes a este valor».

#### Ejemplos

```animacion
sqlx01-orden
```

`m01/orden.sql`

```sql
SELECT nombre, precio_centavos FROM productos ORDER BY precio_centavos DESC, id LIMIT 2;            -- página 1
SELECT nombre, precio_centavos FROM productos ORDER BY precio_centavos DESC, id LIMIT 2 OFFSET 2;   -- página 2

-- la página 2 sin OFFSET: seguir después del último precio de la página 1 (65000)
SELECT nombre, precio_centavos FROM productos WHERE precio_centavos < 65000
ORDER BY precio_centavos DESC, id LIMIT 2;
```

```bash
sqlite3 -box aurora.db < orden.sql
```

```salida
┌──────────┬─────────────────┐
│  nombre  │ precio_centavos │
├──────────┼─────────────────┤
│ Portátil │ 250000          │
│ Monitor  │ 65000           │
└──────────┴─────────────────┘
┌─────────┬─────────────────┐
│ nombre  │ precio_centavos │
├─────────┼─────────────────┤
│ Teclado │ 9000            │
│ Mouse   │ 4000            │
└─────────┴─────────────────┘
┌─────────┬─────────────────┐
│ nombre  │ precio_centavos │
├─────────┼─────────────────┤
│ Teclado │ 9000            │
│ Mouse   │ 4000            │
└─────────┴─────────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: la página 2 y la consulta sin `OFFSET` devuelven lo mismo; la segunda no tiene que leer las filas saltadas.
2. Escribe la página 3 de dos formas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Ordenar y paginar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si hay precios repetidos, la condición debe incluir también el `id`.

### Tema 3: DISTINCT y el orden lógico de ejecución · Aplicación · 35 min

#### Explicación

`DISTINCT` elimina filas repetidas del resultado.

Aunque escribes `SELECT` primero, el motor lo resuelve así: `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`.

Por eso un alias creado en `SELECT` sirve en `ORDER BY` pero, en SQL estándar, **no** en `WHERE`. SQLite lo tolera; PostgreSQL da error, así que no te acostumbres.

#### Ejemplos

```animacion
sqlx01-distinct
```

`m01/distintos.sql`

```sql
SELECT COUNT(categoria) AS filas, COUNT(DISTINCT categoria) AS categorias FROM productos;
SELECT DISTINCT categoria FROM productos ORDER BY categoria;

SELECT nombre, precio_centavos / 100 AS precio FROM productos
WHERE precio_centavos >= 9000      -- repite la expresión, no el alias
ORDER BY precio;                   -- aquí el alias sí vale
```

```bash
sqlite3 -box aurora.db < distintos.sql
```

```salida
┌───────┬────────────┐
│ filas │ categorias │
├───────┼────────────┤
│ 6     │ 4          │
└───────┴────────────┘
┌─────────────┐
│  categoria  │
├─────────────┤
│ Accesorios  │
│ Equipos     │
│ Pantallas   │
│ Periféricos │
└─────────────┘
┌──────────┬────────┐
│  nombre  │ precio │
├──────────┼────────┤
│ Teclado  │ 90     │
│ Monitor  │ 650    │
│ Portátil │ 2500   │
└──────────┴────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Di por qué `ORDER BY precio` funciona: se evalúa después de `SELECT`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «DISTINCT y el orden lógico de ejecución», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `DISTINCT` compara la fila completa que pides, no solo la primera columna.

## Autoevaluación del capítulo

```practica
id: sql1-precedencia
pregunta: Sin paréntesis, ¿qué se evalúa primero: AND u OR?
texto: AND
paso: Tiene mayor precedencia.
paso: Respuesta: AND.
```

```practica
id: sql1-orden
pregunta: ¿Qué cláusula se evalúa antes, SELECT o WHERE?
texto: WHERE
paso: Primero se filtran las filas.
paso: Después se eligen columnas.
```

## Qué sigue

En el [módulo 2](/curso/sql/2) aprendes a tratar los datos que faltan.
