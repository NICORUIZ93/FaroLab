# Módulo 2: Modelado: embebido vs referencias

**Vienes de:** [Módulo 1: Documentos y CRUD](/curso/mongodb/1).

**Sigues con:** [Módulo 3: Consultas y operadores](/curso/mongodb/3).

Esta es **la** decisión de MongoDB: cuando un dato pertenece a otro (las líneas de un pedido, la dirección de un cliente), ¿lo metes **dentro** del documento (embebido) o lo guardas en otra colección y lo **referencias**? La respuesta correcta cambia el rendimiento de toda tu app.

**Necesitas:** CRUD del [Módulo 1](/curso/mongodb/1).

**Al terminar podrás:**
- Incrustar datos relacionados dentro de un documento.
- Referenciar otra colección cuando conviene.
- Decidir entre ambas con una regla clara.

## Aprende construyendo

### Tema 1: Incrustar (embebido) · Aplicación · 30 min

#### Explicación

**Incrustar** es meter los datos relacionados dentro del documento, como un arreglo de subdocumentos. Las líneas de un pedido viven dentro del pedido. Ventaja enorme: lees el pedido entero con **una sola** consulta, sin uniones. Es la opción por defecto cuando los datos "pertenecen" al documento y se leen juntos.

```js
{ _id: 'P-001', cliente: 'Ana',
  lineas: [ { sku: 'A1', cant: 2, precio: 15000 },
            { sku: 'B3', cant: 1, precio: 15000 } ] }
```

#### Ejemplos

```mermaid
flowchart LR
  Q["findOne(P-001)"] --> D["documento con lineas DENTRO"]
  D --> R["1 lectura = pedido + sus lineas"]
```

```js
const ped = await db.collection('pedidos').findOne({ _id: 'P-001' });
console.log('1 sola lectura trae el pedido con', ped.lineas.length, 'lineas');
```

```salida
EMBEBIDO: 1 sola lectura trae el pedido con 2 lineas
```

#### Comprueba que funciona

Una sola lectura trajo el pedido con sus 2 líneas dentro. En SQL esto serían dos tablas y un JOIN; aquí es un único documento. Para datos que siempre lees junto al padre y no crecen sin control, incrustar es más rápido y más simple.

### Tema 2: Referenciar · Aplicación · 30 min

#### Explicación

**Referenciar** es guardar en otra colección y dejar solo un identificador (`clienteId: 'c-ana'`). Conviene cuando el dato es compartido por muchos (un cliente tiene muchos pedidos; no quieres copiar sus datos en cada uno), cuando crece sin límite, o cuando se consulta por su cuenta. El precio: para traer los datos del cliente hace falta una segunda lectura (o un `$lookup`, que verás en agregaciones).

#### Ejemplos

```mermaid
flowchart LR
  P["pedido {clienteId:'c-ana'}"] --> L["2a lectura"]
  C["coleccion clientes"] --> L
  L --> N["nombre del cliente"]
```

```js
const p2 = await db.collection('pedidos').findOne({ _id: 'P-001' });
const cliente = await db.collection('clientes').findOne({ _id: p2.clienteId });
console.log('para el nombre del cliente hace falta 2a lectura ->', cliente.nombre);
```

```salida
REFERENCIA: para el nombre del cliente hace falta 2a lectura -> Ana
```

#### Comprueba que funciona

El pedido solo guardó `clienteId`; para el nombre hubo que leer la colección `clientes` aparte. A cambio, los datos del cliente viven en un solo sitio: si Ana cambia de ciudad, lo actualizas una vez y todos sus pedidos quedan al día. Eso es lo que incrustar no te da.

### Tema 3: Cómo decidir · Aplicación · 30 min

#### Explicación

La regla práctica: **incrusta** cuando los datos se leen junto al padre, le pertenecen y están acotados (líneas de un pedido, que no serán miles). **Referencia** cuando el dato es compartido (un cliente, un producto del catálogo), crece sin tope (los comentarios de un post que recibe millones), o se consulta por sí solo. Lo peor es incrustar algo que crece sin límite: el documento se infla, se acerca al límite de 16 MB y cada lectura arrastra todo.

#### Ejemplos

```mermaid
flowchart TD
  P{"¿el dato se lee junto al padre, le pertenece y está acotado?"}
  P -->|sí| E["Incrustar (embebido)"]
  P -->|"no (compartido / crece / se consulta solo)"| R["Referenciar"]
```

Un pedido con sus líneas: **incrustar** (se leen juntos, están acotadas). El cliente del pedido: **referenciar** (es compartido por todos sus pedidos y se consulta solo). El historial de mensajes de un chat que crece sin fin: **referenciar** en su propia colección, nunca incrustar en el chat.

#### Comprueba que funciona

Aplicando la regla al mismo pedido: líneas embebidas (rápido de leer, acotado) y cliente referenciado (compartido, se actualiza una vez). Ese modelo mixto —embebido donde conviene, referencia donde toca— es el que usa casi toda app real de MongoDB.

## Qué sigue

En el **Módulo 3** aprendes a consultar esos documentos con operadores, a traer solo los campos que necesitas (proyección) y a ordenar y paginar resultados.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo2-embebido
pregunta: Las líneas de un pedido que se leen siempre con él y están acotadas conviene...
opciones:
- Referenciarlas en otra colección
- [x] Incrustarlas (embebido) dentro del documento del pedido
- Guardarlas en un archivo
- Duplicarlas en cada cliente
pista: Se leen juntas y no crecen sin límite.
paso: Incrustar permite leer el pedido entero en una sola consulta.
paso: Es lo ideal cuando los datos pertenecen al padre y están acotados.
```

```practica
id: mo2-referencia
pregunta: El cliente de un pedido, compartido por todos sus pedidos, conviene...
opciones:
- Incrustarlo en cada pedido
- [x] Referenciarlo (guardar su id) en otra colección
- Borrarlo
- Ponerlo en el _id
pista: Dato compartido y que se consulta por sí solo.
paso: Incrustar el cliente lo duplicaría en cada pedido.
paso: Referenciarlo lo mantiene en un solo sitio, fácil de actualizar.
```
