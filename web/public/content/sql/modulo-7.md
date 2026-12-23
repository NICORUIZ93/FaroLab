# Módulo 7: Funciones de ventana (Window Functions): ranking, acumulados y LAG/LEAD

**Vienes de:** [Módulo 6: Subconsultas, EXISTS y consultas legibles con CTEs (WITH y recursivas)](/curso/sql/6).

**Sigues con:** [Módulo 8: Índices B-Tree, compuestos, covering y lectura de EXPLAIN QUERY PLAN](/curso/sql/8).

## Aprende construyendo

### Tema 1: Qué es OVER (PARTITION BY): calcular agregados sin colapsar filas · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar `avg(...) over (partition by categoria)`: Conserva cada fila individual y añade el contexto grupal
- calcular el porcentaje que aporta cada producto al valor de su categoría: Analítica limpia en una sola pasada
- ejecutar sobre `aurora.db`: Compara cada producto contra el promedio de su categoría

**Problema real:** Sin ventanas, tendrías que hacer una CTE agrupada y luego volver a hacer `JOIN` contra la misma tabla.

**Modelo mental:** Una ventana `OVER (PARTITION BY categoria)` mira a los vecinos de la misma categoría sin borrar ninguna fila individual.

#### Cómo funciona

```mermaid
flowchart LR
  Row["Cada producto"] -->|"OVER (PARTITION BY categoria)"| Win["Ve promedio y ranking de su categoría"]
```

1. **Usar `AVG(...) OVER (PARTITION BY categoria)`:** Conserva cada fila individual y añade el contexto grupal.
2. **Calcular el porcentaje que aporta cada producto al valor de su categoría:** Analítica limpia en una sola pasada.
3. **Ejecutar sobre `aurora.db`:** Compara cada producto contra el promedio de su categoría.

#### Conceptos clave
- **Función de ventana:** Función analítica que calcula un resultado sobre un conjunto de filas relacionadas (`OVER (...)`) sin colapsar el número de filas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `22_ventana_promedio.sql`:

```sql
SELECT categoria, sku, nombre,
       ROUND(precio_centavos / 100.0, 2) AS precio_usd,
       ROUND(AVG(precio_centavos) OVER (PARTITION BY categoria) / 100.0, 2) AS prom_categoria_usd
FROM productos
ORDER BY categoria, precio_centavos DESC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 22_ventana_promedio.sql
```

Cada producto de `Tecnologia` muestra su propio precio junto al promedio real de `Tecnologia` (`141.13`).

**Salida esperada:**
```text
5 filas conservadas con el promedio de su categoría en cada fila
```

> **Trampa común:** Intentar filtrar una función de ventana directamente en `WHERE` (`WHERE ROW_NUMBER() OVER (...) = 1`): SQL exige envolverla primero en una CTE y filtrar fuera.

**Si algo falla:**
- **Recuerda el orden lógico:** Las funciones de ventana se evalúan en la etapa de `SELECT`, después de `WHERE` y `GROUP BY`.

#### Ejercicio verificable 1
¿Qué diferencia principal existe entre `GROUP BY` y `OVER (PARTITION BY ...)`?

**Respuesta esperada:** GROUP BY colapsa múltiples filas en una por grupo, mientras OVER (PARTITION BY ...) conserva cada fila individual añadiendo el cálculo de su grupo

</details>

### Tema 2: Top-N por grupo con ROW_NUMBER, RANK y DENSE_RANK · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- distinguir `row_number` (1,2,3), `rank` (1,1,3) y `dense_rank` (1,1,2): Elige según cómo quieras tratar empates
- envolver en cte y filtrar `where pos <= 2`: Patrón universal Top-N por grupo
- probar en `aurora.db`: Devuelve top 2 de Tecnología más los de Bebidas y Hogar

**Problema real:** Usar `LIMIT 2` solo devuelve los 2 más caros de toda la tienda, dejando fuera a Bebidas y Hogar.

**Modelo mental:** `ROW_NUMBER()` numera `1, 2, 3...` reiniciando en `1` dentro de cada categoría (`PARTITION BY categoria`); luego filtras `WHERE pos <= 2` fuera de la CTE.

#### Cómo funciona

```mermaid
flowchart LR
  Win["ROW_NUMBER() OVER (PARTITION BY categoria ORDER BY precio DESC)"] --> Filter["WHERE pos <= 2"]
```

1. **Distinguir `ROW_NUMBER` (1,2,3), `RANK` (1,1,3) y `DENSE_RANK` (1,1,2):** Elige según cómo quieras tratar empates.
2. **Envolver en CTE y filtrar `WHERE pos <= 2`:** Patrón universal Top-N por grupo.
3. **Probar en `aurora.db`:** Devuelve top 2 de Tecnología más los de Bebidas y Hogar.

#### Conceptos clave
- **`ROW_NUMBER()` vs `DENSE_RANK()`:** `ROW_NUMBER` asigna posiciones únicas sin empates; `DENSE_RANK` da la misma posición a empates sin saltar el siguiente número.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `23_top_n_categoria.sql`:

```sql
WITH ranking AS (
  SELECT categoria, sku, nombre, precio_centavos,
         ROW_NUMBER() OVER (PARTITION BY categoria ORDER BY precio_centavos DESC, id ASC) AS pos
  FROM productos
)
SELECT categoria, pos, sku, nombre, ROUND(precio_centavos / 100.0, 2) AS precio_usd
FROM ranking
WHERE pos <= 2
ORDER BY categoria, pos;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 23_top_n_categoria.sql
```

