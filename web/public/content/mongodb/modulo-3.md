# Módulo 3: Consultas y operadores

**Objetivo:** pedir exactamente los documentos que necesitas, en orden y por páginas.

**Vienes de:** [Módulo 2: Modelado](/curso/mongodb/2).

**Sigues con:** [Módulo 4: Agregaciones](/curso/mongodb/4).

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m03 && cd ~/labs/mongodb/aurora/m03
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, que más adelante exigen las transacciones.

`m03/docker-compose.yml`

```yaml
name: aurora-mongo
services:
  mongo:
    image: mongo:7.0
    container_name: mongo
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all"]
    ports: ["27017:27017"]
    volumes: ["./:/lab"]          # tus archivos .js, visibles dentro
    healthcheck:
      # inicia el conjunto de réplicas la primera vez
      test: ["CMD", "mongosh", "--quiet", "--eval", "try { rs.status() } catch (e) { rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]}) }"]
      interval: 2s
      retries: 30
```

`m03/correr.sh`

```bash
#!/bin/bash
# correr.sh <archivo.js>: ejecuta un archivo con mongosh dentro del contenedor
docker compose exec -T mongo mongosh tienda --quiet --file "/lab/$1"
```

Si vienes de otro capítulo, apaga antes su contenedor: usa el mismo nombre y puerto.

```bash
docker rm -f mongo > /dev/null 2>&1
docker compose up -d --wait > /dev/null 2>&1
sleep 3
docker compose exec -T mongo mongosh --quiet --eval "db.version().slice(0, 3)"
```

```salida
7.0
```

Carga 30 pedidos de ejemplo. Son siempre los mismos, así que tus resultados serán iguales.

`m03/semilla.js`

```js
// datos deterministas derivados de i garantizan los mismos conteos en cada ejecución
db.pedidos.drop();
const ciudades = ["Bogotá", "Cali", "Medellín"];
db.pedidos.insertMany(Array.from({ length: 30 }, (_, i) => ({
  _id: i + 1,
  cliente: ["ana", "luis", "eva", "juan", "sara"][i % 5],
  ciudad: ciudades[i % 3],
  total: (i + 1) * 1000,
  // incluir arreglos vacíos y multilínea cubre los casos borde de filtros sobre arrays
  etiquetas: i % 10 === 0 ? ["urgente", "regalo"] : i % 2 ? ["regalo"] : [],
  lineas: [{ sku: "A" + (i % 4), cant: 1 + (i % 3) }, { sku: "B1", cant: 1 }]
})));
console.log("pedidos:", db.pedidos.countDocuments());
```

```bash
bash correr.sh semilla.js
```

```salida
pedidos: 30
```

## Aprende construyendo

### Tema 1: Comparar, incluir y combinar · Aplicación · 35 min

#### Explicación

Los operadores van dentro del campo: `$gt` (mayor), `$gte`, `$lt`, `$lte`, `$ne` (distinto) e `$in` (alguno de una lista).

Varios campos en el filtro significan **y**. Para **o** se usa `$or`, que recibe una lista de filtros.

`$exists` pregunta si el campo está.

#### Ejemplos

```animacion
mdb03-operadores
```

**Ejemplo 1 · Rangos, listas y "o"**

`m03/operadores.js`

```js
const c = f => db.pedidos.countDocuments(f);
// las claves del mismo objeto forman un AND implícito; $gte y $lte acotan un mismo rango
console.log("caros en Cali:", c({ total: { $gte: 25000 }, ciudad: "Cali" }));
console.log("Cali o Medellín:", c({ ciudad: { $in: ["Cali", "Medellín"] } }));
console.log("de ana o sobre 28000:", c({ $or: [{ cliente: "ana" }, { total: { $gt: 28000 } }] }));
console.log("entre 5000 y 9000:", c({ total: { $gte: 5000, $lte: 9000 } }));
// $exists: true distingue campos presentes (incluso null) de campos omitidos
console.log("con descuento:", c({ descuento: { $exists: true } }));
```

```bash
bash correr.sh operadores.js
```

