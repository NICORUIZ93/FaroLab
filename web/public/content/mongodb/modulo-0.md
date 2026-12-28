# Módulo 0: Orientación e instalación

**Objetivo:** entender qué es una base de datos documental, levantar MongoDB y guardar tus primeros datos.

**Sigues con:** [Módulo 1: Documentos y CRUD](/curso/mongodb/1).

MongoDB es una base de datos **documental**: en lugar de filas repartidas en tablas, guarda **documentos**, objetos parecidos a JSON.

![El mismo pedido en los dos modelos: en SQL va repartido en dos tablas unidas; en MongoDB va entero en un solo documento](./figures/documento-vs-relacional.svg)

| En SQL | En MongoDB |
| --- | --- |
| Base de datos | Base de datos |
| Tabla | Colección |
| Fila | Documento |
| Columna | Campo |
| `JOIN` | Datos incrustados o `$lookup` |

No es «mejor» que SQL. Conviene cuando lees y escribes objetos completos y su forma cambia; SQL conviene cuando hay muchas relaciones estrictas.

## Punto de partida

**Instala Docker desde cero**

- **Windows:** instala Docker Desktop (desde la web de Docker), activa WSL 2 y usa la terminal de Ubuntu.
- **macOS:** instala Docker Desktop (desde la web de Docker) y ábrelo.
- **Linux (Ubuntu/Debian):** instala Docker Engine con el complemento Compose.

Comprueba con `docker compose version`. Si prefieres instalar MongoDB sin Docker, sigue la guía oficial (enlace al final); necesitarás arrancarlo como conjunto de réplicas.

```bash
mkdir -p ~/labs/mongodb/aurora/m00 && cd ~/labs/mongodb/aurora/m00
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, que más adelante exigen las transacciones.

`m00/docker-compose.yml`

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

`m00/correr.sh`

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

### Tema 1: Tu primer documento · Fundamentos · 30 min

#### Explicación

Un **documento** tiene **campos** con valor: texto, número, fecha, lista u otro documento dentro. Una **colección** agrupa documentos.

No creas la base ni la colección antes: **aparecen al guardar** el primer documento.

El campo `_id` identifica a cada documento. Si no lo pones, MongoDB lo genera.

#### Ejemplos

```animacion
mdb00-documento
```

**Ejemplo 1 · Guardar un pedido entero y leerlo**

`m00/primero.js`

```js
db.dropDatabase();                      // empezar de cero en cada prueba
db.pedidos.insertOne({
  _id: "P-001",
  cliente: "Ana",
  total: 45000,
  lineas: [{ sku: "A1", cant: 2 }]      // lista de documentos, dentro del pedido
});
const p = db.pedidos.findOne({ _id: "P-001" });
console.log(p._id, p.cliente, "| líneas:", p.lineas.length);
console.log("colecciones:", db.getCollectionNames().join(", "));
```

```bash
bash correr.sh primero.js
```

```salida
P-001 Ana | líneas: 1
colecciones: pedidos
```

El pedido se leyó de una vez, con sus líneas. En SQL habrían sido dos tablas y un `JOIN`.

**Ejemplo 2 · Dos documentos con forma distinta**

`m00/flexible.js`

```js
db.pedidos.insertOne({ _id: "P-002", cliente: "Luis", total: 8000, cupon: "HOLA10" });
db.pedidos.insertOne({ _id: "P-003", cliente: "Eva", total: "gratis" });   // ¡error humano!
db.pedidos.find().forEach(p => console.log(p._id, typeof p.total, p.cupon ?? "sin cupón"));
```

```bash
bash correr.sh flexible.js
```

```salida
P-001 number sin cupón
P-002 number HOLA10
P-003 string sin cupón
```

Los tres se guardaron, aunque `P-003` tiene un total que es texto. La flexibilidad es útil y peligrosa: en el [módulo 7](/curso/mongodb/7) pondrás reglas para rechazarlo.

#### Comprueba que funciona

1. Ejecuta los dos archivos en orden.
2. Ejecuta otra vez `flexible.js`: falla con `E11000 duplicate key`, porque `_id` no se puede repetir.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Tu primer documento», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice `No such container`, ejecuta `docker compose up -d --wait`.

### Tema 2: Moverte por mongosh · Fundamentos · 30 min

#### Explicación

**mongosh** es el shell de MongoDB. Entiende **JavaScript**: puedes usar variables, funciones y bucles.

En este curso guardas los comandos en archivos para repetirlos. Para explorar a mano, abre el modo interactivo con `docker compose exec mongo mongosh tienda` y sal con `exit`.

Los documentos usan **BSON**, un JSON con más tipos: fechas, enteros largos, decimales exactos y `ObjectId`.

#### Ejemplos

```animacion
mdb00-tipos
```

**Ejemplo 1 · Qué generó MongoDB**

`m00/tipos.js`

```js
db.clientes.drop();
db.clientes.insertOne({
  nombre: "Ana",
  alta: new Date(),
  saldo: Decimal128("0.10")          // dinero: decimal exacto, no número flotante
});
const c = db.clientes.findOne();
console.log("_id:", c._id.constructor.name);
console.log("alta es fecha:", c.alta instanceof Date);
console.log("creado hace menos de 1 min:", Date.now() - c._id.getTimestamp() < 60000);
console.log("0.1 + 0.2 =", 0.1 + 0.2);
const suma = db.clientes.aggregate([{ $project: { v: { $add: ["$saldo", Decimal128("0.20")] } } }]).next();
console.log("decimal: 0.10 + 0.20 =", suma.v.toString());
```

```bash
bash correr.sh tipos.js
```

```salida
_id: ObjectId
alta es fecha: true
creado hace menos de 1 min: true
0.1 + 0.2 = 0.30000000000000004
decimal: 0.10 + 0.20 = 0.30
```

Los números con coma de JavaScript no son exactos. Para dinero usa **Decimal128** o enteros en la unidad mínima, como centavos.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Abre el shell interactivo y escribe `show collections`. Verás `clientes` y `pedidos`.
3. **Rompe y comprueba · 2 min:** en `m00/tipos.js`, cambia `Decimal128("0.20")` por el texto `"0.20"` en el `$add` y ejecuta `bash correr.sh tipos.js`: MongoDB aborta con `$add only supports numeric or date types, not string` porque no suma cadenas; restaura `Decimal128("0.20")` y confirma la salida `0.30`.

**Si no ves eso:** comprueba que entraste a la base `tienda`: el aviso del shell muestra su nombre.

## Autoevaluación del capítulo

```practica
id: mo0-doc
pregunta: En MongoDB, el equivalente a una fila de SQL es un...
texto: documento
texto: document
paso: SQL guarda filas en tablas.
paso: MongoDB guarda documentos en colecciones.
```

```practica
id: mo0-dinero
pregunta: ¿Qué tipo usarías para guardar un precio con centavos?
opciones:
- [x] Decimal128
- Un número con coma de JavaScript
- Un texto
solucion: Decimal128 es exacto y se puede sumar y comparar en la base.
paso: Los flotantes redondean.
paso: El texto no se puede sumar.
```

## Qué sigue

En el [módulo 1](/curso/mongodb/1) harás las cuatro operaciones básicas: crear, leer, actualizar y borrar.

**Para ir más allá:** [Instalar Docker](https://docs.docker.com/engine/install/) · [Instalar MongoDB](https://www.mongodb.com/docs/manual/installation/)
