# Módulo 5: Índices y rendimiento

**Objetivo:** hacer rápidas las consultas y **demostrarlo** con el plan de ejecución.

**Vienes de:** [Módulo 4: Agregaciones](/curso/mongodb/4).

**Sigues con:** [Módulo 6: Transacciones](/curso/mongodb/6).

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m05 && cd ~/labs/mongodb/aurora/m05
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, que más adelante exigen las transacciones.

`m05/docker-compose.yml`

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

`m05/correr.sh`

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

`m05/semilla.js`

```js
// 50.000 documentos en un solo lote hacen medible la diferencia entre COLLSCAN e IXSCAN
db.pedidos.drop();
const lote = [];
for (let i = 1; i <= 50000; i++) {
  // solo 10% queda en "CREADO" para mostrar luego el beneficio de un índice parcial
  lote.push({ _id: i, cliente: "c" + (i % 500), estado: i % 10 === 0 ? "CREADO" : "PAGADO",
              total: (i * 37) % 100000, fecha: new Date(Date.UTC(2026, 0, 1) + i * 60000) });
}
db.pedidos.insertMany(lote);
console.log("pedidos:", db.pedidos.countDocuments());
```

`m05/plan.js`

```js
// plan.js: resume cómo se ejecutó una consulta
globalThis.plan = (nombre, cursor) => {
  const e = cursor.explain("executionStats");
  const etapas = [];
  (function bajar(n) { if (!n) return; etapas.push(n.stage); bajar(n.inputStage); })(e.queryPlanner.winningPlan);
  const s = e.executionStats;
  console.log(nombre, "|", etapas.reverse().join(" > "), "| claves:", s.totalKeysExamined,
              "| documentos:", s.totalDocsExamined, "| devueltos:", s.nReturned);
};
```

```bash
bash correr.sh semilla.js
```

```salida
pedidos: 50000
```

## Aprende construyendo

### Tema 1: COLLSCAN contra IXSCAN · Integración · 40 min

#### Explicación

Sin índice, MongoDB lee **todos** los documentos: **COLLSCAN**.

Un **índice** es una copia ordenada de un campo con la posición de cada documento. Con él la búsqueda va directa: **IXSCAN** y luego `FETCH`.

`explain("executionStats")` dice cuántos documentos examinó. Lo ideal es examinar casi solo los que devuelve.

Se mide en documentos y no en milisegundos, que cambian de un equipo a otro.

#### Ejemplos

```animacion
mdb05-indice
```

**Ejemplo 1 · Antes y después**

`m05/simple.js`

```js
load("/lab/plan.js");
// dropIndexes asegura que la línea base mida un escaneo completo antes de crear el índice
db.pedidos.dropIndexes();
const consulta = () => db.pedidos.find({ cliente: "c7" });
plan("sin índice", consulta());
db.pedidos.createIndex({ cliente: 1 });
plan("con índice", consulta());
```

```bash
bash correr.sh simple.js
```

