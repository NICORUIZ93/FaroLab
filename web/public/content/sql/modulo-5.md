# Módulo 5: Combinar tablas a fondo: INNER JOIN, LEFT JOIN, self-join y trampas de multiplicación

**Vienes de:** [Módulo 4: Diseño relacional desde cero: normalización (1FN–3FN) y claves foráneas](/curso/sql/4).

**Sigues con:** [Módulo 6: Subconsultas, EXISTS y consultas legibles con CTEs (WITH y recursivas)](/curso/sql/6).

## Aprende construyendo

### Tema 1: INNER JOIN multi-tabla: reconstruir la factura completa de un pedido · Intermedio · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar alias cortos y claros (`c`, `p`, `i`, `pr`): Evita ambigüedad cuando varias tablas tienen columna `id`
- unir las 4 tablas en cadena: Muestra cliente, fecha, SKU, cantidad y subtotal de línea
- calcular el total por pedido con `group by`: Suma `cantidad * precio_unitario_centavos` por pedido

**Problema real:** Usar la sintaxis vieja con comas (`FROM a, b WHERE a.id = b.a_id`) facilita olvidar una condición y provocar un producto cartesiano gigante.

**Modelo mental:** Un `INNER JOIN` es un engranaje que encaja dos tablas usando una llave común (`p.cliente_id = c.id`): solo salen las filas que encuentran pareja en ambos lados.

#### Cómo funciona

```mermaid
flowchart LR
  C["clientes c"] -->|"JOIN p.cliente_id=c.id"| P["pedidos p"]
  P -->|"JOIN i.pedido_id=p.id"| I["items_pedido i"]
  I -->|"JOIN pr.id=i.producto_id"| PR["productos pr"]
```

1. **Usar alias cortos y claros (`c`, `p`, `i`, `pr`):** Evita ambigüedad cuando varias tablas tienen columna `id`.
2. **Unir las 4 tablas en cadena:** Muestra cliente, fecha, SKU, cantidad y subtotal de línea.
3. **Calcular el total por pedido con `GROUP BY`:** Suma `cantidad * precio_unitario_centavos` por pedido.

#### Conceptos clave
- **`INNER JOIN`:** Combina filas de dos tablas conservando únicamente aquellas donde la condición `ON` coincide en ambas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `16_inner_join_factura.sql`:

```sql
SELECT p.id AS pedido_id,
       c.nombre AS cliente,
       pr.sku,
       i.cantidad,
       ROUND((i.cantidad * i.precio_unitario_centavos) / 100.0, 2) AS subtotal_usd
FROM pedidos p
INNER JOIN clientes c ON c.id = p.cliente_id
INNER JOIN items_pedido i ON i.pedido_id = p.id
INNER JOIN productos pr ON pr.id = i.producto_id
ORDER BY p.id, pr.sku;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 16_inner_join_factura.sql
```

En una sola consulta legible reconstruiste las 5 líneas de factura de todos los pedidos de `aurora.db`.

**Salida esperada:**
```text
5 líneas mostrando pedidos 1, 2 (Ana Lopez) y 3 (Luis Perez) con sus SKUs y subtotales
```

> **Trampa común:** Escribir un `JOIN` olvidando la cláusula `ON` (o cruzando columnas equivocadas): multiplica N × M filas.

**Si algo falla:**
- **`ambiguous column name: id`:** Prefija siempre la columna con el alias de su tabla (`p.id`, `c.id`).

#### Ejercicio verificable 1
¿Por qué `Sofia Ruiz` (cliente 3) NO aparece en el resultado de un `INNER JOIN` entre `clientes` y `pedidos`?

**Respuesta esperada:** Porque Sofía aún no tiene filas en pedidos y INNER JOIN solo conserva registros con coincidencia en ambas tablas

</details>

### Tema 2: LEFT JOIN y el patrón Anti-Join para encontrar lo que falta · Intermedio · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- listar todos los clientes con su conteo de pedidos (`count(p.id)`): ¡Ojo! Usa `COUNT(p.id)` y NO `COUNT(*)`, o Sofía saldrá con `1` en vez de `0`
- aplicar el patrón anti-join (`where p.id is null`): Encuentra clientes sin compras en milisegundos
- mover filtros opcionales de la tabla derecha dentro del `on`: Así no pierdes las filas sin coincidencia

**Problema real:** Usar `LEFT JOIN` pero poner un filtro de la tabla derecha en el `WHERE` (`WHERE p.estado = "PAGADO"`) lo convierte accidentalmente en `INNER JOIN`.

**Modelo mental:** `LEFT JOIN` conserva **todas** las filas de la tabla izquierda (`clientes`); si no tienen pedido a la derecha, rellena esas columnas con `NULL`. Luego `WHERE p.id IS NULL` deja únicamente a quienes no compraron.

#### Cómo funciona

```mermaid
flowchart LR
  C["Todos los clientes (Ana, Luis, Sofia)"] -->|"LEFT JOIN pedidos"| R["Sofia sale con p.id = NULL"]
  R -->|"WHERE p.id IS NULL"| Anti["Solo Sofia Ruiz"]
```

1. **Listar todos los clientes con su conteo de pedidos (`COUNT(p.id)`):** ¡Ojo! Usa `COUNT(p.id)` y NO `COUNT(*)`, o Sofía saldrá con `1` en vez de `0`.
2. **Aplicar el patrón Anti-Join (`WHERE p.id IS NULL`):** Encuentra clientes sin compras en milisegundos.
3. **Mover filtros opcionales de la tabla derecha dentro del `ON`:** Así no pierdes las filas sin coincidencia.

