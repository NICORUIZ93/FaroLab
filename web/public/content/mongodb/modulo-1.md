# Módulo 1: Documentos y CRUD

**Vienes de:** [Módulo 0: Orientación e instalación](/curso/mongodb/0).

**Sigues con:** [Módulo 2: Modelado: embebido vs referencias](/curso/mongodb/2).

CRUD son las cuatro operaciones que harás el 90% del tiempo: **C**rear, **L**eer (Read), **A**ctualizar (Update) y **B**orrar (Delete) documentos. Aquí las haces todas sobre una colección de pedidos, con datos reales.

**Necesitas:** MongoDB corriendo del [Módulo 0](/curso/mongodb/0).

**Al terminar podrás:**
- Insertar y leer documentos en una colección.
- Actualizar y borrar documentos por filtro.
- Entender el `_id` y los tipos de datos.

## Aprende construyendo

### Tema 1: Insertar y leer documentos · Fundamentos · 30 min

#### Explicación

Insertas con `insertOne` (un documento) o `insertMany` (varios), y lees con `find` (varios, con filtro) o `findOne` (el primero que coincida). Un filtro es un documento que describe lo que buscas: `{ estado: "PAGADO" }` trae los que tengan ese campo con ese valor. Sin filtro, `find({})` trae todo.

#### Ejemplos

```mermaid
flowchart LR
  I["insertMany([3 pedidos])"] --> C["colección pedidos"]
  C --> F["countDocuments()"]
```

```js
db.pedidos.insertMany([
  { _id: 'P-001', cliente: 'Ana',  total: 45000, estado: 'PAGADO' },
  { _id: 'P-002', cliente: 'Luis', total: 30000, estado: 'PENDIENTE' },
  { _id: 'P-003', cliente: 'Ana',  total: 12000, estado: 'PAGADO' },
]);
db.pedidos.countDocuments();
```

```salida
insertados: 3
```

#### Comprueba que funciona

`countDocuments()` devolvió `3`: los tres pedidos quedaron guardados. Cada uno es un documento independiente dentro de la colección `pedidos`, y puedes leerlos con `db.pedidos.find({ cliente: 'Ana' })` para traer solo los de Ana.

### Tema 2: Actualizar y borrar · Fundamentos · 30 min

#### Explicación

`updateOne(filtro, cambio)` modifica el primer documento que coincide. El cambio usa operadores: `$set` fija un campo, `$inc` lo incrementa. Borrar es `deleteOne`/`deleteMany`. Las operaciones devuelven un resumen (`matchedCount`, `modifiedCount`) para que sepas si cambió algo: si `matchedCount` es 0, tu filtro no encontró nada.

#### Ejemplos

```mermaid
flowchart LR
  U["updateOne({_id:'P-002'}, {$set:{estado:'PAGADO'}})"] --> D["documento P-002"]
  D --> V["findOne -> estado PAGADO"]
```

```js
db.pedidos.updateOne({ _id: 'P-002' }, { $set: { estado: 'PAGADO' } });
db.pedidos.findOne({ _id: 'P-002' }).estado;
```

```salida
P-002 tras update: PAGADO
```

#### Comprueba que funciona

El pedido `P-002` pasó de `PENDIENTE` a `PAGADO`. Como filtramos por `_id`, cambió exactamente ese documento y ningún otro. Si hubieras querido cambiar varios a la vez (todos los de un cliente, por ejemplo), usarías `updateMany`.

### Tema 3: Tipos de datos y `_id` · Fundamentos · 30 min

#### Explicación

Un documento guarda tipos ricos: texto, números, booleanos, fechas, arreglos y hasta otros documentos anidados. Todo documento tiene un campo `_id` único que es su llave primaria; si no lo defines, MongoDB le pone un `ObjectId` generado automáticamente (un identificador de 12 bytes con marca de tiempo). Puedes elegir tu propio `_id` (como `'P-001'`) cuando tienes un identificador natural.

#### Ejemplos

```mermaid
flowchart LR
  A["insertOne sin _id"] --> B["Mongo genera ObjectId"]
  C["insertOne con _id:'P-001'"] --> D["usa tu identificador"]
```

```js
// sin _id: Mongo genera uno
db.clientes.insertOne({ nombre: 'Ana' });
// con _id propio y tipos variados
db.clientes.insertOne({ _id: 'c-ana', nombre: 'Ana', activa: true, desde: new Date('2026-01-10'), tags: ['vip', 'bogota'] });
```

```salida
cliente sin _id -> _id: 6b298c23b9578452a0b289a7
cliente c-ana   -> _id: "c-ana" tags: ["vip","bogota"] activa: true
```

#### Comprueba que funciona

El primer cliente recibió un `ObjectId` automático; el segundo usó `'c-ana'` como `_id` y guardó un booleano, una fecha y un arreglo sin ninguna definición previa de esquema. Esa flexibilidad de tipos y de forma es el corazón del modelo documental.

## Qué sigue

En el **Módulo 2** viene la decisión más importante de MongoDB: cuándo meter datos **dentro** del documento (embebido) y cuándo guardarlos en otra colección (referencia).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo1-count
pregunta: Tras insertar 3 pedidos con insertMany, ¿qué devuelve countDocuments()?
respuesta: 3
tolerancia: 0
pista: Lo viste ejecutado en el módulo.
paso: insertMany guardó tres documentos.
paso: countDocuments() cuenta los de la colección: 3.
```

```practica
id: mo1-update
pregunta: ¿Qué operador de updateOne FIJA el valor de un campo?
texto: $set
pista: "set" = fijar.
paso: updateOne recibe un operador de modificación.
paso: $set fija el campo al nuevo valor.
```
