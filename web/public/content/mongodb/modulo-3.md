# Módulo 3: Consultas y operadores

**Vienes de:** [Módulo 2: Modelado: embebido vs referencias](/curso/mongodb/2).

**Sigues con:** [Módulo 4: Agregaciones](/curso/mongodb/4).

`find` no solo busca por igualdad. Con **operadores** consultas rangos y listas; con **proyección** traes solo los campos que necesitas; con **sort/skip/limit** ordenas y paginas. Aquí las juntas las tres en una consulta real.

**Necesitas:** la colección de pedidos del [Módulo 1](/curso/mongodb/1).

**Al terminar podrás:**
- Filtrar con operadores de comparación y de listas.
- Traer solo los campos necesarios con proyección.
- Ordenar y paginar resultados.

## Aprende construyendo

### Tema 1: Operadores de comparación · Aplicación · 30 min

#### Explicación

Un filtro `{ total: 45000 }` busca igualdad exacta. Para rangos usas operadores dentro del campo: `$gt` (mayor), `$gte` (mayor o igual), `$lt`/`$lte` (menor), `$ne` (distinto) e `$in` (está en una lista). Así `{ total: { $gte: 30000 } }` trae los pedidos de 30 000 o más.

#### Ejemplos

```mermaid
flowchart LR
  F["find({ total: { $gte: 30000 } })"] --> C["colección pedidos"]
  C --> R["pedidos de 30000 o más"]
```

```js
db.pedidos.find({ total: { $gte: 30000 } });
db.pedidos.find({ estado: { $in: ['PAGADO', 'ENVIADO'] } });
```

```salida
total>=30000: 2 pedidos (P-001 de 45000, P-002 de 30000)
```

#### Comprueba que funciona

El filtro con `$gte` trajo los dos pedidos de 30 000 o más y dejó fuera el de 12 000. Los operadores se combinan: `{ total: { $gte: 20000, $lte: 40000 } }` acota a un rango, y varios campos en el mismo filtro se unen con "y" implícito.

### Tema 2: Proyección · Aplicación · 30 min

#### Explicación

Por defecto `find` devuelve el documento **entero**. La **proyección** (el segundo argumento) elige qué campos traer: `{ cliente: 1, total: 1 }` trae solo esos dos (y el `_id`, salvo que pongas `_id: 0`). Importa al rendimiento: mover menos datos por la red es más rápido, sobre todo en documentos grandes o con muchas filas.

#### Ejemplos

```mermaid
flowchart LR
  D["documento completo"] --> P["proyección {cliente:1,total:1,_id:0}"]
  P --> R["solo cliente y total"]
```

```js
db.pedidos.find(
  { total: { $gte: 30000 } },
  { projection: { cliente: 1, total: 1, _id: 0 } }
).sort({ total: -1 });
```

```salida
total>=30000: [{"cliente":"Ana","total":45000},{"cliente":"Luis","total":30000}]
```

#### Comprueba que funciona

Cada resultado trajo **solo** `cliente` y `total` —sin `_id`, sin `estado`—, justo lo que pedimos. En una colección con documentos grandes, proyectar los 2 campos que usas en vez de traer 50 reduce de verdad el tiempo de respuesta y el tráfico.

### Tema 3: Orden y paginación · Aplicación · 30 min

#### Explicación

`sort({ total: -1 })` ordena descendente (`1` ascendente). Para paginar, `skip(n)` salta los primeros n y `limit(k)` trae k. Página 3 de 20 en 20: `skip(40).limit(20)`. Cuidado: un `skip` grande es costoso porque Mongo igual recorre los saltados; en colecciones enormes se pagina mejor por un campo indexado (paginación por cursor), que verás al estudiar índices.

#### Ejemplos

```mermaid
flowchart LR
  S["sort({total:-1})"] --> K["skip(0)"]
  K --> L["limit(2)"]
  L --> R["los 2 más grandes"]
```

```js
db.pedidos.find().sort({ total: -1 }).skip(0).limit(2);
```

```salida
página 1 (2 por página), orden desc: P-001 (45000), P-002 (30000)
```

#### Comprueba que funciona

La consulta devolvió los dos pedidos de mayor total, ordenados de mayor a menor, que es la primera página. Pedir la segunda es cambiar a `skip(2)`. Con esto ya haces listados reales: filtrar, elegir columnas, ordenar y paginar.

## Qué sigue

En el **Módulo 4** subes de nivel con el pipeline de **agregación**: agrupar, sumar y unir colecciones, el equivalente a GROUP BY y JOIN de SQL.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo3-gte
pregunta: ¿Qué operador trae los documentos con total MAYOR O IGUAL a un valor?
texto: $gte
pista: "greater than or equal".
paso: $gt es estrictamente mayor.
paso: $gte incluye también el valor igual.
```

```practica
id: mo3-proyeccion
pregunta: Traer solo cliente y total de cada documento (no todo) se llama...
texto: proyección
pista: El segundo argumento de find.
paso: Por defecto find devuelve el documento completo.
paso: La proyección elige qué campos traer, reduciendo el tráfico.
```
