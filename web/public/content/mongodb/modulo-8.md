# Módulo 8: Change Streams

**Objetivo:** que tu programa **se entere** de cada cambio sin preguntar en bucle, y que no pierda eventos al reiniciarse.

**Vienes de:** [Módulo 7: Validación de esquema](/curso/mongodb/7).

**Sigues con:** [Módulo 9: Seguridad y roles](/curso/mongodb/9).

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m08 && cd ~/labs/mongodb/aurora/m08
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, como requieren las transacciones y los Change Streams.

`m08/docker-compose.yml`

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

`m08/correr.sh`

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

## Aprende construyendo

### Tema 1: watch() y el evento de cambio · Integración · 40 min

#### Explicación

Un **Change Stream** es un cursor que entrega un **evento** por cada escritura: `insert`, `update`, `delete`.

Se abre con `watch()`. Necesita un conjunto de réplicas, porque lee del registro de operaciones (**oplog**).

El evento trae `operationType`, `documentKey` (el `_id`) y, según el caso, `fullDocument` o `updateDescription` con solo lo que cambió.

Se abre **antes** de escribir: solo ve lo que ocurre después.

#### Ejemplos

```animacion
mdb08-watch
```

**Ejemplo 1 · Ver tres eventos**

`m08/espera.js`

```js
// tryNext no bloquea: se reintenta un momento hasta que llegue el evento
function siguiente(flujo) {
  for (let i = 0; i < 50; i++) {
    const evento = flujo.tryNext();
    if (evento) return evento;
    sleep(100);
  }
  return null;
}
```

`m08/observar.js`

```js
load("/lab/espera.js");
db.pedidos.drop();
db.createCollection("pedidos");
// watch() se abre antes de escribir porque un change stream solo emite eventos posteriores
const flujo = db.pedidos.watch();

db.pedidos.insertOne({ _id: 1, cliente: "Ana", total: 90, estado: "nuevo" });
db.pedidos.updateOne({ _id: 1 }, { $set: { estado: "pagado" } });
db.pedidos.deleteOne({ _id: 1 });

let e = siguiente(flujo);
console.log(e.operationType, "|", e.fullDocument.cliente, "|", e.fullDocument.total);
e = siguiente(flujo);
console.log(e.operationType, "|", JSON.stringify(e.updateDescription.updatedFields));
e = siguiente(flujo);
// delete no incluye fullDocument por defecto porque el documento ya no existe al emitirse
console.log(e.operationType, "|", e.fullDocument ?? "sin documento");
flujo.close();
```

```bash
bash correr.sh observar.js
```

```salida
insert | Ana | 90
update | {"estado":"pagado"}
delete | sin documento
```

En una aplicación real el proceso queda escuchando. Aquí se cierra tras tres eventos para que el ejemplo termine.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** mueve el `watch()` debajo del `insertOne`. El primer evento ya no es `insert` y el archivo falla.

**Si no ves eso:** sin `--replSet` en el Compose, `watch()` devuelve un error.

### Tema 2: Filtrar y pedir el documento completo · Integración · 35 min

#### Explicación

`watch()` recibe un *pipeline*: con `$match` solo llegan los eventos que te interesan y el resto no viaja.

Una actualización no trae el documento entero. `fullDocument: "updateLookup"` lo busca **en el momento de leer**, así que puede incluir cambios posteriores.

#### Ejemplos

```animacion
mdb08-filtro
```

**Ejemplo 1 · Avisar solo cuando se paga**

`m08/filtrar.js`

```js
load("/lab/espera.js");
db.pedidos.drop();
db.pedidos.insertMany([{ _id: 1, cliente: "Ana", estado: "nuevo" }, { _id: 2, cliente: "Luis", estado: "nuevo" }]);
const flujo = db.pedidos.watch(
  [{ $match: { "updateDescription.updatedFields.estado": "pagado" } }],
  { fullDocument: "updateLookup" });

db.pedidos.updateOne({ _id: 1 }, { $set: { nota: "frágil" } });   // no interesa
db.pedidos.updateOne({ _id: 2 }, { $set: { estado: "pagado" } });
const e = siguiente(flujo);
console.log(`pagado: pedido ${e.documentKey._id} de ${e.fullDocument.cliente}`);
flujo.close();
```

```bash
bash correr.sh filtrar.js
```

```salida
pagado: pedido 2 de Luis
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el cambio de `nota` no aparece.
2. Cambia el filtro a `operationType: "insert"` e inserta un tercer pedido.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Filtrar y pedir el documento completo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el campo del filtro va entre comillas porque tiene puntos.

### Tema 3: Reanudar sin perder eventos · Experto · 45 min

#### Explicación

Cada evento trae un `_id` llamado **resume token**: la posición en el flujo.

Si guardas el token después de procesar y reabres con `resumeAfter`, recibes lo ocurrido mientras estabas caído.

Si el programa cae entre procesar y guardar, el evento **se repite**. Tu código debe poder procesarlo dos veces sin daño (**idempotente**).

El oplog tiene tamaño limitado: tras una caída muy larga el token caduca y hay que reconstruir el estado desde la colección.

Usa Change Streams para avisos, cachés o copias a un buscador. Si necesitas repartir trabajo entre muchos consumidores, usa una cola de mensajes.

#### Ejemplos

```animacion
mdb08-token
```

**Ejemplo 1 · Simular una caída**

`m08/reanudar.js`

```js
load("/lab/espera.js");
db.envios.drop();
db.marcas.drop();
db.createCollection("envios");
let flujo = db.envios.watch();
db.envios.insertOne({ guia: "A" });
let e = siguiente(flujo);
console.log("procesado:", e.fullDocument.guia);
db.marcas.updateOne({ _id: "avisos" }, { $set: { token: e._id } }, { upsert: true });
flujo.close();                                  // el proceso «se cae»

db.envios.insertOne({ guia: "B" });             // ocurre sin nadie escuchando
db.envios.insertOne({ guia: "C" });

flujo = db.envios.watch([], { resumeAfter: db.marcas.findOne({ _id: "avisos" }).token });
for (let i = 0; i < 2; i++) console.log("recuperado:", siguiente(flujo).fullDocument.guia);
flujo.close();
```

```bash
bash correr.sh reanudar.js
```

```salida
procesado: A
recuperado: B
recuperado: C
```

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos.
2. **Rompe y comprueba · 2 min:** quita `resumeAfter`. No hay nada que recuperar y el archivo falla al leer un evento vacío.

**Si no ves eso:** el token se guarda en la colección `marcas`, no en una variable.

## Autoevaluación del capítulo

```practica
id: mo8-token
pregunta: ¿Qué guardas para continuar un Change Stream tras reiniciar?
opciones:
- [x] El resume token, que es el _id del evento
- La hora del reloj del cliente
- El número de documentos
solucion: Con resumeAfter se reanuda desde ese punto.
paso: Cada evento trae su posición.
paso: Se pasa de vuelta al abrir el flujo.
```

```practica
id: mo8-repetido
pregunta: Si caes después de procesar pero antes de guardar el token, ¿el evento se repite? Responde sí o no.
texto: sí
paso: El token guardado es el anterior.
paso: Respuesta: sí.
```

## Qué sigue

En el [módulo 9](/curso/mongodb/9) decides quién puede leer y escribir.