#### Conceptos clave
- **`LEFT JOIN`:** Conserva todas las filas de la tabla izquierda y rellena con `NULL` la derecha cuando no hay coincidencia.
- **Anti-Join:** Patrón `LEFT JOIN ... WHERE derecha.id IS NULL` (o `NOT EXISTS`) para hallar registros sin relación.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `17_left_join_clientes.sql`:

```sql
SELECT c.nombre,
       COUNT(p.id) AS total_pedidos
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.id, c.nombre
ORDER BY total_pedidos DESC, c.nombre ASC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 17_left_join_clientes.sql
```

Observa que `Sofia Ruiz` aparece ahora con `total_pedidos = 0` gracias a `LEFT JOIN` y `COUNT(p.id)`.

**Salida esperada:**
```text
Ana Lopez: 2 | Luis Perez: 1 | Sofia Ruiz: 0
```

> **Trampa común:** Usar `COUNT(*)` tras un `LEFT JOIN`: cuenta la fila con `NULL` como `1` pedido falso para Sofía.

**Si algo falla:**
- **¿Qué pasa si filtro `WHERE p.estado = "PAGADO"` en el `LEFT JOIN`?** Descarta a Sofía porque `NULL = "PAGADO"` es falso; ponlo en `ON p.cliente_id = c.id AND p.estado = "PAGADO"`.

#### Ejercicio verificable 2
Al contar pedidos por cliente con `LEFT JOIN`, ¿por qué debemos usar `COUNT(p.id)` en lugar de `COUNT(*)`?

**Respuesta esperada:** Porque COUNT(*) contaría la fila sin coincidencia como 1, mientras COUNT(p.id) ignora el NULL y devuelve 0 correctamente

</details>

### Tema 3: Trampa de fan-out (multiplicación de totales) y Self-Join · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- verificar siempre el conteo de filas tras cada `join`: Si creció inesperadamente, detectaste fan-out
- comparar pares de productos de la misma categoría con self-join: Une una tabla consigo misma usando dos alias (`p1`, `p2`) y `p1.id < p2.id`
- evitar pares espejados `(a,b)` y `(b,a)`: La condición `p1.id < p2.id` evita duplicados y compararse consigo mismo

**Problema real:** El reporte mensual de ventas muestra el doble de ingresos reales porque un pedido con 3 ítems se cruzó con 2 pagos parciales generando 6 filas.

**Modelo mental:** Si dos tablas hijas cuelgan del mismo padre, **pre-agrega** cada hija por separado (en subconsulta o CTE) antes de unirlas para mantener granularidad `1:1`.

#### Cómo funciona

```mermaid
flowchart LR
  P["pedidos"] -->|"1:N"| I["items (3 filas)"]
  P -->|"1:N"| Bad["Cruzar directo -> 3x2=6 filas (MAL)"]
```

1. **Verificar siempre el conteo de filas tras cada `JOIN`:** Si creció inesperadamente, detectaste fan-out.
2. **Comparar pares de productos de la misma categoría con Self-Join:** Une una tabla consigo misma usando dos alias (`p1`, `p2`) y `p1.id < p2.id`.
3. **Evitar pares espejados `(A,B)` y `(B,A)`:** La condición `p1.id < p2.id` evita duplicados y compararse consigo mismo.

#### Conceptos clave
- **Fan-out:** Multiplicación indeseada de filas al unir dos tablas `1:N` simultáneamente, inflando sumas y conteos.
- **Self-Join:** Unión de una tabla consigo misma usando dos alias distintos para comparar filas entre sí.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `18_self_join_pares.sql`:

```sql
SELECT p1.sku AS sku_a, p2.sku AS sku_b, p1.categoria
FROM productos p1
INNER JOIN productos p2
  ON p1.categoria = p2.categoria
 AND p1.id < p2.id
ORDER BY p1.sku, p2.sku;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 18_self_join_pares.sql
```

Genera todos los pares únicos de productos de `Tecnologia` (ideal para sugerencias «combina estos dos productos») sin repetir pares invertidos.

**Salida esperada:**
```text
TEC-003 + RAT-004 | TEC-003 + MON-005 | RAT-004 + MON-005
```

**Trampa común:** Escribir `p1.id <> p2.id` en un Self-Join: devuelve cada pareja dos veces (`A-B` y `B-A`).

**Si algo falla:**
- **Recuerda para reportes con múltiples hijos:** Agrega primero cada tabla hija por `pedido_id` usando CTEs (siguiente módulo).

#### Ejercicio verificable 3
En un Self-Join para listar parejas únicas sin repetir `(A,B)` y `(B,A)`, ¿qué condición debes usar entre `p1.id` y `p2.id`?

**Respuesta esperada:** p1.id < p2.id

</details>

#### Detecta el error
Una consulta hace `SELECT *` con `JOIN` sin índice en la clave foránea y tarda 8 segundos al crecer la tabla. ¿Cómo verificas el *Seq Scan* con `EXPLAIN ANALYZE`?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm5-left
pregunta: `A LEFT JOIN B` conserva…
opciones:
- [x] todas las filas de A, con NULL donde B no casa
- solo las que casan
- todas las de B
- ninguna
pista: Left = la izquierda manda.
solucion: Mantiene todas las filas de la tabla izquierda aunque no haya pareja en B.
```

```practica
id: sqm5-mult
pregunta: La «trampa de multiplicación» en JOINs ocurre cuando…
opciones:
- [x] una fila casa con varias y los totales se inflan
- faltan índices
- usas LIMIT
- ordenas mal
pista: Relaciones 1-a-muchos.
solucion: Un JOIN 1-a-muchos duplica filas y puede inflar sumas; cuidado al agregar.
```
