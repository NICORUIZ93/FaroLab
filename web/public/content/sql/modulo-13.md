# Módulo 13: Modelado dimensional para analítica: esquema estrella

**Objetivo:** reorganizar los datos para responder preguntas de negocio.

**Vienes de:** [Módulo 12: Seguridad SQL, backups verificados y migraciones sin caídas (Expand & Contract)](/curso/sql/12).

**Sigues con:** [Módulo 14: Replicación y alta disponibilidad en PostgreSQL](/curso/sql/14).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m13 && cd ~/labs/sql/aurora/m13
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m13/tienda.sql`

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

### Tema 1: Hechos, dimensiones y grano · Experto · 55 min

#### Explicación

El modelo normalizado sirve para **operar**. Para **analizar**, el **esquema estrella** simplifica: una tabla de **hechos** en el centro y **dimensiones** alrededor.

Hechos: números que se suman y claves a las dimensiones. Dimensiones: el texto por el que filtras y agrupas.

El **grano** dice qué es una fila de hechos. Se decide primero; aquí es una línea de un pedido pagado. Comprueba siempre que los totales coincidan con el origen.

#### Ejemplos

```animacion
sqlx13-estrella
```

`m13/estrella.sql`

```sql
CREATE TABLE dim_fecha    (id INTEGER PRIMARY KEY, anio INTEGER, mes INTEGER);
CREATE TABLE dim_producto (id INTEGER PRIMARY KEY, nombre TEXT, categoria TEXT);
CREATE TABLE dim_ciudad   (id INTEGER PRIMARY KEY, ciudad TEXT);
-- Grano: una línea de un pedido pagado
CREATE TABLE hechos_ventas (fecha_id INTEGER, producto_id INTEGER, ciudad_id INTEGER,
                            pedido_id INTEGER, cantidad INTEGER, monto INTEGER);

INSERT INTO dim_producto SELECT id, nombre, categoria FROM productos;
INSERT INTO dim_ciudad (ciudad) SELECT DISTINCT COALESCE(ciudad, 'Sin ciudad') FROM clientes;
INSERT INTO dim_fecha
SELECT DISTINCT CAST(strftime('%Y%m', fecha) AS INTEGER),
       CAST(strftime('%Y', fecha) AS INTEGER), CAST(strftime('%m', fecha) AS INTEGER)
FROM pedidos;

INSERT INTO hechos_ventas
SELECT CAST(strftime('%Y%m', p.fecha) AS INTEGER), i.producto_id, c.id,
       p.id, i.cantidad, i.cantidad * i.precio_unitario_centavos
FROM items_pedido i
JOIN pedidos p   ON p.id = i.pedido_id
JOIN clientes cl ON cl.id = p.cliente_id
JOIN dim_ciudad c ON c.ciudad = COALESCE(cl.ciudad, 'Sin ciudad')
WHERE p.estado = 'PAGADO';

SELECT 'origen' AS fuente, SUM(i.cantidad * i.precio_unitario_centavos) AS total
FROM items_pedido i JOIN pedidos p ON p.id = i.pedido_id WHERE p.estado = 'PAGADO'
UNION ALL
SELECT 'estrella', SUM(monto) FROM hechos_ventas;
```

```bash
sqlite3 -box aurora.db < estrella.sql
```

```salida
┌──────────┬────────┐
│  fuente  │ total  │
├──────────┼────────┤
│ origen   │ 404500 │
│ estrella │ 404500 │
└──────────┴────────┘
```

![Captura real (SQLite 3.54.0): verificación de totales en el esquema estrella](./figures/m13-tema1-terminal.png)

**Ejemplo 2 · La consulta de tablero**

`m13/tablero.sql`

```sql
-- COUNT(DISTINCT h.pedido_id) evita contar varias veces un pedido con múltiples líneas de hechos
SELECT f.anio, f.mes, d.categoria, SUM(h.monto) AS total, COUNT(DISTINCT h.pedido_id) AS pedidos
FROM hechos_ventas h
JOIN dim_fecha    f ON f.id = h.fecha_id
JOIN dim_producto d ON d.id = h.producto_id
GROUP BY f.anio, f.mes, d.categoria
ORDER BY f.anio, f.mes, total DESC;

-- dim_ciudad incluye 'Sin ciudad' desde la carga para no perder ventas de clientes con ciudad NULL
SELECT c.ciudad, SUM(h.monto) AS total
FROM hechos_ventas h JOIN dim_ciudad c ON c.id = h.ciudad_id
GROUP BY c.ciudad ORDER BY total DESC;
```

```bash
sqlite3 -box aurora.db < tablero.sql
```

```salida
┌──────┬─────┬─────────────┬────────┬─────────┐
│ anio │ mes │  categoria  │ total  │ pedidos │
├──────┼─────┼─────────────┼────────┼─────────┤
│ 2026 │ 1   │ Periféricos │ 17000  │ 1       │
│ 2026 │ 2   │ Equipos     │ 250000 │ 1       │
│ 2026 │ 2   │ Pantallas   │ 130000 │ 1       │
│ 2026 │ 2   │ Periféricos │ 4000   │ 1       │
│ 2026 │ 2   │ Accesorios  │ 3500   │ 1       │
└──────┴─────┴─────────────┴────────┴─────────┘
┌────────┬────────┐
│ ciudad │ total  │
├────────┼────────┤
│ Bogotá │ 270500 │
│ Cali   │ 134000 │
└────────┴────────┘
```

#### Comprueba que funciona

1. Ejecuta los dos ejemplos: origen y estrella dan el mismo total.
2. **Rompe y comprueba · 2 min:** quita `WHERE p.estado = 'PAGADO'` de la carga. Los totales dejan de coincidir.

**Si no ves eso:** `estrella.sql` se ejecuta una vez; repite el punto de partida antes de repetirlo.

## Autoevaluación del capítulo

```practica
id: sql13-hechos
pregunta: En un esquema estrella, ¿cómo se llama la tabla central?
texto: hechos
paso: Está rodeada de dimensiones.
paso: Respuesta: hechos.
```

```practica
id: sql13-grano
pregunta: ¿Cómo se llama lo que representa una fila de hechos?
texto: grano
paso: Es la primera decisión de diseño.
paso: Respuesta: grano.
```

## Qué sigue

En el [módulo 14](/curso/sql/14) replicas la base para que no se caiga.
