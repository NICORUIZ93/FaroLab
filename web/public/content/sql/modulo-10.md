# Módulo 10: Vistas (VIEW), Triggers de auditoría y funciones/procedimientos

**Vienes de:** [Módulo 9: Transacciones ACID, concurrencia, niveles de aislamiento y deadlocks](/curso/sql/9).

**Sigues con:** [Módulo 11: Datos semiestructurados (JSON/JSONB), búsqueda de texto completo (FTS5) y particionamiento](/curso/sql/11).

## Aprende construyendo

### Tema 1: Vistas (VIEW): simplificar consultas repetitivas y proteger columnas sensibles · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- crear `v_resumen_pedidos` sobre `aurora.db`: Unifica cliente, fecha, estado y total en dólares
- consultar la vista como cualquier tabla normal: Permite aplicar `WHERE`, `ORDER BY` y `LIMIT` encima
- conocer vistas materializadas en postgresql: Guardan el resultado precalculado en disco para dashboards masivos (`REFRESH MATERIALIZED VIEW`)

**Problema real:** Cambias una columna interna y tienes que perseguir 15 consultas copiadas por todo el proyecto.

**Modelo mental:** Una **Vista** es una consulta guardada que se comporta como una tabla virtual: siempre muestra datos en vivo y puede ocultar columnas privadas (como contraseñas o emails).

#### Cómo funciona

```mermaid
flowchart LR
  Tab["pedidos + clientes + items_pedido"] --> V["VIEW v_resumen_pedidos"] --> Rep["SELECT * FROM v_resumen_pedidos"]
```

1. **Crear `v_resumen_pedidos` sobre `aurora.db`:** Unifica cliente, fecha, estado y total en dólares.
2. **Consultar la vista como cualquier tabla normal:** Permite aplicar `WHERE`, `ORDER BY` y `LIMIT` encima.
3. **Conocer Vistas Materializadas en PostgreSQL:** Guardan el resultado precalculado en disco para dashboards masivos (`REFRESH MATERIALIZED VIEW`).

#### Conceptos clave
- **`VIEW`:** Consulta almacenada bajo un nombre que actúa como tabla virtual siempre actualizada.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `31_vista_resumen.sql`:

```sql
CREATE VIEW IF NOT EXISTS v_resumen_pedidos AS
SELECT p.id AS pedido_id,
       c.nombre AS cliente,
       p.estado,
       p.creado_en,
       ROUND(SUM(i.cantidad * i.precio_unitario_centavos) / 100.0, 2) AS total_usd
FROM pedidos p
JOIN clientes c ON c.id = p.cliente_id
JOIN items_pedido i ON i.pedido_id = p.id
GROUP BY p.id, c.nombre, p.estado, p.creado_en;

SELECT * FROM v_resumen_pedidos ORDER BY pedido_id;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 31_vista_resumen.sql
```

Cualquier reporte o analista ahora consulta `v_resumen_pedidos` en una línea sin volver a escribir 3 `JOIN`s.

**Salida esperada:**
```text
4 pedidos listados con cliente, estado, fecha y total_usd exacto
```

> **Trampa común:** Anidar vistas encima de vistas encima de vistas (4 niveles): oculta joins redundantes y vuelve imposible depurar el rendimiento.

**Si algo falla:**
- **Para modificar una vista:** Usa `DROP VIEW IF EXISTS v_resumen_pedidos; CREATE VIEW ...` (o `CREATE OR REPLACE VIEW` en PostgreSQL).

#### Ejercicio verificable 1
¿Qué diferencia existe entre una `VIEW` normal y una `MATERIALIZED VIEW` (en PostgreSQL)?

**Respuesta esperada:** La VIEW normal calcula los datos al vuelo en cada consulta, mientras la MATERIALIZED VIEW almacena físicamente el resultado precalculado y se actualiza con REFRESH

</details>

### Tema 2: Triggers: auditoría automática de cambios críticos de precio · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- crear la tabla `auditoria_precios` y el trigger `after update of precio_centavos`: Se dispara únicamente cuando cambia el precio, no al cambiar el stock
- probar cambiando el precio del café: Verificas que la fila de auditoría aparece sola
- restringir triggers a auditoría/integridad: Evita esconder reglas de negocio complejas o llamadas externas dentro de triggers

**Problema real:** Un precio aparece en `$1.00` por error y nadie sabe cuándo ni cuál era el precio anterior.

**Modelo mental:** Un **Trigger** es un sensor automático en la puerta de la tabla: apenas ocurre un `UPDATE` en `precio_centavos`, anota `OLD.precio_centavos` y `NEW.precio_centavos` en `auditoria_precios`.

#### Cómo funciona

```mermaid
flowchart LR
  Upd["UPDATE productos SET precio_centavos=..."] -->|"AFTER UPDATE"| Trg["Trigger trg_auditoria_precio"] --> Aud["INSERT auditoria_precios"]
```

1. **Crear la tabla `auditoria_precios` y el trigger `AFTER UPDATE OF precio_centavos`:** Se dispara únicamente cuando cambia el precio, no al cambiar el stock.
2. **Probar cambiando el precio del café:** Verificas que la fila de auditoría aparece sola.
3. **Restringir triggers a auditoría/integridad:** Evita esconder reglas de negocio complejas o llamadas externas dentro de triggers.

#### Conceptos clave
- **`TRIGGER`:** Bloque SQL que el motor ejecuta automáticamente antes o después de un `INSERT`, `UPDATE` o `DELETE`.
- **`OLD` / `NEW`:** Referencias a los valores de la fila antes (`OLD`) y después (`NEW`) del cambio.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `32_trigger_auditoria.sql`:

