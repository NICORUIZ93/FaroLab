# Módulo 10: Réplicas, escalado y proyecto

**Objetivo:** seguir funcionando cuando un servidor cae, repartir datos entre varios y juntar todo el curso en una tienda comprobada.

**Vienes de:** [Módulo 9: Seguridad y roles](/curso/mongodb/9).

**Sigues con:** el final del curso. Este es su proyecto.

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m10 && cd ~/labs/mongodb/aurora/m10
```

Ahora hay **tres** servidores con una copia cada uno. Necesitas unos 2 GB de memoria libre para Docker.

`m10/docker-compose.yml`

```yaml
name: aurora-mongo
# tres nodos permiten quórum de mayoría (2 de 3) para tolerar la caída de un miembro
# wiredTigerCacheSizeGB acota la memoria de cada instancia en el laboratorio local
services:
  m1:
    image: mongo:7.0
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all", "--wiredTigerCacheSizeGB", "0.25"]
    volumes: ["./:/lab"]
  m2:
    image: mongo:7.0
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all", "--wiredTigerCacheSizeGB", "0.25"]
    volumes: ["./:/lab"]
  m3:
    image: mongo:7.0
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all", "--wiredTigerCacheSizeGB", "0.25"]
    volumes: ["./:/lab"]
```

`m10/correr.sh`

```bash
#!/bin/bash
# correr.sh <archivo.js>: se conecta al conjunto entero y ejecuta el archivo
docker compose exec -T "${NODO:-m1}" mongosh "mongodb://m1,m2,m3/tienda?replicaSet=rs0" \
  --quiet --file "/lab/$1"
