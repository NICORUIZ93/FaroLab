# Módulo 2: Modelado: embebido vs referencias

**Objetivo:** decidir qué va dentro de un documento y qué va en otra colección, y comprobar las consecuencias.

**Vienes de:** [Módulo 1: Documentos y CRUD](/curso/mongodb/1).

**Sigues con:** [Módulo 3: Consultas y operadores](/curso/mongodb/3).

Hay una regla que guía todo: **lo que se lee junto, se guarda junto**. Modela pensando en las consultas de tu aplicación, no solo en los datos.

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m02 && cd ~/labs/mongodb/aurora/m02
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, que más adelante exigen las transacciones.

`m02/docker-compose.yml`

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

`m02/correr.sh`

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

### Tema 1: Incrustar · Aplicación · 30 min

#### Explicación

**Incrustar** es guardar datos relacionados **dentro** del documento: las líneas dentro del pedido.

Ventajas: una sola lectura y una sola escritura **atómica** (o cambia todo el documento o nada).

Es una **copia del momento**. El precio de una línea vendida no debe cambiar cuando cambie el catálogo: ahí copiar es lo correcto.

#### Ejemplos

```animacion
mdb02-incrustar
```

**Ejemplo 1 · El pedido guarda lo que se vendió**

`m02/incrustar.js`

```js
db.dropDatabase();
db.productos.insertOne({ _id: "A1", nombre: "Café", precio: 2000 });
const prod = db.productos.findOne({ _id: "A1" });
db.pedidos.insertOne({ _id: "P-001",
  lineas: [{ sku: prod._id, nombre: prod.nombre, precio: prod.precio, cant: 2 }] });

db.productos.updateOne({ _id: "A1" }, { $set: { precio: 2500 } });   // sube el café
console.log("precio en catálogo:", db.productos.findOne().precio);
console.log("precio en el pedido:", db.pedidos.findOne().lineas[0].precio);
```

```bash
bash correr.sh incrustar.js
```

```salida
precio en catálogo: 2500
precio en el pedido: 2000
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Explica qué factura saldría mal si el pedido guardara solo el `sku`: mostraría 2500 por una venta hecha a 2000.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Incrustar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el archivo empieza borrando la base; ejecútalo completo.

### Tema 2: Referenciar · Aplicación · 35 min

#### Explicación

**Referenciar** es guardar solo el `_id` de otro documento, como una clave foránea.

Úsalo cuando el dato **cambia** y debe verse actualizado, cuando lo comparten muchos documentos o cuando es grande y casi no se lee.

Para juntarlos haces una segunda consulta o `$lookup`. MongoDB **no impide** que la referencia quede apuntando a nada.

#### Ejemplos

```animacion
mdb02-referencia
```

**Ejemplo 1 · Un dato que cambia en un solo sitio**

`m02/referencia.js`

```js
// al referenciar por clienteId, el cambio de nombre se refleja al instante sin reescribir pedidos
db.clientes.insertOne({ _id: "C1", nombre: "Ana" });
db.pedidos.updateOne({ _id: "P-001" }, { $set: { clienteId: "C1" } });
db.clientes.updateOne({ _id: "C1" }, { $set: { nombre: "Ana María" } });

const unir = () => db.pedidos.aggregate([
  { $lookup: { from: "clientes", localField: "clienteId", foreignField: "_id", as: "cliente" } }
]).next();
console.log("P-001 lo pidió", unir().cliente[0].nombre);

// MongoDB no impone integridad referencial: al borrar C1, $lookup devuelve un arreglo vacío
db.clientes.deleteOne({ _id: "C1" });
console.log("tras borrar el cliente:", unir().cliente.length);
```

```bash
bash correr.sh referencia.js
```

```salida
P-001 lo pidió Ana María
tras borrar el cliente: 0
```

El pedido sigue apuntando a `C1`, que ya no existe. Cuidar las referencias es responsabilidad de tu aplicación.

#### Comprueba que funciona

1. Ejecuta `incrustar.js` y luego `referencia.js`.
2. Señala qué habrías copiado en el pedido para conservar a quién se facturó: el nombre del cliente en ese momento, además del `clienteId`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Referenciar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `insertOne` falla por `_id` repetido, empieza de nuevo con `incrustar.js`.

### Tema 3: Listas que crecen sin límite · Integración · 30 min

#### Explicación

Un documento no puede pasar de **16 MB**. Una lista que crece siempre (eventos de un sensor, comentarios de una publicación) acaba chocando con ese límite, y antes ya vuelve lentas las lecturas.

Solución: una colección aparte donde cada elemento apunta al padre. Otra: guardar incrustados solo los **últimos** con `$slice`.

#### Ejemplos

```animacion
mdb02-limite
```

**Ejemplo 1 · Chocar con el límite y evitarlo**

`m02/limite.js`

```js
// ningún documento BSON puede superar 16 MB; el servidor rechaza la escritura completa
try {
  db.log.insertOne({ datos: "x".repeat(17 * 1024 * 1024) });
} catch (e) {
  console.log("rechazado: más de 16 MB");
}
db.sensores.drop();
for (let i = 1; i <= 5; i++) {
  // $slice: -3 acota el arreglo a los últimos 3 valores y evita crecimiento ilimitado
  db.sensores.updateOne({ _id: "s1" },
    { $push: { ultimos: { $each: [i], $slice: -3 } }, $inc: { total: 1 } },
    { upsert: true });
}
const s = db.sensores.findOne();
console.log("últimos:", JSON.stringify(s.ultimos), "| lecturas:", s.total);
```

```bash
bash correr.sh limite.js
```

```salida
rechazado: más de 16 MB
últimos: [3,4,5] | lecturas: 5
```

El documento se mantiene pequeño y sabe cuántas lecturas hubo. El historial completo iría en su propia colección.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos.
2. Decide para los comentarios de un producto muy popular: colección `comentarios` con `productoId`, y si acaso los tres últimos incrustados.
3. **Rompe y comprueba · 2 min:** quita el signo menos en `m02/limite.js` dejando `$slice: 3` y ejecuta `bash correr.sh limite.js`: `ultimos` quedará estancado en `[1,2,3]` aunque `total` suba a `5`, ya que conserva las tres primeras lecturas y descarta las recientes; restaura `$slice: -3` y verifica `[3,4,5]`.

**Si no ves eso:** comprueba que copiaste `$slice: -3` con el signo menos.

### Tema 4: Series de tiempo · Experto · 35 min

#### Explicación

Lecturas de sensores, precios o métricas llegan sin parar y casi nunca se modifican. Una colección **time series** las agrupa por dentro por fuente (`metaField`) y tiempo (`timeField`): ocupa menos y consulta más rápido.

`expireAfterSeconds` borra lo viejo solo, y `$dateTrunc` agrupa por hora o por día.

#### Ejemplos

```animacion
mgx-series
```

**Preparación**

```bash
mkdir -p ~/labs/mongodb/extra/series && cd ~/labs/mongodb/extra/series
docker run -d --rm --name ex-mg mongo:8
sleep 6
```

`series.js`

```js
db.createCollection('lecturas', {
  timeseries: { timeField: 'momento', metaField: 'sensor', granularity: 'minutes' },
  expireAfterSeconds: 60 * 60 * 24 * 365,     // borra solo lo de más de un año
});
const base = new Date('2026-12-01T10:00:00Z');
db.lecturas.insertMany([0, 10, 20, 70, 80].map((m, i) =>
  ({ momento: new Date(base.getTime() + m * 60000), sensor: 'bodega', grados: 18 + i })));