```sql
CREATE TABLE IF NOT EXISTS auditoria_precios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL,
  precio_anterior INTEGER NOT NULL,
  precio_nuevo INTEGER NOT NULL,
  cambiado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TRIGGER IF NOT EXISTS trg_auditoria_precio
AFTER UPDATE OF precio_centavos ON productos
WHEN OLD.precio_centavos <> NEW.precio_centavos
BEGIN
  INSERT INTO auditoria_precios (sku, precio_anterior, precio_nuevo)
  VALUES (NEW.sku, OLD.precio_centavos, NEW.precio_centavos);
END;

UPDATE productos SET precio_centavos = 1590 WHERE sku = 'CAF-001';
SELECT sku, precio_anterior, precio_nuevo FROM auditoria_precios;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 32_trigger_auditoria.sql
```

Con la cláusula `WHEN OLD.precio_centavos <> NEW.precio_centavos`, si alguien actualiza con el mismo precio no ensucia la auditoría.

**Salida esperada:**
```text
sku      precio_anterior  precio_nuevo
CAF-001  1490             1590
```

> **Trampa común:** Poner lógica de negocio en cascada dentro de triggers que disparan otros triggers: vuelve el sistema imposible de depurar y probar.

**Si algo falla:**
- **Nota de diseño:** Mantén la lógica de negocio en tu backend versionado y reserva triggers para auditoría o sellos de tiempo (`updated_at`).

#### Ejercicio verificable 2
En un trigger `AFTER UPDATE`, ¿qué contienen los registros especiales `OLD` y `NEW`?

**Respuesta esperada:** OLD contiene los valores de la fila antes de la actualización y NEW contiene los valores después de la actualización

</details>

### Tema 3: Procedimientos almacenados y cuándo dejar lógica en SQL vs en el backend · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar sql para agregaciones, filtros y migraciones masivas: Evita mover millones de filas por la red innecesariamente
- usar el backend para reglas que cambian a menudo o llaman apis externas: Mejor testing, Git, CI/CD y escalado horizontal
- documentar siempre las funciones sql dentro de migraciones versionadas: Nunca edites funciones a mano directo en producción

**Problema real:** Un equipo mete el 100 % de las reglas de la empresa en 400 procedimientos almacenados imposibles de versionar, depurar o escalar horizontalmente.

**Modelo mental:** La base de datos es el recurso más difícil de escalar: déjale lo que hace mejor (integridad, agregaciones, operaciones intensivas de datos) y deja la orquestación de negocio en tu backend.

#### Cómo funciona

```mermaid
flowchart LR
  DB["En SQL: integridad, joins, agregaciones, batches"] --- App["En Backend: reglas cambiantes, APIs, tests rápidos"]
```

1. **Usar SQL para agregaciones, filtros y migraciones masivas:** Evita mover millones de filas por la red innecesariamente.
2. **Usar el backend para reglas que cambian a menudo o llaman APIs externas:** Mejor testing, Git, CI/CD y escalado horizontal.
3. **Documentar siempre las funciones SQL dentro de migraciones versionadas:** Nunca edites funciones a mano directo en producción.

#### Conceptos clave
- **Procedimiento almacenado:** Rutina escrita en el lenguaje procedural del motor (ej. PL/pgSQL) almacenada dentro de la base de datos.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/sql/tienda-aurora` y crea o actualiza `33_resumen_objetos.sql`:

```sql
SELECT type, name, tbl_name
FROM sqlite_master
WHERE type IN ('table', 'view', 'trigger', 'index')
  AND name NOT LIKE 'sqlite_%'
ORDER BY type, name;
```

Ejecuta en tu terminal dentro de `~/labs/sql/tienda-aurora`:

```bash
sqlite3 -header -column aurora.db < 33_resumen_objetos.sql
```

Inspeccionas todo el diccionario de datos (`sqlite_master`) que has ido construyendo paso a paso en `aurora.db`.

**Salida esperada:**
```text
Lista ordenada de índices, tablas, triggers y vistas creados en aurora.db
```

**Trampa común:** Editar vistas o funciones directo en la base de datos de producción sin guardar el SQL en Git: en el próximo despliegue se pierden o quedan divergentes.

**Si algo falla:**
- **Equivalente en PostgreSQL:** Usa `information_schema.tables` o `\dt`, `\dv`, `\di` en `psql`.

#### Ejercicio verificable 3
¿Por qué suele desaconsejarse poner toda la lógica de negocio cambiante dentro de procedimientos almacenados?

**Respuesta esperada:** Porque dificulta el versionado, las pruebas unitarias y el escalado horizontal, sobrecargando la base de datos

</details>

#### Detecta el error
Alguien ejecuta `UPDATE usuarios SET activo = false;` olvidando la cláusula `WHERE` fuera de una transacción. ¿Qué práctica de seguridad previa (`BEGIN; SELECT ...;`) evita el desastre?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: sqm10-view
pregunta: Una VIEW (vista) es…
opciones:
- [x] una consulta guardada con nombre que se usa como tabla
- una copia física de la tabla
- un índice
- un backup
pista: Consulta con nombre.
solucion: No guarda datos (normalmente); ejecuta su SELECT al consultarla.
```

```practica
id: sqm10-trigger
pregunta: Un trigger de auditoría sirve para…
opciones:
- [x] registrar automáticamente cambios (INSERT/UPDATE/DELETE)
- acelerar lecturas
- crear vistas
- ordenar
pista: Se dispara con cambios.
solucion: Ejecuta código automáticamente ante eventos en la tabla.
```
