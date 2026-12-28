# Módulo 10: Vistas (VIEW), Triggers de auditoría y funciones/procedimientos

**Objetivo:** guardar en la base consultas, auditoría y operaciones que protegen los datos.

**Vienes de:** [Módulo 9: Transacciones ACID, concurrencia, niveles de aislamiento y deadlocks](/curso/sql/9).

**Sigues con:** [Módulo 11: Datos semiestructurados (JSON/JSONB), búsqueda de texto completo (FTS5) y particionamiento](/curso/sql/11).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m10 && cd ~/labs/sql/aurora/m10
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m10/tienda.sql`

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

### Tema 1: Vistas: consultas con nombre y columnas protegidas · Experto · 45 min

#### Explicación

Una **vista** es una consulta guardada con nombre. No copia datos: cada vez que la lees se ejecuta la consulta.

Sirve para no repetir un JOIN largo y para mostrar solo las columnas permitidas.

SQLite no tiene usuarios ni permisos. En PostgreSQL das `GRANT SELECT` sobre la vista y no sobre la tabla.

#### Ejemplos

```animacion
sqlx10-vista
```

`m10/vista.sql`

```sql
-- La vista no duplica datos ni expone columnas internas; se evalúa de nuevo en cada lectura
CREATE VIEW catalogo AS
SELECT sku, nombre, precio_centavos / 100.0 AS precio,
       CASE WHEN stock > 0 THEN 'disponible' ELSE 'agotado' END AS estado
FROM productos;

SELECT * FROM catalogo ORDER BY sku;
UPDATE productos SET stock = 0 WHERE sku = 'TEC-01';
-- Confirma que la lectura sobre la vista refleja al instante el cambio en la tabla base
SELECT sku, estado FROM catalogo WHERE sku = 'TEC-01';
```

```bash
sqlite3 -box aurora.db < vista.sql
```

```salida
┌────────┬────────────┬────────┬────────────┐
│  sku   │   nombre   │ precio │   estado   │
├────────┼────────────┼────────┼────────────┤
│ CAB-01 │ Cable HDMI │ 15.0   │ agotado    │
│ LAP-01 │ Portátil   │ 2500.0 │ disponible │
│ MON-01 │ Monitor    │ 650.0  │ disponible │
│ MOU-01 │ Mouse      │ 40.0   │ disponible │
│ SOP-01 │ Soporte    │ 35.0   │ disponible │
│ TEC-01 │ Teclado    │ 90.0   │ disponible │
└────────┴────────────┴────────┴────────────┘
┌────────┬─────────┐
│  sku   │ estado  │
├────────┼─────────┤
│ TEC-01 │ agotado │
└────────┴─────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: la vista refleja el cambio de stock al instante.
2. Intenta `UPDATE catalogo SET precio = 1;`. SQLite responde que no puede modificar una vista.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Vistas: consultas con nombre y columnas protegidas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la vista ya existe, repite el punto de partida.

### Tema 2: Triggers: auditoría automática de precios · Experto · 45 min

#### Explicación

Un **trigger** es código que la base ejecuta sola ante un `INSERT`, `UPDATE` o `DELETE`. `OLD` es la fila antes y `NEW` la fila después.

Sirve para auditar: queda registro aunque el cambio se haga a mano, sin pasar por tu aplicación.

Úsalos poco: actúan sin que se vean en el código del backend y complican las cargas masivas.

#### Ejemplos

```animacion
sqlx10-trigger
```

`m10/trigger.sql`

```sql
CREATE TABLE auditoria_precios (
  id INTEGER PRIMARY KEY, sku TEXT, antes INTEGER, despues INTEGER, cuando TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER audita_precio AFTER UPDATE OF precio_centavos ON productos
WHEN OLD.precio_centavos <> NEW.precio_centavos
BEGIN
  INSERT INTO auditoria_precios (sku, antes, despues) VALUES (OLD.sku, OLD.precio_centavos, NEW.precio_centavos);
END;

UPDATE productos SET precio_centavos = 9900 WHERE sku = 'TEC-01';
UPDATE productos SET precio_centavos = 9900 WHERE sku = 'TEC-01';  -- mismo precio: no anota
UPDATE productos SET stock = 7 WHERE sku = 'TEC-01';               -- otra columna: no anota
SELECT sku, antes, despues FROM auditoria_precios;
```

```bash
sqlite3 -box aurora.db < trigger.sql
```

```salida
┌────────┬───────┬─────────┐
│  sku   │ antes │ despues │
├────────┼───────┼─────────┤
│ TEC-01 │ 9000  │ 9900    │
└────────┴───────┴─────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: hay una sola fila de auditoría.
2. **Rompe y comprueba · 2 min:** quita la línea `WHEN` y recrea la base. Aparecen dos filas.

**Si no ves eso:** repite el punto de partida antes de volver a ejecutar.

### Tema 3: Funciones y procedimientos, y qué lógica dejar en el backend · Experto · 50 min

#### Explicación

PostgreSQL permite guardar código. Una **función** devuelve un valor y se usa dentro de un `SELECT`. Un **procedimiento** se invoca con `CALL` y puede controlar transacciones.

En la base conviene lo que protege los datos sin importar quién escriba: integridad, auditoría y cambios atómicos.

Las reglas de negocio que cambian a menudo viven mejor en el backend: se prueban, se versionan y se despliegan con la aplicación.

#### Ejemplos

```animacion
sqlx10-proc
```

SQLite no tiene procedimientos: este ejemplo usa **PostgreSQL** en Docker.

```bash
docker rm -f pg > /dev/null 2>&1
docker run -d --name pg -e POSTGRES_PASSWORD=solo-lab postgres:15-alpine > /dev/null
sleep 6
docker exec pg psql -U postgres -tAc "SHOW server_version_num" | cut -c1-2
```

```salida
15
```

`m10/rutinas.sql`

```sql
CREATE TABLE inventario (id int PRIMARY KEY, stock int NOT NULL);
INSERT INTO inventario VALUES (1, 12);