```

`m10/iniciar.js`

```js
rs.initiate({ _id: "rs0", members: [
  { _id: 0, host: "m1:27017", priority: 2 },   // primario preferido
  { _id: 1, host: "m2:27017" },
  { _id: 2, host: "m3:27017" },
] });
while (rs.status().members.filter(m => m.stateStr === "SECONDARY").length < 2) sleep(500);
while (!db.hello().isWritablePrimary) sleep(500);
console.log("conjunto listo");
```

```bash
docker rm -f mongo > /dev/null 2>&1
docker compose up -d > /dev/null 2>&1
sleep 5
docker compose exec -T m1 mongosh --quiet --file /lab/iniciar.js
```

```salida
conjunto listo
```

## Aprende construyendo

### Tema 1: Conjuntos de réplicas y caída del primario · Integración · 45 min

#### Explicación

Un **conjunto de réplicas** son varios servidores con los mismos datos. Uno es **primario** y recibe las escrituras; los **secundarios** copian su registro.

Si el primario cae, los demás **votan** otro. Hace falta mayoría: con tres nodos se tolera la caída de uno.

`w: "majority"` confirma cuando la mayoría tiene el dato, así sobrevive a la elección.

La aplicación se conecta con la lista de nodos y el nombre del conjunto, y encuentra sola al primario. Réplica no es copia de seguridad: un borrado también se replica.

#### Ejemplos

```animacion
mdb10-caida
```

**Ejemplo 1 · Matar el primario**

`m10/estado.js`

```js
// ordenar stateStr verifica rápido que la elección dejó un solo PRIMARY junto a los SECONDARY
console.log(rs.status().members.map(m => m.stateStr).sort().join(", "));
```

`m10/escribir.js`

```js
// w: "majority" exige confirmación de la mayoría para que la escritura sobreviva a un failover o rollback
db.avisos.insertOne({ n: db.avisos.countDocuments() + 1 }, { writeConcern: { w: "majority" } });
// compara db.hello().primary para confirmar el cambio de primario tras la caída de m1
console.log("nuevo primario distinto de m1:", db.hello().primary !== "m1:27017");
console.log("guardados:", db.avisos.countDocuments());
```

```bash
bash correr.sh estado.js
bash correr.sh escribir.js
```

```salida
PRIMARY, SECONDARY, SECONDARY
nuevo primario distinto de m1: false
guardados: 1
```

```bash
docker compose kill m1 > /dev/null 2>&1
NODO=m2 bash correr.sh escribir.js
```

```salida
nuevo primario distinto de m1: true
guardados: 2
```

`kill` corta el proceso sin aviso, como un apagón. La escritura espera unos segundos a la elección y después entra.

**Ejemplo 2 · El nodo vuelve**

```bash
docker compose start m1 > /dev/null 2>&1
sleep 20
bash correr.sh estado.js
```

```salida
PRIMARY, SECONDARY, SECONDARY
```

#### Comprueba que funciona

1. Ejecuta los ejemplos. La primera escritura dice `false` y la segunda `true`.
2. **Rompe y comprueba · 3 min:** mata `m1` y `m2`. Sin mayoría no hay primario y la escritura falla tras esperar. Vuelve a arrancarlos.

**Si no ves eso:** espera a que `estado.js` muestre dos `SECONDARY` antes de matar nada.

### Tema 2: Sharding: repartir los datos · Experto · 50 min

#### Explicación

Las réplicas copian **todo**. El **sharding** **reparte**: cada *shard* guarda una parte, y **mongos** dirige cada consulta.

La **clave de reparto** (*shard key*) decide dónde va cada documento. Con `hashed` los valores seguidos se dispersan.

Una consulta que incluye la clave va a **un** shard. Sin ella se pregunta a **todos**.

Elegir mal la clave cuesta caro. Antes de repartir, agota índices, modelo y un servidor mayor. Cada shard de producción es un conjunto de réplicas; aquí es un solo nodo para ahorrar memoria.

#### Ejemplos

```animacion
mdb10-shard
```

**Ejemplo 1 · Un clúster mínimo**

`m10/sharding.yml`

```yaml
name: aurora-shard
services:
  cfg:
    image: mongo:7.0
    command: ["mongod", "--configsvr", "--replSet", "cfg", "--port", "27017", "--bind_ip_all", "--wiredTigerCacheSizeGB", "0.25"]
  s1:
    image: mongo:7.0
    command: ["mongod", "--shardsvr", "--replSet", "s1", "--port", "27017", "--bind_ip_all", "--wiredTigerCacheSizeGB", "0.25"]
  s2:
    image: mongo:7.0
    command: ["mongod", "--shardsvr", "--replSet", "s2", "--port", "27017", "--bind_ip_all", "--wiredTigerCacheSizeGB", "0.25"]
  mongos:                      # la puerta de entrada de la aplicación
    image: mongo:7.0
    command: ["mongos", "--configdb", "cfg/cfg:27017", "--bind_ip_all"]
    volumes: ["./:/lab"]
```

`m10/repartir.js`

```js
sh.addShard("s1/s1:27017");
sh.addShard("s2/s2:27017");
// la clave hashed sobre guia reparte las escrituras de forma uniforme entre ambos shards
sh.shardCollection("tienda.envios", { guia: "hashed" });
db = db.getSiblingDB("tienda");
db.envios.insertMany(Array.from({ length: 1000 }, (_, i) => ({ guia: `G-${i}`, ciudad: i % 2 ? "Cali" : "Bogotá" })));
console.log("total por mongos:", db.envios.countDocuments());
const cuantos = filtro => db.envios.find(filtro).explain().queryPlanner.winningPlan.shards.length;
console.log("por guia:", cuantos({ guia: "G-7" }), "shard");
// sin la shard key en el filtro, mongos debe consultar todos los shards (scatter-gather)
console.log("por ciudad:", cuantos({ ciudad: "Cali" }), "shards");
```

```bash
docker compose stop > /dev/null 2>&1
docker compose -f sharding.yml up -d cfg s1 s2 > /dev/null 2>&1
sleep 5
for n in cfg s1 s2; do
  extra=""; [ $n = cfg ] && extra=", configsvr: true"
  docker compose -f sharding.yml exec -T $n mongosh --quiet --eval \
    "rs.initiate({_id:'$n', members:[{_id:0, host:'$n:27017'}]$extra}).ok"
