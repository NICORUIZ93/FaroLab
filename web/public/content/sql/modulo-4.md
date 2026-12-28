# Módulo 4: Diseño relacional desde cero: normalización (1FN–3FN) y claves foráneas

**Objetivo:** repartir los datos en tablas sin repeticiones y dejar que la base impida los datos imposibles.

**Vienes de:** [Módulo 3: Resumir datos con agregaciones: COUNT, SUM, AVG, GROUP BY y HAVING](/curso/sql/3).

**Sigues con:** [Módulo 5: Combinar tablas a fondo: INNER JOIN, LEFT JOIN, self-join y trampas de multiplicación](/curso/sql/5).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m04 && cd ~/labs/sql/aurora/m04
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m04/tienda.sql`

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

### Tema 1: Por qué no una sola tabla gigante (1FN, 2FN y 3FN) · Aplicación · 50 min

#### Explicación

Si cada fila de una venta repite el nombre y el email del cliente, cambiar un email obliga a cambiar muchas filas; olvidar una deja datos que se contradicen.

**1FN:** un valor por celda, sin listas. **2FN:** cada columna depende de la clave completa. **3FN:** ninguna columna depende de otra que no es clave.

En la práctica: cada cosa (cliente, producto, pedido) en su tabla, y las demás la señalan con su `id`.

#### Ejemplos

```animacion
sqlx04-normalizar
```

`m04/ancha.sql`

```sql
CREATE TABLE ventas (cliente TEXT, email TEXT, producto TEXT);
INSERT INTO ventas VALUES ('Ana', 'ana@example.com', 'Teclado'), ('Ana', 'ana@example.com', 'Mouse');
UPDATE ventas SET email = 'ana@nuevo.com' WHERE rowid = 1;          -- se olvidó la otra fila
SELECT cliente, COUNT(DISTINCT email) AS emails_de_ana FROM ventas GROUP BY cliente;

CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT, email TEXT);
CREATE TABLE ventas2 (cliente_id INTEGER REFERENCES clientes(id), producto TEXT);
INSERT INTO clientes VALUES (1, 'Ana', 'ana@example.com');
INSERT INTO ventas2 VALUES (1, 'Teclado'), (1, 'Mouse');
UPDATE clientes SET email = 'ana@nuevo.com' WHERE id = 1;
SELECT COUNT(DISTINCT c.email) AS emails_de_ana_normalizado FROM ventas2 v JOIN clientes c ON c.id = v.cliente_id;
```

```bash
rm -f ancha.db
sqlite3 -box ancha.db < ancha.sql
```

```salida
┌─────────┬───────────────┐
│ cliente │ emails_de_ana │
├─────────┼───────────────┤
│ Ana     │ 2             │
└─────────┴───────────────┘
┌───────────────────────────┐
│ emails_de_ana_normalizado │
├───────────────────────────┤
│ 1                         │
└───────────────────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: la tabla ancha acaba con dos emails para la misma persona.
2. Diseña en papel las tablas de una biblioteca: libros, socios y préstamos.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Por qué no una sola tabla gigante (1FN, 2FN y 3FN)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** este ejemplo usa su propia base, `ancha.db`, y la recrea cada vez.

### Tema 2: Claves foráneas e integridad referencial · Aplicación · 45 min

#### Explicación

Una **clave foránea** (`REFERENCES`) exige que el valor exista en la otra tabla. Así no quedan pedidos de clientes inexistentes.

En SQLite hay que activarla **en cada conexión**: `PRAGMA foreign_keys = ON;`. En PostgreSQL siempre está activa.

Al borrar el padre puedes prohibirlo (por defecto), borrar en cascada (`ON DELETE CASCADE`) o dejar `NULL`.

#### Ejemplos

```animacion
sqlx04-fk
```

**Ejemplo 1 · La tienda del curso** ya tiene las claves declaradas.

`m04/fk.sql`