Obtienes los 2 productos más caros por categoría de forma exacta y sin subconsultas correlacionadas lentas.

**Salida esperada:**
```text
Bebidas (1), Hogar (1), Tecnologia (pos 1 Monitor, pos 2 Teclado)
```

> **Trampa común:** Olvidar un criterio de desempate (`id ASC`) en `ORDER BY` de `ROW_NUMBER()`: dos productos con mismo precio pueden alternar posición.

**Si algo falla:**
- **En PostgreSQL / BigQuery / Snowflake:** Algunos motores modernos añaden `QUALIFY pos <= 2` como atajo de la CTE, pero la CTE funciona en 100 % de motores SQL.

#### Ejercicio verificable 2
Si dos productos empatan en el primer lugar, ¿qué posiciones asignan `RANK()` frente a `DENSE_RANK()` al tercer producto?

**Respuesta esperada:** RANK() asigna 3 (salta el 2) y DENSE_RANK() asigna 2 (sin saltos)

</details>

### Tema 3: Acumulados corrientes y comparaciones entre filas con LAG y LEAD · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar `lag(creado_en)` particionado por `cliente_id`: Compara cada compra con la compra anterior del mismo cliente
- calcular total acumulado con `sum(...) over (order by creado_en, id rows between unbounded preceding and current row)`: Control explícito del marco de ventana
- ejecutar sobre `aurora.db`: Muestra el historial evolutivo de compras

**Problema real:** Calcular variaciones respecto a la fila anterior con Self-Join es lento y frágil cuando hay huecos en los IDs.

**Modelo mental:** `LAG(columna)` mira la fila anterior dentro de la ventana y `LEAD(columna)` mira la siguiente; `SUM(...) OVER (ORDER BY ...)` calcula el acumulado corriendo.

#### Cómo funciona

```mermaid
flowchart LR
  P1["Pedido 1 (2026-01-10)"] -->|"LAG(creado_en)"| P2["Pedido 2 (2026-02-14 · anterior: 2026-01-10)"]
```

1. **Usar `LAG(creado_en)` particionado por `cliente_id`:** Compara cada compra con la compra anterior del mismo cliente.
2. **Calcular total acumulado con `SUM(...) OVER (ORDER BY creado_en, id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`:** Control explícito del marco de ventana.
3. **Ejecutar sobre `aurora.db`:** Muestra el historial evolutivo de compras.

#### Conceptos clave
- **`LAG` / `LEAD`:** Funciones de ventana que acceden al valor de una fila anterior (`LAG`) o posterior (`LEAD`) sin hacer Self-Join.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `24_acumulado_y_lag.sql`:

```sql
WITH totales AS (
  SELECT p.id, p.cliente_id, p.creado_en,
         SUM(i.cantidad * i.precio_unitario_centavos) AS total_centavos
  FROM pedidos p
  JOIN items_pedido i ON i.pedido_id = p.id
  GROUP BY p.id, p.cliente_id, p.creado_en
)
SELECT id AS pedido_id, cliente_id, creado_en,
       LAG(creado_en) OVER (PARTITION BY cliente_id ORDER BY creado_en, id) AS compra_anterior,
       ROUND(SUM(total_centavos) OVER (ORDER BY creado_en, id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) / 100.0, 2) AS acumulado_usd
FROM totales
ORDER BY creado_en, id;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 24_acumulado_y_lag.sql
```

El pedido 2 de Ana muestra automáticamente `compra_anterior = 2026-01-10` y el acumulado sube de `59.70` -> `149.60` -> `233.50`.

**Salida esperada:**
```text
Pedido 1 (59.70) -> Pedido 2 (anterior 2026-01-10, acum 149.60) -> Pedido 3 (acum 233.50)
```

**Trampa común:** Omitir `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` cuando hay fechas repetidas: el marco por defecto (`RANGE`) suma todas las filas empatadas juntas.

**Si algo falla:**
- **¿Puedo dar valor por defecto a `LAG`?** Sí: `LAG(creado_en, 1, "Primera compra") OVER (...)`.

#### Ejercicio verificable 3
¿Para qué sirve la función de ventana `LAG(creado_en) OVER (PARTITION BY cliente_id ORDER BY creado_en)`?

**Respuesta esperada:** Para obtener la fecha de la compra inmediatamente anterior del mismo cliente sin hacer un Self-Join

</details>

#### Detecta el error
Alguien ejecuta `UPDATE usuarios SET activo = false;` olvidando la cláusula `WHERE` fuera de una transacción. ¿Qué práctica de seguridad previa (`BEGIN; SELECT ...;`) evita el desastre?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm7-rownum
pregunta: `ROW_NUMBER() OVER (ORDER BY ...)` asigna…
opciones:
- [x] un número correlativo por fila según el orden
- la suma total
- el promedio
- un NULL
pista: Numera filas.
solucion: Enumera 1,2,3… dentro de la ventana según el ORDER BY.
```

```practica
id: sqm7-vs
pregunta: Una función de ventana se diferencia de GROUP BY en que…
opciones:
- [x] no colapsa las filas: cada fila conserva su detalle
- borra columnas
- solo cuenta
- no usa ORDER BY
pista: Mantiene el detalle.
solucion: Calcula sobre un conjunto de filas pero devuelve un valor por cada fila.
```
