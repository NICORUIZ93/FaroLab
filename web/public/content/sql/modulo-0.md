# Módulo 0: Qué es una base de datos, tablas y tus primeros datos en SQLite

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** **Es dueño único de SQL y modelado relacional.**

**Sigues con:** [Módulo 1: Filtrar, ordenar y paginar resultados: WHERE, ORDER BY y LIMIT](/curso/sql/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#sql)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **SQL**. Escribes las consultas en archivos `.sql` desde un editor como VS Code y las ejecutas en un cliente como **DB Browser for SQLite** o con `sqlite3` en la terminal. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Qué es una tabla, una fila y una columna (tu primera libreta digital) · Básico · 35 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- crear el archivo `01_crear_productos.sql`: Guardar tus comandos en archivos `.sql` te permite repetirlos sin errores
- definir `primary key` y `not null`: Impide filas sin nombre o códigos repetidos
- ejecutar `sqlite3 aurora.db < 01_crear_productos.sql`: Crea de verdad el archivo `aurora.db` dentro de `~/labs/sql/tienda-aurora`

**Problema real:** Guardar pedidos en archivos de texto sueltos hace imposible buscar rápido qué productos cuestan menos de 20 dólares o evitar repetir el mismo código.

#### Cómo funciona

```mermaid
flowchart LR
  DB["aurora.db (archivador)"] --> T["Tabla productos"]
  T --> C["Columnas: id, sku, nombre, precio_centavos, stock"]
```

1. **Crear el archivo `01_crear_productos.sql`:** Guardar tus comandos en archivos `.sql` te permite repetirlos sin errores.
2. **Definir `PRIMARY KEY` y `NOT NULL`:** Impide filas sin nombre o códigos repetidos.
3. **Ejecutar `sqlite3 aurora.db < 01_crear_productos.sql`:** Crea de verdad el archivo `aurora.db` dentro de `~/labs/sql/tienda-aurora`.

#### Conceptos clave
- **Tabla SQL:** Estructura de filas y columnas con reglas claras de qué dato entra en cada columna.
- **`PRIMARY KEY`:** Identificador único de cada fila (como el número de documento de una persona).

#### Instalación del ambiente desde cero (Windows, macOS y Linux)

No damos por instalada ninguna herramienta en tu equipo. Instala **SQLite 3 (cero servidores para arrancar) y Docker para PostgreSQL** según tu sistema operativo:

| Sistema Operativo | Comando oficial de instalación |
|---|---|
| **Windows 11/10** (PowerShell) | `winget install -e --id SQLite.SQLite Docker.DockerDesktop` |
| **macOS** (Terminal + Homebrew) | `brew install sqlite && brew install --cask docker` |
| **Linux** (Ubuntu / Debian) | `sudo apt update && sudo apt install -y sqlite3 docker.io` |

**Verificación rápida en tu terminal:**
```bash
sqlite3 --version
```

**Si la terminal dice "comando no encontrado" (`PATH`):** cierra y abre una terminal nueva tras instalar; en Windows verifica *Variables de entorno → Path*, y en macOS Apple Silicon comprueba que `/opt/homebrew/bin` esté cargado en `~/.zshrc`.

#### Vista previa visual: Consulta relacional `SELECT` + `WHERE` sobre tablas reales

Haz clic en un filtro para ver qué filas devuelve exactamente el motor SQL:

```preview
<style>
  .bar { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
  button { padding: 4px 9px; border-radius: 6px; border: 1px solid var(--border); background: var(--card); color: var(--fg); cursor: pointer; font-size: 11px; font-family: monospace; }
  button.on { background: var(--accent); color: #fff; border-color: transparent; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid var(--border); padding: 5px 8px; text-align: left; }
  th { background: var(--card); }
</style>
<div class="bar" id="bar">
  <button class="on" data-q="all">SELECT * FROM pedidos</button>
  <button data-q="gt100">WHERE total > 100</button>
  <button data-q="pag">WHERE estado = 'PAGADO'</button>
</div>
<table><thead><tr><th>id</th><th>cliente</th><th>estado</th><th>total</th></tr></thead><tbody id="tb"></tbody></table>
<script>
  const rows = [
    { id: 1, cliente: 'Ana', estado: 'PAGADO', total: 145 },
    { id: 2, cliente: 'Luis', estado: 'PENDIENTE', total: 60 },
    { id: 3, cliente: 'Sofía', estado: 'PAGADO', total: 220 },
    { id: 4, cliente: 'Mateo', estado: 'CANCELADO', total: 95 }
  ];
  function run(mode) {
    const out = mode === 'gt100' ? rows.filter(r => r.total > 100)
      : mode === 'pag' ? rows.filter(r => r.estado === 'PAGADO') : rows;
    document.getElementById('tb').innerHTML = out.map(r => `<tr><td>${r.id}</td><td>${r.cliente}</td><td>${r.estado}</td><td>$${r.total}</td></tr>`).join('');
  }
  document.getElementById('bar').onclick = (e) => {
    if (!e.target.dataset.q) return;
    document.querySelectorAll('#bar button').forEach(b => b.classList.toggle('on', b === e.target));
    run(e.target.dataset.q);
  };
  run('all');
</script>
```

[Laboratorio visual interactivo: SQL JOINs en vivo + Índice B-Tree vs Seq Scan](/visuals/temas/sql/joins-e-indices.html)

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea la carpeta del proyecto** (solo la primera vez):

```bash
mkdir -p ~/labs/sql/tienda-aurora && cd ~/labs/sql/tienda-aurora
```

**Paso 2 — Crea el archivo `01_crear_productos.sql`** dentro de `~/labs/sql/tienda-aurora`:

```sql
CREATE TABLE IF NOT EXISTS productos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL,
  precio_centavos INTEGER NOT NULL CHECK (precio_centavos >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
);
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 aurora.db < 01_crear_productos.sql && sqlite3 aurora.db ".tables"
```

Acabas de crear `aurora.db` y la tabla `productos`. Todos los módulos siguientes trabajarán sobre esta misma base de datos `aurora.db`.

**Salida esperada:**
```text
productos
```

> **Trampa común:** Usar `REAL`/`FLOAT` para precios de dinero: los decimales binarios redondean mal; guardar centavos como `INTEGER` (ej. `1490` = `$14.90`) es exacto siempre.

**Si algo falla:**
- **`sqlite3: command not found`:** Instala SQLite (`brew install sqlite` en macOS, `sudo apt install sqlite3` en Ubuntu o desde sqlite.org en Windows).

#### Ejercicio verificable 1
¿Qué restricción SQL garantiza que dos productos no puedan repetir el mismo `sku`?

**Respuesta esperada:** UNIQUE

</details>

### Tema 2: Insertar tus primeros productos y leerlos con SELECT · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar `insert or ignore` para poder re-ejecutar el script: Así nunca falla por clave duplicada si lo corres dos veces
- nombrar columnas explícitamente en `select`: Es más claro y rápido que `SELECT *`
- formatear la salida con `-header -column`: Hace que la terminal muestre una tabla ordenada y fácil de leer

**Problema real:** Muchos principiantes usan `SELECT *` para todo y olvidan cómo elegir exactamente qué columnas mostrar.

#### Cómo funciona

```mermaid
flowchart LR
  Ins["INSERT INTO productos"] --> DB["aurora.db"]
  DB --> Sel["SELECT sku, nombre, precio_centavos"]
```

1. **Usar `INSERT OR IGNORE` para poder re-ejecutar el script:** Así nunca falla por clave duplicada si lo corres dos veces.
2. **Nombrar columnas explícitamente en `SELECT`:** Es más claro y rápido que `SELECT *`.
3. **Formatear la salida con `-header -column`:** Hace que la terminal muestre una tabla ordenada y fácil de leer.

#### Conceptos clave
- **`INSERT INTO`:** Comando SQL para agregar una o más filas nuevas a una tabla.
- **`SELECT`:** Comando SQL para consultar y proyectar columnas desde una o más tablas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `02_insertar_y_leer.sql`:

```sql
INSERT OR IGNORE INTO productos (sku, nombre, categoria, precio_centavos, stock) VALUES
  ('CAF-001', 'Cafe Origen 250g', 'Bebidas', 1490, 40),
  ('TAZ-002', 'Taza Ceramica', 'Hogar', 2990, 15),
  ('TEC-003', 'Teclado Mecanico', 'Tecnologia', 8990, 8),
  ('RAT-004', 'Raton Inalambrico', 'Tecnologia', 3450, 22),
  ('MON-005', 'Monitor 27 pulgadas', 'Tecnologia', 29900, 0);

SELECT sku, nombre, precio_centavos, stock FROM productos;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 02_insertar_y_leer.sql
```

Ahora tu base de datos `aurora.db` ya tiene 5 productos reales que usaremos y ampliaremos durante todo el curso.

**Salida esperada:**
```text
sku      nombre               precio_centavos  stock
CAF-001  Cafe Origen 250g     1490             40
...
```

> **Trampa común:** Olvidar listar las columnas en `INSERT INTO productos VALUES (...)`: si mañana añades una columna nueva a la tabla, el script se rompe.

**Si algo falla:**
- **No salen encabezados en SQLite:** Añade `-header -column` al llamar a `sqlite3`.

#### Ejercicio verificable 2
¿Por qué conviene escribir los nombres de columnas explícitos en `SELECT` en lugar de usar siempre `SELECT *`?

**Respuesta esperada:** Porque devuelve solo los datos necesarios, evita romper el código si cambia la tabla y reduce tráfico y memoria

</details>

### Tema 3: Actualizar y borrar filas con cuidado usando UPDATE y DELETE · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- probar el filtro primero con `select`: Confirmas que coincide exactamente con 1 fila
- ejecutar `update ... set ... where ...`: Repone 5 unidades de stock del monitor
- comprobar el resultado final: Verificas el nuevo stock en `aurora.db`

**Problema real:** Un descuido sin cláusula `WHERE` (`DELETE FROM productos;` o `UPDATE productos SET stock = 0;`) borra o sobrescribe TODA la tabla en milisegundos.

#### Cómo funciona

```mermaid
flowchart LR
  Check["1. SELECT ... WHERE sku='MON-005'"] --> Upd["2. UPDATE ... WHERE sku='MON-005'"]
```

1. **Probar el filtro primero con `SELECT`:** Confirmas que coincide exactamente con 1 fila.
2. **Ejecutar `UPDATE ... SET ... WHERE ...`:** Repone 5 unidades de stock del monitor.
3. **Comprobar el resultado final:** Verificas el nuevo stock en `aurora.db`.

#### Conceptos clave
- **`UPDATE` / `DELETE`:** Sentencias DML para modificar o eliminar filas existentes que cumplan el `WHERE`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `03_actualizar_stock.sql`:

```sql
UPDATE productos
SET stock = stock + 5
WHERE sku = 'MON-005';

SELECT sku, nombre, stock FROM productos WHERE sku = 'MON-005';
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 03_actualizar_stock.sql
```

Nota `stock = stock + 5`: lee el valor actual y le suma 5 de forma relativa en vez de sobrescribirlo con un número fijo.

**Salida esperada:**
```text
sku      nombre               stock
MON-005  Monitor 27 pulgadas  5
```

**Trampa común:** Ejecutar `UPDATE` o `DELETE` sin `WHERE`: modifica o borra todas las filas de la tabla sin pedir confirmación.

**Si algo falla:**
- **Modifiqué todas las filas por accidente en práctica:** En producción usarás transacciones (`BEGIN; ... ROLLBACK;`), que aprenderás en el Módulo 9.

#### Ejercicio verificable 3
¿Qué hábito simple evita borrar o sobrescribir accidentalmente toda una tabla con `DELETE` o `UPDATE`?

**Respuesta esperada:** Probar primero un SELECT con la misma cláusula WHERE para verificar exactamente qué filas coinciden

</details>

#### Detecta el error
Una consulta filtra `WHERE fecha_baja = NULL` y devuelve 0 filas aunque hay decenas de registros sin fecha de baja. ¿Por qué `= NULL` siempre evalúa a `UNKNOWN` frente a `IS NULL`?