```salida
sin índice | COLLSCAN | claves: 0 | documentos: 50000 | devueltos: 100
con índice | IXSCAN > FETCH | claves: 100 | documentos: 100 | devueltos: 100
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Divide documentos examinados entre devueltos: pasa de 500 a 1.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «COLLSCAN contra IXSCAN», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta antes `semilla.js`.

### Tema 2: Índices compuestos: el orden importa · Integración · 45 min

#### Explicación

Un índice **compuesto** tiene varios campos. El orden recomendado es **ESR**: primero los de igualdad (*Equality*), luego el orden (*Sort*) y al final los rangos (*Range*).

Si el índice no entrega el orden pedido, aparece una etapa **SORT** en memoria.

Un índice `{a, b}` sirve para buscar por `a`, pero no solo por `b`.

#### Ejemplos

```animacion
mdb05-esr
```

**Ejemplo 1 · Dos índices para la misma consulta**

`m05/compuesto.js`

```js
load("/lab/plan.js");
const consulta = () => db.pedidos.find({ cliente: "c7", total: { $gt: 50000 } }).sort({ fecha: -1 });
db.pedidos.dropIndexes();
db.pedidos.createIndex({ cliente: 1, total: 1, fecha: 1 });
plan("E-R-S", consulta());
db.pedidos.dropIndexes();
// regla ESR (Equality, Sort, Range): fecha antes que total evita ordenar en memoria
db.pedidos.createIndex({ cliente: 1, fecha: 1, total: 1 });
plan("E-S-R", consulta());
// no usa el índice porque total no es el prefijo izquierdo (cliente)
plan("solo total", db.pedidos.find({ total: 111 }));
```

```bash
bash correr.sh compuesto.js
```

```salida
E-R-S | IXSCAN > SORT > FETCH | claves: 50 | documentos: 50 | devueltos: 50
E-S-R | IXSCAN > FETCH | claves: 101 | documentos: 50 | devueltos: 50
solo total | COLLSCAN | claves: 0 | documentos: 50000 | devueltos: 1
```

Con ESR recorre más claves, pero **no ordena en memoria**, que tiene un límite y frena cuando hay muchos resultados. La última línea muestra que filtrar solo por `total` vuelve a leer todo.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** cambia el orden a `.sort({ total: 1 })` y predice cuál índice evita ahora el `SORT`: el primero.

**Si no ves eso:** `dropIndexes` conserva solo el de `_id`.

### Tema 3: Índices que cumplen reglas · Experto · 40 min

#### Explicación

`unique` impide repetidos. Un índice **parcial** solo incluye los documentos que cumplen un filtro y ocupa menos. Un índice **TTL** borra documentos vencidos.

Si el índice tiene todos los campos que pides, la consulta está **cubierta**: no lee documentos.

Cada índice hace **más lenta la escritura** y ocupa memoria. Crea los que tus consultas usan.

#### Ejemplos

```animacion
mdb05-reglas
```

**Ejemplo 1 · Único, parcial, TTL y cubierta**

`m05/reglas.js`

```js
load("/lab/plan.js");
db.usuarios.drop();
// el índice único impone la unicidad como invariante directamente en el servidor
db.usuarios.createIndex({ correo: 1 }, { unique: true });
db.usuarios.insertOne({ correo: "ana@x.co" });
try { db.usuarios.insertOne({ correo: "ana@x.co" }); }
catch (e) { console.log("repetido rechazado:", e.code); }

db.pedidos.dropIndexes();
db.pedidos.createIndex({ fecha: 1 }, { partialFilterExpression: { estado: "CREADO" }, name: "pendientes" });
plan("parcial", db.pedidos.find({ estado: "CREADO" }).sort({ fecha: 1 }).limit(5));

db.sesiones.createIndex({ creada: 1 }, { expireAfterSeconds: 3600 });
console.log("TTL en segundos:", db.sesiones.getIndexes()[1].expireAfterSeconds);

db.pedidos.createIndex({ cliente: 1 });
// excluir _id permite responder solo desde el índice sin leer documentos (consulta cubierta)
plan("cubierta", db.pedidos.find({ cliente: "c7" }, { _id: 0, cliente: 1 }));
```

```bash
bash correr.sh reglas.js
```

```salida
repetido rechazado: 11000
parcial | IXSCAN > FETCH > LIMIT | claves: 5 | documentos: 5 | devueltos: 5
TTL en segundos: 3600
cubierta | IXSCAN > PROJECTION_COVERED | claves: 100 | documentos: 0 | devueltos: 100
```

El borrado por TTL no es inmediato: una tarea revisa cada minuto aproximadamente. No lo uses como cronómetro exacto.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos.
2. Explica por qué `_id: 0` es necesario en la consulta cubierta: `_id` no está en el índice `{cliente}`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Índices que cumplen reglas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `unique` falla al crearse, ya había repetidos; bórralos antes.

### Tema 4: Búsqueda de texto y vectorial · Experto · 45 min

#### Explicación

El **índice de texto** (`$text`) busca palabras, las reduce a su raíz según el idioma y puntúa los resultados. La **búsqueda vectorial** busca por **significado**: cada cosa se representa como una lista de números (un *embedding*) y se devuelven las más cercanas.

Aquí los vectores son de 3 números inventados para ver la idea; en la práctica los genera un modelo y tienen cientos. `$vectorSearch` necesita Atlas o Atlas Local.

#### Ejemplos

```animacion
mgx-busqueda
```

**Preparación**

```bash
mkdir -p ~/labs/mongodb/extra/busqueda && cd ~/labs/mongodb/extra/busqueda
docker run -d --rm --name ex-mg mongo:8
sleep 6
```

`texto.js`

```js
db.productos.insertMany([
  { _id: 1, nombre: 'Caja reforzada', detalle: 'cartón para envíos' },
  { _id: 2, nombre: 'Cinta', detalle: 'para sellar cajas' },
  { _id: 3, nombre: 'Estante', detalle: 'metálico' },
]);
// El nombre pesa 5 veces más que el detalle
db.productos.createIndex({ nombre: 'text', detalle: 'text' },
  { weights: { nombre: 5 }, default_language: 'spanish' });
