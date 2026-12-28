# Módulo 4: Agregaciones

**Objetivo:** responder preguntas de negocio (cuánto, quién, cuándo) calculando dentro de la base.

**Vienes de:** [Módulo 3: Consultas y operadores](/curso/mongodb/3).

**Sigues con:** [Módulo 5: Índices y rendimiento](/curso/mongodb/5).

Un **pipeline de agregación** es una fila de **etapas**. Cada una recibe documentos, los transforma y los pasa a la siguiente.

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m04 && cd ~/labs/mongodb/aurora/m04
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, que más adelante exigen las transacciones.

`m04/docker-compose.yml`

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

`m04/correr.sh`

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

`m04/semilla.js`

```js
db.pedidos.drop(); db.clientes.drop();
db.clientes.insertMany([{ _id: "ana", ciudad: "Bogotá" }, { _id: "luis", ciudad: "Cali" }, { _id: "eva", ciudad: "Bogotá" }]);
// ISODate guarda fechas BSON reales (necesarias para $dateTrunc) y el pedido 4 cubre multilínea
db.pedidos.insertMany([
  { _id: 1, cliente: "ana",  estado: "PAGADO", fecha: ISODate("2026-01-10"), lineas: [{ sku: "cafe", precio: 2000, cant: 3 }] },
  { _id: 2, cliente: "luis", estado: "PAGADO", fecha: ISODate("2026-01-22"), lineas: [{ sku: "pan",  precio: 500,  cant: 4 }] },
  { _id: 3, cliente: "ana",  estado: "CREADO", fecha: ISODate("2026-02-03"), lineas: [{ sku: "cafe", precio: 2000, cant: 9 }] },
  { _id: 4, cliente: "eva",  estado: "PAGADO", fecha: ISODate("2026-02-15"), lineas: [{ sku: "cafe", precio: 2500, cant: 1 }, { sku: "pan", precio: 500, cant: 2 }] },
  { _id: 5, cliente: "ana",  estado: "PAGADO", fecha: ISODate("2026-02-20"), lineas: [{ sku: "pan",  precio: 500,  cant: 10 }] }
]);
console.log("pedidos:", db.pedidos.countDocuments());
```

```bash
bash correr.sh semilla.js
```

```salida
pedidos: 5
```

## Aprende construyendo

### Tema 1: Filtrar, calcular y agrupar · Integración · 45 min

#### Explicación

`$match` filtra. `$set` añade campos calculados. `$group` junta por una clave (`_id`) y aplica **acumuladores**: `$sum`, `$avg`, `$max`.

`$sort` ordena el resultado.

Pon `$match` **al principio**: las etapas siguientes trabajan menos y puede usar índices.

#### Ejemplos

```animacion
mdb04-grupo
```

**Ejemplo 1 · Cuánto ha gastado cada cliente**

`m04/gasto.js`

```js
db.pedidos.aggregate([
  // $match al inicio filtra antes de calcular totales y agrupar
  { $match: { estado: "PAGADO" } },
  // $map + $sum evitan expandir el arreglo con $unwind para obtener el total por pedido
  { $set: { total: { $sum: { $map: { input: "$lineas", as: "l",
                     in: { $multiply: ["$$l.precio", "$$l.cant"] } } } } } },
  { $group: { _id: "$cliente", gasto: { $sum: "$total" }, pedidos: { $sum: 1 } } },
  { $sort: { gasto: -1 } }
]).forEach(r => console.log(r._id, r.gasto, "en", r.pedidos));
```

```bash
bash correr.sh gasto.js
```

```salida
ana 11000 en 2
eva 3500 en 1
luis 2000 en 1
```

`$map` recorre las líneas y calcula cada subtotal. `"$campo"` lee un campo y `"$$l"` es la variable del recorrido.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** quita `$match`. El pedido sin pagar entra y `ana` pasa a 29000.

**Si no ves eso:** ejecuta antes `semilla.js`.

### Tema 2: Abrir listas y unir colecciones · Integración · 40 min

#### Explicación

`$unwind` convierte un documento con una lista en **un documento por elemento**. Así puedes agrupar por producto.

`$lookup` trae documentos de otra colección, como un `LEFT JOIN`. Devuelve siempre una **lista**.

#### Ejemplos

```animacion
mdb04-unwind
```

**Ejemplo 1 · Unidades por producto y pedidos por ciudad**

`m04/productos.js`

