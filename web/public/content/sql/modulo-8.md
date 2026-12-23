# Módulo 8: Índices B-Tree, compuestos, covering y lectura de EXPLAIN QUERY PLAN

**Vienes de:** [Módulo 7: Funciones de ventana (Window Functions): ranking, acumulados y LAG/LEAD](/curso/sql/7).

**Sigues con:** [Módulo 9: Transacciones ACID, concurrencia, niveles de aislamiento y deadlocks](/curso/sql/9).

## Aprende construyendo

### Tema 1: Cómo funciona un índice B-Tree y cómo leer EXPLAIN QUERY PLAN · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- medir antes con `explain query plan`: Confirma si aparece `SCAN` (lectura completa) o `SEARCH` (uso de índice)
- crear el índice sobre `pedidos(cliente_id, creado_en)`: Acelera el historial de pedidos de cada cliente
- medir después con `explain query plan`: Verificas objetivamente el cambio de `SCAN` a `SEARCH USING INDEX`

**Problema real:** La app va rápida con 100 pedidos en desarrollo, pero al llegar a 2 millones de pedidos cada búsqueda tarda 4 segundos.

**Modelo mental:** Un **índice B-Tree** es el índice alfabético al final de un libro: en vez de leer las 1 000 páginas (`SCAN`), saltas directo a la página exacta en 3 pasos (`SEARCH`).

#### Cómo funciona

```mermaid
flowchart LR
  NoIdx["Sin índice: SCAN pedidos (lento O(n))"] -.->|"CREATE INDEX"| Idx["Con índice: SEARCH pedidos USING INDEX (rápido O(log n))"]
```

1. **Medir ANTES con `EXPLAIN QUERY PLAN`:** Confirma si aparece `SCAN` (lectura completa) o `SEARCH` (uso de índice).
2. **Crear el índice sobre `pedidos(cliente_id, creado_en)`:** Acelera el historial de pedidos de cada cliente.
3. **Medir DESPUÉS con `EXPLAIN QUERY PLAN`:** Verificas objetivamente el cambio de `SCAN` a `SEARCH USING INDEX`.

#### Conceptos clave
- **`SCAN` vs `SEARCH`:** `SCAN` recorre toda la tabla; `SEARCH` salta directo mediante un índice.
- **Índice B-Tree:** Estructura de árbol balanceado ordenada que permite búsquedas por igualdad (`=`) y rango (`<`, `>`, `BETWEEN`) en `O(log n)`.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `25_indices_explain.sql`:

```sql
CREATE INDEX IF NOT EXISTS idx_pedidos_cliente_fecha
ON pedidos (cliente_id, creado_en DESC);

EXPLAIN QUERY PLAN
SELECT id, estado, creado_en
FROM pedidos
WHERE cliente_id = 1
ORDER BY creado_en DESC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 aurora.db < 25_indices_explain.sql
```

La salida muestra `SEARCH pedidos USING INDEX idx_pedidos_cliente_fecha (cliente_id=?)` y ni siquiera necesita ordenar en memoria porque el índice ya está ordenado por `creado_en DESC`.

**Salida esperada:**
```text
SEARCH pedidos USING INDEX idx_pedidos_cliente_fecha (cliente_id=?)
```

> **Trampa común:** Crear 15 índices sobre una tabla donde se escriben miles de filas por segundo: cada `INSERT`/`UPDATE`/`DELETE` debe actualizar todos los índices, haciendo lentas las escrituras.

**Si algo falla:**
- **En PostgreSQL:** Usa `EXPLAIN (ANALYZE, BUFFERS) SELECT ...` para ver tiempos reales y páginas leídas de disco vs caché.

#### Ejercicio verificable 1
En `EXPLAIN QUERY PLAN`, ¿qué diferencia clave indica que tu índice está funcionando correctamente?

**Respuesta esperada:** Cambiar de SCAN (recorrido completo de la tabla) a SEARCH USING INDEX

</details>

### Tema 2: Regla del prefijo izquierdo en índices compuestos y consultas sargables · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- poner columnas de igualdad (`=`) antes que columnas de rango (`>`, `between`): Maximiza el aprovechamiento del B-Tree
- escribir condiciones *sargables*: En vez de `WHERE strftime("%Y", creado_en) = "2026"`, escribe `WHERE creado_en >= "2026-01-01" AND creado_en < "2027-01-01"`
- verificar el índice `(categoria, precio_centavos)` en `aurora.db`: Comprueba `SEARCH` con `EXPLAIN QUERY PLAN`

**Problema real:** Un equipo crea `INDEX(fecha, cliente_id)` y luego busca por `WHERE cliente_id = 1` sin fecha, preguntándose por qué el índice no se usa.

**Modelo mental:** Piensa en una guía telefónica ordenada por `(Apellido, Nombre)`: puedes buscar rápido por «López» o por «López, Ana», pero buscar a todas las «Ana» sin saber el apellido te obliga a leer todo el libro. Y recuerda la regla **Equality before Range**: pon primero columnas de `=` y luego las de rango (`>`, `BETWEEN`).

#### Cómo funciona

```mermaid
flowchart LR
  Idx["INDEX (categoria, precio_centavos)"] --> Ok["WHERE categoria='Tecnologia' AND precio > 5000 (USA ÍNDICE)"]
  Idx --> Bad["WHERE precio > 5000 solo (NO USA PREFIJO)"]
```