db.productos.find({ $text: { $search: 'cajas' } }, { nombre: 1, puntos: { $meta: 'textScore' } })
  .sort({ puntos: { $meta: 'textScore' } })
  .forEach(d => print(d.nombre, d.puntos.toFixed(2)));
```

```bash
docker cp texto.js ex-mg:/tmp/
docker exec ex-mg mongosh --quiet "mongodb://localhost/texto?directConnection=true" --file /tmp/texto.js
```

```salida
Caja reforzada 3.75
Cinta 0.75
```

Ahora la vectorial, con Atlas Local:

```bash
docker stop ex-mg
docker run -d --rm --name ex-atlas mongodb/mongodb-atlas-local:8
until [ "$(docker inspect -f '{{.State.Health.Status}}' ex-atlas)" = healthy ]; do sleep 3; done
```

`vector.js`

```js
// Vectores de 3 números a mano para entender la idea: [bebida, herramienta, ropa]
db.items.deleteMany({});
db.items.insertMany([
  { nombre: 'Café molido', v: [0.9, 0.1, 0.0] },
  { nombre: 'Martillo',    v: [0.0, 0.9, 0.1] },
  { nombre: 'Té verde',    v: [0.8, 0.0, 0.1] },
  { nombre: 'Camiseta',    v: [0.0, 0.1, 0.9] },
]);
if (db.items.getSearchIndexes('por_vector').length === 0) db.items.createSearchIndex('por_vector', 'vectorSearch', {
  fields: [{ type: 'vector', path: 'v', numDimensions: 3, similarity: 'cosine' }],
});
const buscar = () => db.items.aggregate([
  { $vectorSearch: { index: 'por_vector', path: 'v', queryVector: [1, 0, 0], exact: true, limit: 2 } },
  { $project: { _id: 0, nombre: 1, puntos: { $meta: 'vectorSearchScore' } } },
]).toArray();

