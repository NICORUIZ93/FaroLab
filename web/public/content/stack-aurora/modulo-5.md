# Módulo 5: Eventos y tiempo real

**Vienes de:** [Módulo 4: Microservicios y sistemas distribuidos](/curso/stack-aurora/4).

**Sigues con:** [Módulo 6: Pasarelas de pago (AuroraPay)](/curso/stack-aurora/6).

Las llamadas HTTP del módulo anterior son **síncronas**: pedidos espera a que usuarios responda. Pero cuando un pago se confirma, varias cosas deben pasar a la vez (facturar, notificar, actualizar stock) sin que el servicio de pagos espere a todas. Para eso sirven los **eventos**: un servicio publica "pasó esto" y otros reaccionan por su cuenta. Y para empujar cambios al cliente al instante, usas **WebSockets**.

**Necesitas:** los [microservicios del Módulo 4](/curso/stack-aurora/4).

**Al terminar podrás:**
- Desacoplar servicios publicando y reaccionando a eventos.
- Entender Kafka: topics, productores, consumidores y grupos.
- Empujar actualizaciones al cliente en tiempo real con WebSockets.

## Aprende construyendo

### Tema 1: Arquitectura orientada a eventos · Integración · 45 min

#### Explicación

En vez de que el servicio de pagos llame uno por uno a facturación, notificaciones y stock (y espere a cada uno), **publica un evento**: `pedido.pagado`. Los demás servicios están **suscritos** y reaccionan cuando quieren. El productor no sabe ni le importa quién escucha; añadir un consumidor nuevo no toca al productor. Eso es desacoplar: cada servicio evoluciona solo, y una caída en notificaciones no frena el cobro.

#### Ejemplos

Un evento, varios consumidores que reaccionan independientes:

```mermaid
flowchart LR
  P["Pagos publica 'pedido.pagado'"] --> B(("bus de eventos"))
  B --> F["Facturación"]
  B --> N["Notificaciones"]
```

```ts
// pagos publica el evento (no sabe quién lo escucha)
bus.emit('pedido.pagado', { pedido: 'P-001', cliente: 'Ana', total: 45000 });

// cada consumidor reacciona por su cuenta
bus.on('pedido.pagado', (e) => emitirFactura(e.pedido, e.total));
bus.on('pedido.pagado', (e) => avisarCliente(e.cliente));
```

```salida
[facturacion] emite factura para P-001 $45000
[notificaciones] avisa al cliente Ana
```

#### Comprueba que funciona

Un solo `emit` disparó dos reacciones independientes. Si mañana agregas un consumidor de "stock", lo suscribes al mismo evento y el servicio de pagos no cambia ni una línea. Ese es el valor de los eventos frente a las llamadas directas.

### Tema 2: Kafka: topics y grupos de consumidores · Integración · 45 min

#### Explicación

En producción, ese "bus" es **Apache Kafka**: un sistema que guarda los eventos de forma duradera en **topics** (colas con nombre, como `pedido.pagado`). Un **productor** escribe en el topic; uno o varios **consumidores** leen. Los consumidores se agrupan en **grupos**: dentro de un grupo, cada evento lo procesa solo una instancia (reparto de carga); grupos distintos reciben todos los eventos (facturación y notificaciones son grupos distintos). Kafka guarda la posición leída (*offset*), así un consumidor que se cae retoma donde quedó. Con `kafkajs`:

```ts
const productor = kafka.producer();
await productor.send({ topic: 'pedido.pagado', messages: [{ value: JSON.stringify(evento) }] });

const consumidor = kafka.consumer({ groupId: 'facturacion' });
await consumidor.subscribe({ topic: 'pedido.pagado' });
await consumidor.run({ eachMessage: async ({ message }) => emitirFactura(JSON.parse(message.value)) });
```

Kafka necesita un broker corriendo (un servidor aparte), así que aquí no lo levantamos. El patrón productor→consumidores es exactamente el que ejecutaste en el Tema 1; Kafka le añade durabilidad, offsets y grupos de consumidores.

#### Ejemplos

El topic desacopla en el tiempo: el productor escribe, los grupos leen a su ritmo:

```mermaid
flowchart LR
  P["Productor"] --> T["Topic: pedido.pagado"]
  T --> G1["Grupo facturación"]
  T --> G2["Grupo notificaciones"]
```

A diferencia del `EventEmitter` del Tema 1 (que vive en un proceso y se pierde al reiniciar), un topic de Kafka persiste los eventos: un consumidor nuevo puede leer desde el principio, y uno caído retoma por su *offset* sin perder nada.

#### Comprueba que funciona

Si facturación tiene dos instancias en el **mismo** grupo, cada evento lo procesa solo una (no se factura dos veces). Notificaciones, al ser **otro** grupo, recibe igualmente todos los eventos. Esa separación por grupos es lo que el `EventEmitter` simple no da y Kafka sí.

### Tema 3: Tiempo real con WebSockets · Integración · 40 min

#### Explicación

HTTP es de ida y vuelta: el cliente pregunta, el servidor responde y se corta. Para seguir un pedido en vivo no sirve preguntar cada segundo. Un **WebSocket** abre un canal permanente de doble vía: el servidor **empuja** actualizaciones al cliente en cuanto ocurren. Con `socket.io`, el cliente se suscribe a un pedido y el servidor le emite cada cambio de estado.

#### Ejemplos

El canal queda abierto y el servidor empuja los cambios:

```mermaid
flowchart LR
  C["Cliente"] -->|seguir P-001| S["Servidor WebSocket"]
  S -->|EN_CAMINO| C
  S -->|ENTREGADO| C
```

```ts
server.on('connection', (socket) => {
  socket.on('seguir', (pedidoId) => {
    socket.emit('estado', { pedido: pedidoId, estado: 'EN_CAMINO' });
    // cuando el repartidor avanza, el servidor empuja el nuevo estado
    socket.emit('estado', { pedido: pedidoId, estado: 'ENTREGADO' });
  });
});
```

```salida
CLIENTE recibe en tiempo real: {"pedido":"P-001","estado":"EN_CAMINO"}
CLIENTE recibe en tiempo real: {"pedido":"P-001","estado":"ENTREGADO"}
```

#### Comprueba que funciona

El cliente recibió dos actualizaciones sin volver a pedirlas: el servidor las empujó por el canal abierto. Así se sigue un repartidor en un mapa en vivo. Combinado con los eventos del Tema 1, el flujo completo es: Kafka avisa "pedido en camino" → el servicio WebSocket lo empuja a la app del cliente.

## Qué sigue

En el **Módulo 6** integras una **pasarela de pago** (la ficticia AuroraPay): cómo cobrar sin cobrar dos veces (idempotencia), confirmar con webhooks y conciliar, usando el patrón anticorrupción del Módulo 4.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa5-evento
pregunta: Al publicar el evento pedido.pagado, reaccionan facturación y notificaciones. ¿Cuántas reacciones dispara un solo emit?
respuesta: 2
tolerancia: 0
pista: Dos consumidores suscritos.
paso: El productor emite una vez, sin saber quién escucha.
paso: Los dos consumidores suscritos reaccionan: 2 reacciones.
```

```practica
id: sa5-websocket
pregunta: Para seguir un pedido en vivo (EN_CAMINO, ENTREGADO) sin que el cliente pregunte cada segundo, usas...
texto: WebSocket
texto: WebSockets
pista: Canal abierto que el servidor empuja.
paso: Preguntar por HTTP cada segundo es ineficiente.
paso: Un WebSocket mantiene el canal y el servidor empuja los estados.
```