1. **Poner columnas de igualdad (`=`) antes que columnas de rango (`>`, `BETWEEN`):** Maximiza el aprovechamiento del B-Tree.
2. **Escribir condiciones *sargables*:** En vez de `WHERE strftime("%Y", creado_en) = "2026"`, escribe `WHERE creado_en >= "2026-01-01" AND creado_en < "2027-01-01"`.
3. **Verificar el índice `(categoria, precio_centavos)` en `aurora.db`:** Comprueba `SEARCH` con `EXPLAIN QUERY PLAN`.

#### Conceptos clave
- **Prefijo izquierdo:** Un índice compuesto `(a, b, c)` acelera búsquedas por `(a)`, `(a, b)` o `(a, b, c)`, pero no por `(b)` solo.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `26_indice_compuesto.sql`:

```sql
CREATE INDEX IF NOT EXISTS idx_productos_cat_precio
ON productos (categoria, precio_centavos);

EXPLAIN QUERY PLAN
SELECT sku, nombre, precio_centavos
FROM productos
WHERE categoria = 'Tecnologia' AND precio_centavos >= 5000;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 aurora.db < 26_indice_compuesto.sql
```

Tanto `categoria = "Tecnologia"` (igualdad) como `precio_centavos >= 5000` (rango) se resuelven directamente navegando el B-Tree.

**Salida esperada:**
```text
SEARCH productos USING INDEX idx_productos_cat_precio (categoria=? AND precio_centavos>?)
```

> **Trampa común:** Envolver la columna indexada en una función (`WHERE UPPER(categoria) = "TECNOLOGIA"`): anula el índice B-Tree normal.

**Si algo falla:**
- **Si necesitas buscar por `LOWER(email)`:** Crea un índice de expresión (`CREATE INDEX idx_email_lower ON clientes(LOWER(email))`).

#### Ejercicio verificable 2
En un índice compuesto `(categoria, precio_centavos)`, ¿por qué conviene colocar la columna usada con `=` antes que la columna usada con `>=`?

**Respuesta esperada:** Porque el B-Tree agrupa primero por igualdad exacta y luego permite recorrer el rango contiguo eficientemente (Equality before Range)

</details>

### Tema 3: Covering Index (Index-Only Scan): responder sin tocar la tabla · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- probar una consulta cubierta por `idx_productos_cat_precio`: Observa las palabras `USING COVERING INDEX` en `EXPLAIN QUERY PLAN`
- conocer `include (nombre)` en postgresql: Permite añadir columnas de carga útil sin inflar la clave de ordenamiento del B-Tree
- no abusar de covering indexes gigantes: Aumentan el tamaño del índice en RAM y el costo de escritura

**Problema real:** Una consulta frecuente sobre el catálogo realiza miles de lecturas aleatorias al disco solo para traer `nombre` y `precio_centavos`.

**Modelo mental:** Un **Covering Index** es cuando el resumen de la portada ya tiene el precio y el nombre, así que ni siquiera abres el expediente interior (`USING COVERING INDEX`).

#### Cómo funciona

```mermaid
flowchart LR
  Q["SELECT categoria, precio_centavos"] -->|"USING COVERING INDEX"| Idx["Responde directo desde el índice"]
```

1. **Probar una consulta cubierta por `idx_productos_cat_precio`:** Observa las palabras `USING COVERING INDEX` en `EXPLAIN QUERY PLAN`.
2. **Conocer `INCLUDE (nombre)` en PostgreSQL:** Permite añadir columnas de carga útil sin inflar la clave de ordenamiento del B-Tree.
3. **No abusar de covering indexes gigantes:** Aumentan el tamaño del índice en RAM y el costo de escritura.

#### Conceptos clave
- **Covering Index:** Índice que incluye todas las columnas requeridas por una consulta, evitando leer la tabla principal (*Index-Only Scan*).

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `27_covering_index.sql`:

```sql
EXPLAIN QUERY PLAN
SELECT categoria, precio_centavos
FROM productos
WHERE categoria = 'Tecnologia';
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 aurora.db < 27_covering_index.sql
```

Verás exactamente `USING COVERING INDEX idx_productos_cat_precio`: cero saltos a la tabla principal.

**Salida esperada:**
```text
SEARCH productos USING COVERING INDEX idx_productos_cat_precio (categoria=?)
```

**Trampa común:** Hacer `SELECT *` en una consulta optimizada: rompe el Covering Index y obliga a leer la tabla entera.

**Si algo falla:**
- **En PostgreSQL:** Para que funcione `Index Only Scan`, `autovacuum` debe mantener actualizado el *visibility map* de la tabla.

#### Ejercicio verificable 3
¿Qué significa que `EXPLAIN QUERY PLAN` muestre `USING COVERING INDEX`?

**Respuesta esperada:** Que todas las columnas solicitadas por la consulta están dentro del índice y el motor no necesita acceder a la tabla principal

</details>

#### Detecta el error
Una consulta hace `SELECT *` con `JOIN` sin índice en la clave foránea y tarda 8 segundos al crecer la tabla. ¿Cómo verificas el *Seq Scan* con `EXPLAIN ANALYZE`?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm8-index
pregunta: Un índice B-Tree acelera sobre todo…
opciones:
- [x] las búsquedas y ordenamientos (lecturas)
- los INSERT masivos
- el borrado de la tabla
- la creación de columnas
pista: Lecturas rápidas.
solucion: Permite encontrar filas sin recorrer toda la tabla; ralentiza un poco las escrituras.
```

```practica
id: sqm8-explain
pregunta: `EXPLAIN QUERY PLAN` sirve para…
opciones:
- [x] ver cómo el motor ejecutará la consulta (y si usa índices)
- ejecutar más rápido siempre
- borrar el plan
- crear índices solo
pista: Muestra el plan.
solucion: Revela si hay escaneos de tabla completos o uso de índices.
```