// El índice se construye en segundo plano: se reintenta hasta que responda
let res = [];
for (let i = 0; i < 60 && res.length < 2; i++) { sleep(1000); res = buscar(); }
res.forEach(d => print(d.nombre, d.puntos.toFixed(3)));
```

```bash
docker cp vector.js ex-atlas:/tmp/
docker exec ex-atlas mongosh --quiet "mongodb://localhost/tienda?directConnection=true" --file /tmp/vector.js
```

```salida
Café molido 0.997
Té verde 0.996
```

```bash
docker stop ex-atlas
```

#### Comprueba que funciona

1. El texto encuentra «cajas» en nombre y detalle; el vector devuelve las dos bebidas.
2. **Rompe y comprueba · 3 min:** en `vector.js` cambia `queryVector: [1, 0, 0]` por `[0, 1, 0]` y repite: ahora gana «Martillo».

**Si no ves eso:** `$vectorSearch` sobre la imagen `mongo:8` falla: usa la de Atlas Local.

### Tema 5: Consultas geoespaciales · Experto · 35 min

#### Explicación

Para «las tiendas cerca de mí» MongoDB entiende **GeoJSON** y tiene el índice **`2dsphere`**, que calcula sobre la esfera terrestre. El orden es **[longitud, latitud]**, al revés de como suelen mostrarlo los mapas.

`$geoNear` debe ser la primera etapa; devuelve ordenado por cercanía y agrega la distancia en metros.

#### Ejemplos

```animacion
mgx-geo
```

**Preparación**

```bash
mkdir -p ~/labs/mongodb/extra/geo && cd ~/labs/mongodb/extra/geo
docker run -d --rm --name ex-mg mongo:8
sleep 6
```

`geo.js`

```js
// GeoJSON: [longitud, latitud], en ese orden
db.tiendas.insertMany([
  { nombre: 'Bosa',     ubicacion: { type: 'Point', coordinates: [-74.185, 4.630] } },
  { nombre: 'Kennedy',  ubicacion: { type: 'Point', coordinates: [-74.150, 4.628] } },
  { nombre: 'Usaquén',  ubicacion: { type: 'Point', coordinates: [-74.031, 4.695] } },
]);
db.tiendas.createIndex({ ubicacion: '2dsphere' });
db.tiendas.aggregate([
  { $geoNear: { near: { type: 'Point', coordinates: [-74.180, 4.630] },
                distanceField: 'metros', maxDistance: 5000 } },
]).forEach(t => print(t.nombre, Math.round(t.metros), 'm'));
```

```bash
docker cp geo.js ex-mg:/tmp/
docker exec ex-mg mongosh --quiet "mongodb://localhost/geo?directConnection=true" --file /tmp/geo.js
```

```salida
Bosa 555 m
Kennedy 3336 m
```

```bash
docker stop ex-mg
```

#### Comprueba que funciona

1. Usaquén queda fuera: está a más de 5 km.
2. **Rompe y comprueba · 3 min:** cambia `maxDistance: 5000` por `2000`: Kennedy sale de la lista.

**Si no ves eso:** si las distancias son absurdas, invertiste longitud y latitud.

### Tema 6: El profiler: encontrar consultas lentas · Experto · 35 min

#### Explicación

El **profiler** anota en la colección `system.profile` las operaciones que ejecuta el servidor: qué plan usó, cuántos documentos revisó y cuántos devolvió. La señal de alarma es **revisar muchos para devolver pocos**.

El nivel `1` guarda solo las lentas (más de 100 ms por defecto) y es el adecuado en producción; el `2` guarda todo y aquí se usa para aprender.

#### Ejemplos

```animacion
mgx-profiler
```

**Preparación**

```bash
mkdir -p ~/labs/mongodb/extra/profiler && cd ~/labs/mongodb/extra/profiler
docker run -d --rm --name ex-mg mongo:8
sleep 6
```

`profiler.js`

```js
db.pedidos.insertMany(Array.from({ length: 20000 }, (_, i) => ({ n: i, cliente: 'c' + (i % 200) })));
db.setProfilingLevel(2);                       // 2 = registra todo (solo para practicar)
db.pedidos.find({ cliente: 'c7' }).toArray();
db.pedidos.createIndex({ cliente: 1 });
db.pedidos.find({ cliente: 'c9' }).toArray();
db.setProfilingLevel(0);
db.system.profile.find({ op: 'query', 'command.find': 'pedidos' }).sort({ ts: 1 })
  .forEach(p => print(p.planSummary, 'revisados', p.docsExamined, 'devueltos', p.nreturned));
```

```bash
docker cp profiler.js ex-mg:/tmp/
docker exec ex-mg mongosh --quiet "mongodb://localhost/profiler?directConnection=true" --file /tmp/profiler.js
```

```salida
COLLSCAN revisados 20000 devueltos 100
IXSCAN { cliente: 1 } revisados 100 devueltos 100
```

```bash
docker stop ex-mg
```

#### Comprueba que funciona

1. De 20000 documentos revisados a 100.
2. **Rompe y comprueba · 3 min:** borra la línea `createIndex`: las dos consultas quedan en `COLLSCAN` revisando 20000.

**Si no ves eso:** el profiler gasta recursos: vuelve al nivel `0` al terminar.

## Autoevaluación del capítulo

```practica
id: mo5-scan
pregunta: explain muestra COLLSCAN. ¿Qué significa?
opciones:
- [x] Leyó toda la colección
- Usó un índice
- Devolvió todo desde la caché
solucion: No había índice útil para ese filtro.
paso: COLL es colección.
paso: SCAN es recorrido completo.
```

```practica
id: mo5-esr
pregunta: En la regla ESR, ¿qué va primero en el índice?
opciones:
- [x] Los campos con igualdad
- Los campos con rango
- El campo de orden
solucion: Igualdad, orden y rango.
paso: E de Equality.
paso: Después Sort y Range.
```

## Qué sigue

En el [módulo 6](/curso/mongodb/6) haces que varios cambios ocurran todos o ninguno.
