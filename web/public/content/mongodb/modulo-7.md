# Módulo 7: Validación de esquema

**Objetivo:** que la base **rechace** documentos mal formados, venga de donde venga la escritura.

**Vienes de:** [Módulo 6: Transacciones y consistencia](/curso/mongodb/6).

**Sigues con:** [Módulo 8: Change Streams](/curso/mongodb/8).

## Punto de partida

```bash
mkdir -p ~/labs/mongodb/aurora/m07 && cd ~/labs/mongodb/aurora/m07
```

Solo necesitas Docker. El servidor arranca como **conjunto de réplicas** de un nodo, como requieren las transacciones y los Change Streams.

`m07/docker-compose.yml`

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

`m07/correr.sh`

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

### Tema 1: Un validador con $jsonSchema · Integración · 35 min

#### Explicación

MongoDB acepta cualquier forma de documento. Un **validador** es una regla que la colección comprueba en cada escritura.

`$jsonSchema` describe la forma: `required` (campos obligatorios), `properties` (tipo y límites de cada uno) y `enum` (valores permitidos).

`bsonType` usa los nombres de tipos de MongoDB: `string`, `int`, `long`, `decimal`, `date`, `object`, `array`.

#### Ejemplos

```animacion
mdb07-validador
```

**Ejemplo 1 · Reglas para los pedidos**

`m07/reglas.js`

```js
// el esquema impone las invariantes en el servidor sin depender del cliente que escribe
var reglas = {
  $jsonSchema: {
    bsonType: "object",
    required: ["cliente", "total", "estado"],
    properties: {
      cliente: { bsonType: "string", minLength: 1 },
      total: { bsonType: "int", minimum: 0 },
      estado: { enum: ["nuevo", "pagado", "enviado"] },
    },
  },
};
// capturar la excepción evita que un rechazo corte el resto de la batería de pruebas
function intentar(nombre, doc) {
  try {
    db.pedidos.insertOne(doc);
    console.log(`${nombre}: insertado`);
  } catch (e) {
    console.log(`${nombre}: rechazado ${e.code}`);
  }
}
```

`m07/crear.js`

```js
load("/lab/reglas.js");
db.pedidos.drop();
db.createCollection("pedidos", { validator: reglas });
// Int32 explicita el tipo BSON int requerido por el validador frente a los números JS (double)
intentar("pedido correcto", { cliente: "Ana", total: Int32(90), estado: "nuevo" });
intentar("sin cliente", { total: Int32(90), estado: "nuevo" });
intentar("total negativo", { cliente: "Ana", total: Int32(-1), estado: "nuevo" });
intentar("total como texto", { cliente: "Ana", total: "90", estado: "nuevo" });
intentar("estado inventado", { cliente: "Ana", total: Int32(90), estado: "perdido" });
```

```bash
bash correr.sh crear.js
```

```salida
pedido correcto: insertado
sin cliente: rechazado 121
total negativo: rechazado 121
total como texto: rechazado 121
estado inventado: rechazado 121
```

El código `121` es *Document failed validation*. `load` reutiliza las reglas y la función en los demás archivos.

#### Comprueba que funciona

1. Ejecuta el ejemplo: entra uno y se rechazan cuatro.
2. **Rompe y comprueba · 2 min:** borra `"cliente", ` de `required`. «sin cliente» pasa a insertado.

**Si no ves eso:** el validador se fija al crear la colección; `crear.js` la borra primero.

### Tema 2: Saber por qué se rechazó · Integración · 35 min

#### Explicación

El mensaje «falló la validación» no dice qué campo está mal. El detalle viene en `errInfo`.

Dentro, `schemaRulesNotSatisfied` lista cada regla incumplida: la palabra clave (`required`, `properties`) y el campo.

Las reglas también se aplican al **actualizar**, no solo al insertar. Una actualización que dejaría el documento inválido falla y no cambia nada.

#### Ejemplos

```animacion
mdb07-detalle
```

**Ejemplo 1 · Leer el motivo**

`m07/detalle.js`