done
docker compose -f sharding.yml up -d mongos > /dev/null 2>&1
sleep 10
docker compose -f sharding.yml exec -T mongos mongosh --quiet --file /lab/repartir.js
```

```salida
1
1
1
total por mongos: 1000
por guia: 1 shard
por ciudad: 2 shards
```

Pregunta ahora a cada shard, sin pasar por mongos:

```bash
for n in s1 s2; do
  echo "$n: $(docker compose -f sharding.yml exec -T $n mongosh tienda --quiet --eval "db.envios.countDocuments()")"
done
docker compose -f sharding.yml down > /dev/null 2>&1
```

```salida
s1: 511
s2: 489
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y suma las dos cuentas: dan 1000.
2. Explica por qué buscar por `ciudad` consulta los dos shards: no es la clave de reparto.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Sharding: repartir los datos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `addShard` falla, los `rs.initiate` no respondieron `1`; repite el bloque desde `down`.

### Tema 3: Proyecto: tienda que no pierde ni duplica · Experto · 60 min

#### Explicación

El proyecto junta el curso: **validador** (módulo 7), **índice único** (5), **transacción** (6), **agregación** (4) y **réplicas**.

Requisitos: nunca vender sin stock, no cobrar dos veces la misma compra y conservar los datos si cae el primario.

La prueba de aceptación no mira el código: comprueba los **datos**. Cada línea responde `OK` o `FALLA`.

#### Ejemplos

```animacion
mdb10-proyecto
```

**Paso 1 · La tienda**

`m10/tienda.js`

```js
db.productos.drop();
db.pedidos.drop();
db.productos.insertMany([{ _id: "A1", precio: 30, stock: 5 }, { _id: "A2", precio: 100, stock: 1 }]);
// el validador bloquea cantidades nulas/negativas y totales negativos en el servidor
db.createCollection("pedidos", { validator: { $jsonSchema: {
  required: ["referencia", "cliente", "sku", "unidades", "total"],
  properties: { unidades: { bsonType: "int", minimum: 1 }, total: { bsonType: "int", minimum: 0 } },
} } });
// el índice único sobre referencia impone idempotencia ante reintentos de la misma compra
db.pedidos.createIndex({ referencia: 1 }, { unique: true });
console.log("tienda creada");
```

**Paso 2 · Comprar dentro de una transacción**

`m10/comprar.js`

```js
function comprar(referencia, cliente, sku, unidades) {
  const sesion = db.getMongo().startSession();
  const t = sesion.getDatabase("tienda");
  try {
    sesion.withTransaction(() => {
      const p = t.productos.findOneAndUpdate(
        { _id: sku, stock: { $gte: unidades } }, { $inc: { stock: -unidades } });
      if (!p) throw new Error("sin stock");
      t.pedidos.insertOne({ referencia, cliente, sku, unidades: Int32(unidades), total: Int32(p.precio * unidades) });
    }, { writeConcern: { w: "majority" } });
    console.log(`${referencia} ${cliente}: comprado`);
  } catch (e) {
    console.log(`${referencia} ${cliente}: ${e.code === 11000 ? "repetida" : e.message}`);
  } finally {
    sesion.endSession();
  }
}
comprar("r1", "Ana", "A1", 2);
comprar("r2", "Luis", "A2", 1);
comprar("r3", "Eva", "A2", 1);
comprar("r1", "Ana", "A1", 2);     // el navegador reenvió la misma compra
```

**Paso 3 · Reporte y aceptación**

`m10/verificar.js`

