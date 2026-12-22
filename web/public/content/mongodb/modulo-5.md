# Módulo 5: Índices y rendimiento

**Vienes de:** [Módulo 4: Agregaciones](/curso/mongodb/4).

**Sigues con:** [Módulo 6: Transacciones y consistencia](/curso/mongodb/6).

Una consulta correcta puede ser lentísima. Sin **índice**, MongoDB revisa documento por documento toda la colección (un *collection scan*). Con el índice adecuado, va directo a los que coinciden. Aquí lo compruebas con `explain`, viendo la consulta pasar de `COLLSCAN` a `IXSCAN`.

**Necesitas:** la colección de pedidos (aquí con 1000 documentos para que se note).

**Al terminar podrás:**
- Crear índices sobre los campos que consultas.
- Leer el plan de ejecución con `explain`.
- Entender los índices compuestos y cuándo no indexar.

## Aprende construyendo

### Tema 1: Crear índices y leer `explain` · Integración · 40 min

#### Explicación

Un **índice** es una estructura ordenada (un árbol B) que apunta a los documentos por el valor de un campo, como el índice al final de un libro. `createIndex({ cliente: 1 })` lo crea. `explain` te muestra el **plan**: la etapa `COLLSCAN` significa que recorrió toda la colección (lento); `IXSCAN` significa que usó un índice para ir directo (rápido). Siempre mides, no adivinas.

#### Ejemplos

```mermaid
flowchart LR
  A["find(cliente:'Ana') SIN índice"] --> CS["COLLSCAN: revisa los 1000"]
  B["createIndex(cliente)"] --> IX["IXSCAN: va directo"]
```

```js
db.pedidos.find({ cliente: 'Ana' }).explain().queryPlanner.winningPlan;   // antes
db.pedidos.createIndex({ cliente: 1 });
db.pedidos.find({ cliente: 'Ana' }).explain('executionStats');            // después
```

```salida
SIN indice -> etapa: COLLSCAN
CON indice -> etapa: IXSCAN
docs examinados con indice: 500 de 1000
```

#### Comprueba que funciona

La misma consulta pasó de `COLLSCAN` (revisar los 1000 documentos) a `IXSCAN`, y examinó solo los 500 que son de Ana en vez de toda la colección. En una colección de millones, esa diferencia es de minutos a milisegundos. La regla: indexa los campos por los que filtras y ordenas con frecuencia.

### Tema 2: Índices compuestos · Integración · 30 min

#### Explicación

Un índice **compuesto** cubre varios campos en orden: `{ cliente: 1, total: -1 }` sirve para filtrar por cliente y, dentro, ordenar por total descendente. El orden de los campos importa: este índice ayuda a consultas que filtran por `cliente` (o por `cliente` y `total`), pero no a una que filtre solo por `total`. Es la regla del prefijo: el índice sirve desde el primer campo hacia la derecha.

#### Ejemplos

```mermaid
flowchart LR
  I["índice {cliente:1, total:-1}"] --> A["filtra cliente ✔"]
  I --> B["filtra cliente + ordena total ✔"]
  I --> C["filtra solo total ✘ (no usa el índice)"]
```

```js
db.pedidos.createIndex({ cliente: 1, total: -1 });
db.pedidos.find({ cliente: 'Ana' }).sort({ total: -1 });   // usa el índice para filtrar Y ordenar
```

```salida
find(cliente:'Ana').sort(total:-1) -> IXSCAN (filtro y orden cubiertos por el índice)
```

#### Comprueba que funciona

El índice compuesto cubrió a la vez el filtro por cliente y el orden por total, sin un paso extra de ordenamiento en memoria. Por eso un índice compuesto bien diseñado suele valer más que dos índices sueltos: atiende la consulta completa de una sola pasada.

### Tema 3: Cuándo no indexar · Integración · 20 min

#### Explicación

Los índices no son gratis: ocupan espacio y **ralentizan las escrituras**, porque cada inserción o actualización debe mantener todos los índices al día. Por eso no indexas "por si acaso": indexas los campos que de verdad consultas. Un campo que nunca filtras no necesita índice; indexar todo es tan malo como no indexar nada.

#### Ejemplos

```mermaid
flowchart LR
  E["cada insert/update"] --> M["mantiene TODOS los índices"]
  M --> L["más índices = escrituras más lentas"]
```

Un campo que filtras en cada listado (como `cliente` o `estado`): índice sí. Un campo que solo lees pero nunca usas en un filtro ni en un orden (como una nota interna): índice no. En una colección con muchísimas escrituras, cada índice de más es un costo en cada inserción.

#### Comprueba que funciona

La decisión se guía por tus consultas reales: mira qué filtros y órdenes aparecen en tu app, indexa esos, y usa `explain` para confirmar que pasan a `IXSCAN`. Indexar con criterio —ni de más ni de menos— es lo que mantiene rápida tanto la lectura como la escritura.

## Qué sigue

En el **Módulo 6** garantizas la **consistencia**: cuándo una operación sobre un documento ya es atómica y cuándo necesitas una transacción multi-documento, como en una transferencia.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo5-collscan
pregunta: Una consulta SIN índice que revisa toda la colección muestra en explain la etapa...
texto: COLLSCAN
pista: "Collection scan".
paso: Sin índice, MongoDB recorre todos los documentos.
paso: explain lo reporta como COLLSCAN (lento).
```

```practica
id: mo5-ixscan
pregunta: Tras crear el índice adecuado, esa misma consulta pasa a la etapa...
texto: IXSCAN
pista: "Index scan".
paso: Con índice, MongoDB va directo a los documentos que coinciden.
paso: explain lo reporta como IXSCAN (rápido).
```
