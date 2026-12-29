# Módulo 2: Persistencia NoSQL (MongoDB)

**Sigues con:** [Módulo 3: Seguridad e identidad](/curso/stack-aurora/3).

En el Módulo 1 los pedidos vivían en memoria: al apagar el servidor se perdían. Ahora los guardas en **MongoDB**, una base de datos de documentos, usando **Mongoose** desde TypeScript.

**Necesitas:** Docker en marcha ([curso de Docker](/curso/docker/0)) y el [Módulo 1](/curso/stack-aurora/1).

**Al terminar este módulo podrás:**
- Definir la forma de un documento y rechazar datos que no la cumplan.
- Consultar, agrupar y comprobar que la consulta usa un índice.
- Ocultar registros sin borrarlos.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m02 && cd ~/labs/stack-aurora/aurora/m02
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m02",
  "private": true,
  "type": "module",
  "dependencies": {
    "mongoose": "9.13.6"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "tsx": "4.23.16",
    "@types/node": "22.20.5"
  }
}
```

`aurora/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": [
      "node"
    ]
  },
  "include": [
    "src"
  ]
}
```

Instala y comprueba las versiones:

```bash
npm install --no-fund --no-audit > /dev/null 2>&1
node -v | cut -d. -f1
npm ls --depth=0 2>/dev/null | grep -oE "[@a-z/-]+@[0-9.]+$"
```

```salida
v22
@types/node@22.20.5
mongoose@9.13.6
tsx@4.23.16
typescript@5.9.3
```

Arranca un MongoDB desechable en un contenedor y espera a que responda:

```bash
docker rm -f aurora-mongo > /dev/null 2>&1
docker run -d --name aurora-mongo -p 27017:27017 mongo:7.0 > /dev/null
until docker exec aurora-mongo mongosh --quiet --eval "1" > /dev/null 2>&1; do sleep 1; done
echo "MongoDB listo"
```

```salida
MongoDB listo
```

## Aprende construyendo

### Tema 1: Modelar documentos con Mongoose · Fundamentos · 45 min

#### Explicación

![Patrón Cache-Aside con Redis y MongoDB mostrando acierto rápido HIT y fallo MISS con TTL](/content/figures/sw-editorial/sa-m2-redis-cache-aside.svg)

Un **documento** es un objeto tipo JSON y una **colección** es un conjunto de documentos. Los artículos del pedido van **dentro** del pedido (subdocumentos), porque siempre se leen juntos y no cambian después.

MongoDB acepta casi cualquier cosa, así que las reglas las pone el **esquema** de Mongoose: tipos, campos obligatorios, mínimos y valores permitidos. Un **modelo** es la clase que guarda y consulta documentos con ese esquema.

#### Ejemplos

```animacion
sav02-modelo
```

`aurora/src/modelo.ts`

```ts
import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const item = new Schema(
  {
    sku: { type: String, required: true },
    cantidad: { type: Number, required: true, min: 1 },
    precio: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const pedido = new Schema(
  {
    cliente: { type: String, required: true, trim: true },
    estado: { type: String, enum: ['nuevo', 'pagado', 'cancelado'], default: 'nuevo' },
    items: { type: [item], validate: (v: unknown[]) => v.length > 0 },
    total: { type: Number, required: true },
  },
  { timestamps: true }, // añade createdAt y updatedAt
);

export type PedidoDoc = InferSchemaType<typeof pedido>;
export const Pedido = mongoose.model('Pedido', pedido);
export const conectar = () => mongoose.connect(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27017/aurora');
```

`aurora/src/crear.ts`

```ts
import mongoose from 'mongoose';
import { Pedido, conectar } from './modelo.ts';

await conectar();
await Pedido.deleteMany({}); // empezar limpio en cada ejecución

const ana = await Pedido.create({ cliente: '  Ana ', items: [{ sku: 'TEC-01', cantidad: 2, precio: 45000 }], total: 90000 });
console.log('guardado:', ana.cliente, ana.estado, ana.total);

await Pedido.create([
  { cliente: 'Ana', estado: 'pagado', items: [{ sku: 'MOU-02', cantidad: 1, precio: 30000 }], total: 30000 },
  { cliente: 'Luis', estado: 'pagado', items: [{ sku: 'MON-03', cantidad: 1, precio: 700000 }], total: 700000 },
]);

try {
  await Pedido.create({ cliente: 'Eva', estado: 'perdido' as any, items: [], total: 0 });
} catch (e) {
  const err = e as mongoose.Error.ValidationError;
  console.log('rechazado por:', Object.keys(err.errors).sort().join(', '));
}

console.log('documentos:', await Pedido.countDocuments());
await mongoose.disconnect();
```

```bash
npx tsx src/crear.ts
```

```salida
guardado: Ana nuevo 90000
rechazado por: estado, items
documentos: 3
```

#### Comprueba que funciona

Hay **3** documentos, no 4: el inválido nunca llegó a la base. Si el comando se queda esperando y falla, el contenedor no está arrancado (`docker ps`).
### Tema 2: Consultas y pipelines de agregación · Aplicación · 45 min

#### Explicación

`find` devuelve documentos que cumplen un filtro. Para **calcular** sobre muchos (totales por cliente) se usa una **agregación**: una cadena de etapas donde cada una recibe lo que entregó la anterior. `$match` filtra, `$group` junta y suma, `$sort` ordena.

Un **índice** es una lista ordenada que evita leer toda la colección. `explain` muestra cuántos documentos leyó la base para responder.

#### Ejemplos

```animacion
sav02-agregacion
```

`aurora/src/agregar.ts`

```ts
import mongoose from 'mongoose';
import { Pedido, conectar } from './modelo.ts';

await conectar();

const pagados = await Pedido.find({ estado: 'pagado' }).sort({ total: -1 }).select('cliente total -_id').lean();
console.log('pagados:', JSON.stringify(pagados));

const porCliente = await Pedido.aggregate([
  { $match: { estado: { $ne: 'cancelado' } } },                      // 1. filtrar
  { $group: { _id: '$cliente', gasto: { $sum: '$total' }, pedidos: { $sum: 1 } } }, // 2. agrupar
  { $sort: { gasto: -1 } },                                          // 3. ordenar
]);
for (const c of porCliente) console.log(c._id, c.gasto, `(${c.pedidos} pedidos)`);

async function leidos() {
  const plan = await Pedido.find({ estado: 'pagado' }).sort({ total: -1 }).explain('executionStats');
  const s = (plan as any).executionStats;
  return `devueltos: ${s.nReturned} · documentos leídos: ${s.totalDocsExamined}`;
}
await Pedido.collection.dropIndexes();
console.log('sin índice ->', await leidos());
await Pedido.collection.createIndex({ estado: 1, total: -1 });
console.log('con índice ->', await leidos());
await mongoose.disconnect();
```

```bash
npx tsx src/agregar.ts
```

```salida
pagados: [{"cliente":"Luis","total":700000},{"cliente":"Ana","total":30000}]
Luis 700000 (1 pedidos)
Ana 120000 (2 pedidos)
sin índice -> devueltos: 2 · documentos leídos: 3
con índice -> devueltos: 2 · documentos leídos: 2
```

#### Comprueba que funciona

Ana suma `120000` en 2 pedidos. Sin índice MongoDB lee los 3 documentos para devolver 2; con índice lee solo 2. Con millones de documentos esa diferencia es la que se nota.
### Tema 3: Soft-delete y trazabilidad · Aplicación · 35 min

#### Explicación

Con dinero de por medio, borrar un registro destruye la prueba de lo que pasó. El **borrado lógico** (*soft-delete*) lo deja en la base y anota cuándo y quién lo quitó.

El riesgo es olvidar filtrarlo en alguna consulta. Por eso el filtro se pone en un **hook** `pre`: código que Mongoose ejecuta antes de cada `find` o `count`, sin que tengas que recordarlo.

Ojo: `aggregate` no pasa por este hook; ahí filtras tú.

#### Ejemplos

```animacion
sav02-borrado
```

`aurora/src/borrado.ts`

```ts
import mongoose, { Schema } from 'mongoose';

// Plugin reutilizable: en vez de borrar, se marca la fecha.
export function softDelete(schema: Schema) {
  schema.add({ borradoEn: { type: Date, default: null }, borradoPor: { type: String, default: null } });
  // Todo find, findOne y countDocuments ignora lo borrado, salvo que pidas verlo.
  schema.pre(/^(find|count)/, function (this: mongoose.Query<unknown, unknown>) {
    if (!this.getOptions().conBorrados) this.where({ borradoEn: null });
  });
}
```

`aurora/src/probar.ts`

```ts
import mongoose, { Schema } from 'mongoose';
import { softDelete } from './borrado.ts';

const esquema = new Schema({ cliente: String, total: Number });
esquema.plugin(softDelete);
const Factura = mongoose.model('Factura', esquema);

await mongoose.connect('mongodb://127.0.0.1:27017/aurora');
await Factura.deleteMany({});
const [f] = await Factura.create([{ cliente: 'Ana', total: 90000 }, { cliente: 'Luis', total: 700000 }]);

await Factura.updateOne({ _id: f._id }, { borradoEn: new Date(), borradoPor: 'soporte@aurora' });

console.log('visibles:', await Factura.countDocuments());
console.log('buscar la borrada:', await Factura.findById(f._id));
const todas = await Factura.find().setOptions({ conBorrados: true }).lean<{ borradoPor: string }[]>();
console.log('con borradas:', todas.length, '· la borró', todas[0].borradoPor);

await mongoose.disconnect();
```

```bash
npx tsx src/probar.ts
```

```salida
visibles: 1
buscar la borrada: null
con borradas: 2 · la borró soporte@aurora
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

Al terminar, apaga la base de datos:

```bash
docker rm -f aurora-mongo
```

```salida
aurora-mongo
```

#### Comprueba que funciona

Se ve 1 factura pero existen 2. Quita `esquema.plugin(softDelete)` y repite: las dos volverán a aparecer.

**Rompe y comprueba · 2 min:** comenta `esquema.plugin(softDelete)` en `aurora/src/probar.ts` y ejecuta `npx tsx src/probar.ts`. Sale `visibles: 2` y `findById` devuelve la factura borrada: sin el plugin, el esquema ni siquiera tiene `borradoEn`, así que la marca no se guarda (`la borró undefined`). Descomenta la línea.

### Tema 4: Caché rápida con Redis y caducidad (TTL) · Aplicación · 40 min

#### Explicación

Consultar MongoDB mil veces por segundo para el mismo catálogo destacado desperdicia disco y latencia. **Redis** guarda pares clave-valor en memoria RAM con respuestas de menos de un milisegundo siguiendo el patrón *cache-aside*: el backend busca primero en Redis y solo consulta la base de datos si no está.

Toda entrada de caché debe llevar un **TTL** (*Time To Live*, con `EX segundos`): así los datos viejos caducan solos y la memoria no crece sin límite.

#### Ejemplos

```animacion
sa2-redis
```

Ejecuta el laboratorio con un contenedor efímero de Redis 7.4 (con Docker o Podman) para ver el guardado, la lectura, el TTL restante y la expiración real.

```bash
docker run --rm redis:7.4-alpine sh -c '
redis-server --daemonize yes --save "" --appendonly no
sleep 0.5
redis-cli SET catalogo:top "{\"sku\":\"CAF-01\",\"precio\":60}" EX 2
redis-cli GET catalogo:top
redis-cli TTL catalogo:top
sleep 2.2
redis-cli GET catalogo:top | sed "s/^$/(nil)/"
'
```

```salida
OK
{"sku":"CAF-01","precio":60}
2
(nil)
```

#### Comprueba que funciona

1. Ejecuta el comando y verifica `OK`, el JSON guardado, `TTL` igual a `2` y `(nil)` tras esperar 2,2 segundos.
2. **Rompe y comprueba · 2 min:** quita `EX 2` del comando `SET` y repite. `redis-cli TTL catalogo:top` devolverá `-1` (sin caducidad) y la clave seguirá viva tras `sleep 2.2`.

**Si no ves eso:** si usas Podman en lugar de Docker, cambia `docker run` por `podman run`.

### Tema 5: Persistencia SQL y consultas parametrizadas con `node:sqlite` · Integración · 40 min

#### Explicación

En producción con Node.js trabajarás tanto con bases documentales (MongoDB) como relacionales (PostgreSQL o SQLite). Node.js 22 incluye el módulo integrado `node:sqlite` (`DatabaseSync`), ideal para practicar transacciones, restricciones `CHECK` y **consultas parametrizadas** (`?`) sin levantar servidores externos.

Concatenar texto del usuario dentro de una consulta SQL abre la puerta a **inyección SQL**; pasar valores como parámetros separados obliga al motor a tratarlos siempre como datos y nunca como código SQL.

#### Ejemplos

```animacion
sa2-node-sqlite
```

Crea `sql.mjs` y ejecútalo con Node 22:

```javascript
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente TEXT NOT NULL,
    total_cents INTEGER NOT NULL CHECK (total_cents > 0)
  );
`);

const insertar = db.prepare('INSERT INTO pedidos (cliente, total_cents) VALUES (?, ?)');
insertar.run('Ana', 4500);
insertar.run('Bruno', 12900);

const buscar = db.prepare('SELECT id, cliente, total_cents FROM pedidos WHERE cliente = ?');
const seguro = buscar.all("Ana' OR '1'='1");
const valido = buscar.all('Ana');

console.log('Resultado con intento SQLi:', seguro.length, 'filas');
console.log('Resultado consulta válida:', JSON.stringify(valido));
```

```bash
node sql.mjs
```

```salida
Resultado con intento SQLi: 0 filas
Resultado consulta válida: [{"id":1,"cliente":"Ana","total_cents":4500}]
```

#### Comprueba que funciona

1. Ejecuta `node sql.mjs` y confirma que la cadena maliciosa `Ana' OR '1'='1` devuelve `0 filas`.
2. **Rompe y comprueba:** añade `insertar.run('Carlos', -100)` y ejecuta. SQLite rechazará el registro por la restricción `CHECK (total_cents > 0)`, protegiendo la integridad directamente en la base de datos.
3. **Si no ves eso:** en Node 22.5–22.12 añade el flag `--experimental-sqlite`; en Node 22.13+ funciona directamente con aviso experimental.

## Autoevaluación del capítulo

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
texto: aggregate
texto: aggregation
pista: El pipeline con $group.
paso: find no agrupa ni suma.
paso: Una agregación con $group suma el total por cliente.
```

## Qué sigue

En el [Módulo 3](/curso/stack-aurora/3) decides **quién** puede hacer cada cosa: autenticación y roles.
