# Módulo 12: Seguridad SQL, backups verificados y migraciones sin caídas (Expand & Contract)

**Objetivo:** evitar inyecciones, recuperar datos y cambiar el esquema sin detener el servicio.

**Vienes de:** [Módulo 11: Datos semiestructurados (JSON/JSONB), búsqueda de texto completo (FTS5) y particionamiento](/curso/sql/11).

**Sigues con:** [Módulo 13: Modelado dimensional para analítica: esquema estrella](/curso/sql/13).

## Punto de partida

```bash
mkdir -p ~/labs/sql/aurora/m12 && cd ~/labs/sql/aurora/m12
```

Todos los capítulos parten de la misma tienda. Guarda `tienda.sql` y crea la base desde cero; puedes repetirlo cuantas veces quieras.

`m12/tienda.sql`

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

### Tema 1: SQL Injection y mínimo privilegio · Experto · 45 min

#### Explicación

Hay **inyección** cuando el texto del usuario se pega dentro de la consulta y pasa a ser código.

La defensa es la **consulta parametrizada**: la consulta lleva `?` y los valores viajan aparte. Escapar comillas a mano no basta.

**Mínimo privilegio:** la aplicación usa un usuario con solo los permisos que necesita, nunca el dueño de la base.

#### Ejemplos

```animacion
sqlx12-inyeccion
```

Este laboratorio ataca **tu propia base local**. Probar inyecciones en sistemas ajenos sin permiso es delito.

`m12/inyeccion.py`

```python
import sqlite3

db = sqlite3.connect("aurora.db")
entrada = "x' OR '1'='1"          # lo que escribe un atacante

mala = f"SELECT * FROM productos WHERE nombre = '{entrada}'"
print("consulta:", mala)
print("concatenada:", len(db.execute(mala).fetchall()), "filas")

buena = "SELECT * FROM productos WHERE nombre = ?"
print("parametrizada:", len(db.execute(buena, (entrada,)).fetchall()), "filas")

solo_lectura = sqlite3.connect("file:aurora.db?mode=ro", uri=True)
try:
    solo_lectura.execute("DELETE FROM productos")
except sqlite3.OperationalError as error:
    print("solo lectura:", error)
```

```bash
python3 inyeccion.py
```

```salida
consulta: SELECT * FROM productos WHERE nombre = 'x' OR '1'='1'
concatenada: 6 filas
parametrizada: 0 filas
solo lectura: attempt to write a readonly database
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y lee la consulta que se formó.
2. Cambia `entrada` a `Mouse`: las dos devuelven una fila.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «SQL Injection y mínimo privilegio», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** en Windows el comando puede ser `python` en vez de `python3`.

### Tema 2: Backups consistentes y restauración probada · Experto · 50 min

#### Explicación

Copiar el archivo de una base en uso puede dar una copia rota. `.backup` de SQLite hace una copia **consistente** en caliente; en PostgreSQL se usa `pg_dump`.

Un backup que nunca se ha restaurado no está probado. Restaura en otro archivo, ejecuta `PRAGMA integrity_check` y compara conteos.

Guarda copias fuera del servidor y decide cuántos datos puedes perder (**RPO**) y cuánto puedes tardar (**RTO**).

#### Ejemplos

```animacion
sqlx12-backup
```

`m12/restaurar.sh`

```bash
sqlite3 aurora.db ".backup copia.db"
sqlite3 aurora.db "DELETE FROM items_pedido; DELETE FROM productos;"    # el desastre
echo "en producción: $(sqlite3 aurora.db 'SELECT COUNT(*) FROM productos;')"

cp copia.db restaurada.db
echo "integridad: $(sqlite3 restaurada.db 'PRAGMA integrity_check;')"
echo "restaurados: $(sqlite3 restaurada.db 'SELECT COUNT(*) FROM productos;')"
cp restaurada.db aurora.db                                              # producción recuperada
```

```bash
bash restaurar.sh
```

```salida
en producción: 0
integridad: ok
restaurados: 6
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** mueve la línea `.backup` debajo del `DELETE`. Los restaurados pasan a 0: la copia llegó tarde.

**Si no ves eso:** repite el punto de partida para recuperar la tienda.

### Tema 3: Migraciones sin caída: Expand & Contract · Experto · 45 min

#### Explicación

Renombrar una columna de golpe rompe la versión de la aplicación que aún está desplegada.

**Expand & Contract** lo hace en pasos: 1) añadir lo nuevo, 2) copiar los datos y escribir en ambos, 3) cambiar las lecturas, 4) borrar lo viejo cuando nadie lo use.

Cada paso es compatible con el anterior, así que puedes volver atrás.

