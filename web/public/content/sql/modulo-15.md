# Módulo 15: Proyecto final master SQL: tablero analítico completo y auditoría de rendimiento

**Vienes de:** [Módulo 14: Replicación y alta disponibilidad en PostgreSQL](/curso/sql/14).

## Aprende construyendo

### Tema 1: Tablero ejecutivo integral: ingresos, ticket medio y participación por categoría · Avanzado · 60 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- calcular ventas netas y unidades por categoría: Usando siempre `precio_unitario_centavos` histórico de `items_pedido`
- añadir `% del total` con `over ()`: Sin hacer una segunda consulta separada
- ordenar de mayor a menor facturación: Entrega el cuadro de mando listo para BI o API

**Problema real:** Los directivos reciben hojas de cálculo manuales distintas de cada departamento porque no existe una consulta fuente única de verdad.

**Modelo mental:** Una buena consulta maestra calcula totales por categoría en una CTE y añade el porcentaje de participación global con `SUM(...) OVER ()` en el paso final.

#### Cómo funciona

```mermaid
flowchart LR
  Raw["pedidos + items_pedido + productos"] --> CTE["CTE ventas_categoria"] --> Win["% participación OVER ()"]
```

1. **Calcular ventas netas y unidades por categoría:** Usando siempre `precio_unitario_centavos` histórico de `items_pedido`.
2. **Añadir `% del total` con `OVER ()`:** Sin hacer una segunda consulta separada.
3. **Ordenar de mayor a menor facturación:** Entrega el cuadro de mando listo para BI o API.

#### Conceptos clave
- **Fuente única de verdad:** Consulta o vista canónica que evita discrepancias de cálculo entre áreas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `40_tablero_ejecutivo.sql`:

```sql
WITH ventas_cat AS (
  SELECT pr.categoria,
         SUM(i.cantidad) AS unidades,
         SUM(i.cantidad * i.precio_unitario_centavos) AS ingresos_centavos
  FROM items_pedido i
  JOIN productos pr ON pr.id = i.producto_id
  GROUP BY pr.categoria
)
SELECT categoria,
       unidades,
       ROUND(ingresos_centavos / 100.0, 2) AS ingresos_usd,
       ROUND(100.0 * ingresos_centavos / SUM(ingresos_centavos) OVER (), 1) AS participacion_pct
FROM ventas_cat
ORDER BY ingresos_centavos DESC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 40_tablero_ejecutivo.sql
```

En una sola consulta limpia tienes unidades, dólares exactos y porcentaje de participación sumando exactamente 100 %.

**Salida esperada:**
```text
Tecnologia (~63.6%), Bebidas (~24.2%), Hogar (~12.1%)
```

> **Trampa común:** Multiplicar por `100` en vez de `100.0` antes de dividir: en SQLite la división entera devolvería `0` para todas las categorías.

**Si algo falla:**
- **División por cero si no hay ventas:** Usa `NULLIF(SUM(ingresos_centavos) OVER (), 0)` para evitar fallos en tablas vacías.

#### Ejercicio verificable 1
¿Para qué sirve `NULLIF(denominador, 0)` al calcular porcentajes en SQL?

**Respuesta esperada:** Convierte un 0 en NULL para evitar un error de división por cero cuando no existen filas

</details>

### Tema 2: Análisis de retención y recurrencia de clientes (RFM simplificado) · Avanzado · 60 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- pre-agregar totales por pedido antes de unir a `clientes`: Cero riesgo de fan-out
- clasificar con `case when`: Etiqueta cada cliente como `VIP`, `Recurrente`, `Nuevo` o `Sin compras`
- ordenar por gasto total descendente: Lista priorizada lista para CRM

**Problema real:** Enviar el mismo correo promocional a clientes VIP, nuevos y sin compras desperdicia presupuesto.

**Modelo mental:** Un modelo RFM (Recencia, Frecuencia, Monetario) combina `MAX(creado_en)`, `COUNT(DISTINCT p.id)` y `SUM(...)` con `CASE WHEN` para segmentar automáticamente.

#### Cómo funciona

```mermaid
flowchart LR
  Cli["clientes + pedidos + items"] --> RFM["Recencia + Frecuencia + Monetario"] --> Seg["VIP / Activo / Sin compras"]
```

1. **Pre-agregar totales por pedido antes de unir a `clientes`:** Cero riesgo de fan-out.
2. **Clasificar con `CASE WHEN`:** Etiqueta cada cliente como `VIP`, `Recurrente`, `Nuevo` o `Sin compras`.
3. **Ordenar por gasto total descendente:** Lista priorizada lista para CRM.

#### Conceptos clave
- **RFM:** Segmentación de clientes basada en Recencia (última compra), Frecuencia (cuántos pedidos) y Monetario (cuánto gastó).

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `41_segmentacion_rfm.sql`:

