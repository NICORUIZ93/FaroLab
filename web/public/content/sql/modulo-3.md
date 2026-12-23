# Módulo 3: Resumir datos con agregaciones: COUNT, SUM, AVG, GROUP BY y HAVING

**Vienes de:** [Módulo 2: El misterio de NULL, funciones de texto/fecha y lógica con CASE](/curso/sql/2).

**Sigues con:** [Módulo 4: Diseño relacional desde cero: normalización (1FN–3FN) y claves foráneas](/curso/sql/4).

## Aprende construyendo

### Tema 1: Funciones de agregación: COUNT, SUM, AVG, MIN y MAX · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- distinguir `count(*)` de `count(columna)`: `COUNT(columna)` omite filas donde esa columna es `NULL`
- calcular valor total del inventario `sum(precio_centavos * stock)`: Una sola pasada ultra rápida en el motor SQL
- ver mínimo y máximo con `min` y `max`: Útiles para rangos de precio y fechas

**Problema real:** Cargar toda la tabla en memoria de Java/JS solo para sumar un total tumba el servidor cuando hay millones de registros.

**Modelo mental:** Las funciones de agregación colapsan muchas filas en un solo número resumen.

#### Cómo funciona

```mermaid
flowchart LR
  Rows["5 filas de productos"] --> Agg["COUNT / SUM / AVG / MIN / MAX"] --> One["1 fila resumen"]
```

1. **Distinguir `COUNT(*)` de `COUNT(columna)`:** `COUNT(columna)` omite filas donde esa columna es `NULL`.
2. **Calcular valor total del inventario `SUM(precio_centavos * stock)`:** Una sola pasada ultra rápida en el motor SQL.
3. **Ver mínimo y máximo con `MIN` y `MAX`:** Útiles para rangos de precio y fechas.

#### Conceptos clave
- **Agregación:** Operación que combina múltiples filas en un único resultado resumido.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `10_agregaciones.sql`:

```sql
SELECT COUNT(*) AS total_productos,
       SUM(stock) AS unidades_totales,
       ROUND(SUM(precio_centavos * stock) / 100.0, 2) AS valor_inventario_usd,
       ROUND(AVG(precio_centavos) / 100.0, 2) AS precio_promedio_usd
FROM productos;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 10_agregaciones.sql
```

En una sola consulta obtienes el panorama financiero completo de Tienda Aurora.

**Salida esperada:**
```text
1 fila con total_productos=5, unidades_totales, valor_inventario_usd y precio_promedio_usd
```

> **Trampa común:** Mezclar columnas sin agregar (`SELECT nombre, SUM(stock)`) sin `GROUP BY`: en PostgreSQL lanza error inmediato y en SQLite devuelve un `nombre` arbitrario.

**Si algo falla:**
- **Resultado `NULL` en `SUM`:** Si ninguna fila cumple el `WHERE`, `SUM` devuelve `NULL`; envuélvelo en `COALESCE(SUM(...), 0)`.

#### Ejercicio verificable 1
¿Qué diferencia existe entre `COUNT(*)` y `COUNT(descuento_pct)`?

**Respuesta esperada:** COUNT(*) cuenta todas las filas incluyendo NULL, mientras COUNT(descuento_pct) cuenta solo las filas donde esa columna no es NULL

</details>

### Tema 2: Agrupar por categoría con GROUP BY · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- regla de oro de `group by`: Toda columna del `SELECT` debe estar en `GROUP BY` o dentro de una función agregada (`SUM`, `COUNT`, `MAX`...)
- ordenar grupos por su métrica (`order by valor_usd desc`): Muestra primero las categorías más importantes
- combinar con `where` previo: Filtra filas individuales antes de armar las cubetas

**Problema real:** Escribir 10 consultas separadas con `WHERE categoria = ...` es repetitivo y se queda obsoleto en cuanto nace una categoría nueva.

**Modelo mental:** `GROUP BY categoria` reparte tus filas en cubetas (una cubeta por categoría) y calcula `COUNT`, `SUM` y `AVG` dentro de cada cubeta por separado.

#### Cómo funciona

```mermaid
flowchart LR
  Rows["productos"] -->|"GROUP BY categoria"| B1["Bebidas"]
  Rows --> B2["Hogar"]
  Rows --> B3["Tecnologia"]
```

1. **Regla de oro de `GROUP BY`:** Toda columna del `SELECT` debe estar en `GROUP BY` o dentro de una función agregada (`SUM`, `COUNT`, `MAX`...).
2. **Ordenar grupos por su métrica (`ORDER BY valor_usd DESC`):** Muestra primero las categorías más importantes.
3. **Combinar con `WHERE` previo:** Filtra filas individuales antes de armar las cubetas.