```js
db.pedidos.aggregate([
  { $match: { estado: "PAGADO" } },
  // $unwind desanida lineas para poder sumar unidades por cada sku
  { $unwind: "$lineas" },
  { $group: { _id: "$lineas.sku", unidades: { $sum: "$lineas.cant" } } },
  { $sort: { unidades: -1 } }
]).forEach(r => console.log(r._id, r.unidades));

db.pedidos.aggregate([
  { $match: { estado: "PAGADO" } },
  { $lookup: { from: "clientes", localField: "cliente", foreignField: "_id", as: "c" } },
  // $lookup devuelve un arreglo; $unwind lo aplana y descarta pedidos sin cliente coincidente
  { $unwind: "$c" },
  { $group: { _id: "$c.ciudad", pedidos: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).forEach(r => console.log(r._id, r.pedidos));
```

```bash
bash correr.sh productos.js
```

```salida
pan 16
cafe 4
Bogotá 3
Cali 1
```

Ojo: `$unwind` **elimina** los documentos con la lista vacía. Si debes conservarlos, usa `preserveNullAndEmptyArrays: true`.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Borra al cliente `eva` y repite: Bogotá baja a 2, porque su `$lookup` queda vacío y `$unwind` lo descarta.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Abrir listas y unir colecciones», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** comprueba que `localField` es `cliente`.

### Tema 3: Informes: por mes y varios a la vez · Experto · 40 min

#### Explicación

`$dateTrunc` redondea una fecha a mes, semana o día, para agrupar por periodo.

`$facet` ejecuta **varios pipelines** sobre los mismos documentos y devuelve un solo resultado: ideal para un tablero.

`$merge` guarda el resultado en otra colección, como un resumen precalculado.

#### Ejemplos

```animacion
mdb04-informe
```

**Ejemplo 1 · $facet y $merge**

`m04/informe.js`

```js
const total = { $sum: { $map: { input: "$lineas", as: "l", in: { $multiply: ["$$l.precio", "$$l.cant"] } } } };
const r = db.pedidos.aggregate([
  { $match: { estado: "PAGADO" } },
  { $set: { total } },
  // $facet ejecuta ambas sub-tuberías en un solo recorrido sobre los documentos filtrados
  { $facet: {
      porMes: [{ $group: { _id: { $dateTrunc: { date: "$fecha", unit: "month" } }, pedidos: { $sum: 1 } } },
               { $sort: { _id: 1 } }],
      mayor:  [{ $sort: { total: -1 } }, { $limit: 1 }]
  } }
]).next();
r.porMes.forEach(m => console.log(m._id.toISOString().slice(0, 7), m.pedidos));
console.log("mayor pedido:", r.mayor[0]._id, r.mayor[0].total);

// $merge actualiza resumen de forma incremental sin reemplazar documentos no presentes en el lote
db.pedidos.aggregate([
  { $group: { _id: "$cliente", pedidos: { $sum: 1 } } },
  { $merge: { into: "resumen", whenMatched: "replace" } }
]);
console.log("resumen de ana:", db.resumen.findOne({ _id: "ana" }).pedidos);
```

```bash
bash correr.sh informe.js
```

```salida
2026-01 2
2026-02 2
mayor pedido: 1 6000
resumen de ana: 3
```

Las fechas se guardan en UTC. Para agrupar por el día de Colombia, añade `timezone: "America/Bogota"` en `$dateTrunc`.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos.
2. Explica cuándo te serviría `$merge`: para un informe caro que se consulta muchas veces y puede tener unos minutos de retraso.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Informes: por mes y varios a la vez», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `$merge` debe ser la última etapa.

## Autoevaluación del capítulo

```practica
id: mo4-match
pregunta: ¿Por qué conviene poner $match al inicio del pipeline?
opciones:
- [x] Reduce los documentos y puede usar índices
- Es obligatorio por sintaxis
- Ordena el resultado
solucion: Menos documentos que procesar en las etapas siguientes.
paso: Filtrar primero ahorra trabajo.
paso: Además permite usar índices.
```

```practica
id: mo4-unwind
pregunta: ¿Qué etapa convierte cada elemento de una lista en un documento?
texto: $unwind
texto: unwind
paso: Quieres agrupar por elemento.
paso: La etapa es $unwind.
```

## Qué sigue

En el [módulo 5](/curso/mongodb/5) haces que estas consultas sean rápidas con índices.
