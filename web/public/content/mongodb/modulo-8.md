# Módulo 8: Change Streams

**Vienes de:** [Módulo 7: Validación de esquema](/curso/mongodb/7).

**Sigues con:** [Módulo 9: Seguridad, autenticación y roles](/curso/mongodb/9).

¿Cómo se entera tu app de que alguien insertó o cambió un pedido, sin preguntar a la base cada segundo? Con **Change Streams**: MongoDB te **empuja** un evento por cada cambio, en tiempo real. Es la base para notificaciones, sincronización y arquitecturas orientadas a eventos.

**Necesitas:** MongoDB como conjunto de réplicas (Change Streams lo requieren, igual que las transacciones).

**Al terminar podrás:**
- Abrir un Change Stream con `watch()`.
- Leer el evento de cambio y su documento.
- Saber cuándo usarlos en vez de consultar en bucle.

## Aprende construyendo

### Tema 1: watch() y el evento de cambio · Integración · 40 min

#### Explicación

`db.coleccion.watch()` abre un flujo que emite un evento cada vez que la colección cambia. Cada evento trae el `operationType` (`insert`, `update`, `delete`…) y, para inserciones, el `fullDocument`. Tu código reacciona a ese evento en lugar de consultar la base una y otra vez (*polling*), que desperdicia recursos y llega tarde.

#### Ejemplos

```mermaid
flowchart LR
  W["db.pedidos.watch()"] --> E["espera cambios"]
  I["insertOne(P-100)"] --> E
  E --> EV["evento: insert + fullDocument"]
```

```js
const cambios = db.pedidos.watch();
cambios.on('change', (ev) => console.log(ev.operationType, ev.fullDocument));
// en otra parte:
db.pedidos.insertOne({ _id: 'P-100', estado: 'PAGADO' });
```

```salida
CHANGE STREAM evento: insert -> {"_id":"P-100","estado":"PAGADO"}
```

#### Comprueba que funciona

En cuanto se insertó `P-100`, el Change Stream emitió un evento `insert` con el documento completo. Nadie preguntó a la base: ella avisó. Varios servicios pueden escuchar el mismo stream y reaccionar (facturar, notificar), igual que los eventos que viste en microservicios, pero nacidos de la base de datos.

### Tema 2: Cuándo usar Change Streams · Integración · 30 min

#### Explicación

Un Change Stream reemplaza el *polling* (preguntar «¿hay algo nuevo?» cada N segundos). Sirve para: actualizar una pantalla en vivo, sincronizar una caché o un índice de búsqueda, o disparar un flujo cuando cambia un dato. Puedes filtrarlos con un pipeline de agregación (`watch([{ $match: ... }])`) para recibir solo los cambios que te interesan, y reanudarlos tras una caída con un *resume token*.

#### Ejemplos

```mermaid
flowchart LR
  P["Polling: preguntar cada 5s"] --> D1["tarde y costoso"]
  CS["Change Stream: la base empuja"] --> D2["al instante y eficiente"]
```

Filtrando solo los pedidos que se marcan como pagados:

```js
const soloPagos = db.pedidos.watch([
  { $match: { operationType: 'update', 'updateDescription.updatedFields.estado': 'PAGADO' } },
]);
```

```salida
al marcar P-100 como PAGADO -> llega 1 evento; otros cambios (p. ej. cambio de dirección) no llegan
```

#### Comprueba que funciona

Con el `$match`, el stream entrega solo los eventos relevantes (un pedido que pasa a `PAGADO`), no todos los cambios. Frente al polling, llega al instante y no golpea la base con preguntas constantes. Y si tu consumidor se cae, el *resume token* le permite retomar desde donde quedó, sin perder eventos.

## Qué sigue

En el **Módulo 9** proteges la base: **autenticación y roles**, para que cada usuario o servicio acceda solo a lo que le corresponde.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo8-watch
pregunta: ¿Qué método abre un Change Stream sobre una colección?
texto: watch()
texto: watch
pista: "Observar" la colección.
paso: El Change Stream escucha los cambios de la colección.
paso: Se abre con db.coleccion.watch().
```

```practica
id: mo8-polling
pregunta: ¿Qué ventaja tiene un Change Stream frente al polling (preguntar cada N segundos)?
opciones:
- Usa más CPU
- [x] Llega al instante y sin golpear la base con preguntas constantes
- Necesita menos memoria de red
- Funciona sin replica set
pista: La base empuja; no preguntas tú.
paso: El polling pregunta en bucle: tarde y costoso.
paso: El Change Stream recibe el cambio en cuanto ocurre, sin preguntar.
```