db.lecturas.aggregate([
  { $group: { _id: { $dateTrunc: { date: '$momento', unit: 'hour' } }, media: { $avg: '$grados' } } },
  { $sort: { _id: 1 } },
]).forEach(r => print(r._id.toISOString().slice(11, 16), r.media));
```

```bash
docker cp series.js ex-mg:/tmp/
docker exec ex-mg mongosh --quiet "mongodb://localhost/series?directConnection=true" --file /tmp/series.js
```

```salida
10:00 19
11:00 21.5
```

```bash
docker stop ex-mg
```

#### Comprueba que funciona

1. Cinco lecturas resumidas en dos horas.
2. **Rompe y comprueba · 3 min:** cambia `unit: 'hour'` por `'day'` y `slice(11, 16)` por `slice(0, 10)`: queda una sola línea con la media del día, `2026-12-01 20`.

**Si no ves eso:** una colección normal no se puede convertir: hay que crearla como serie de tiempo.

### Tema 5: GridFS: archivos grandes · Experto · 35 min

#### Explicación

Un documento de MongoDB no puede pasar de **16 MB**. **GridFS** parte un archivo en **trozos** de 255 KB (colección `fs.chunks`) y guarda sus datos en `fs.files`; al pedirlo lo vuelve a unir.

Úsalo si quieres archivos grandes replicados y respaldados junto a los datos. Para muchas imágenes o videos públicos suele convenir un almacén de objetos (como S3) y guardar en MongoDB solo la dirección.

#### Ejemplos

```animacion
mgx-gridfs
```

**Preparación**

```bash
mkdir -p ~/labs/mongodb/extra/gridfs && cd ~/labs/mongodb/extra/gridfs
docker run -d --rm --name ex-mg mongo:8
sleep 6
```

`grid.sh`

```bash
cd /tmp
head -c 30000000 /dev/urandom > video.bin
mongofiles --quiet -d archivos put video.bin
mongofiles --quiet -d archivos list
mongosh --quiet archivos --eval 'print("trozos", db.fs.chunks.countDocuments())'
mkdir -p copia && cd copia
mongofiles --quiet -d archivos get video.bin && cmp video.bin ../video.bin && echo IDENTICO
```

```bash
docker cp grid.sh ex-mg:/tmp/
docker exec ex-mg sh /tmp/grid.sh
```

```salida
video.bin	30000000
trozos 115
IDENTICO
```

#### Comprueba que funciona

1. 30 MB quedan en 115 trozos y el archivo recuperado es idéntico byte a byte.
2. **Rompe y comprueba · 3 min:** intenta guardar 17 MB en un documento normal: `docker exec ex-mg mongosh --quiet x --eval 'db.c.insertOne({ d: "x".repeat(17*1024*1024) })'` falla porque se pasa del límite.

**Si no ves eso:** `mongofiles` viene dentro de la imagen; ejecútalo con `docker exec`. Al terminar: `docker stop ex-mg`.

## Autoevaluación del capítulo

```practica
id: mo2-precio
pregunta: ¿Por qué se copia el precio dentro de la línea del pedido?
opciones:
- [x] Porque debe conservar el precio del momento de la venta
- Porque MongoDB no permite referencias
- Para ahorrar espacio
solucion: Es un dato histórico; no debe seguir al catálogo.
paso: El catálogo cambia.
paso: Lo vendido no.
```

```practica
id: mo2-limite
pregunta: ¿Cuál es el tamaño máximo de un documento en MongoDB, en MB?
texto: 16
texto: 16 MB
paso: Es un límite fijo del servidor.
paso: Son 16 MB.
```

## Qué sigue

En el [módulo 3](/curso/mongodb/3) consultas con comparaciones, listas, orden y paginación.