```js
db.pedidos.aggregate([{ $group: { _id: "$cliente", total: { $sum: "$total" } } }, { $sort: { _id: 1 } }])
  .forEach(f => console.log("ventas", f._id, f.total));

// estas aserciones validan los invariantes: sin stock negativo, conservación de unidades e idempotencia
const revisar = (nombre, ok) => console.log(ok ? "OK" : "FALLA", nombre);
const vendidas = sku => db.pedidos.find({ sku }).toArray().reduce((s, p) => s + p.unidades, 0);
revisar("stock sin negativos", db.productos.countDocuments({ stock: { $lt: 0 } }) === 0);
revisar("cada unidad cuadra", vendidas("A1") + db.productos.findOne({ _id: "A1" }).stock === 5
                           && vendidas("A2") + db.productos.findOne({ _id: "A2" }).stock === 1
                           && vendidas("A2") <= 1);
revisar("sin compras repetidas", db.pedidos.countDocuments() === db.pedidos.distinct("referencia").length);
```

```bash
docker compose up -d > /dev/null 2>&1
sleep 20
bash correr.sh tienda.js
bash correr.sh comprar.js
bash correr.sh verificar.js
```

```salida
tienda creada
r1 Ana: comprado
r2 Luis: comprado
r3 Eva: sin stock
r1 Ana: repetida
ventas Ana 60
ventas Luis 100
OK stock sin negativos
OK cada unidad cuadra
OK sin compras repetidas
```

**Paso 4 · La prueba de la caída**

```bash
docker compose kill m1 > /dev/null 2>&1
NODO=m2 bash correr.sh verificar.js
```

```salida
ventas Ana 60
ventas Luis 100
OK stock sin negativos
OK cada unidad cuadra
OK sin compras repetidas
```

**Paso 5 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los cinco pasos: tres `OK` antes y después de la caída.
2. **Rompe y comprueba · 3 min:** quita `stock: { $gte: unidades }` de `comprar.js` y repite `tienda.js`, `comprar.js` y `verificar.js` con `bash correr.sh`. Aparece `FALLA stock sin negativos`. Si ya apagaste, antes ejecuta otra vez el arranque de «Punto de partida».
3. Entrega tu versión con una mejora: un usuario de mínimo privilegio (módulo 9) o un aviso con Change Streams (módulo 8).

**Si no ves eso:** ejecuta `tienda.js` antes de comprar para empezar limpio.

### Tema 4: MongoDB Atlas · Experto · 40 min

#### Explicación

**Atlas** es MongoDB como servicio en la nube: crea el clúster, lo replica, hace respaldos y añade búsqueda. Para usarlo en la nube: crea una cuenta en cloud.mongodb.com, un clúster gratuito, un **usuario de base de datos**, autoriza **tu dirección IP** (nunca `0.0.0.0/0` en producción) y copia la cadena de conexión, que va en una variable de entorno y jamás en el repositorio.

Para practicar sin cuenta existe **Atlas Local**, una imagen con el mismo motor de búsqueda (`$search`). Los pasos de la nube no se ejecutaron al preparar esta lección y sus pantallas pueden cambiar.

#### Ejemplos

```animacion
mgx-atlas
```

**Preparación**

```bash
mkdir -p ~/labs/mongodb/extra/atlas && cd ~/labs/mongodb/extra/atlas
docker run -d --rm --name ex-atlas mongodb/mongodb-atlas-local:8
until [ "$(docker inspect -f '{{.State.Health.Status}}' ex-atlas)" = healthy ]; do sleep 3; done
```

`atlas.js`

```js
db.cafes.deleteMany({});
db.cafes.insertMany([{ nombre: 'Café molido' }, { nombre: 'Café en grano' }, { nombre: 'Cafetera' }, { nombre: 'Té verde' }]);
if (db.cafes.getSearchIndexes('buscador').length === 0)
  db.cafes.createSearchIndex('buscador', { mappings: { dynamic: true } });

// Búsqueda tolerante a errores de escritura (fuzzy)
const buscar = () => db.cafes.aggregate([
  { $search: { index: 'buscador', text: { query: 'molidp', path: 'nombre', fuzzy: { maxEdits: 1 } } } },
  { $project: { _id: 0, nombre: 1 } },
]).toArray();

let res = [];
for (let i = 0; i < 60 && res.length === 0; i++) { sleep(1000); res = buscar(); }
print(res.length ? res.map(d => d.nombre).join(', ') : 'sin resultados');
```

