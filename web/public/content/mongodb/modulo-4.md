# Módulo 4: Agregaciones

**Vienes de:** [Módulo 3: Consultas y operadores](/curso/mongodb/3).

**Sigues con:** [Módulo 5: Índices y rendimiento](/curso/mongodb/5).

Cuando necesitas **resumir** datos —gasto total por cliente, pedidos por mes— `find` no basta. El **pipeline de agregación** procesa los documentos por **etapas**, cada una transformando la salida de la anterior: filtrar, agrupar, ordenar, unir. Es el equivalente a `GROUP BY` y `JOIN` de SQL, pero por pasos.

**Necesitas:** pedidos y clientes de los módulos anteriores.

**Al terminar podrás:**
- Filtrar y agrupar con `$match` y `$group`.
- Ordenar y usar acumuladores como `$sum`.
- Unir colecciones con `$lookup`.

## Aprende construyendo

### Tema 1: `$match` y `$group` · Integración · 40 min

#### Explicación

El pipeline es un arreglo de etapas. `$match` filtra (como el filtro de `find`). `$group` agrupa por una clave (`_id`) y calcula acumuladores por grupo: `$sum`, `$avg`, `$max`. Agrupar por `$clienteId` y sumar `$total` te da el gasto de cada cliente. Pon `$match` **al inicio** para que `$group` trabaje sobre menos documentos.

#### Ejemplos

```mermaid
flowchart LR
  M["$match estado=PAGADO"] --> G["$group por clienteId, $sum total"]
  G --> S["$sort gasto desc"]
```

```js
db.pedidos.aggregate([
  { $match: { estado: 'PAGADO' } },
  { $group: { _id: '$clienteId', gasto: { $sum: '$total' }, n: { $sum: 1 } } },
  { $sort: { gasto: -1 } },
]);
```

```salida
gasto por cliente: [{"_id":"c-ana","gasto":57000,"n":2},{"_id":"c-luis","gasto":30000,"n":1}]
```

#### Comprueba que funciona

El pipeline agrupó los pedidos pagados por cliente: Ana gastó 57 000 en 2 pedidos (45 000 + 12 000) y Luis 30 000 en 1. Es exactamente lo que en SQL sería `SELECT clienteId, SUM(total), COUNT(*) ... GROUP BY clienteId`, pero construido por etapas que puedes inspeccionar una a una.

### Tema 2: `$sort` y acumuladores · Integración · 40 min

#### Explicación

Dentro de `$group`, los **acumuladores** calculan por grupo: `$sum` suma, `$avg` promedia, `$max`/`$min` extremos, `$push` junta valores en un arreglo. Fuera del grupo, `$sort` ordena el resultado y `$limit` lo recorta (un "top 5" es `$sort` + `$limit`). El orden de las etapas importa: ordenar antes o después de agrupar da resultados distintos.

#### Ejemplos

```mermaid
flowchart LR
  G["$group: gasto y n por cliente"] --> S["$sort gasto desc"]
  S --> L["$limit 1 = mejor cliente"]
```

```js
db.pedidos.aggregate([
  { $group: { _id: '$clienteId', gasto: { $sum: '$total' } } },
  { $sort: { gasto: -1 } },
  { $limit: 1 },
]);
```

```salida
mejor cliente: {"_id":"c-ana","gasto":57000}
```

#### Comprueba que funciona

Agrupando, ordenando por gasto descendente y limitando a 1, el pipeline devolvió al mejor cliente: Ana con 57 000. Cambiando `$limit` a 5 tendrías un "top 5"; cambiando `$sum` por `$avg` tendrías el ticket promedio. Los acumuladores cubren casi cualquier reporte.

### Tema 3: Unir con `$lookup` · Integración · 40 min

#### Explicación

El resultado anterior trae `clienteId`, no el nombre. `$lookup` es el **JOIN** de MongoDB: une cada documento con los de otra colección que coincidan por un campo. Trae el cliente dentro de un arreglo; `$first` toma el primero y `$project` arma la forma final. Úsalo con cabeza: como MongoDB prefiere documentos autosuficientes, `$lookup` es útil para reportes, no para cada lectura.

#### Ejemplos

```mermaid
flowchart LR
  P["pedidos"] --> LK["$lookup clientes por clienteId"]
  LK --> PR["$project: _id, nombre, total"]
```

```js
db.pedidos.aggregate([
  { $lookup: { from: 'clientes', localField: 'clienteId', foreignField: '_id', as: 'cli' } },
  { $project: { _id: 1, nombre: { $first: '$cli.nombre' }, total: 1 } },
  { $sort: { _id: 1 } },
]);
```

```salida
pedidos con nombre (lookup): [{"_id":"P-001","total":45000,"nombre":"Ana"},{"_id":"P-002","total":30000,"nombre":"Luis"},{"_id":"P-003","total":12000,"nombre":"Ana"}]
```

#### Comprueba que funciona

Cada pedido salió con el **nombre** del cliente, no solo su id: `$lookup` unió `pedidos` con `clientes` por `clienteId`. Es el JOIN que, en el modelo referenciado del Módulo 2, te permite reconstruir la vista completa cuando la necesitas para un reporte.

## Qué sigue

En el **Módulo 5** haces que todo esto vaya **rápido**: por qué una consulta sin índice escanea toda la colección y cómo un índice la convierte en una búsqueda directa, comprobado con `explain`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo4-group
pregunta: En el pipeline de agregación, ¿qué etapa agrupa y acumula (como GROUP BY de SQL)?
texto: $group
pista: "group" = agrupar.
paso: $match filtra documentos.
paso: $group los agrupa por una clave y acumula ($sum, $avg).
```

```practica
id: mo4-lookup
pregunta: ¿Qué etapa UNE una colección con otra (el JOIN de MongoDB)?
texto: $lookup
pista: "lookup" = buscar en otra colección.
paso: El modelo referenciado guarda solo un id.
paso: $lookup trae los documentos relacionados de otra colección.
```
