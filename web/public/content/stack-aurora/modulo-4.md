# Módulo 4: Microservicios y sistemas distribuidos

**Vienes de:** [Módulo 3: Seguridad e identidad](/curso/stack-aurora/3).

**Sigues con:** [Módulo 5: Eventos y tiempo real](/curso/stack-aurora/5).

Hasta ahora tenías **un** servicio. Un sistema real se parte en **microservicios** por dominio (usuarios, pedidos, pagos) que se despliegan por separado y se hablan por la red. Eso trae un problema nuevo: la red falla. Aquí aprendes a dividir por dominio, a comunicar servicios y a hacerlo **resiliente**, y a aislar sistemas externos con una capa anticorrupción.

**Necesitas:** el [servicio del Módulo 1](/curso/stack-aurora/1). Para las pruebas levantamos varios servicios Express en puertos distintos.

**Al terminar podrás:**
- Separar el sistema en servicios por dominio y comunicarlos por HTTP.
- Hacer las llamadas resilientes con reintentos y concurrencia limitada.
- Aislar un sistema externo con una capa anticorrupción (ACL).

## Aprende construyendo

### Tema 1: Diseño por dominio y comunicación entre servicios · Integración · 50 min

#### Explicación

Cada microservicio es dueño de **un dominio** y de sus datos: el servicio de usuarios sabe de usuarios, el de pedidos sabe de pedidos. Cuando el servicio de pedidos necesita el nombre del cliente, no entra a la base de datos de usuarios: le hace una **petición HTTP** al servicio de usuarios. Así cada equipo cambia y despliega su servicio sin romper a los demás, siempre que respeten el contrato de la API.

#### Ejemplos

Pedidos pide a usuarios los datos que no le pertenecen:

```mermaid
flowchart LR
  C["Cliente"] -->|GET /pedidos/P-001| P["Servicio Pedidos :4101"]
  P -->|GET /usuarios/u-1| U["Servicio Usuarios :4100"]
  U -->|nombre| P
  P -->|pedido + cliente| C
```

```ts
// dentro del servicio de pedidos:
app.get('/pedidos/:id', async (req, res) => {
  const { data: usuario } = await axios.get('http://localhost:4100/usuarios/u-1');
  res.json({ pedido: req.params.id, total: 45000, cliente: usuario.nombre });
});
```

```salida
RESPUESTA pedidos (con datos de usuarios): {"pedido":"P-001","total":45000,"cliente":"Ana"}
```

#### Comprueba que funciona

La respuesta del servicio de pedidos incluye `cliente: "Ana"`, un dato que vino del servicio de usuarios por HTTP. Pedidos nunca tocó la base de datos de usuarios: solo consumió su API. Si usuarios cambia su almacenamiento, pedidos no se entera mientras el contrato siga igual.

### Tema 2: Resiliencia: reintentos y concurrencia · Integración · 45 min

#### Explicación

En la red, una llamada puede fallar por un corte momentáneo aunque el servicio esté sano. Dos herramientas lo manejan: **reintentos** (volver a intentar los errores transitorios, como un `503`, con una espera entre intentos) y **concurrencia limitada** (cuando procesas muchas llamadas, no lanzarlas todas a la vez para no saturar al otro servicio). Con `axios-retry` defines la política de reintentos; con `p-map` limitas cuántas tareas corren en paralelo.

#### Ejemplos

El cliente reintenta los fallos transitorios; el pool limita la concurrencia:

```mermaid
flowchart LR
  A["Llamada"] --> B{"¿503?"}
  B -->|sí, reintenta| A
  B -->|200| C["éxito"]
```

```ts
import axiosRetry from 'axios-retry';
axiosRetry(cliente, { retries: 3, retryDelay: () => 50, retryCondition: (e) => e.response?.status === 503 });

// procesar 6 tareas, máximo 2 a la vez
await pMap(tareas, async (n) => { /* ... */ }, { concurrency: 2 });
```

Con un endpoint que falla las dos primeras veces y responde en la tercera:

```salida
RESILIENCIA: respondió {"ok":true,"enIntento":3} -> tras 3 intentos
CONCURRENCIA: 6 tareas con límite 2 -> máximo simultáneas = 2
```

#### Comprueba que funciona

La llamada no falló pese a los dos `503`: `axios-retry` reintentó hasta que el endpoint respondió al tercer intento. Y con `p-map` las 6 tareas nunca pasaron de 2 en paralelo: justo lo que protege a un servicio de recibir una avalancha de peticiones.

### Tema 3: Capa anticorrupción (ACL) · Integración · 40 min

#### Explicación

Los sistemas externos (un ERP, una pasarela de pago) hablan en su propio formato, a veces raro: montos en centavos, estados como números. Si dejas que ese formato se filtre por todo tu código, cualquier cambio suyo te rompe en mil sitios. La **capa anticorrupción (ACL)** es un adaptador único que traduce el modelo externo a tu modelo interno limpio. El resto del sistema solo conoce tu modelo; si el externo cambia, solo tocas el adaptador.

#### Ejemplos

Todo lo externo pasa por un único traductor:

```mermaid
flowchart LR
  EXT["Sistema externo (formato raro)"] --> ACL["Adaptador ACL"]
  ACL --> INT["Modelo interno limpio"]
```

```ts
function adaptarPagoExterno(ext) {
  const mapaEstado = { '1': 'PAGADO', '0': 'PENDIENTE', '-1': 'RECHAZADO' };
  return {
    referencia: ext.txn_id,
    monto: Number(ext.amt) / 100,     // viene en centavos
    estado: mapaEstado[String(ext.st)] ?? 'DESCONOCIDO',
  };
}
```

```salida
EXTERNO: {"txn_id":"TX-77","amt":"7800000","st":1}
INTERNO (tras ACL): {"referencia":"TX-77","monto":78000,"estado":"PAGADO"}
```

#### Comprueba que funciona

El pago externo venía con `amt` en centavos (`7800000`) y `st` numérico (`1`); el ACL lo entrega como `monto: 78000` y `estado: "PAGADO"`, el modelo que entiende el resto del sistema. El día que el proveedor cambie `st` por texto, solo editas `adaptarPagoExterno`, no cien archivos.

## Qué sigue

En el **Módulo 5** sumas comunicación **asíncrona**: eventos con Kafka y tiempo real con WebSockets, para que los servicios reaccionen sin bloquearse esperándose unos a otros.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa4-acl
pregunta: La capa anticorrupción (ACL) traduce el modelo externo de la pasarela. Si viene amt=7800000 en centavos, el monto interno es...
respuesta: 78000
tolerancia: 0
pista: Centavos a pesos: dividir por 100.
paso: El proveedor manda el monto en centavos.
paso: El ACL divide por 100: 7800000 / 100 = 78000.
```

```practica
id: sa4-concurrencia
pregunta: Al procesar 6 llamadas con p-map y concurrency: 2, ¿cuántas corren como máximo a la vez?
respuesta: 2
tolerancia: 0
pista: El límite de concurrencia lo marca el número.
paso: p-map lanza tareas pero no más del límite simultáneas.
paso: Con concurrency 2, nunca hay más de 2 a la vez.
```