```sql
PRAGMA foreign_keys = OFF;
INSERT INTO pedidos VALUES (90, 999, '2026-04-01', 'PENDIENTE');      -- el cliente 999 no existe
SELECT COUNT(*) AS huerfanos FROM pedidos p WHERE NOT EXISTS (SELECT 1 FROM clientes c WHERE c.id = p.cliente_id);
DELETE FROM pedidos WHERE id = 90;

PRAGMA foreign_keys = ON;
INSERT INTO pedidos VALUES (91, 999, '2026-04-01', 'PENDIENTE');      -- error
DELETE FROM clientes WHERE id = 1;                                    -- error: tiene pedidos
SELECT COUNT(*) AS clientes FROM clientes;
```

```bash
sqlite3 -box aurora.db < fk.sql
```

```salida
┌───────────┐
│ huerfanos │
├───────────┤
│ 1         │
└───────────┘
Runtime error near line 7: FOREIGN KEY constraint failed (19)
Runtime error near line 8: FOREIGN KEY constraint failed (19)
┌──────────┐
│ clientes │
├──────────┤
│ 4        │
└──────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: dos errores de clave foránea y siguen los 4 clientes.
2. Borra a Mateo (id 4): sí se puede, no tiene pedidos.
3. **Rompe y comprueba · 2 min:** comenta la línea `PRAGMA foreign_keys = ON;` en `fk.sql` y ejecútalo sobre una copia limpia de `aurora.db`. Sin ese `PRAGMA`, SQLite permite insertar el pedido huérfano `91` para el cliente `999` y borrar al cliente `1` dejando sus pedidos sin dueño.

**Si no ves eso:** el `PRAGMA` va antes y fuera de una transacción.

### Tema 3: CHECK, UNIQUE compuesto y DEFAULT · Aplicación · 40 min

#### Explicación

Las reglas de negocio puestas en la base se cumplen **aunque el programa tenga un error**.

`CHECK` valida una condición, `UNIQUE (a, b)` impide repetir la **pareja** y `DEFAULT` rellena lo que no se envía.

Guarda el precio en el ítem del pedido: el del catálogo cambia, el de la venta no.

#### Ejemplos

```animacion
sqlx04-reglas
```

`m04/reglas.sql`

```sql
CREATE TABLE cupones_usados (
  cupon      TEXT    NOT NULL,
  cliente_id INTEGER NOT NULL,
  cantidad   INTEGER NOT NULL DEFAULT 1 CHECK (cantidad > 0),
  UNIQUE (cupon, cliente_id)                 -- cada cliente usa cada cupón una vez
);
INSERT INTO cupones_usados (cupon, cliente_id) VALUES ('HOLA10', 1), ('HOLA10', 2);
INSERT INTO cupones_usados (cupon, cliente_id) VALUES ('HOLA10', 1);             -- repetido
INSERT INTO cupones_usados (cupon, cliente_id, cantidad) VALUES ('X', 1, 0);     -- inválido
SELECT * FROM cupones_usados;
```

```bash
sqlite3 -box aurora.db < reglas.sql
```

```salida
Runtime error near line 8: UNIQUE constraint failed: cupones_usados.cupon, cupones_usados.cliente_id (19)
Runtime error near line 9: CHECK constraint failed: cantidad > 0 (19)
┌────────┬────────────┬──────────┐
│ cupon  │ cliente_id │ cantidad │
├────────┼────────────┼──────────┤
│ HOLA10 │ 1          │ 1        │
│ HOLA10 │ 2          │ 1        │
└────────┴────────────┴──────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: entran dos filas y fallan dos.
2. Cambia el precio de un producto y comprueba que `items_pedido` conserva el antiguo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CHECK, UNIQUE compuesto y DEFAULT», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** borra la tabla `cupones_usados` antes de repetir.

## Autoevaluación del capítulo

```practica
id: sql4-fk
pregunta: ¿Qué se activa en SQLite para que se cumplan las claves foráneas?
texto: foreign_keys
paso: Es un PRAGMA.
paso: PRAGMA foreign_keys = ON.
```

```practica
id: sql4-precio
pregunta: ¿El precio de venta se copia en el ítem del pedido? Responde sí o no.
texto: sí
paso: El catálogo cambia con el tiempo.
paso: La venta debe conservar su precio.
```

## Qué sigue

En el [módulo 5](/curso/sql/5) vuelves a unir lo que separaste.
