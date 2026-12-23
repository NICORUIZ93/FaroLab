# Módulo 1: Filtrar, ordenar y paginar resultados: WHERE, ORDER BY y LIMIT

**Vienes de:** [Módulo 0: Qué es una base de datos, tablas y tus primeros datos en SQLite](/curso/sql/0).

**Sigues con:** [Módulo 2: El misterio de NULL, funciones de texto/fecha y lógica con CASE](/curso/sql/2).

## Aprende construyendo

### Tema 1: Condiciones con WHERE, AND, OR y paréntesis obligatorios · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar paréntesis siempre que mezcles `and` y `or`: Hace explícita tu intención al motor y a otros humanos
- aplicar `between`, `in` y `like`: Simplifican rangos, listas y patrones de texto
- comprobar sobre `aurora.db`: Verifica con los 5 productos que insertaste en el Módulo 0

**Problema real:** Mezclar `AND` y `OR` sin paréntesis produce resultados inesperados porque `AND` se evalúa antes que `OR`.

#### Cómo funciona

```mermaid
flowchart LR
  Rows["Filas de productos"] --> W["WHERE stock > 0 AND (...)"]
  W --> Out["Solo filas que devuelven TRUE"]
```

1. **Usar paréntesis siempre que mezcles `AND` y `OR`:** Hace explícita tu intención al motor y a otros humanos.
2. **Aplicar `BETWEEN`, `IN` y `LIKE`:** Simplifican rangos, listas y patrones de texto.
3. **Comprobar sobre `aurora.db`:** Verifica con los 5 productos que insertaste en el Módulo 0.

#### Conceptos clave
- **`BETWEEN a AND b`:** Operador inclusivo que equivale a `>= a AND <= b`.
- **Comodín `%` en `LIKE`:** Representa cualquier cantidad de caracteres (0 o más).

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `04_filtros_where.sql`:

```sql
SELECT sku, nombre, ROUND(precio_centavos / 100.0, 2) AS precio_usd, stock
FROM productos
WHERE stock > 0
  AND (categoria = 'Tecnologia' OR precio_centavos <= 2000)
ORDER BY precio_centavos DESC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 04_filtros_where.sql
```

La expresión `AS precio_usd` crea un alias legible solo para mostrar, mientras la ordenación sigue usando `precio_centavos` entero exacto.

**Salida esperada:**
```text
Lista ordenada de mayor a menor precio: Monitor, Teclado, Raton, Cafe Origen
```

> **Trampa común:** Poner un `%` al inicio en `LIKE "%cafe%"` sobre tablas de millones de filas: impide usar índices normales B-Tree.

**Si algo falla:**
- **`LIKE` en PostgreSQL distingue mayúsculas:** En PostgreSQL usa `ILIKE` cuando quieras ignorar mayúsculas.

#### Ejercicio verificable 1
En SQL, ¿qué operador tiene mayor precedencia si mezclas `AND` y `OR` sin paréntesis?

**Respuesta esperada:** AND

</details>

### Tema 2: Ordenar con varios criterios (ORDER BY) y paginar con LIMIT · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- combinar `asc` y `desc` en múltiples columnas: Control total del orden de salida
- añadir siempre `id asc` como último desempate: Garantiza paginación determinista
- conocer el costo de `offset` alto: En producción para listas gigantes se usa *keyset pagination* (`WHERE id > ultimo_id LIMIT 20`)

**Problema real:** Una página web muestra resultados que cambian de lugar aleatoriamente entre página 1 y página 2 por no tener un criterio de desempate único (`id`).

#### Cómo funciona

```mermaid
flowchart LR
  Ord["ORDER BY precio_centavos DESC, id ASC"] --> Lim["LIMIT 3 OFFSET 0"]
```

1. **Combinar `ASC` y `DESC` en múltiples columnas:** Control total del orden de salida.
2. **Añadir siempre `id ASC` como último desempate:** Garantiza paginación determinista.
3. **Conocer el costo de `OFFSET` alto:** En producción para listas gigantes se usa *keyset pagination* (`WHERE id > ultimo_id LIMIT 20`).

#### Conceptos clave
- **`LIMIT` / `OFFSET`:** Restringen cuántas filas devolver y cuántas saltar desde el inicio.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `05_orden_paginacion.sql`:

