# Módulo 11: Datos semiestructurados (JSON/JSONB), búsqueda de texto completo (FTS5) y particionamiento

**Objetivo:** manejar atributos variables, buscar texto y dividir tablas muy grandes.

**Vienes de:** [Módulo 10: Vistas (VIEW), Triggers de auditoría y funciones/procedimientos](/curso/sql/10).

**Sigues con:** [Módulo 12: Seguridad SQL, backups verificados y migraciones sin caídas (Expand & Contract)](/curso/sql/12).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m11 && cd ~/labs/sql/aurora/m11
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m11/tienda.sql`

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

### Tema 1: JSON para atributos variables · Experto · 50 min

#### Explicación

Cuando cada producto tiene atributos distintos, una columna **JSON** evita crear decenas de columnas vacías.

`json_extract(col, '$.clave')` lee un valor y `json_set` lo cambia. PostgreSQL usa `jsonb` con los operadores `->>` y `@>`.

Lo que filtras, unes o validas siempre debe ser una columna normal. Un índice sobre la expresión acelera las claves muy consultadas.

#### Ejemplos

```animacion
sqlx11-json
```

`m11/json.sql`

```sql
-- CHECK (json_valid(datos)) impide guardar JSON corrupto antes de consultar o indexar
CREATE TABLE fichas (producto TEXT, datos TEXT CHECK (json_valid(datos)));
INSERT INTO fichas VALUES
  ('Teclado', '{"switch":"rojo","inalambrico":false}'),
  ('Monitor', '{"pulgadas":27,"panel":"IPS"}');

SELECT producto, json_extract(datos, '$.switch') AS switch, json_extract(datos, '$.pulgadas') AS pulgadas
FROM fichas;

UPDATE fichas SET datos = json_set(datos, '$.pulgadas', 32) WHERE producto = 'Monitor';
SELECT json_extract(datos, '$.pulgadas') AS nuevas FROM fichas WHERE producto = 'Monitor';

-- El índice de expresión debe repetir exactamente json_extract(...) para que el planificador lo use
CREATE INDEX ix_switch ON fichas (json_extract(datos, '$.switch'));
EXPLAIN QUERY PLAN SELECT producto FROM fichas WHERE json_extract(datos, '$.switch') = 'rojo';
```

```bash
sqlite3 -box aurora.db < json.sql
```

```salida
┌──────────┬────────┬──────────┐
│ producto │ switch │ pulgadas │
├──────────┼────────┼──────────┤
│ Teclado  │ rojo   │          │
│ Monitor  │        │ 27       │
└──────────┴────────┴──────────┘
┌────────┐
│ nuevas │
├────────┤
│ 32     │
└────────┘
QUERY PLAN
`--SEARCH fichas USING INDEX ix_switch (<expr>=?)
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: las claves que faltan salen vacías (`NULL`).
2. Inserta `'{mal'`. La restricción `json_valid` lo rechaza.
3. **Rompe y comprueba · 2 min:** cambia la consulta final de `json.sql` a `json_extract(datos, '$.SWITCH') = 'rojo'` (en mayúsculas) y ejecuta `EXPLAIN QUERY PLAN`. El plan pierde `SEARCH fichas USING INDEX ix_switch` y vuelve a `SCAN fichas`, porque la ruta JSON distingue mayúsculas y no coincide con la expresión indexada.

**Si no ves eso:** las funciones JSON vienen incluidas desde SQLite 3.38.

### Tema 2: Búsqueda de texto completo con FTS5 · Experto · 50 min

#### Explicación

`LIKE '%palabra%'` recorre toda la tabla y no ordena por relevancia.

**FTS5** crea un índice invertido: de cada palabra guarda en qué filas está. `MATCH` busca y `bm25` puntúa (cuanto menor, más relevante).

El tokenizador con `remove_diacritics` hace que «raton» encuentre «ratón». En PostgreSQL el equivalente es `tsvector` con un índice GIN.

#### Ejemplos

```animacion
sqlx11-fts
```

`m11/buscar.sql`

```sql
-- remove_diacritics 2 normaliza tildes al indexar y buscar para igualar 'raton' y 'ratón'
CREATE VIRTUAL TABLE docs USING fts5(titulo, cuerpo, tokenize = 'unicode61 remove_diacritics 2');
INSERT INTO docs VALUES
  ('Ratón inalámbrico', 'Sensor óptico y batería recargable'),
  ('Teclado mecánico', 'Cable USB, no inalámbrico'),
  ('Base para portátil', 'Aluminio');

