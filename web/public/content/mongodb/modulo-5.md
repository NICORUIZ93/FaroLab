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

**Si no ves eso:** si `unique` falla al crearse, ya había repetidos; bórralos antes.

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
