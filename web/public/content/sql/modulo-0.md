# Módulo 0: Qué es una base de datos, tablas y tus primeros datos en SQLite

**Objetivo:** crear tu primera base de datos, meter filas, leerlas y cambiarlas sin accidentes.

**Sigues con:** [Módulo 1: Filtrar, ordenar y paginar resultados: WHERE, ORDER BY y LIMIT](/curso/sql/1).


**Si usas Mac (una sola vez en todo el curso):** para que la Terminal ignore comentarios `#` al pegar comandos en cualquier ventana futura, ejecuta una vez:

```bash
echo 'setopt interactivecomments' >> ~/.zshrc && source ~/.zshrc
```

## Punto de partida

**Instala SQLite desde cero**

| Sistema | Cómo |
|---|---|
| Windows 10/11 | En PowerShell: `winget install -e --id SQLite.SQLite` |
| macOS | Ya viene instalado; para la versión nueva, `brew install sqlite` |
| Linux (Ubuntu/Debian) | `sudo apt update && sudo apt install -y sqlite3` |

Comprueba con `sqlite3 --version`. Si dice que no encuentra el comando, cierra la terminal y abre otra. Necesitas la versión 3.37 o posterior. ¿Nunca has programado? Lee antes [Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#sql).

```bash
mkdir -p ~/labs/sql/aurora/m00 && cd ~/labs/sql/aurora/m00
```

## Aprende construyendo

### Tema 1: Qué es una tabla, una fila y una columna · Fundamentos · 35 min

#### Explicación

Una **base de datos** guarda información ordenada para buscarla y cambiarla sin perderla. **SQLite** la guarda entera en un archivo.

Una **tabla** se parece a una hoja: cada **columna** es un dato (nombre, precio) y cada **fila** es un registro (un producto).

A diferencia de una hoja, la tabla tiene **reglas**: el tipo de cada columna y restricciones como `NOT NULL` (obligatorio), `UNIQUE` (sin repetidos) y `PRIMARY KEY` (identifica la fila).

El dinero se guarda en **centavos** enteros, así no hay errores de decimales.

#### Ejemplos

```animacion
sqlx00-tabla
```

**Ejemplo 1 · Tu primera tabla**. El bloque siguiente la crea en `aurora.db` y lista sus columnas.

`m00/crear.sql`

```sql
CREATE TABLE productos (
  id              INTEGER PRIMARY KEY,
  sku             TEXT    NOT NULL UNIQUE,
  nombre          TEXT    NOT NULL,
  precio_centavos INTEGER NOT NULL CHECK (precio_centavos >= 0),
  stock           INTEGER NOT NULL DEFAULT 0
) STRICT;                       -- STRICT: rechaza tipos equivocados

SELECT name AS columna, type AS tipo, "notnull" AS obligatoria FROM pragma_table_info('productos');
```

```bash
sqlite3 -box aurora.db < crear.sql
```

```salida
┌─────────────────┬─────────┬─────────────┐
│     columna     │  tipo   │ obligatoria │
├─────────────────┼─────────┼─────────────┤
│ id              │ INTEGER │ 0           │
│ sku             │ TEXT    │ 1           │
│ nombre          │ TEXT    │ 1           │
│ precio_centavos │ INTEGER │ 1           │
│ stock           │ INTEGER │ 1           │
└─────────────────┴─────────┴─────────────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: salen cinco columnas.
2. **Rompe y comprueba · 2 min:** ejecútalo otra vez. SQLite responde que la tabla `productos` ya existe.

**Si no ves eso:** revisa que cada instrucción termine en `;`.

### Tema 2: Insertar y leer con SELECT · Fundamentos · 40 min

#### Explicación

`INSERT INTO` añade filas. Nombra las columnas: así el orden queda claro y las que tienen valor por defecto se pueden omitir.

`SELECT columnas FROM tabla` las lee. `*` trae todas; en programas conviene nombrarlas.

El texto va entre comillas **simples**. Las reglas de la tabla rechazan los datos malos.

#### Ejemplos

```animacion
sqlx00-insert
```

`m00/insertar.sql`

```sql
INSERT INTO productos (sku, nombre, precio_centavos, stock) VALUES
  ('TEC-01', 'Teclado', 9000, 12),
  ('MOU-01', 'Mouse',   4000, 30);
INSERT INTO productos (sku, nombre, precio_centavos) VALUES ('MON-01', 'Monitor', 65000);

SELECT sku, nombre, precio_centavos / 100.0 AS precio, stock FROM productos;

INSERT INTO productos (sku, nombre, precio_centavos) VALUES ('TEC-01', 'Otro', 1);        -- repetido
INSERT INTO productos (sku, nombre, precio_centavos) VALUES ('CAB-01', 'Cable', -5);      -- negativo
SELECT COUNT(*) AS filas FROM productos;
```

```bash
sqlite3 -box aurora.db < insertar.sql
```

```salida
┌────────┬─────────┬────────┬───────┐
│  sku   │ nombre  │ precio │ stock │
├────────┼─────────┼────────┼───────┤
│ TEC-01 │ Teclado │ 90.0   │ 12    │
│ MOU-01 │ Mouse   │ 40.0   │ 30    │
│ MON-01 │ Monitor │ 650.0  │ 0     │
└────────┴─────────┴────────┴───────┘
Runtime error near line 8: UNIQUE constraint failed: productos.sku (19)
Runtime error near line 9: CHECK constraint failed: precio_centavos >= 0 (19)
┌───────┐
│ filas │
├───────┤
│ 3     │
└───────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: dos errores y siguen siendo 3 filas. El Monitor tiene stock 0 por el `DEFAULT`.
2. Añade un producto propio y vuelve a listar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Insertar y leer con SELECT», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta antes el ejemplo del tema 1, que crea la tabla.

### Tema 3: Actualizar y borrar con cuidado · Fundamentos · 45 min

#### Explicación

`UPDATE ... SET ... WHERE` cambia filas y `DELETE FROM ... WHERE` las borra.

Sin `WHERE` afectan a **toda la tabla**, sin preguntar.

Hábito que salva: primero un `SELECT` con el mismo `WHERE` para ver qué tocarás, luego el cambio dentro de `BEGIN` y, si el número no es el esperado, `ROLLBACK`.

#### Ejemplos

```animacion
sqlx00-update
```

`m00/cambiar.sql`

```sql
UPDATE productos SET stock = stock - 1 WHERE sku = 'TEC-01';
SELECT changes() AS filas_cambiadas;

BEGIN;
DELETE FROM productos;                                   -- olvidaste el WHERE
SELECT COUNT(*) AS dentro_de_la_transaccion FROM productos;
ROLLBACK;                                                -- deshacer
SELECT COUNT(*) AS despues_del_rollback FROM productos;

DELETE FROM productos WHERE sku = 'MON-01';
SELECT sku, stock FROM productos;
```

```bash
sqlite3 -box aurora.db < cambiar.sql
```

```salida
┌─────────────────┐
│ filas_cambiadas │
├─────────────────┤
│ 1               │
└─────────────────┘
┌──────────────────────────┐
│ dentro_de_la_transaccion │
├──────────────────────────┤
│ 0                        │
└──────────────────────────┘
┌──────────────────────┐
│ despues_del_rollback │
├──────────────────────┤
│ 3                    │
└──────────────────────┘
┌────────┬───────┐
│  sku   │ stock │
├────────┼───────┤
│ TEC-01 │ 11    │
│ MOU-01 │ 30    │
└────────┴───────┘
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y sigue los números: 0 dentro de la transacción y 3 después.
2. **Rompe y comprueba · 2 min:** quita `BEGIN;` y `ROLLBACK;`. La tabla queda vacía. Recrea la base borrando `aurora.db` y repitiendo los temas.

**Si no ves eso:** `changes()` cuenta las filas de la última escritura.

## Autoevaluación del capítulo

```practica
id: sql0-unique
pregunta: ¿Qué restricción impide dos productos con el mismo sku?
texto: UNIQUE
paso: Es una regla sobre los valores repetidos.
paso: Se llama UNIQUE.
```

```practica
id: sql0-where
pregunta: ¿A cuántas filas afecta un DELETE sin WHERE?
texto: todas
paso: No hay condición que filtre.
paso: Respuesta: todas.
```

## Qué sigue

En el [módulo 1](/curso/sql/1) eliges qué filas quieres ver y en qué orden.

**Para ir más allá:** [Documentación de SQLite](https://www.sqlite.org/lang.html)