SELECT titulo FROM docs WHERE docs MATCH 'raton';
-- bm25 devuelve puntajes negativos; menor valor indica mayor relevancia, con peso 10x al título
SELECT titulo FROM docs WHERE docs MATCH 'inalamb*' ORDER BY bm25(docs, 10.0, 1.0);
SELECT titulo FROM docs WHERE docs MATCH 'inalambrico NOT cable';
```

```bash
sqlite3 -box aurora.db < buscar.sql
```

```salida
┌───────────────────┐
│      titulo       │
├───────────────────┤
│ Ratón inalámbrico │
└───────────────────┘
┌───────────────────┐
│      titulo       │
├───────────────────┤
│ Ratón inalámbrico │
│ Teclado mecánico  │
└───────────────────┘
┌───────────────────┐
│      titulo       │
├───────────────────┤
│ Ratón inalámbrico │
└───────────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el título pesa 10 veces más que el cuerpo.
2. Busca `bateria AND optico`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Búsqueda de texto completo con FTS5», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `FTS5` viene activado en las distribuciones habituales de SQLite.

### Tema 3: Particionamiento y archivado · Experto · 50 min

#### Explicación

**Particionar** divide una tabla lógica en varias físicas, por ejemplo una por año. La aplicación sigue consultando el mismo nombre.

Con el filtro por la clave de partición el motor lee solo las necesarias (**poda**). Sin ese filtro las lee todas.

Archivar es separar una partición (`DETACH`): es casi instantáneo, frente a un `DELETE` de millones de filas. No particiones tablas pequeñas.

#### Ejemplos

```animacion
sqlx11-part
```

SQLite no particiona tablas: este ejemplo usa **PostgreSQL**.

```bash
docker rm -f pg > /dev/null 2>&1
docker run -d --name pg -e POSTGRES_PASSWORD=solo-lab postgres:15-alpine > /dev/null
sleep 6
docker exec pg psql -U postgres -tAc "SHOW server_version_num" | cut -c1-2
```

```salida
15
```

`m11/particiones.sql`

```sql
CREATE TABLE ventas (fecha date NOT NULL, total int) PARTITION BY RANGE (fecha);
CREATE TABLE ventas_2025 PARTITION OF ventas FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');
CREATE TABLE ventas_2026 PARTITION OF ventas FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');
INSERT INTO ventas VALUES ('2025-03-01', 100), ('2026-03-01', 200), ('2026-04-01', 300);

SELECT tableoid::regclass AS particion, count(*) FROM ventas GROUP BY 1 ORDER BY 1;
-- Filtrar por la clave de partición habilita la poda y evita escanear ventas_2025
EXPLAIN (COSTS OFF) SELECT * FROM ventas WHERE fecha >= '2026-01-01';

-- Desacoplar la partición archiva el año como operación de metadatos, sin DELETE masivo
ALTER TABLE ventas DETACH PARTITION ventas_2025;
SELECT count(*) AS quedan FROM ventas;
SELECT count(*) AS archivadas FROM ventas_2025;
```

```bash
docker exec -i pg psql -U postgres -q < particiones.sql 2>&1
docker rm -f pg > /dev/null && echo "apagado"
```

```salida
  particion  | count 
-------------+-------
 ventas_2025 |     1
 ventas_2026 |     2
(2 rows)

               QUERY PLAN                
-----------------------------------------
 Seq Scan on ventas_2026 ventas
   Filter: (fecha >= '2026-01-01'::date)
(2 rows)

 quedan 
--------
      2
(1 row)

 archivadas 
------------
          1
(1 row)

apagado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y mira qué tabla aparece en el plan.
2. Quita el `WHERE` del `EXPLAIN`: aparecen las dos particiones.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Particionamiento y archivado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** una fecha sin partición (2027) se rechaza al insertar.

## Autoevaluación del capítulo

```practica
id: sql11-fts
pregunta: ¿Qué operador busca en una tabla FTS5?
texto: MATCH
paso: LIKE no usa el índice invertido.
paso: Respuesta: MATCH.
```

```practica
id: sql11-poda
pregunta: Sin filtrar por la clave de partición, ¿se leen todas las particiones? Responde sí o no.
texto: sí
paso: La poda necesita ese filtro.
paso: Respuesta: sí.
```

## Qué sigue

En el [módulo 12](/curso/sql/12) proteges la base y cambias el esquema sin caídas.
