# Módulo 1: Documentos y CRUD

**Objetivo:** crear, leer, actualizar y borrar documentos sabiendo qué respondió la base en cada paso.

**Vienes de:** [Módulo 0: Orientación e instalación](/curso/mongodb/0).

**Sigues con:** [Módulo 2: Modelado](/curso/mongodb/2).

Estas cuatro operaciones se llaman **CRUD** (*create, read, update, delete*). Cada una tiene versión para uno (`One`) o para muchos (`Many`).

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m01 && cd ~/labs/mongodb/aurora/m01
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, que más adelante exigen las transacciones.

`m01/docker-compose.yml`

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

`m01/correr.sh`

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

### Tema 1: Crear y leer · Fundamentos · 35 min

#### Explicación

`insertOne` e `insertMany` guardan documentos. `find` devuelve un **cursor** con todos los que cumplen un **filtro**; `findOne` devuelve el primero.

El filtro es un documento: `{ estado: "PAGADO" }` significa «los que tengan ese valor». Dos campos a la vez significan **y**.

El segundo argumento, la **proyección**, elige qué campos traer.

#### Ejemplos

```animacion
mdb01-leer
```

**Ejemplo 1 · Guardar varios a la vez**

`m01/crear.js`

```js
// drop evita colisiones de _id al reejecutar el laboratorio
db.pedidos.drop();
const r = db.pedidos.insertMany([
  { _id: "P-001", cliente: "Ana",  total: 45000,  estado: "PAGADO" },
  { _id: "P-002", cliente: "Luis", total: 8000,   estado: "CREADO" },
  { _id: "P-003", cliente: "Ana",  total: 120000, estado: "PAGADO" }
]);
// insertedIds es un mapa índice→_id; por eso se cuenta con Object.keys
console.log("guardados:", Object.keys(r.insertedIds).length);
```

```bash
bash correr.sh crear.js
```

```salida
guardados: 3
```

**Ejemplo 2 · Filtrar y elegir campos**

`m01/leer.js`

```js
db.pedidos.find({ estado: "PAGADO" }).forEach(p => console.log(p._id, p.total));
console.log("de Ana y pagados:", db.pedidos.countDocuments({ cliente: "Ana", estado: "PAGADO" }));
// _id se incluye por defecto: hay que excluirlo explícitamente con _id: 0
console.log(JSON.stringify(db.pedidos.findOne({ _id: "P-002" }, { _id: 0, cliente: 1, total: 1 })));
// findOne devuelve null si no hay coincidencia, en lugar de lanzar un error
console.log("no existe:", db.pedidos.findOne({ _id: "P-999" }));
```

```bash
bash correr.sh leer.js
```

```salida
P-001 45000
P-003 120000
de Ana y pagados: 2
{"cliente":"Luis","total":8000}
no existe: null
```

Cuando nada cumple el filtro, `findOne` devuelve `null`. No es un error: tu programa debe comprobarlo.

#### Comprueba que funciona

1. Ejecuta los dos archivos.
2. **Rompe y comprueba · 2 min:** predice qué hace el filtro `{ total: "45000" }`, con comillas. No encuentra nada: el texto y el número no son iguales.

**Si no ves eso:** ejecuta primero `crear.js`.

### Tema 2: Actualizar · Fundamentos · 35 min

#### Explicación

`updateOne` recibe un filtro y **operadores de actualización**. `$set` cambia campos; `$inc` suma; `$push` añade a una lista.

La respuesta trae `matchedCount` (cuántos cumplían) y `modifiedCount` (cuántos cambiaron de verdad). Son distintos si el valor ya era ese.

Con `upsert: true`, si no existe, lo crea.

#### Ejemplos

```animacion
mdb01-actualizar
```

**Ejemplo 1 · $set, $inc, $push y upsert**

`m01/actualizar.js`

```js
// la segunda llamada es idempotente: matchedCount es 1 pero modifiedCount es 0 porque el valor no cambia
const pagar = () => db.pedidos.updateOne({ _id: "P-002" }, { $set: { estado: "PAGADO" } });
for (const vez of ["1ª", "2ª"]) {
  const r = pagar();
  console.log(vez + ": encontrados", r.matchedCount, "modificados", r.modifiedCount);
}
db.pedidos.updateOne({ _id: "P-002" }, { $inc: { total: 500 }, $push: { notas: "envío" } });
console.log(JSON.stringify(db.pedidos.findOne({ _id: "P-002" })));

// $setOnInsert solo aplica al insertar, protegiendo el estado inicial si el documento ya existe
const u = db.pedidos.updateOne({ _id: "P-004" },
  { $set: { cliente: "Eva", total: 3000 }, $setOnInsert: { estado: "CREADO" } },
  { upsert: true });
console.log("creado por upsert:", u.upsertedCount);
```

```bash
bash correr.sh actualizar.js
```

```salida
1ª: encontrados 1 modificados 1
2ª: encontrados 1 modificados 0
{"_id":"P-002","cliente":"Luis","total":8500,"estado":"PAGADO","notas":["envío"]}
creado por upsert: 1
```

`$inc` suma en el servidor: dos programas pueden sumar a la vez sin pisarse. Leer, sumar en tu código y guardar sí perdería cambios.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Ejecútalo otra vez: el total vuelve a subir 500 y `creado por upsert` pasa a `0`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Actualizar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta `crear.js` para volver al punto de partida.

### Tema 3: Borrar con cuidado · Fundamentos · 20 min

#### Explicación

`deleteOne` borra el primero que cumple; `deleteMany`, **todos**. No hay papelera.

Regla: antes de borrar, ejecuta el **mismo filtro** con `countDocuments` y mira el número. Un filtro vacío `{}` borra la colección entera.

#### Ejemplos

```animacion
mdb01-borrar
```

**Ejemplo 1 · Contar y después borrar**

`m01/borrar.js`

```js
// reutilizar el mismo filtro permite auditar el alcance exacto antes de un borrado masivo
const filtro = { estado: "CREADO" };
console.log("van a borrarse:", db.pedidos.countDocuments(filtro));
// deleteMany solo confirma el total en deletedCount; un filtro vacío {} borraría toda la colección
console.log("borrados:", db.pedidos.deleteMany(filtro).deletedCount);
console.log("quedan:", db.pedidos.countDocuments({}));
```

```bash
bash correr.sh borrar.js
```

```salida
van a borrarse: 1
borrados: 1
quedan: 3
```

Muchas aplicaciones no borran: marcan `borrado: true` y filtran. Así se puede deshacer y auditar.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos en orden.
2. Escribe el filtro que borraría solo los pedidos de Ana con total menor que 50000, y cuéntalos antes: `{ cliente: "Ana", total: { $lt: 50000 } }`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Borrar con cuidado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `quedan` es otro número, repite desde `crear.js`.

## Autoevaluación del capítulo

```practica
id: mo1-matched
pregunta: updateOne responde matchedCount 1 y modifiedCount 0. ¿Qué pasó?
opciones:
- [x] El documento ya tenía ese valor
- No existía el documento
- Hubo un error de conexión
solucion: Encontró el documento, pero no había nada que cambiar.
paso: matched cuenta los que cumplen el filtro.
paso: modified cuenta los que cambiaron.
```

```practica
id: mo1-inc
pregunta: ¿Qué operador suma a un número directamente en el servidor?
texto: $inc
texto: inc
paso: No leas y vuelvas a guardar.
paso: El operador se llama $inc.
```

## Qué sigue

En el [módulo 2](/curso/mongodb/2) decides la forma de tus documentos: incrustar o referenciar.
