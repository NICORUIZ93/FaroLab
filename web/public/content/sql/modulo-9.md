# Módulo 9: Transacciones ACID, concurrencia, niveles de aislamiento y deadlocks

**Objetivo:** que varias conexiones escriban a la vez sin perder ni duplicar datos.

**Vienes de:** [Módulo 8: Índices B-Tree, compuestos, covering y lectura de EXPLAIN QUERY PLAN](/curso/sql/8).

**Sigues con:** [Módulo 10: Vistas (VIEW), Triggers de auditoría y funciones/procedimientos](/curso/sql/10).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m09 && cd ~/labs/sql/aurora/m09
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m09/tienda.sql`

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

### Tema 1: ACID y transacciones: todo o nada · Integración · 45 min

#### Explicación

Una **transacción** agrupa cambios. **Atómica:** todo o nada. **Consistente:** respeta las reglas. **Aislada:** otras conexiones no ven el trabajo a medias. **Durable:** lo confirmado sobrevive a un corte.

Se abre con `BEGIN`, se confirma con `COMMIT` y se deshace con `ROLLBACK`.

Si una instrucción falla, el programa debe hacer `ROLLBACK`; con `.bail on`, SQLite se detiene en el primer error y la transacción abierta se descarta.

#### Ejemplos

```animacion
sqlx09-acid
```

`m09/compra.sql`

```sql
.bail on
CREATE TRIGGER sin_negativos BEFORE UPDATE OF stock ON productos
WHEN NEW.stock < 0 BEGIN SELECT RAISE(ABORT, 'CHECK constraint failed: stock'); END;

BEGIN;
UPDATE productos SET stock = stock - 1 WHERE id = 1;     -- hay stock
UPDATE productos SET stock = stock - 1 WHERE id = 4;     -- el cable tiene 0
COMMIT;
```

`m09/despues.sql`

```sql
-- Comprueba que el ROLLBACK implícito ante el error dejó intacto el stock del producto 1
SELECT stock AS stock_despues FROM productos WHERE id = 1;
```

```bash
sqlite3 -box aurora.db < compra.sql
sqlite3 -box aurora.db < despues.sql
```

```salida
Runtime error near line 7: CHECK constraint failed: stock (19)
┌───────────────┐
│ stock_despues │
├───────────────┤
│ 12            │
└───────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el Teclado conserva sus 12 unidades.
2. **Rompe y comprueba · 2 min:** quita `BEGIN;` y `COMMIT;` y recrea la base. Ahora el Teclado baja a 11 aunque la compra falló.

**Si no ves eso:** el disparador `RAISE(ABORT)` hace de regla de negocio; lo verás en el módulo 10.

### Tema 2: Niveles de aislamiento y MVCC · Experto · 55 min

#### Explicación

PostgreSQL usa **MVCC**: guarda versiones de las filas, así quien lee no bloquea a quien escribe.

En **Read Committed** (por defecto) cada consulta ve lo confirmado hasta ese momento: dos lecturas de la misma transacción pueden dar distinto.

En **Repeatable Read** la transacción ve una foto fija. **Serializable** además aborta las que no podrían haber ocurrido una detrás de otra; hay que **reintentar**.

#### Ejemplos

```animacion
sqlx09-aislamiento
```

Los temas 2 y 3 usan **PostgreSQL** en Docker, porque SQLite no tiene niveles de aislamiento ni `FOR UPDATE`.

```bash
docker rm -f pg > /dev/null 2>&1
docker run -d --name pg -e POSTGRES_PASSWORD=solo-lab postgres:15-alpine > /dev/null
sleep 6
docker exec pg psql -U postgres -tAc "SHOW server_version_num" | cut -c1-2
```

```salida
15
```

`m09/leer.sql`

```sql
\pset format unaligned
\pset footer off
\pset tuples_only on
-- La variable psql :nivel permite reutilizar el script en distintos niveles de aislamiento
BEGIN ISOLATION LEVEL :nivel;
SELECT 'antes', saldo FROM cuentas WHERE id = 1;
-- Pausa la transacción para que otra conexión confirme un cambio entre ambas lecturas
SELECT pg_sleep(2) \g /dev/null
SELECT 'despues', saldo FROM cuentas WHERE id = 1;
COMMIT;
```

