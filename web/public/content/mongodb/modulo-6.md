# Módulo 6: Transacciones y consistencia

**Objetivo:** lograr que varios cambios ocurran **todos o ninguno**, y saber cuándo no hace falta.

**Vienes de:** [Módulo 5: Índices y rendimiento](/curso/mongodb/5).

**Sigues con:** [Módulo 7: Validación de esquema](/curso/mongodb/7).

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m06 && cd ~/labs/mongodb/aurora/m06
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, que exigen las transacciones de este capítulo.

`m06/docker-compose.yml`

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

`m06/correr.sh`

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

### Tema 1: Un documento ya es atómico · Integración · 35 min

#### Explicación

**Atómico** significa que no se ve a medias. Toda escritura sobre **un** documento lo es, aunque cambie varios campos.

Poniendo la condición **en el filtro**, comprobar y cambiar son un solo paso. Así nunca se vende la última unidad dos veces.

#### Ejemplos

```animacion
mdb06-atomico
```

**Ejemplo 1 · No vender lo que no hay**

`m06/atomico.js`

```js
db.inventario.drop();
db.inventario.insertOne({ _id: "A1", stock: 3 });
let vendidas = 0;
for (let comprador = 1; comprador <= 10; comprador++) {
  // incluir stock > 0 en el filtro vuelve atómica la verificación y el descuento en un solo paso
  // bajo concurrencia real evita sobreventa sin bloqueos; modifiedCount indica si la venta procedió
  const r = db.inventario.updateOne({ _id: "A1", stock: { $gt: 0 } }, { $inc: { stock: -1 } });
  vendidas += r.modifiedCount;
}
console.log("ventas logradas:", vendidas, "| stock final:", db.inventario.findOne().stock);
```

```bash
bash correr.sh atomico.js
```

```salida
ventas logradas: 3 | stock final: 0
```

Los compradores van uno tras otro en este ejemplo. La garantía vale igual si llegan a la vez, porque el servidor aplica cada escritura completa sobre el documento.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** quita `stock: { $gt: 0 }`. Se «venden» 10 y el stock queda en `-7`.

**Si no ves eso:** el archivo reinicia el inventario en cada ejecución.

### Tema 2: Transacciones entre documentos · Integración · 45 min

#### Explicación

Una transferencia toca **dos** cuentas. Si el programa se cae entre ambas escrituras, el dinero desaparece.

Una **transacción** las une: se confirman juntas (*commit*) o se deshacen (*abort*).

`withTransaction` abre, confirma y **reintenta** si hay un conflicto temporal. Por eso la función no debe hacer cosas irrepetibles, como enviar un correo.

#### Ejemplos

```animacion
mdb06-transaccion
```

**Ejemplo 1 · Transferir dinero**

`m06/transferir.js`

```js
db.cuentas.drop();
db.cuentas.insertMany([{ _id: "ana", saldo: 100 }, { _id: "luis", saldo: 0 }]);
const saldos = () => db.cuentas.find().sort({ _id: 1 }).toArray().map(c => `${c._id} ${c.saldo}`).join(" | ");

function transferir(monto) {
  const sesion = db.getMongo().startSession();
  const cuentas = sesion.getDatabase("tienda").cuentas;
  try {
    sesion.withTransaction(() => {
      cuentas.updateOne({ _id: "luis" }, { $inc: { saldo: monto } });          // abono primero
      const r = cuentas.updateOne({ _id: "ana", saldo: { $gte: monto } }, { $inc: { saldo: -monto } });
      if (r.modifiedCount === 0) throw new Error("saldo insuficiente");
    });
    console.log(`transferir ${monto}:`, saldos());
  } catch (e) {
    console.log(`transferir ${monto}:`, e.message);
  } finally {
    sesion.endSession();
  }
}
transferir(30);
transferir(500);
console.log("quedan:", saldos());
```

```bash
bash correr.sh transferir.js
```

```salida
transferir 30: ana 70 | luis 30
transferir 500: saldo insuficiente
quedan: ana 70 | luis 30
```

En la segunda, `luis` ya había recibido el abono dentro de la transacción. Al abortar, ese abono **desapareció**.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Explica qué habría pasado sin transacción: `luis` se quedaría con 500 que nadie pagó.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Transacciones entre documentos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice que las transacciones exigen un conjunto de réplicas, usa el Compose de este capítulo.

### Tema 3: Aislamiento y conflictos · Experto · 40 min

#### Explicación

Dentro de una transacción ves tus cambios; **fuera nadie los ve** hasta el *commit*.

Si dos transacciones escriben el mismo documento, la segunda recibe un **WriteConflict** y debe reintentarse.

`writeConcern: "majority"` espera a que la mayoría de copias guarde el cambio. Las transacciones duran poco: por defecto se cortan a los 60 segundos.

#### Ejemplos

```animacion
mdb06-conflicto
```

**Ejemplo 1 · Dos sesiones sobre la misma cuenta**

`m06/aislamiento.js`

```js
db.cuentas.drop();
db.cuentas.insertOne({ _id: "ana", saldo: 100 });
const abrir = () => { const s = db.getMongo().startSession(); s.startTransaction({ writeConcern: { w: "majority" } });
                      return [s, s.getDatabase("tienda").cuentas]; };
const [uno, c1] = abrir();
const [dos, c2] = abrir();

// aislamiento de instantánea: el cambio no es visible fuera de uno hasta commitTransaction
c1.updateOne({ _id: "ana" }, { $set: { saldo: 50 } });
console.log("dentro:", c1.findOne().saldo, "| fuera:", db.cuentas.findOne().saldo);
try {
  // dos toca el mismo documento ya bloqueado por uno y falla con WriteConflict
  c2.updateOne({ _id: "ana" }, { $set: { saldo: 80 } });
} catch (e) {
  console.log("conflicto:", e.codeName);
  dos.abortTransaction();
}
uno.commitTransaction();
console.log("después del commit, fuera:", db.cuentas.findOne().saldo);
```

```bash
bash correr.sh aislamiento.js
```

```salida
dentro: 50 | fuera: 100
conflicto: WriteConflict
después del commit, fuera: 50
```

Si necesitas transacciones en casi cada operación, revisa el modelo: quizá esos datos deberían vivir en el mismo documento.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los ejemplos.
2. Di quién debe reintentar tras el conflicto: la segunda transacción, desde el principio y leyendo de nuevo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Aislamiento y conflictos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `withTransaction` reintenta solo; aquí se abre a mano para ver el error.

## Autoevaluación del capítulo

```practica
id: mo6-atomico
pregunta: ¿Necesitas una transacción para cambiar dos campos del mismo documento? Responde sí o no.
texto: no
paso: La escritura sobre un documento es atómica.
paso: Respuesta: no.
```

```practica
id: mo6-abort
pregunta: La segunda escritura de una transacción falla y se aborta. ¿Qué pasa con la primera?
opciones:
- [x] Se deshace también
- Queda guardada
- Se guarda a medias
solucion: Todo o nada.
paso: Ambas pertenecen a la misma transacción.
paso: Abortar descarta las dos.
```

## Qué sigue

En el [módulo 7](/curso/mongodb/7) la base rechaza documentos mal formados.