-- IMMUTABLE garantiza mismo resultado para la misma entrada sin leer tablas
CREATE FUNCTION con_iva(centavos int) RETURNS int
LANGUAGE sql IMMUTABLE AS $$ SELECT round(centavos * 1.19)::int $$;

-- La guarda stock >= p_cantidad descuenta de forma atómica y evita saldos negativos sin bloqueo extra
CREATE PROCEDURE vender(p_id int, p_cantidad int) LANGUAGE plpgsql AS $$
BEGIN
  UPDATE inventario SET stock = stock - p_cantidad WHERE id = p_id AND stock >= p_cantidad;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'stock insuficiente';
  END IF;
END $$;

SELECT con_iva(10000) AS total;
CALL vender(1, 2);
CALL vender(1, 50);
SELECT stock FROM inventario WHERE id = 1;
```

```bash
docker exec -i pg psql -U postgres -q < rutinas.sql 2>&1
docker rm -f pg > /dev/null && echo "apagado"
```

```salida
 total 
-------
 11900
(1 row)

ERROR:  stock insuficiente
CONTEXT:  PL/pgSQL function vender(integer,integer) line 5 at RAISE
 stock 
-------
    10
(1 row)

apagado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el stock queda en 10, no en negativo.
2. Cambia la segunda llamada a `CALL vender(1, 10)` y el stock queda en 0.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Funciones y procedimientos, y qué lógica dejar en el backend», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el error de la segunda llamada es el resultado esperado.

### Tema 4: Vistas materializadas · Experto · 35 min

#### Explicación

Una vista normal es una consulta con nombre: se recalcula cada vez. Una **vista materializada** **guarda el resultado**, así un reporte pesado responde al instante, a cambio de estar **desactualizada** hasta que la refrescas.

`REFRESH ... CONCURRENTLY` la actualiza sin bloquear a quien lee, y para eso exige un índice único. El refresco se programa (cron, `pg_cron` o tu aplicación).

#### Ejemplos

```animacion
sqlx-matview
```

**Preparación** (con el contenedor `ex-pg` encendido, carpeta `materializada`)

```bash
mkdir -p ~/labs/sql/extra && cd ~/labs/sql/extra
docker rm -f ex-pg 2>/dev/null
docker run -d --rm --name ex-pg -e POSTGRES_PASSWORD=practica postgres:18-alpine -c shared_preload_libraries=pg_stat_statements
sleep 5
```

`materializada.sql`

```sql
CREATE TABLE venta (dia date, total int);
INSERT INTO venta VALUES ('2026-12-01', 100), ('2026-12-01', 50), ('2026-12-02', 70);

CREATE MATERIALIZED VIEW ventas_dia AS
SELECT dia, sum(total) AS total FROM venta GROUP BY dia;
CREATE UNIQUE INDEX ON ventas_dia (dia);

INSERT INTO venta VALUES ('2026-12-02', 30);
SELECT * FROM ventas_dia ORDER BY dia;   -- todavía la foto vieja

REFRESH MATERIALIZED VIEW CONCURRENTLY ventas_dia;
SELECT * FROM ventas_dia ORDER BY dia;
```

```bash
docker exec ex-pg psql -U postgres -c "drop database if exists p" -c "create database p" -c "drop role if exists app"
docker exec -i ex-pg psql -U postgres -d p -q < materializada.sql
```

```salida
dia     | total
------------+-------
 2026-12-01 |   150
 2026-12-02 |    70
(2 rows)

    dia     | total
------------+-------
 2026-12-01 |   150
 2026-12-02 |   100
(2 rows)
```

#### Comprueba que funciona

1. La primera consulta no ve la venta nueva; después del `REFRESH` sí.
2. **Rompe y comprueba · 3 min:** borra la línea `CREATE UNIQUE INDEX`: el refresco concurrente falla con `cannot refresh materialized view`.

**Si no ves eso:** si ves datos viejos, falta el `REFRESH`: no se actualiza sola.

## Autoevaluación del capítulo

```practica
id: sql10-vista
pregunta: ¿Una vista normal guarda una copia de los datos? Responde sí o no.
texto: no
paso: Se ejecuta la consulta cada vez.
paso: Respuesta: no.
```

```practica
id: sql10-old
pregunta: En un trigger de UPDATE, ¿qué fila tiene los valores anteriores?
texto: OLD
paso: NEW tiene los nuevos.
paso: Respuesta: OLD.
```

## Qué sigue

En el [módulo 11](/curso/sql/11) guardas JSON, buscas texto y partes tablas grandes.
