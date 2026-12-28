# Módulo 2: El misterio de NULL, funciones de texto/fecha y lógica con CASE

**Objetivo:** no caer en las trampas de `NULL`, clasificar filas y transformar textos, números y fechas.

**Vienes de:** [Módulo 1: Filtrar, ordenar y paginar resultados: WHERE, ORDER BY y LIMIT](/curso/sql/1).

**Sigues con:** [Módulo 3: Resumir datos con agregaciones: COUNT, SUM, AVG, GROUP BY y HAVING](/curso/sql/3).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m02 && cd ~/labs/sql/aurora/m02
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m02/tienda.sql`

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

### Tema 1: NULL: el dato que falta · Fundamentos · 45 min

#### Explicación

`NULL` significa «no se sabe». No es cero ni texto vacío.

Cualquier comparación con `NULL` da `NULL`, ni verdadero ni falso, y `WHERE` solo deja pasar lo verdadero. Por eso `= NULL` nunca encuentra nada: usa `IS NULL`.

`COALESCE(a, b)` devuelve el primer valor que no sea `NULL`. Las cuentas con `NULL` dan `NULL`.

Trampa: `descuento_pct <> 10` tampoco incluye las filas sin descuento.

#### Ejemplos

```animacion
sqlx02-null
```

`m02/nulos.sql`

```sql
SELECT COUNT(*) AS con_igual FROM productos WHERE descuento_pct = NULL;
SELECT COUNT(*) AS con_is_null FROM productos WHERE descuento_pct IS NULL;
SELECT COUNT(*) AS distintos_de_10 FROM productos WHERE descuento_pct <> 10;      -- olvida los NULL

SELECT nombre, precio_centavos,
       precio_centavos * (100 - descuento_pct) / 100                AS mal,
       precio_centavos * (100 - COALESCE(descuento_pct, 0)) / 100   AS bien
FROM productos WHERE id <= 3;
```

```bash
sqlite3 -box aurora.db < nulos.sql
```

```salida
┌───────────┐
│ con_igual │
├───────────┤
│ 0         │
└───────────┘
┌─────────────┐
│ con_is_null │
├─────────────┤
│ 3           │
└─────────────┘
┌─────────────────┐
│ distintos_de_10 │
├─────────────────┤
│ 2               │
└─────────────────┘
┌─────────┬─────────────────┬───────┬───────┐
│ nombre  │ precio_centavos │  mal  │ bien  │
├─────────┼─────────────────┼───────┼───────┤
│ Teclado │ 9000            │ 8100  │ 8100  │
│ Mouse   │ 4000            │       │ 4000  │
│ Monitor │ 65000           │ 65000 │ 65000 │
└─────────┴─────────────────┴───────┴───────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el Mouse no tiene precio en la columna `mal`.
2. Escribe la condición que cuenta «sin 10 % de descuento», incluyendo los `NULL`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «NULL: el dato que falta», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un `NULL` se ve como una celda vacía.

### Tema 2: Clasificar con CASE · Fundamentos · 35 min

#### Explicación

`CASE WHEN condición THEN valor ... ELSE otro END` es el «si... entonces» de SQL. Se evalúa en orden y gana la **primera** condición verdadera.

Sin `ELSE`, lo que no cumple queda en `NULL`.

Sirve en `SELECT`, en `ORDER BY` y dentro de agregados.

#### Ejemplos

```animacion
sqlx02-case
```

`m02/case.sql`

```sql
SELECT nombre, stock,
       CASE WHEN stock = 0 THEN 'agotado'
            WHEN stock < 6 THEN 'pocas'
            ELSE 'disponible' END AS estado
FROM productos
ORDER BY CASE WHEN stock = 0 THEN 0 ELSE 1 END, stock;      -- agotados primero
```

```bash
sqlite3 -box aurora.db < case.sql
```

```salida
┌────────────┬───────┬────────────┐
│   nombre   │ stock │   estado   │
├────────────┼───────┼────────────┤
│ Cable HDMI │ 0     │ agotado    │
│ Portátil   │ 3     │ pocas      │
│ Monitor    │ 5     │ pocas      │
│ Soporte    │ 8     │ disponible │
│ Teclado    │ 12    │ disponible │
│ Mouse      │ 30    │ disponible │
└────────────┴───────┴────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** pon `stock < 6` antes que `stock = 0`. El cable agotado sale como «pocas».

**Si no ves eso:** cada `CASE` termina en `END`.

### Tema 3: Texto, números y fechas · Aplicación · 40 min

#### Explicación

`||` une textos; `UPPER`, `LOWER`, `LENGTH`, `SUBSTR`, `TRIM` y `REPLACE` los transforman.

Entre enteros la división **corta** los decimales: `7 / 2` da `3`. Divide por `100.0` para conservarlos y usa `ROUND`.

SQLite guarda las fechas como texto `AAAA-MM-DD`, que ordena bien. `strftime` extrae partes y `date(x, '+30 days')` calcula.

#### Ejemplos

```animacion
sqlx02-funciones
```

`m02/funciones.sql`

```sql
-- En SQL la división entre enteros trunca decimales; 100.0 fuerza aritmética real
SELECT 9050 / 100 AS entera, 9050 / 100.0 AS real;
SELECT UPPER(SUBSTR(nombre, 1, 3)) || '-' || id AS codigo, LENGTH(nombre) AS letras FROM productos WHERE id <= 2;
-- Las fechas ISO (AAAA-MM-DD) permiten ordenar lexicográficamente y operar con strftime/date
SELECT id, strftime('%Y-%m', fecha) AS mes, date(fecha, '+30 days') AS vence FROM pedidos WHERE id <= 3;
SELECT TRIM('  hola  ') || '!' AS limpio, REPLACE('a-b-c', '-', '/') AS cambiado;
```

```bash
sqlite3 -box aurora.db < funciones.sql
```

```salida
┌────────┬──────┐
│ entera │ real │
├────────┼──────┤
│ 90     │ 90.5 │
└────────┴──────┘
┌────────┬────────┐
│ codigo │ letras │
├────────┼────────┤
│ TEC-1  │ 7      │
│ MOU-2  │ 5      │
└────────┴────────┘
┌────┬─────────┬────────────┐
│ id │   mes   │   vence    │
├────┼─────────┼────────────┤
│ 1  │ 2026-01 │ 2026-02-14 │
│ 2  │ 2026-01 │ 2026-02-19 │
│ 3  │ 2026-02 │ 2026-03-05 │
└────┴─────────┴────────────┘
┌────────┬──────────┐
│ limpio │ cambiado │
├────────┼──────────┤
│ hola!  │ a/b/c    │
└────────┴──────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Muestra el email de cada cliente sin el dominio con `SUBSTR` e `INSTR`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Texto, números y fechas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** en PostgreSQL las funciones de fecha se llaman distinto (`to_char`, `interval`).

## Autoevaluación del capítulo

```practica
id: sql2-isnull
pregunta: ¿Qué operador encuentra las filas sin valor?
texto: IS NULL
paso: La igualdad no sirve con NULL.
paso: Se escribe IS NULL.
```

```practica
id: sql2-division
pregunta: ¿Cuánto da 7 / 2 entre enteros en SQL?
texto: 3
paso: Se descartan los decimales.
paso: Respuesta: 3.
```

## Qué sigue

En el [módulo 3](/curso/sql/3) resumes muchas filas en una.