#### Conceptos clave
- **`GROUP BY`:** Cláusula que particiona filas por valores iguales para calcular agregaciones por grupo.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `11_group_by.sql`:

```sql
SELECT categoria,
       COUNT(*) AS cantidad_skus,
       SUM(stock) AS stock_total,
       ROUND(SUM(precio_centavos * stock) / 100.0, 2) AS valor_usd
FROM productos
GROUP BY categoria
ORDER BY valor_usd DESC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 11_group_by.sql
```

Ves exactamente cuánto dinero tiene invertido la tienda en Tecnología, Bebidas y Hogar.

**Salida esperada:**
```text
3 filas agrupadas: Tecnologia, Bebidas, Hogar ordenadas por valor_usd
```

> **Trampa común:** Agrupar por `nombre` en vez de `categoria` y esperar totales por categoría.

**Si algo falla:**
- **Error en PostgreSQL `must appear in the GROUP BY clause`:** Añade la columna faltante al `GROUP BY` o agrégala con `MAX`/`MIN`/`SUM`.

#### Ejercicio verificable 2
¿Qué regla deben cumplir todas las columnas que aparecen en `SELECT` cuando usas `GROUP BY`?

**Respuesta esperada:** Cada columna debe aparecer en el GROUP BY o estar envuelta dentro de una función de agregación

</details>

### Tema 3: WHERE vs HAVING: filtrar antes o después de agrupar · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar `where` para filtrar filas antes del grupo: Reduce trabajo antes de agrupar
- usar `having` solo para condiciones sobre agregaciones (`count`, `sum`, `avg`): Filtra grupos completos
- combinar ambos en la misma consulta: Muestra categorías activas con más de 1 SKU en inventario

**Problema real:** Escribir `WHERE COUNT(*) > 1` da error de sintaxis porque `WHERE` corre antes de agrupar.

**Modelo mental:** `WHERE` filtra **productos individuales** antes de meterlos a las cubetas; `HAVING` filtra **cubetas ya armadas** según su total o conteo.

#### Cómo funciona

```mermaid
flowchart LR
  W["WHERE stock > 0 (filas)"] --> G["GROUP BY categoria"] --> H["HAVING COUNT(*) >= 2 (grupos)"]
```

1. **Usar `WHERE` para filtrar filas antes del grupo:** Reduce trabajo antes de agrupar.
2. **Usar `HAVING` solo para condiciones sobre agregaciones (`COUNT`, `SUM`, `AVG`):** Filtra grupos completos.
3. **Combinar ambos en la misma consulta:** Muestra categorías activas con más de 1 SKU en inventario.

#### Conceptos clave
- **`HAVING`:** Cláusula que filtra grupos resultantes de `GROUP BY` evaluando expresiones agregadas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `12_having.sql`:

```sql
SELECT categoria, COUNT(*) AS skus, SUM(stock) AS stock_total
FROM productos
WHERE stock > 0
GROUP BY categoria
HAVING COUNT(*) >= 2;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 12_having.sql
```

Solo `Tecnologia` cumple tener al menos 2 productos con stock positivo.

**Salida esperada:**
```text
categoria   skus  stock_total
Tecnologia  3     35
```

**Trampa común:** Poner en `HAVING` condiciones de filas normales (como `HAVING categoria = "Hogar"`): funciona a veces pero desperdicia CPU agrupando filas que debían descartarse antes en `WHERE`.

**Si algo falla:**
- **Recuerda el orden:** `SELECT -> FROM -> WHERE -> GROUP BY -> HAVING -> ORDER BY -> LIMIT`.

#### Ejercicio verificable 3
¿Cuál es la diferencia fundamental entre `WHERE` y `HAVING`?

**Respuesta esperada:** WHERE filtra filas individuales antes de agrupar y HAVING filtra grupos ya agregados después de GROUP BY

</details>

#### Detecta el error
Una consulta filtra `WHERE fecha_baja = NULL` y devuelve 0 filas aunque hay decenas de registros sin fecha de baja. ¿Por qué `= NULL` siempre evalúa a `UNKNOWN` frente a `IS NULL`?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm3-count
pregunta: ¿Qué función de agregación cuenta filas?
texto: COUNT
pista: Cinco letras.
solucion: `COUNT(*)` cuenta filas; con `GROUP BY`, por grupo.
```

```practica
id: sqm3-having
pregunta: La diferencia entre WHERE y HAVING es…
opciones:
- [x] WHERE filtra filas; HAVING filtra grupos tras agregar
- son idénticos
- HAVING va antes de FROM
- WHERE solo sirve con JOIN
pista: HAVING actúa tras GROUP BY.
solucion: `HAVING` filtra el resultado de las agregaciones por grupo.
```