```salida
caros en Cali: 2
Cali o Medellín: 20
de ana o sobre 28000: 8
entre 5000 y 9000: 5
con descuento: 0
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** escribe `{ total: { $gte: 5000 }, total: { $lte: 9000 } }` y cuenta. Da 9: en un objeto de JavaScript la clave repetida pisa a la anterior. Pon ambos operadores en la misma clave.

**Si no ves eso:** ejecuta antes `semilla.js`.

### Tema 2: Buscar dentro de listas · Aplicación · 35 min

#### Explicación

Comparar un campo que es una lista con un valor busca si **contiene** ese valor. `$all` exige varios.

Con listas de documentos hay una trampa: `"lineas.sku"` y `"lineas.cant"` pueden cumplirse en **líneas distintas**.

`$elemMatch` exige que **un mismo elemento** cumpla todo.

#### Ejemplos

```animacion
mdb03-listas
```

**Ejemplo 1 · Etiquetas y líneas**

`m03/listas.js`

```js
const c = f => db.pedidos.countDocuments(f);
console.log("regalo:", c({ etiquetas: "regalo" }));
console.log("urgente y regalo:", c({ etiquetas: { $all: ["urgente", "regalo"] } }));
// la notación por punto puede coincidir usando elementos distintos del arreglo
console.log("B1 y cant 3 en cualquier línea:", c({ "lineas.sku": "B1", "lineas.cant": 3 }));
// $elemMatch exige que todas las condiciones se cumplan en el mismo subdocumento
console.log("B1 con cant 3 en la misma línea:", c({ lineas: { $elemMatch: { sku: "B1", cant: 3 } } }));
```

```bash
bash correr.sh listas.js
```

```salida
regalo: 18
urgente y regalo: 3
B1 y cant 3 en cualquier línea: 10
B1 con cant 3 en la misma línea: 0
```

Todas las líneas `B1` tienen cantidad 1. La primera consulta encontró 10 pedidos porque el `3` venía de **otra** línea.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Cambia `cant: 3` por `cant: 1` en la última línea: ahora encuentra los 30.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Buscar dentro de listas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** las comillas en `"lineas.sku"` son obligatorias.

### Tema 3: Ordenar y paginar · Aplicación · 35 min

#### Explicación

`sort` ordena (`1` ascendente, `-1` descendente), `limit` corta y `skip` salta.

`skip` **recorre** lo que salta: la página 1.000 es mucho más lenta que la primera.

La alternativa es paginar **por clave**: «dame los siguientes después del último que vi».

#### Ejemplos

```animacion
mdb03-paginas
```

**Ejemplo 1 · La misma página de dos maneras**

`m03/paginas.js`

```js
const ids = cur => cur.toArray().map(p => p._id).join(",");
const orden = () => db.pedidos.find().sort({ _id: -1 }).limit(3);
console.log("página 1:", ids(orden()));
console.log("página 2 con skip:", ids(orden().skip(3)));
// paginar por clave (_id < último) mantiene costo constante; skip recorre y descarta claves previas
console.log("página 2 por clave:", ids(db.pedidos.find({ _id: { $lt: 28 } }).sort({ _id: -1 }).limit(3)));
// totalKeysExamined evidencia el trabajo desperdiciado al crecer el offset con skip
const plan = db.pedidos.find().sort({ _id: -1 }).skip(20).limit(3).explain("executionStats");
console.log("claves recorridas con skip 20:", plan.executionStats.totalKeysExamined);
```

```bash
bash correr.sh paginas.js
```

```salida
página 1: 30,29,28
página 2 con skip: 27,26,25
página 2 por clave: 27,26,25
claves recorridas con skip 20: 23
```

Para devolver 3 documentos saltando 20, el servidor recorrió 23 claves. Por clave habría recorrido 3.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos.
2. Explica qué campo usarías como clave si ordenas por `total` y hay totales repetidos: `total` y además `_id`, para desempatar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Ordenar y paginar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** sin `sort`, el orden no está garantizado.

## Autoevaluación del capítulo

```practica
id: mo3-elem
pregunta: Buscas pedidos con una misma línea que sea A1 y tenga cantidad 2. ¿Qué operador necesitas?
texto: $elemMatch
texto: elemMatch
paso: Las condiciones deben cumplirse en el mismo elemento.
paso: Ese operador es $elemMatch.
```

```practica
id: mo3-skip
pregunta: ¿Por qué un skip muy grande es lento?
opciones:
- [x] El servidor recorre todo lo que salta
- Porque borra los documentos saltados
- Porque desordena la colección
solucion: Saltar no es gratis; paginar por clave evita ese recorrido.
paso: skip no teletransporta.
paso: Cuenta uno a uno hasta llegar.
```

## Qué sigue

En el [módulo 4](/curso/mongodb/4) resumes datos con el pipeline de agregación.
