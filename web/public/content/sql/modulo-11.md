# Módulo 11: Datos semiestructurados (JSON/JSONB), búsqueda de texto completo (FTS5) y particionamiento

**Vienes de:** [Módulo 10: Vistas (VIEW), Triggers de auditoría y funciones/procedimientos](/curso/sql/10).

**Sigues con:** [Módulo 12: Seguridad SQL, backups verificados y migraciones sin caídas (Expand & Contract)](/curso/sql/12).

## Aprende construyendo

### Tema 1: Columnas JSON / JSONB para atributos variables de productos · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- guardar atributos flexibles con `json(...)` y validarlos con `json_valid`: Impide JSON malformado en la BD
- extraer campos con `json_extract(col, "$.origen")` (o `->>` en sqlite/postgresql): Filtra y proyecta valores internos
- en postgresql indexar jsonb con índices gin: Permite búsquedas `@>` ultrarrápidas

**Problema real:** Un equipo guarda TODO el pedido dentro de un solo blob JSON perdiendo claves foráneas, tipos y velocidad en joins.

**Modelo mental:** La regla híbrida master: columnas relacionales normales para lo fijo y relacional (`id`, `sku`, `precio_centavos`, `cliente_id`) + una columna `atributos_json` (`JSONB` en PostgreSQL) solo para propiedades variables por categoría.

#### Cómo funciona

```mermaid
flowchart LR
  Prod["productos"] --> Fix["Columnas fijas: id, sku, precio"]
  Prod --> Dyn["JSON: { tueste: 'medio', origen: 'Colombia' }"]
```

1. **Guardar atributos flexibles con `json(...)` y validarlos con `json_valid`:** Impide JSON malformado en la BD.
2. **Extraer campos con `json_extract(col, "$.origen")` (o `->>` en SQLite/PostgreSQL):** Filtra y proyecta valores internos.
3. **En PostgreSQL indexar JSONB con índices GIN:** Permite búsquedas `@>` ultrarrápidas.

#### Conceptos clave
- **`JSONB` / JSON1:** Soporte nativo para almacenar y consultar documentos JSON estructurados dentro de SQL.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `34_json_atributos.sql`:

```sql
CREATE TABLE IF NOT EXISTS fichas_producto (
  sku TEXT PRIMARY KEY REFERENCES productos(sku),
  atributos TEXT NOT NULL CHECK (json_valid(atributos))
);

INSERT OR REPLACE INTO fichas_producto (sku, atributos) VALUES
  ('CAF-001', '{"origen":"Colombia","tueste":"medio","gramos":250}'),
  ('MON-005', '{"pulgadas":27,"panel":"IPS","hz":144}');

SELECT sku,
       json_extract(atributos, '$.origen') AS origen,
       json_extract(atributos, '$.hz') AS hz
FROM fichas_producto;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 34_json_atributos.sql
```

La restricción `CHECK (json_valid(atributos))` blinda la columna para que jamás entre JSON roto.

**Salida esperada:**
```text
CAF-001 (origen=Colombia) | MON-005 (hz=144)
```

> **Trampa común:** Meter claves foráneas o montos financieros dentro de JSON: pierdes integridad referencial y agregaciones rápidas.

**Si algo falla:**
- **Atajo moderno:** SQLite 3.38+ y PostgreSQL soportan `atributos ->> "$.origen"` (en PostgreSQL `atributos ->> "origen"`).

#### Ejercicio verificable 1
¿Cuándo conviene usar una columna JSON/JSONB en lugar de columnas SQL tradicionales?

**Respuesta esperada:** Para atributos opcionales y variables por categoría que no participan en claves foráneas ni cálculos financieros principales

</details>

### Tema 2: Búsqueda de texto completo (Full-Text Search con FTS5 / tsvector) · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- crear tabla virtual `productos_fts using fts5(...)`: Construye el índice invertido de texto
- poblar desde `productos`: Indexa SKU, nombre y categoría
- buscar con `match` y ordenar por `rank`: Respuesta en milisegundos con soporte de prefijos (`tecl*`)

**Problema real:** El buscador de la tienda tarda 3 segundos por tecla y no encuentra «teclados» cuando el cliente escribe «teclado».

**Modelo mental:** Un índice **Full-Text** (`FTS5` en SQLite, `tsvector + GIN` en PostgreSQL) funciona como un motor de búsqueda interno: tokeniza palabras en un índice invertido y rankea coincidencias por relevancia (`bm25`).

#### Cómo funciona

```mermaid
flowchart LR
  Q["MATCH 'cafe OR teclado'"] --> FTS["Índice invertido FTS5"] --> Res["Resultados ordenados por relevancia"]
```

1. **Crear tabla virtual `productos_fts USING fts5(...)`:** Construye el índice invertido de texto.
2. **Poblar desde `productos`:** Indexa SKU, nombre y categoría.
3. **Buscar con `MATCH` y ordenar por `rank`:** Respuesta en milisegundos con soporte de prefijos (`tecl*`).

#### Conceptos clave
- **Índice invertido (Full-Text):** Mapa de cada palabra hacia los documentos que la contienen para búsquedas textuales instantáneas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `35_busqueda_fts5.sql`:

