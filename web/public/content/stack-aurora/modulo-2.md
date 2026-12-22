# Módulo 2: Persistencia NoSQL (MongoDB)

**Vienes de:** [Módulo 1: Backend con Node.js + TypeScript](/curso/stack-aurora/1).

**Sigues con:** [Módulo 3: Seguridad e identidad](/curso/stack-aurora/3).

El servicio del módulo anterior guardaba los pedidos en un arreglo en memoria: al reiniciar, se pierden. Aquí los llevas a **MongoDB**, una base de datos de documentos. Modelas los pedidos con **Mongoose**, los consultas, los agregas para sacar métricas y aprendes a "borrar" sin perder el histórico.

**Necesitas:** el [servicio del Módulo 1](/curso/stack-aurora/1). Para las pruebas usamos MongoDB en memoria, así que no necesitas instalar nada aún.

**Al terminar podrás:**
- Modelar un documento con Mongoose, con tipos y subdocumentos.
- Consultar y agregar datos con pipelines.
- Implementar borrado lógico (soft-delete) para conservar el histórico.

## Aprende construyendo

### Tema 1: Modelar documentos con Mongoose · Fundamentos · 45 min

#### Explicación

MongoDB guarda **documentos** (JSON) en **colecciones**, sin filas ni columnas fijas. **Mongoose** le pone encima un **esquema**: declara qué campos tiene un documento, de qué tipo, y qué valores son válidos. A diferencia de SQL, un documento puede llevar **subdocumentos** embebidos (por ejemplo, los ítems dentro del pedido) sin una tabla aparte. El esquema se compila en un *modelo*, que es con lo que creas y consultas.

#### Ejemplos

El esquema describe el documento y sus subdocumentos:

```mermaid
flowchart TD
  P["Pedido"] --> C["cliente: String"]
  P --> T["total: Number"]
  P --> E["estado: enum"]
  P --> I["items: [subdocumento]"]
  I --> I1["nombre, precio"]
```

```ts
import mongoose, { Schema } from 'mongoose';

const PedidoSchema = new Schema({
  cliente: String,
  total: Number,
  estado: { type: String, enum: ['PENDIENTE', 'PAGADO', 'CANCELADO'], default: 'PENDIENTE' },
  items: [{ nombre: String, precio: Number }],
}, { timestamps: true });

const Pedido = mongoose.model('Pedido', PedidoSchema);

await Pedido.create({ cliente: 'Ana', total: 45000, estado: 'PAGADO', items: [{ nombre: 'Café', precio: 45000 }] });
```

Al crear un documento con un `estado` fuera del enum, Mongoose lo rechaza con un error de validación antes de tocar la base de datos.

```salida
$ npx tsx mongo.ts
# el documento se guarda con su _id, estado y timestamps (createdAt/updatedAt) automáticos
```

#### Comprueba que funciona

Si guardas un pedido con `estado: 'REGALADO'` (fuera del enum), Mongoose lanza `ValidationError` y no escribe nada. El esquema es tu primer filtro de integridad, igual que la validación de contrato del Módulo 1, pero a nivel de datos.

### Tema 2: Consultas y pipelines de agregación · Aplicación · 45 min

#### Explicación

Para leer, `find` filtra documentos por sus campos. Pero cuando necesitas **métricas** (cuánto gastó cada cliente, cuántos pedidos por estado) usas un **pipeline de agregación**: una tubería de etapas donde la salida de una es la entrada de la siguiente. Las etapas típicas son `$match` (filtra), `$group` (agrupa y suma) y `$sort` (ordena). Es el equivalente a `GROUP BY` de SQL, pero encadenable.

#### Ejemplos

El pipeline transforma los documentos etapa por etapa:

```mermaid
flowchart LR
  D["Pedidos"] --> M["$match estado=PAGADO"]
  M --> G["$group por cliente + $sum"]
  G --> S["$sort gastoTotal desc"]
```

```ts
// Solo pedidos pagados, con ciertos campos:
const pagados = await Pedido.find({ estado: 'PAGADO' }).select('cliente total -_id').lean();

// Gasto total por cliente:
const porCliente = await Pedido.aggregate([
  { $match: { estado: 'PAGADO' } },
  { $group: { _id: '$cliente', gastoTotal: { $sum: '$total' }, pedidos: { $sum: 1 } } },
  { $sort: { gastoTotal: -1 } },
]);
```

Con tres pedidos (Ana pagó 45000 y 30000; Luis dejó 120000 pendiente):

```salida
PAGADOS: [{"cliente":"Ana","total":30000},{"cliente":"Ana","total":45000}]
AGG: [{"_id":"Ana","gastoTotal":75000,"pedidos":2}]
```

#### Comprueba que funciona

La agregación suma los dos pedidos pagados de Ana (45000 + 30000 = 75000) y cuenta 2, mientras ignora el pendiente de Luis gracias al `$match`. Cambia `$sum: '$total'` por `$avg` y obtendrás el ticket promedio: el mismo pipeline, otra métrica.

### Tema 3: Soft-delete y trazabilidad · Aplicación · 35 min

#### Explicación

Borrar de verdad un pedido pagado es peligroso: pierdes el histórico y la trazabilidad contable. En su lugar se usa **borrado lógico (soft-delete)**: en vez de eliminar el documento, se marca con una fecha `eliminadoEn`. Las consultas normales filtran los marcados, así que "desaparecen" para el usuario, pero siguen en la base de datos para auditoría. Es la práctica estándar en sistemas con pagos.

#### Ejemplos

El documento no se borra; se marca y se filtra:

```mermaid
flowchart LR
  R["DELETE /pedidos/:id"] --> U["set eliminadoEn = ahora"]
  U --> Q["Las consultas filtran eliminadoEn != null"]
```

```ts
const PedidoSchema = new Schema({
  cliente: String,
  total: Number,
  eliminadoEn: { type: Date, default: null },
});
// consulta que solo ve los vivos
PedidoSchema.statics.vivos = function () { return this.find({ eliminadoEn: null }); };

// "borrar" = marcar
await Pedido.updateOne({ _id: id }, { eliminadoEn: new Date() });
```

```salida
ANTES vivos: 2
DESPUES vivos: 1
EN DB total (incluye eliminados): 2
```

#### Comprueba que funciona

Tras el soft-delete, las consultas de vivos pasan de 2 a 1, pero la base de datos sigue teniendo 2 documentos: el eliminado quedó guardado con su fecha. Puedes reconstruir el histórico completo o restaurar el pedido cuando quieras, algo imposible con un borrado real.

## Qué sigue

En el **Módulo 3** proteges el servicio: autenticación con **JWT**, roles (RBAC) y endurecimiento con Helmet, para que solo quien debe pueda crear o ver pedidos.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa2-softdelete
pregunta: El "soft delete" consiste en...
opciones:
- Borrar el documento de verdad
- [x] Marcarlo como eliminado (una bandera) sin quitarlo físicamente, para poder recuperarlo o auditarlo
- Borrar toda la colección
- Vaciar la base
pista: Borrado lógico, no físico.
paso: El borrado físico pierde el dato para siempre.
paso: El soft delete lo marca como inactivo, conservándolo.
```

```practica
id: sa2-agg
pregunta: Para calcular el gasto total por cliente en MongoDB usas una...
texto: agregación
pista: El pipeline con $group.
paso: find no agrupa ni suma.
paso: Una agregación con $group suma el total por cliente.
```