`m09/aislamiento.sh`

```bash
for nivel in "READ COMMITTED" "REPEATABLE READ"; do
  echo "== $nivel"
  docker exec -e PGOPTIONS='-c client_min_messages=warning' pg psql -U postgres -qc "DROP TABLE IF EXISTS cuentas; CREATE TABLE cuentas(id int PRIMARY KEY, saldo int); INSERT INTO cuentas VALUES (1,100)"
  docker exec -i pg psql -U postgres -q -v nivel="$nivel" < leer.sql &
  sleep 1
  docker exec pg psql -U postgres -qc "UPDATE cuentas SET saldo = 150 WHERE id = 1"   # otra conexión confirma
  wait
done
```

```bash
bash aislamiento.sh
```

```salida
== READ COMMITTED
antes|100
despues|150
== REPEATABLE READ
antes|100
despues|100
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y compara la segunda lectura de cada nivel.
2. Prueba `SERIALIZABLE` añadiéndolo a la lista.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Niveles de aislamiento y MVCC», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si PostgreSQL aún no arrancó, espera unos segundos y repite.

### Tema 3: Bloqueo pesimista, optimista y deadlocks · Experto · 60 min

#### Explicación

**Pesimista:** `SELECT ... FOR UPDATE` bloquea la fila hasta el `COMMIT`; los demás esperan.

**Optimista:** no bloquea; guarda un número de `version` y actualiza solo si no cambió. Si toca 0 filas, se relee y se reintenta.

Un **deadlock** ocurre cuando dos transacciones esperan cada una lo que tiene la otra. PostgreSQL lo detecta y aborta una. Se previene bloqueando las filas **siempre en el mismo orden**.

#### Ejemplos

```animacion
sqlx09-bloqueos
```

`m09/comprar.sql`

```sql
BEGIN;
-- FOR UPDATE bloquea la fila hasta COMMIT para impedir sobreventa entre sesiones concurrentes
SELECT stock AS hay FROM inventario WHERE id = 1 FOR UPDATE \gset
SELECT pg_sleep(1) \g /dev/null
-- Reevalúa el stock ya bajo bloqueo y evita restar si otra sesión agotó la última unidad
SELECT :hay > 0 AS queda \gset
\if :queda
  UPDATE inventario SET stock = stock - 1 WHERE id = 1;
  \echo comprado por :quien
\else
  \echo sin stock para :quien
\endif
COMMIT;
```

`m09/carrera.sh`

```bash
docker exec -e PGOPTIONS='-c client_min_messages=warning' pg psql -U postgres -qc "DROP TABLE IF EXISTS inventario; CREATE TABLE inventario(id int PRIMARY KEY, stock int); INSERT INTO inventario VALUES (1,1),(2,1)"
docker exec -i pg psql -U postgres -q -v quien=ana < comprar.sql &
sleep 0.3
docker exec -i pg psql -U postgres -q -v quien=luis < comprar.sql
wait
docker exec pg psql -U postgres -tAc "SELECT 'stock final: ' || stock FROM inventario WHERE id = 1"
```

```bash
bash carrera.sh
```

```salida
comprado por ana
sin stock para luis
stock final: 0
```

**Ejemplo 2 · Provocar un deadlock**

`m09/deadlock.sh`

```bash
tocar() {   # actualiza dos filas en el orden recibido
  docker exec pg psql -U postgres -q -c "BEGIN" -c "UPDATE inventario SET stock = 5 WHERE id = $1" \
    -c "SELECT pg_sleep(1)" -o /dev/null -c "UPDATE inventario SET stock = 5 WHERE id = $2" -c "COMMIT" 2>&1 | grep -o "deadlock detected"
}
tocar 1 2 & tocar 2 1 & wait
```

```bash
bash deadlock.sh
docker rm -f pg > /dev/null && echo "apagado"
```

```salida
deadlock detected
apagado
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. **Rompe y comprueba · 3 min:** quita `FOR UPDATE` en `comprar.sql`. Los dos compran y el stock queda en `-1`.