```js
// errInfo.details desglosa qué campos y operadores fallaron en el documento rechazado
function motivos(error) {
  for (const regla of error.errInfo.details.schemaRulesNotSatisfied) {
    for (const p of regla.propertiesNotSatisfied ?? []) {
      console.log("falla:", p.propertyName, `(${p.details.map(d => d.operatorName).join(", ")})`);
    }
    if (regla.missingProperties) console.log("faltan:", regla.missingProperties.join(", "));
  }
}
try {
  db.pedidos.insertOne({ total: Int32(-1), estado: "nuevo" });
} catch (e) {
  motivos(e);
}
try {
  // la validación también aplica a actualizaciones y deja intacto el valor anterior si falla
  db.pedidos.updateOne({ cliente: "Ana" }, { $set: { total: Int32(-5) } });
} catch (e) {
  console.log("actualizar: rechazado", e.code, "| total sigue en", db.pedidos.findOne({ cliente: "Ana" }).total);
}
```

```bash
bash correr.sh detalle.js
```

```salida
falla: total (minimum)
faltan: cliente
actualizar: rechazado 121 | total sigue en 90
```

En tu aplicación, traduce ese detalle a un mensaje por campo. No devuelvas el error completo al usuario.

#### Comprueba que funciona

1. Ejecuta el ejemplo después del tema 1.
2. Añade `cliente: ""` al primer documento y mira qué regla aparece.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Saber por qué se rechazó», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no hay salida, la colección no existe con validador; ejecuta `crear.js`.

### Tema 3: Poner reglas sobre datos que ya existen · Experto · 40 min

#### Explicación

`collMod` cambia el validador de una colección viva. **No revisa** los documentos que ya estaban.

`validationLevel: "moderate"` no exige la regla al actualizar documentos que **ya** eran inválidos. Con `strict` (el valor por defecto) sí.

`validationAction: "warn"` deja pasar y solo anota en el registro del servidor. Sirve para medir antes de bloquear.

Para encontrar los antiguos, consulta con `$nor` sobre el mismo esquema.

#### Ejemplos

```animacion
mdb07-migrar
```

**Ejemplo 1 · Exigir correo a clientes antiguos**

`m07/migrar.js`

```js
db.clientes.drop();
db.clientes.insertMany([{ nombre: "Ana", correo: "ana@example.com" }, { nombre: "Luis" }, { nombre: "Eva" }]);
const regla = { $jsonSchema: { required: ["correo"], properties: { correo: { bsonType: "string", pattern: "@" } } } };

// "moderate" solo valida documentos nuevos o ya conformes, permitiendo editar legados durante la migración
db.runCommand({ collMod: "clientes", validator: regla, validationLevel: "moderate" });
console.log("no cumplen:", db.clientes.countDocuments({ $nor: [regla] }));
const r = db.clientes.updateOne({ nombre: "Luis" }, { $set: { ciudad: "Cali" } });
console.log("moderate deja tocar a Luis:", r.modifiedCount === 1);

// $nor reutiliza el mismo esquema para encontrar y sanear incumplimientos antes de pasar a "strict"
db.clientes.find({ $nor: [regla] }).forEach(c =>
  db.clientes.updateOne({ _id: c._id }, { $set: { correo: `${c.nombre.toLowerCase()}@pendiente.example.com` } }));
console.log("no cumplen tras migrar:", db.clientes.countDocuments({ $nor: [regla] }));
db.runCommand({ collMod: "clientes", validationLevel: "strict" });
try {
  db.clientes.insertOne({ nombre: "Sin" });
} catch (e) {
  console.log("nuevo sin correo: rechazado", e.code);
}
```

```bash
bash correr.sh migrar.js
```

```salida
no cumplen: 2
moderate deja tocar a Luis: true
no cumplen tras migrar: 0
nuevo sin correo: rechazado 121
```

Orden seguro: añadir la regla en modo suave, contar, corregir y recién entonces exigirla. Validar en la aplicación sigue siendo necesario para dar mensajes amables.

**Ejemplo 2 · Apagar**

```bash
docker compose down > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** cambia `moderate` por `strict`. La actualización de Luis lanza el error `121`.

**Si no ves eso:** el archivo borra la colección al empezar, así que puedes repetirlo.

## Autoevaluación del capítulo

```practica
id: mo7-antiguos
pregunta: ¿collMod revisa los documentos que ya existían? Responde sí o no.
texto: no
paso: La regla se comprueba al escribir.
paso: Respuesta: no.
```

```practica
id: mo7-codigo
pregunta: ¿Qué número de error devuelve un documento que no pasa la validación?
texto: 121
paso: Es el código de Document failed validation.
paso: Respuesta: 121.
```

## Qué sigue

En el [módulo 8](/curso/mongodb/8) la base te avisa de cada cambio.
