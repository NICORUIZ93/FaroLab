# Módulo 9: Observabilidad

**Vienes de:** [Módulo 8: Contenedores y despliegue en la nube](/curso/stack-aurora/8).

**Sigues con:** [Módulo 10: Frontend con React](/curso/stack-aurora/10).

Tus servicios ya corren en la nube. Cuando algo va mal a las 3 de la mañana, ¿cómo sabes **qué** servicio falló y **por qué**? La **observabilidad** es poder responder eso desde fuera, con tres señales: **logs** (qué pasó), **métricas** (cuánto y qué tan rápido) y **trazas** (el recorrido de una petición por varios servicios). Aquí las produces las tres, de verdad.

**Necesitas:** cualquiera de los servicios anteriores. Usamos `pino` para logs y `prom-client` para métricas.

**Al terminar podrás:**
- Emitir logs estructurados en JSON, listos para buscar y filtrar.
- Exponer métricas que un sistema como Prometheus puede recoger.
- Correlacionar el recorrido de una petición con un identificador único.

## Aprende construyendo

### Tema 1: Logs estructurados · Experto · 45 min

#### Explicación

Un `console.log("pedido creado")` sirve en tu máquina, pero en producción, con millones de líneas, no puedes buscar ni filtrar texto suelto. Un **log estructurado** es un objeto JSON con campos (`servicio`, `pedido`, `nivel`): la plataforma lo indexa y puedes buscar "todos los errores del servicio de pagos del último día". Con `pino` logueas objetos y eliges el nivel (`info`, `error`), que viaja como número (`30` info, `50` error) para filtrar rápido.

#### Ejemplos

Dos eventos, uno normal y uno de error, como JSON:

```mermaid
flowchart LR
  A["log.info(objeto)"] --> J["línea JSON con campos"]
  J --> P["plataforma: busca y filtra por campo"]
```

```ts
const log = pino({ base: { servicio: 'aurora-pedidos' } });
log.info({ pedido: 'P-001', monto: 45000 }, 'pedido creado');
log.error({ pedido: 'P-002', err: 'pago rechazado' }, 'fallo al cobrar');
```

```salida
{"level":30,"servicio":"aurora-pedidos","pedido":"P-001","monto":45000,"msg":"pedido creado"}
{"level":50,"servicio":"aurora-pedidos","pedido":"P-002","err":"pago rechazado","msg":"fallo al cobrar"}
```

#### Comprueba que funciona

Cada evento salió como un objeto con campos nombrados y su nivel (`30` normal, `50` error). Sobre eso, la plataforma de logs filtra "dame todos los `level:50` del `servicio:aurora-pedidos`" al instante, algo imposible con texto plano.

### Tema 2: Métricas · Experto · 45 min

#### Explicación

Los logs cuentan eventos individuales; las **métricas** cuentan agregados: cuántos pedidos por minuto, cuántos aprobados vs rechazados, cuánto tardan. Tu servicio expone un endpoint `/metrics` en un formato que **Prometheus** recoge cada cierto tiempo y guarda como series en el tiempo, para graficar y alertar. Con `prom-client`, un **contador** con etiquetas (`estado`) te da justo esos números.

#### Ejemplos

Contamos pedidos por estado y leemos la salida que recoge Prometheus:

```mermaid
flowchart LR
  S["Servicio incrementa contador"] --> M["/metrics"]
  M -->|cada 15s| PR["Prometheus guarda la serie"]
  PR --> G["gráficas y alertas"]
```

```ts
const pedidos = new client.Counter({ name: 'pedidos_total', help: 'pedidos procesados', labelNames: ['estado'] });
pedidos.inc({ estado: 'aprobado' });
pedidos.inc({ estado: 'aprobado' });
pedidos.inc({ estado: 'rechazado' });
```

```salida
pedidos_total{estado="aprobado"} 2
pedidos_total{estado="rechazado"} 1
```

#### Comprueba que funciona

El endpoint reporta `2` aprobados y `1` rechazado con el formato exacto que Prometheus entiende. Con eso puedes graficar la tasa de rechazo y disparar una alerta si sube de cierto umbral, sin leer un solo log.

### Tema 3: Trazas correlacionadas · Experto · 40 min

#### Explicación

Una petición atraviesa varios servicios (gateway → pedidos → pagos). Si cada uno loguea por su lado, no puedes seguir **una** petición entre todos. La solución es un **identificador de correlación** (request-id): se genera al entrar, viaja en cada llamada y se incluye en cada log. Así filtras por ese id y ves el recorrido completo. Es la idea base de las trazas distribuidas (OpenTelemetry formaliza esto con *spans* y lo manda a herramientas como Jaeger o Dynatrace).

#### Ejemplos

El mismo `reqId` aparece en los logs de los tres servicios:

```mermaid
flowchart LR
  R["reqId=005848d0"] --> G["gateway"]
  G --> P["pedidos"]
  P --> PA["pagos"]
  G -.mismo reqId.-> L["logs"]
  P -.mismo reqId.-> L
  PA -.mismo reqId.-> L
```

```ts
const reqId = randomUUID().slice(0, 8);
const log = base.child({ reqId });   // todo log de esta petición lleva el reqId
log.info({ servicio: 'gateway' }, 'recibe POST /pedidos');
log.info({ servicio: 'pedidos' }, 'crea pedido P-001');
log.info({ servicio: 'pagos' }, 'cobra 45000');
```

```salida
{"level":30,"reqId":"005848d0","servicio":"gateway","msg":"recibe POST /pedidos"}
{"level":30,"reqId":"005848d0","servicio":"pedidos","msg":"crea pedido P-001"}
{"level":30,"reqId":"005848d0","servicio":"pagos","msg":"cobra 45000"}
```

#### Comprueba que funciona

Los tres logs comparten `reqId: "005848d0"`. Filtrando por ese id reconstruyes el viaje completo de la petición: entró por el gateway, creó el pedido y cobró, todo en orden. Cuando un cobro falla, ese id te lleva directo a qué servicio y en qué paso se rompió.

## Qué sigue

En el **Módulo 10** pasas al **frontend**: construyes la interfaz web con React que consume estos servicios, con su estado y sus llamadas a la API.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa9-log
pregunta: Un log estructurado (pino) se emite como...
opciones:
- Texto plano suelto
- [x] Un objeto JSON con campos (servicio, nivel), fácil de buscar y filtrar
- Una imagen
- Un número
pista: Campos nombrados, no texto libre.
paso: El texto plano no se puede filtrar por campo.
paso: El JSON estructurado permite buscar por servicio y nivel.
```

```practica
id: sa9-reqid
pregunta: Para seguir UNA petición a través de gateway, pedidos y pagos en los logs, se propaga un...
texto: request-id
texto: reqId
pista: Un id de correlación compartido.
paso: Cada servicio loguea por su lado.
paso: El request-id común une los logs de esa misma petición.
```