```sql
CREATE VIRTUAL TABLE IF NOT EXISTS productos_fts USING fts5(sku, nombre, categoria);
DELETE FROM productos_fts;
INSERT INTO productos_fts (sku, nombre, categoria)
SELECT sku, nombre, categoria FROM productos;

SELECT sku, nombre
FROM productos_fts
WHERE productos_fts MATCH 'tecl* OR cafe'
ORDER BY rank;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 35_busqueda_fts5.sql
```

Encuentra tanto `Teclado Mecanico` (por prefijo `tecl*`) como `Cafe Origen` instantáneamente ordenados por relevancia.

**Salida esperada:**
```text
CAF-001 Cafe Origen 250g | TEC-003 Teclado Mecanico
```

> **Trampa común:** Olvidar sincronizar `productos_fts` cuando se inserta o actualiza `productos` (usa triggers o tabla de contenido externo).

**Si algo falla:**
- **Equivalente en PostgreSQL:** `CREATE INDEX idx_fts ON productos USING GIN (to_tsvector("spanish", nombre));`.

#### Ejercicio verificable 2
¿Por qué un índice Full-Text (`FTS5` o `GIN tsvector`) supera a `LIKE "%palabra%"` en buscadores de catálogo?

**Respuesta esperada:** Porque usa un índice invertido que evita escanear toda la tabla y permite ordenar resultados por relevancia

</details>

### Tema 3: Particionamiento de tablas masivas y archivado histórico · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- elegir particionamiento solo cuando una tabla supere decenas de gb: Antes de eso, buenos índices bastan
- incluir siempre la clave de partición (`creado_en`) en el `where`: Activa *partition pruning* para ignorar particiones irrelevantes
- eliminar datos antiguos con `detach` / `drop` de partición en vez de `delete` masivo: Cero fragmentación y milisegundos de ejecución

**Problema real:** Un `DELETE FROM auditoria WHERE creado_en < "2024-01-01"` bloquea la tabla durante 20 minutos y genera gigabytes de bloat.

**Modelo mental:** El **particionamiento por rango de fechas** divide físicamente una tabla lógica (`pedidos`) en carpetas mensuales (`pedidos_2026_01`, `pedidos_2026_02`): consultar febrero solo abre esa carpeta (*partition pruning*) y archivar 2024 es un `DROP TABLE` instantáneo.

#### Cómo funciona

```mermaid
flowchart LR
  Root["pedidos (tabla padre)"] --> P1["pedidos_2026_01"]
  Root --> P2["pedidos_2026_02"]
  Root --> P3["pedidos_2026_03"]
```

1. **Elegir particionamiento solo cuando una tabla supere decenas de GB:** Antes de eso, buenos índices bastan.
2. **Incluir siempre la clave de partición (`creado_en`) en el `WHERE`:** Activa *partition pruning* para ignorar particiones irrelevantes.
3. **Eliminar datos antiguos con `DETACH` / `DROP` de partición en vez de `DELETE` masivo:** Cero fragmentación y milisegundos de ejecución.

#### Conceptos clave
- **Partition Pruning:** Optimización donde el motor descarta automáticamente las particiones que no coinciden con el rango de fechas de la consulta.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `36_particionamiento_diseno.sql`:

```sql
-- Consulta por rango mensual (en PostgreSQL activa Partition Pruning sobre PARTITION BY RANGE (creado_en)):
SELECT substr(creado_en, 1, 7) AS mes,
       COUNT(*) AS total_pedidos
FROM pedidos
WHERE creado_en >= '2026-01-01' AND creado_en < '2026-04-01'
GROUP BY mes
ORDER BY mes;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 36_particionamiento_diseno.sql
```

Esta agrupación mensual muestra cómo se distribuyen tus pedidos por partición de mes (`2026-01`, `2026-02`, `2026-03`).

**Salida esperada:**
```text
2026-01: 1 | 2026-02: 2 | 2026-03: 1
```

**Trampa común:** Particionar por `creado_en` pero consultar siempre por `id` sin fecha: el motor tendrá que abrir TODAS las particiones empeorando el rendimiento.

**Si algo falla:**
- **Regla de PostgreSQL:** Cualquier `PRIMARY KEY` o `UNIQUE` en una tabla particionada debe incluir la columna de partición.

#### Ejercicio verificable 3
¿Qué ventaja operativa ofrece eliminar datos históricos mediante `DROP` de una partición mensual frente a un `DELETE` masivo?

**Respuesta esperada:** Se ejecuta casi al instante sin bloquear la tabla ni generar fragmentación masiva (bloat/VACUUM)

</details>

#### Detecta el error
Una consulta hace `SELECT *` con `JOIN` sin índice en la clave foránea y tarda 8 segundos al crecer la tabla. ¿Cómo verificas el *Seq Scan* con `EXPLAIN ANALYZE`?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm11-fts
pregunta: FTS (full-text search) sirve para…
opciones:
- [x] buscar palabras dentro de textos de forma eficiente
- ordenar números
- crear índices B-Tree
- normalizar
pista: Texto completo.
solucion: Indexa el contenido para búsquedas por palabras y relevancia.
```

```practica
id: sqm11-json
pregunta: Guardar JSON en una columna es útil cuando…
opciones:
- [x] los datos son semiestructurados y variables
- siempre, en vez de tablas
- para claves primarias
- para índices
pista: Semiestructurado.
solucion: Flexible para datos irregulares; no sustituye el modelo relacional cuando hay estructura clara.
```