**Si no ves eso:** en `deadlock.sh` ambos deben arrancar a la vez; no quites los `&`.

### Tema 4: UPSERT y MERGE · Experto · 40 min

#### Explicación

Preguntar «¿existe?» y luego insertar o actualizar falla cuando dos usuarios lo hacen a la vez: ambos ven que no existe. **UPSERT** (`INSERT ... ON CONFLICT`) lo resuelve en **una sola instrucción** apoyada en una clave única; `EXCLUDED` es la fila que se intentó insertar.

**`MERGE`** sincroniza una tabla contra otra con varias reglas: actualizar, borrar o insertar según haya o no coincidencia. Para un contador concurrente sigue siendo más segura `ON CONFLICT`.

#### Ejemplos

```animacion
sqlx-upsert
```

**Preparación** (con el contenedor `ex-pg` encendido, carpeta `upsert`)

```bash
mkdir -p ~/labs/sql/extra && cd ~/labs/sql/extra
docker rm -f ex-pg 2>/dev/null
docker run -d --rm --name ex-pg -e POSTGRES_PASSWORD=practica postgres:18-alpine -c shared_preload_libraries=pg_stat_statements
sleep 5
```

`upsert.sql`

```sql
CREATE TABLE stock (sku text PRIMARY KEY, unidades int NOT NULL);
INSERT INTO stock VALUES ('CAJA', 5);

-- UPSERT: inserta, y si la clave ya existe, actualiza
INSERT INTO stock VALUES ('CAJA', 3), ('CINTA', 10)
ON CONFLICT (sku) DO UPDATE SET unidades = stock.unidades + EXCLUDED.unidades;
SELECT * FROM stock ORDER BY sku;

-- MERGE: sincroniza contra un listado, con varias reglas
CREATE TABLE conteo (sku text, unidades int);
INSERT INTO conteo VALUES ('CAJA', 0), ('SELLO', 4);
MERGE INTO stock s USING conteo c ON s.sku = c.sku
WHEN MATCHED AND c.unidades = 0 THEN DELETE
WHEN MATCHED THEN UPDATE SET unidades = c.unidades
WHEN NOT MATCHED THEN INSERT VALUES (c.sku, c.unidades);
SELECT * FROM stock ORDER BY sku;
```

```bash
docker exec ex-pg psql -U postgres -c "drop database if exists p" -c "create database p" -c "drop role if exists app"
docker exec -i ex-pg psql -U postgres -d p -q < upsert.sql
```

```salida
sku  | unidades
-------+----------
 CAJA  |        8
 CINTA |       10
(2 rows)

  sku  | unidades
-------+----------
 CINTA |       10
 SELLO |        4
(2 rows)
```

#### Comprueba que funciona

1. Primero CAJA pasa de 5 a 8; después el `MERGE` la borra (conteo 0) y agrega SELLO.
2. **Rompe y comprueba · 3 min:** quita la línea `ON CONFLICT ... ;` dejando el `;` tras los valores: `duplicate key value violates unique constraint`.

**Si no ves eso:** `ON CONFLICT` exige una clave primaria o un índice único en esa columna.

## Autoevaluación del capítulo

```practica
id: sql9-rc
pregunta: En Read Committed, ¿pueden dos lecturas de una transacción dar distinto? Responde sí o no.
texto: sí
paso: Cada consulta ve lo confirmado hasta entonces.
paso: Respuesta: sí.
```

```practica
id: sql9-deadlock
pregunta: ¿Cómo se previene un deadlock entre dos filas? Bloqueando siempre en el mismo ...
texto: orden
paso: El ciclo nace de órdenes cruzados.
paso: Respuesta: orden.
```

## Qué sigue

En el [módulo 10](/curso/sql/10) la base hace trabajo por ti.