#### Ejemplos

```animacion
sqlx12-expand
```

`m12/migrar.sql`

```sql
-- 1. Expandir: la aplicación vieja sigue funcionando
ALTER TABLE productos ADD COLUMN precio_pesos REAL;
CREATE TRIGGER sincroniza AFTER UPDATE OF precio_centavos ON productos
BEGIN UPDATE productos SET precio_pesos = NEW.precio_centavos / 100.0 WHERE id = NEW.id; END;

-- 2. Rellenar y verificar
UPDATE productos SET precio_pesos = precio_centavos / 100.0 WHERE precio_pesos IS NULL;
UPDATE productos SET precio_centavos = 9500 WHERE id = 1;       -- escritura de la app vieja
SELECT COUNT(*) AS pendientes FROM productos WHERE precio_pesos IS NOT precio_centavos / 100.0;

-- 3 y 4. Desplegada la app nueva, se contrae
DROP TRIGGER sincroniza;
ALTER TABLE productos DROP COLUMN precio_centavos;
SELECT sku, precio_pesos FROM productos WHERE id = 1;
```

```bash
sqlite3 -box aurora.db < migrar.sql
```

```salida
┌────────────┐
│ pendientes │
├────────────┤
│ 0          │
└────────────┘
┌────────┬──────────────┐
│  sku   │ precio_pesos │
├────────┼──────────────┤
│ TEC-01 │ 95.0         │
└────────┴──────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: `pendientes` es 0 antes de contraer.
2. Explica qué pasaría si borras la columna antes de desplegar la aplicación nueva.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Migraciones sin caída: Expand & Contract», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `DROP COLUMN` necesita SQLite 3.35 o posterior.

### Tema 4: Permisos con GRANT y seguridad por filas · Experto · 45 min

#### Explicación

La aplicación no debe conectarse como superusuario: si alguien logra inyectar SQL, podría todo. Se crea un **rol** y con **`GRANT`** se le da solo lo que necesita (**mínimo privilegio**).

La **seguridad por filas** (*Row Level Security*) va más allá: una **política** decide qué filas ve cada quien, aunque la consulta olvide el `WHERE`. El dueño de la tabla y los superusuarios se la saltan, por eso se prueba con el rol de la aplicación.

#### Ejemplos

```animacion
sqlx-permisos
```

**Preparación** (con el contenedor `ex-pg` encendido, carpeta `permisos`)

```bash
mkdir -p ~/labs/sql/extra && cd ~/labs/sql/extra
docker rm -f ex-pg 2>/dev/null
docker run -d --rm --name ex-pg -e POSTGRES_PASSWORD=practica postgres:18-alpine -c shared_preload_libraries=pg_stat_statements
sleep 5
```

`permisos.sql`

```sql
CREATE TABLE pedido (id int, empresa text, detalle text);
INSERT INTO pedido VALUES (1,'acme','cajas'), (2,'globex','cintas');

CREATE ROLE app LOGIN PASSWORD 'solo-practica';
GRANT SELECT ON pedido TO app;                 -- puede leer, nada más

ALTER TABLE pedido ENABLE ROW LEVEL SECURITY;
CREATE POLICY solo_mi_empresa ON pedido
  USING (empresa = current_setting('app.empresa', true));

SET ROLE app;
SET app.empresa = 'acme';
SELECT * FROM pedido;
DELETE FROM pedido;                            -- no tiene ese permiso
```

```bash
docker exec ex-pg psql -U postgres -c "drop database if exists p" -c "create database p" -c "drop role if exists app"
docker exec -i ex-pg psql -U postgres -d p -q < permisos.sql
```

```salida
id | empresa | detalle
----+---------+---------
  1 | acme    | cajas
(1 row)

ERROR:  permission denied for table pedido
```

#### Comprueba que funciona

1. Solo aparece el pedido de `acme` y el `DELETE` es rechazado: el error es lo esperado.
2. **Rompe y comprueba · 3 min:** borra la línea `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`: `app` ve también los pedidos de `globex`.

**Si no ves eso:** si ves todas las filas, comprueba que hiciste `SET ROLE app`.

## Autoevaluación del capítulo

```practica
id: sql12-param
pregunta: ¿Qué símbolo marca un parámetro en sqlite3 de Python?
texto: ?
paso: El valor viaja aparte de la consulta.
paso: Respuesta: ?.
```

```practica
id: sql12-backup
pregunta: ¿Un backup sin restauración probada está verificado? Responde sí o no.
texto: no
paso: Solo restaurar demuestra que sirve.
paso: Respuesta: no.
```

## Qué sigue

En el [módulo 13](/curso/sql/13) modelas datos para analizarlos.