```bash
docker cp atlas.js ex-atlas:/tmp/
docker exec ex-atlas mongosh --quiet "mongodb://localhost/tienda?directConnection=true" --file /tmp/atlas.js
```

```salida
Café molido
```

```bash
docker stop ex-atlas
```

#### Comprueba que funciona

1. Escribiste «molidp» y encuentra el café molido.
2. **Rompe y comprueba · 3 min:** quita `, fuzzy: { maxEdits: 1 }`: la palabra mal escrita ya no encuentra nada y tras un minuto imprime `sin resultados`.

**Si no ves eso:** el índice tarda unos segundos en estar listo; el script reintenta solo.

### Tema 5: Respaldos con mongodump y mongorestore · Experto · 35 min

#### Explicación

La replicación **no es un respaldo**: si borras por error, el borrado se replica. **`mongodump`** exporta a BSON y **`mongorestore`** lo carga de vuelta.

Un respaldo que no se ha **restaurado** no está probado. Guárdalo en otro equipo. En bases muy grandes se usan instantáneas del disco o los respaldos de Atlas, porque `mongodump` tarda y carga el servidor.

#### Ejemplos

```animacion
mgx-respaldo
```

**Preparación**

```bash
mkdir -p ~/labs/mongodb/extra/respaldo && cd ~/labs/mongodb/extra/respaldo
docker run -d --rm --name ex-mg mongo:8
sleep 6
```

`respaldo.sh`

```bash
cd /tmp
mongosh --quiet tienda --eval 'db.p.insertMany([{a:1},{a:2},{a:3}])' > /dev/null
mongodump --quiet --db tienda --gzip --archive=tienda.gz
mongosh --quiet tienda --eval 'db.dropDatabase()' > /dev/null
echo "tras borrar: $(mongosh --quiet tienda --eval 'db.p.countDocuments()')"
mongorestore --quiet --gzip --archive=tienda.gz
echo "tras restaurar: $(mongosh --quiet tienda --eval 'db.p.countDocuments()')"
```

```bash
docker cp respaldo.sh ex-mg:/tmp/
docker exec ex-mg sh /tmp/respaldo.sh
```

```salida
tras borrar: 0
tras restaurar: 3
```

#### Comprueba que funciona

1. Los 3 documentos desaparecen y vuelven.
2. **Rompe y comprueba · 3 min:** ejecuta `docker exec ex-mg sh -c 'cd /tmp && mongorestore --archive=tienda.gz'` (sin `--gzip`): `stream or file does not appear to be a mongodump archive`.

**Si no ves eso:** restaura con las mismas opciones con que exportaste. Al terminar: `docker stop ex-mg`.

## Autoevaluación del capítulo

```practica
id: mo10-mayoria
pregunta: Con tres nodos, ¿cuántos pueden caer y seguir habiendo primario?
texto: 1
paso: Hace falta mayoría: dos de tres.
paso: Respuesta: 1.
```

```practica
id: mo10-clave
pregunta: En una colección repartida, una consulta no incluye la shard key. ¿Qué pasa?
opciones:
- [x] mongos pregunta a todos los shards
- Falla la consulta
- Solo responde el primer shard
solucion: No se sabe dónde están los documentos.
paso: La clave dice en qué shard está cada uno.
paso: Sin ella hay que preguntar a todos.
```

## Qué sigue

Terminaste MongoDB. Repite la prueba de aceptación cada vez que cambies la tienda, y sigue con la ruta que necesites desde [el inicio del curso](/curso/mongodb/0).