```sql
WITH pedido_total AS (
  SELECT pedido_id, SUM(cantidad * precio_unitario_centavos) AS total_c
  FROM items_pedido GROUP BY pedido_id
),
rfm AS (
  SELECT c.nombre,
         COUNT(p.id) AS frecuencia,
         MAX(p.creado_en) AS ultima_compra,
         COALESCE(SUM(pt.total_c), 0) AS gasto_c
  FROM clientes c
  LEFT JOIN pedidos p ON p.cliente_id = c.id
  LEFT JOIN pedido_total pt ON pt.pedido_id = p.id
  GROUP BY c.id, c.nombre
)
SELECT nombre, frecuencia, COALESCE(ultima_compra, 'N/A') AS ultima_compra,
       ROUND(gasto_c / 100.0, 2) AS gasto_usd,
       CASE
         WHEN frecuencia = 0 THEN 'Sin compras'
         WHEN gasto_c >= 10000 THEN 'VIP'
         ELSE 'Activo'
       END AS segmento
FROM rfm
ORDER BY gasto_c DESC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 41_segmentacion_rfm.sql
```

Verás a Ana López como `VIP`, a Luis Pérez y Sofía Ruiz como `Activo` (gracias a la compra atómica de Sofía del Módulo 9).

**Salida esperada:**
```text
Ana Lopez (VIP) | Luis Perez (Activo) | Sofia Ruiz (Activo)
```

> **Trampa común:** Olvidar `LEFT JOIN` y perder del reporte justamente a los clientes que todavía no compran.

**Si algo falla:**
- **¿Puedo añadir `NTILE(4)`?** Sí: `NTILE(4) OVER (ORDER BY gasto_c DESC)` divide automáticamente tus clientes en 4 cuartiles.

#### Ejercicio verificable 2
¿Qué mide cada letra de la segmentación analítica `RFM`?

**Respuesta esperada:** Recencia (cuándo compró por última vez), Frecuencia (cuántas veces compró) y Monetario (cuánto dinero gastó)

</details>

### Tema 3: Auditoría final de rendimiento, integridad y cierre del proyecto SQL · Avanzado · 60 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- ejecutar `analyze;` sobre `aurora.db`: Actualiza las estadísticas internas del optimizador
- comprobar integridad física y referencial: Cero corrupción y cero filas huérfanas
- verificar que tu backup `backup_aurora.db` existe y pasa verificación: Cierre completo de cero a master

**Problema real:** Un sistema llega a producción con estadísticas vacías y el planificador elige un plan de ejecución malo.

**Modelo mental:** `ANALYZE` recopila la distribución real de tus datos para que el optimizador elija siempre el mejor índice disponible.

#### Cómo funciona

```mermaid
flowchart LR
  An["ANALYZE"] --> Int["PRAGMA integrity_check"] --> Plan["EXPLAIN QUERY PLAN"] --> Done["aurora.db lista para producción"]
```

1. **Ejecutar `ANALYZE;` sobre `aurora.db`:** Actualiza las estadísticas internas del optimizador.
2. **Comprobar integridad física y referencial:** Cero corrupción y cero filas huérfanas.
3. **Verificar que tu backup `backup_aurora.db` existe y pasa verificación:** Cierre completo de cero a master.

#### Conceptos clave
- **`ANALYZE`:** Comando SQL que actualiza las estadísticas de distribución de filas e índices usadas por el planificador de consultas.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `42_auditoria_final.sql`:

```sql
ANALYZE;
PRAGMA integrity_check;
PRAGMA foreign_key_check;
SELECT 'tablas' AS tipo, COUNT(*) AS total FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'
UNION ALL
SELECT 'vistas', COUNT(*) FROM sqlite_master WHERE type='view'
UNION ALL
SELECT 'indices', COUNT(*) FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%'
UNION ALL
SELECT 'triggers', COUNT(*) FROM sqlite_master WHERE type='trigger';
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 42_auditoria_final.sql
```

Confirmas de un vistazo todo el sistema SQL profesional que construiste desde cero en `~/labs/sql/tienda-aurora/aurora.db`.

**Salida esperada:**
```text
ok + resumen con todas tus tablas, vistas, índices y triggers activos
```

**Trampa común:** Dejar tablas sin `ANALYZE` tras cargas masivas iniciales de millones de filas.

**Si algo falla:**
- **¿Qué curso complementa directamente a SQL?** Puedes conectar esta base de datos a un backend en [Spring Boot](/curso/spring-boot/0) o desplegar PostgreSQL en contenedores con [Docker](/curso/docker/0).

#### Ejercicio verificable 3
¿Qué tarea realiza el comando `ANALYZE` para ayudar al motor de base de datos a elegir mejores planes de ejecución?

**Respuesta esperada:** Recopila y actualiza estadísticas de distribución de datos e índices para el optimizador de consultas

</details>

#### Detecta el error
Alguien ejecuta `UPDATE usuarios SET activo = false;` olvidando la cláusula `WHERE` fuera de una transacción. ¿Qué práctica de seguridad previa (`BEGIN; SELECT ...;`) evita el desastre?

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: sql15-groupby
pregunta: ¿Qué cláusula agrupa filas para aplicar funciones de agregación (SUM, COUNT, AVG)?
opciones:
- ORDER BY
- [x] GROUP BY
- WHERE
- HAVING
pista: Va antes de HAVING y después de WHERE.
paso: WHERE filtra filas y ORDER BY ordena, no agrupan.
paso: GROUP BY agrupa filas con el mismo valor para agregarlas.
```