```sql
SELECT id, sku, nombre, precio_centavos
FROM productos
ORDER BY precio_centavos DESC, id ASC
LIMIT 3 OFFSET 0;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 05_orden_paginacion.sql
```

Obtienes exactamente los 3 productos más caros de Tienda Aurora en orden determinista.

**Salida esperada:**
```text
Monitor 27 pulgadas, Teclado Mecanico, Raton Inalambrico
```

> **Trampa común:** Usar `LIMIT` sin `ORDER BY`: SQL no garantiza ningún orden fijo sin `ORDER BY`.

**Si algo falla:**
- **Paginación lenta en página 5000:** Sustituye `OFFSET 100000` por `WHERE id > 100000 ORDER BY id LIMIT 20`.

#### Ejercicio verificable 2
¿Por qué conviene incluir la clave primaria (`id ASC`) como último criterio en `ORDER BY` al paginar?

**Respuesta esperada:** Para romper empates de forma determinista y evitar que filas aparezcan repetidas o perdidas entre páginas

</details>

### Tema 3: Eliminar duplicados con DISTINCT y entender el orden lógico de ejecución · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- listar categorías únicas con `select distinct`: Muestra cada categoría una sola vez
- recordar que `where` corre antes que `select`: Por eso los alias de `SELECT` se usan en `ORDER BY`, no en `WHERE`
- ejecutar sobre `aurora.db`: Confirma las 3 categorías existentes (`Bebidas`, `Hogar`, `Tecnologia`)

**Problema real:** Un estudiante intenta filtrar en `WHERE` por un alias creado en `SELECT` y no entiende por qué SQL dice `no such column`.

#### Cómo funciona

```mermaid
flowchart LR
  F["FROM"] --> W["WHERE"] --> S["SELECT"] --> D["DISTINCT"] --> O["ORDER BY"] --> L["LIMIT"]
```

1. **Listar categorías únicas con `SELECT DISTINCT`:** Muestra cada categoría una sola vez.
2. **Recordar que `WHERE` corre antes que `SELECT`:** Por eso los alias de `SELECT` se usan en `ORDER BY`, no en `WHERE`.
3. **Ejecutar sobre `aurora.db`:** Confirma las 3 categorías existentes (`Bebidas`, `Hogar`, `Tecnologia`).

#### Conceptos clave
- **`DISTINCT`:** Elimina filas completamente duplicadas del conjunto de resultados proyectado.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `06_distinct_categorias.sql`:

```sql
SELECT DISTINCT categoria
FROM productos
ORDER BY categoria ASC;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 06_distinct_categorias.sql
```

En lugar de repetir `Tecnologia` 3 veces, `DISTINCT` entrega las 3 categorías ordenadas alfabéticamente.

**Salida esperada:**
```text
categoria
Bebidas
Hogar
Tecnologia
```

**Trampa común:** Usar `SELECT DISTINCT` para «tapar» filas duplicadas causadas por un `JOIN` mal escrito: es más lento y oculta el error real.

**Si algo falla:**
- **¿Puedo contar categorías únicas?** Sí: `SELECT COUNT(DISTINCT categoria) FROM productos;`.

#### Ejercicio verificable 3
En el orden lógico de ejecución de SQL, ¿qué cláusula se evalúa primero: `SELECT` o `WHERE`?

**Respuesta esperada:** WHERE (después de FROM y antes de SELECT)

</details>

#### Detecta el error
Alguien ejecuta `UPDATE usuarios SET activo = false;` olvidando la cláusula `WHERE` fuera de una transacción. ¿Qué práctica de seguridad previa (`BEGIN; SELECT ...;`) evita el desastre?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm1-where
pregunta: ¿Qué cláusula filtra filas según una condición?
texto: WHERE
pista: Antes de ORDER BY.
solucion: `SELECT ... WHERE total > 100` deja solo las filas que cumplen.
```

```practica
id: sqm1-limit
pregunta: `LIMIT 10` sirve para…
opciones:
- [x] devolver como mucho 10 filas
- borrar 10 filas
- crear 10 columnas
- ordenar por 10
pista: Acota el resultado.
solucion: Limita el número de filas devueltas; útil para paginar.
```
