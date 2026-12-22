# Módulo 4: SNS y EventBridge: avisar a muchos a la vez

**Objetivo:** aprender a **publicar un evento una vez y que lo reciban varios**: con **SNS** (temas y suscripciones, con filtros) y con **EventBridge** (un bus de eventos con reglas que eligen a dónde va cada evento según su contenido).

Necesitas Docker, la AWS CLI v2 (capítulo 0) y `jq`, un programa pequeño para leer JSON (`brew install jq` en Mac, `sudo apt install jq` en Linux). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/eventos`. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Vienes de:** [Módulo 3: SQS: colas de mensajes](/curso/cloud/3).

**Sigues con:** [Módulo 5: IAM, STS y KMS: identidad, permisos y cifrado](/curso/cloud/5).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está.

`eventos/docker-compose.yml`

```yaml
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports:
      - "4566:4566"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

```bash
cd ~/labs/cloud/aurora/eventos
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
aws sts get-caller-identity --query Account --output text
```

```salida
000000000000
```

`000000000000` es la cuenta de Floci: la CLI y Floci se entienden y puedes seguir.

## Aprende construyendo

### Tema 1: SNS: temas y suscripciones · Básico · 45 min

#### Explicación

Con SQS (módulo 3) un mensaje lo recibe **un** consumidor. Pero a veces un hecho le importa a **varios**: cuando entra un pedido, hay que avisar a bodega, a facturación y al cliente. Si tu aplicación llamara a cada uno, tendría que conocerlos a todos y se rompería si uno cae.

**SNS** (*Simple Notification Service*) resuelve eso con el modelo **publicar y suscribirse**:

- Un **tema** (*topic*) es un canal con nombre. Quien tiene algo que contar **publica** en el tema y no sabe quién escucha.
- Una **suscripción** conecta un destino al tema: una cola SQS, una función Lambda, un correo, una URL web… Cada mensaje publicado se **copia a todas** las suscripciones. A esto se le llama **fan-out** (abanico).

El destino más habitual es una cola SQS: cada interesado tiene **su propia cola** y la consume a su ritmo, aunque otro esté caído. En este módulo suscribimos colas, que Floci soporta de punta a punta.

Cada tema tiene un **ARN** (`arn:aws:sns:us-east-1:000000000000:avisos`) y cada suscripción también. Para suscribir una cola necesitas el ARN de la cola, no su URL.

#### Ejemplos

```animacion
fl04-sns
```

![Captura real: se crea el tema avisos, se suscriben dos colas y un solo publish llega a las dos](./figures/m04-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Tema | Canal al que se publica sin conocer a los oyentes | El productor tendría que llamar a cada destino |
| Suscripción | Conecta un destino con el tema | Nadie recibe nada: publicar sin suscriptores no llega a ninguna parte |
| Cola por suscriptor | Cada oyente consume a su ritmo | Un consumidor lento o caído frenaría a los demás |
| ARN de la cola | Identifica el destino de la suscripción | `subscribe` no sabe a quién entregar |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear un tema**

```bash
t=$(aws sns create-topic --name avisos --query TopicArn --output text)
echo $t
aws sns list-topics --query 'Topics[].TopicArn' --output text
```

```salida
arn:aws:sns:us-east-1:000000000000:avisos
arn:aws:sns:us-east-1:000000000000:avisos
```

**Ejemplo 2 · Preparar dos colas y suscribirlas**

Cada cola se crea, se le pide su ARN y se suscribe al tema con el protocolo `sqs`:

```bash
qa=$(aws sqs create-queue --queue-name bodega --query QueueUrl --output text)
qb=$(aws sqs create-queue --queue-name facturacion --query QueueUrl --output text)
arna=$(aws sqs get-queue-attributes --queue-url $qa --attribute-names QueueArn --query Attributes.QueueArn --output text)
arnb=$(aws sqs get-queue-attributes --queue-url $qb --attribute-names QueueArn --query Attributes.QueueArn --output text)
aws sns subscribe --topic-arn $t --protocol sqs --notification-endpoint $arna --query 'length(SubscriptionArn)' --output text
aws sns subscribe --topic-arn $t --protocol sqs --notification-endpoint $arnb --query 'length(SubscriptionArn)' --output text
aws sns list-subscriptions-by-topic --topic-arn $t --query 'Subscriptions[].Protocol' --output text
```

```salida
78
78
sqs	sqs
```

`subscribe` devuelve el ARN de la suscripción (78 caracteres: lo medimos porque lleva un identificador distinto cada vez). El tema ya tiene dos suscripciones de tipo `sqs`.

**Ejemplo 3 · Publicar una vez, recibir dos veces**

```bash
aws sns publish --topic-arn $t --message "Pedido 1001 recibido" --subject "Nuevo pedido" --query 'length(MessageId)' --output text
aws sqs receive-message --queue-url $qa --query 'Messages[0].Body' --output text | jq -r '[.Type,.Subject,.Message] | @tsv'
aws sqs receive-message --queue-url $qb --query 'Messages[0].Body' --output text | jq -r '[.Type,.Subject,.Message] | @tsv'
```

```salida
36
Notification	Nuevo pedido	Pedido 1001 recibido
Notification	Nuevo pedido	Pedido 1001 recibido
```

Una sola publicación y **las dos colas tienen su copia**. Lo que SNS deja en la cola no es tu texto a secas sino un **sobre** JSON con `Type`, `Subject`, `Message`, la hora, una firma… Con `jq` sacamos las tres piezas que nos interesan. En el tema 2 verás cómo quitar el sobre.

**Ejemplo 4 · Publicar en un tema que no existe**

```bash
aws sns publish --topic-arn arn:aws:sns:us-east-1:000000000000:fantasma --message x 2>&1 | grep -o "Topic does not exist"
```

```salida
Topic does not exist
```

#### Comprueba que funciona

1. Crea un tema `alertas` y suscribe dos colas nuevas.
2. Publica un mensaje y comprueba que **ambas** colas lo reciben.
3. **Rompe y comprueba · 2 min:** predice qué pasa con los mensajes publicados **antes** de suscribir una cola nueva. Esa cola **no** los recibe: SNS solo copia a las suscripciones que existen en el momento de publicar. Compruébalo suscribiendo una tercera cola y mirando que está vacía.

**Si no ves eso:** si una cola no recibe el mensaje, comprueba con `list-subscriptions-by-topic` que la suscripción existe y que usaste el **ARN** de la cola (no la URL); si `jq` dice `parse error`, la cola estaba vacía y `receive-message` devolvió `None`.

### Tema 2: Filtros y entrega cruda · Intermedio · 45 min

#### Explicación

Por defecto cada suscriptor recibe **todo** lo que se publica. Pero a facturación no le importan los avisos de bodega. Para eso existen los **atributos de mensaje** y las **políticas de filtro**:

- Al publicar añades **atributos** (`tipo=urgente`, `region=norte`): metadatos separados del cuerpo.
- Cada suscripción puede tener una **`FilterPolicy`**: un JSON que dice «solo quiero los mensajes cuyo atributo `tipo` sea `urgente`». SNS entrega a esa suscripción **solo** lo que cumple.

Así un tema sirve a todos y cada uno se queda con lo suyo, sin que el productor sepa nada de los filtros.

El otro ajuste es **`RawMessageDelivery`**: con `true`, SNS entrega el cuerpo tal cual, **sin el sobre** JSON. Es lo cómodo cuando el consumidor solo quiere tu texto.

#### Ejemplos

```animacion
fl04-filtros
```

![Captura real: la cola con filtro tipo=urgente recibe solo el mensaje urgente mientras la otra recibe ambos](./figures/m04-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Atributos del mensaje | Datos para decidir sin abrir el cuerpo | El filtro no tiene en qué basarse |
| `FilterPolicy` | Cada suscriptor elige lo que le interesa | Todos reciben todo y descartan en código |
| `RawMessageDelivery` | Entrega el cuerpo sin sobre | Cada consumidor debe desenvolver el JSON |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos colas, una con filtro**

Partimos de un tema y dos colas nuevas. La de `urgentes` se suscribe con un filtro y entrega cruda; la de `todo` no filtra. Los atributos de la suscripción van en un archivo:

`eventos/filtro.json`

```json
{
  "FilterPolicy": "{\"tipo\":[\"urgente\"]}",
  "RawMessageDelivery": "true"
}
```

```bash
t2=$(aws sns create-topic --name incidentes --query TopicArn --output text)
qu=$(aws sqs create-queue --queue-name urgentes --query QueueUrl --output text)
qt=$(aws sqs create-queue --queue-name todo --query QueueUrl --output text)
arnu=$(aws sqs get-queue-attributes --queue-url $qu --attribute-names QueueArn --query Attributes.QueueArn --output text)
arnt=$(aws sqs get-queue-attributes --queue-url $qt --attribute-names QueueArn --query Attributes.QueueArn --output text)
aws sns subscribe --topic-arn $t2 --protocol sqs --notification-endpoint $arnu --attributes file://filtro.json --query 'length(SubscriptionArn)' --output text
aws sns subscribe --topic-arn $t2 --protocol sqs --notification-endpoint $arnt --query 'length(SubscriptionArn)' --output text
```

```salida
82
82
```

`FilterPolicy` es un JSON **dentro** de un JSON (por eso las comillas escapadas): usar un archivo evita errores de comillas en la terminal.

**Ejemplo 2 · Publicar con atributos**

Publicamos dos incidentes con distinto `tipo`:

```bash
aws sns publish --topic-arn $t2 --message "Respaldo lento" --message-attributes 'tipo={DataType=String,StringValue=normal}' --query 'length(MessageId)' --output text
aws sns publish --topic-arn $t2 --message "Base de datos caida" --message-attributes 'tipo={DataType=String,StringValue=urgente}' --query 'length(MessageId)' --output text
```

```salida
36
36
```

**Ejemplo 3 · Cada cola recibe lo suyo**

```bash
aws sqs receive-message --queue-url $qu --max-number-of-messages 10 --query 'Messages[].Body' --output text
aws sqs get-queue-attributes --queue-url $qt --attribute-names ApproximateNumberOfMessages --query Attributes.ApproximateNumberOfMessages --output text
```

```salida
Base de datos caida
2
```

`urgentes` recibió **solo** el mensaje urgente, y además con el cuerpo directo, sin sobre (`RawMessageDelivery`). `todo`, sin filtro, recibió los **2**.

**Ejemplo 4 · Ver y cambiar el filtro**

El filtro se lee y se cambia sin tocar la suscripción ni la cola:

```bash
sub=$(aws sns list-subscriptions-by-topic --topic-arn $t2 --query "Subscriptions[?contains(Endpoint,'urgentes')].SubscriptionArn" --output text)
aws sns get-subscription-attributes --subscription-arn $sub --query Attributes.FilterPolicy --output text
aws sns set-subscription-attributes --subscription-arn $sub --attribute-name FilterPolicy --attribute-value '{"tipo":["urgente","critico"]}' && echo cambiado
aws sns get-subscription-attributes --subscription-arn $sub --query Attributes.FilterPolicy --output text
```

```salida
{"tipo":["urgente"]}
cambiado
{"tipo":["urgente","critico"]}
```

#### Comprueba que funciona

1. Crea un tema con dos colas: una con filtro `region=norte` y otra sin filtro.
2. Publica dos mensajes, uno con `region=norte` y otro con `region=sur`, y comprueba qué recibe cada cola.
3. **Rompe y comprueba · 2 min:** predice qué pasa si publicas **sin** atributos hacia una cola con filtro. SNS no entrega el mensaje a esa cola: sin el atributo, la política no se cumple. Compruébalo publicando sin `--message-attributes`.

**Si no ves eso:** si la cola con filtro no recibe nada, revisa que el nombre del atributo y su valor coincidan **exactamente** (mayúsculas incluidas) con la política; si la cola con filtro recibe todo, la política no se guardó: léela con `get-subscription-attributes`.

### Tema 3: EventBridge: bus, reglas y destinos · Intermedio · 50 min

#### Explicación

SNS reparte a **todos** los suscriptores (con filtros opcionales). **EventBridge** va un paso más allá: piensa en **eventos** (hechos que ya ocurrieron, como «se creó un pedido de $250.000») y decide a dónde enviarlos mirando **dentro del evento**.

Sus piezas:

- **Evento**: un JSON con campos fijos: `source` (quién lo origina, p. ej. `tienda.pedidos`), `detail-type` (qué clase de hecho) y `detail` (los datos, libres).
- **Bus de eventos** (*event bus*): el canal por donde entran. Existe uno llamado `default`; puedes crear los tuyos.
- **Regla**: un **patrón** («eventos de `tienda.pedidos` con `total` mayor a 100000») más uno o varios **destinos**. Si el evento coincide con el patrón, se envía a los destinos.
- **Destino** (*target*): a dónde va el evento que coincidió: una cola, una función Lambda, una máquina de estados, un tema SNS…

La diferencia con SNS: aquí la lógica de «quién recibe qué» vive en **reglas que lees y cambias sin tocar al productor**, y el filtrado puede mirar cualquier campo de `detail`, no solo atributos.

#### Ejemplos

```animacion
fl04-eventbridge
```

![Captura real: se crea el bus tienda, una regla con patrón y destino cola, y de dos eventos solo llega el de total mayor a 100000](./figures/m04-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Bus | Canal donde entran los eventos de una aplicación | Todo se mezcla en el bus `default` |
| Patrón | Dice qué eventos interesan | La regla dejaría pasar todo o nada |
| Destino | A dónde va el evento que coincide | Una regla sin destino no hace nada |
| `put-events` | El productor publica el hecho | Nada entra al bus |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el bus y la regla**

El patrón es un JSON que se parece al evento y solo pone **lo que debe coincidir**: aquí, el origen y un total mayor a 100000:

`eventos/patron.json`

```json
{
  "source": ["tienda.pedidos"],
  "detail": { "total": [{ "numeric": [">", 100000] }] }
}
```

```bash
aws events create-event-bus --name tienda --query 'length(EventBusArn)' --output text
aws events put-rule --name pedidos-grandes --event-bus-name tienda --event-pattern file://patron.json --query 'length(RuleArn)' --output text
aws events list-rules --event-bus-name tienda --query 'Rules[].[Name,State]' --output text
```

```salida
54
65
pedidos-grandes	ENABLED
```

La regla queda `ENABLED` (activa). Aún no tiene destino.

**Ejemplo 2 · Conectar un destino**

Usamos una cola SQS como destino. `Id` es un nombre para el destino dentro de la regla:

```bash
qg=$(aws sqs create-queue --queue-name grandes --query QueueUrl --output text)
arng=$(aws sqs get-queue-attributes --queue-url $qg --attribute-names QueueArn --query Attributes.QueueArn --output text)
aws events put-targets --rule pedidos-grandes --event-bus-name tienda --targets "Id=cola-grandes,Arn=$arng" --query FailedEntryCount --output text
aws events list-targets-by-rule --rule pedidos-grandes --event-bus-name tienda --query 'Targets[].Id' --output text
```

```salida
0
cola-grandes
```

`FailedEntryCount` en `0` significa que el destino se conectó sin fallos.

**Ejemplo 3 · Enviar eventos y ver cuál pasa**

Mandamos dos eventos al bus con un solo `put-events`; el `detail` es un JSON escrito como texto:

`eventos/eventos.json`

```json
[
  {"EventBusName": "tienda", "Source": "tienda.pedidos", "DetailType": "pedido-creado", "Detail": "{\"pedido\": 1, \"total\": 50000}"},
  {"EventBusName": "tienda", "Source": "tienda.pedidos", "DetailType": "pedido-creado", "Detail": "{\"pedido\": 2, \"total\": 250000}"}
]
```

```bash
aws events put-events --entries file://eventos.json --query FailedEntryCount --output text
sleep 1
aws sqs receive-message --queue-url $qg --max-number-of-messages 10 --query 'Messages[].Body' --output text | jq -c '[.source, .["detail-type"], .detail]'
```

```salida
0
["tienda.pedidos","pedido-creado",{"pedido":2,"total":250000}]
```

Entraron dos eventos y **solo uno** llegó a la cola: el del pedido 2, de $250.000. El de $50.000 no cumple `total > 100000`, así que la regla lo ignoró. La cola recibe el evento completo, con su `source`, su `detail-type` y su `detail`.

**Ejemplo 4 · Desactivar y borrar**

Una regla se puede apagar sin borrarla:

```bash
aws events disable-rule --name pedidos-grandes --event-bus-name tienda
aws events list-rules --event-bus-name tienda --query 'Rules[].State' --output text
aws events enable-rule --name pedidos-grandes --event-bus-name tienda
aws events list-rules --event-bus-name tienda --query 'Rules[].State' --output text
```

```salida
DISABLED
ENABLED
```

#### Comprueba que funciona

1. Crea un bus `escuela` y una regla para eventos con `source` igual a `escuela.notas` y `detail.nota` mayor a 90.
2. Conéctale una cola como destino y envía tres eventos con notas 70, 95 y 100.
3. **Rompe y comprueba · 2 min:** predice qué pasa si envías un evento a un bus que no existe. `put-events` no lanza error, pero devuelve `FailedEntryCount` en `1` y el evento se pierde. Compruébalo con `--event-bus-name fantasma` y revisa siempre ese contador.

**Si no ves eso:** si ningún evento llega a la cola, prueba el patrón con `test-event-pattern` (tema 4) y revisa que la regla está `ENABLED` y que el destino aparece en `list-targets-by-rule`; si `put-events` da `FailedEntryCount` mayor que 0, mira `Entries[].ErrorMessage` en la respuesta.

### Tema 4: Patrones de eventos y reglas programadas · Experto · 45 min

#### Explicación

El poder de EventBridge está en los **patrones**. Un patrón es un JSON que se compara con el evento; cada campo del patrón lleva una **lista de valores aceptados**. Reglas del juego:

- Dentro de la lista, basta que coincida **uno** (`"pais": ["CO", "MX"]` es «CO o MX»).
- Entre campos distintos deben coincidir **todos** (y).
- Campos que no mencionas, no importan.
- Además de valores exactos hay **operadores**: `{"prefix": "PAG"}` (empieza con), `{"anything-but": ["CANCELADO"]}` (todo menos), `{"numeric": [">=", 100, "<", 500]}` (rango), `{"exists": false}` (el campo no está).

Antes de conectar un patrón a producción conviene **probarlo**: `aws events test-event-pattern` toma un patrón y un evento y responde `true` o `false`, sin crear nada.

Además de reaccionar a eventos, una regla puede dispararse **por reloj** con una **expresión de programación**: `rate(5 minutes)` (cada 5 minutos) o `cron(0 8 * * ? *)` (todos los días a las 8:00 UTC). Es la forma de AWS de decir «ejecuta esto periódicamente».

#### Ejemplos

```animacion
fl04-patrones
```

![Captura real: el mismo evento probado contra cuatro patrones, con resultados true y false](./figures/m04-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `test-event-pattern` | Prueba un patrón sin crear reglas | Descubres el error en producción |
| Operadores (`prefix`, `numeric`…) | Filtran más allá de la igualdad exacta | Tendrías que listar cada valor posible |
| Lista de valores | Expresa «o» dentro de un campo | Se necesitaría una regla por valor |
| `rate` / `cron` | Dispara una regla por reloj | Habría que ejecutar la tarea desde fuera |

Más ejemplos, de a un escalón:

Todos los ejemplos usan este evento, guardado en un archivo:

`eventos/evento.json`

```json
{
  "id": "1",
  "account": "000000000000",
  "source": "tienda.pedidos",
  "time": "2026-01-01T00:00:00Z",
  "region": "us-east-1",
  "resources": [],
  "detail-type": "pedido-creado",
  "detail": { "estado": "PAGADO", "pais": "CO", "total": 250 }
}
```

**Ejemplo 1 · Coincidencia exacta y lista**

```bash
aws events test-event-pattern --event-pattern '{"detail":{"pais":["CO","MX"]}}' --event file://evento.json --query Result
aws events test-event-pattern --event-pattern '{"detail":{"pais":["AR","PE"]}}' --event file://evento.json --query Result
```

```salida
true
false
```

`CO` está en la lista `["CO","MX"]`, así que coincide; `["AR","PE"]` no incluye `CO`.

**Ejemplo 2 · Operadores**

```bash
aws events test-event-pattern --event-pattern '{"detail":{"estado":[{"prefix":"PAG"}]}}' --event file://evento.json --query Result
aws events test-event-pattern --event-pattern '{"detail":{"estado":[{"anything-but":["PAGADO"]}]}}' --event file://evento.json --query Result
aws events test-event-pattern --event-pattern '{"detail":{"total":[{"numeric":[">=",100,"<",200]}]}}' --event file://evento.json --query Result
```

```salida
true
false
false
```

`PAGADO` empieza con `PAG` (verdadero); `anything-but PAGADO` lo excluye (falso); y 250 no está entre 100 y 200 (falso).

**Ejemplo 3 · Todos los campos deben coincidir; el «o» se escribe con `$or`**

```bash
aws events test-event-pattern --event-pattern '{"detail":{"pais":["CO"],"estado":["CANCELADO"]}}' --event file://evento.json --query Result
aws events test-event-pattern --event-pattern '{"$or":[{"detail":{"estado":["CANCELADO"]}},{"detail":{"pais":["CO"]}}]}' --event file://evento.json --query Result
aws events test-event-pattern --event-pattern '{"detail":{"descuento":[{"exists":false}]}}' --event file://evento.json --query Result
```

```salida
false
true
true
```

El primero falla: el país coincide, pero el estado no, y **todos** deben coincidir. Con `$or` basta una de las dos ramas. Y `exists: false` acepta eventos que **no** traen el campo `descuento`.

**Ejemplo 4 · Una regla programada**

Una regla con reloj no tiene patrón sino expresión de programación:

```bash
aws events put-rule --name cada-cinco --schedule-expression "rate(5 minutes)" --query 'length(RuleArn)' --output text
aws events describe-rule --name cada-cinco --query '[ScheduleExpression,State]' --output text
aws events put-rule --name cada-dia --schedule-expression "cron(0 8 * * ? *)" --query 'length(RuleArn)' --output text
aws events list-rules --query 'Rules[].[Name,ScheduleExpression]' --output text | sort
```

```salida
53
rate(5 minutes)	ENABLED
51
cada-cinco	rate(5 minutes)
cada-dia	cron(0 8 * * ? *)
```

Las reglas programadas quedan registradas con su expresión. Se usan para tareas periódicas: conectando un destino (una función Lambda en el módulo 7), se ejecuta sola cada intervalo.

#### Comprueba que funciona

1. Escribe un patrón que acepte eventos de `tienda.pedidos` con `estado` que **empiece** con `PAG` y `total` mayor a 100, y pruébalo con `test-event-pattern`.
2. Modifica el evento (cambia el `total` a 50) y comprueba que el resultado pasa a `false`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si el patrón no es un JSON válido (por ejemplo, con una coma de más). `test-event-pattern` lo rechaza con `InvalidEventPatternException`. Por eso conviene probar siempre el patrón antes de crear la regla.

**Si no ves eso:** si `test-event-pattern` da `false` y esperabas `true`, recuerda que los valores del patrón van **siempre en lista** (`["CO"]`, no `"CO"`) y que los números se comparan con `numeric`, no como texto; si un campo no coincide, revisa que está dentro de `detail` y no en el primer nivel.

**Para ir más allá:** [Guía de SNS](https://docs.aws.amazon.com/sns/latest/dg/welcome.html) · [Filtrado de mensajes en SNS](https://docs.aws.amazon.com/sns/latest/dg/sns-message-filtering.html) · [Guía de EventBridge](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html) · [Patrones de eventos](https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-event-patterns.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl4-sns
pregunta: SNS sigue el modelo...
opciones:
- Cola punto a punto
- [x] Publicación/suscripción: un mensaje llega a MUCHOS suscriptores a la vez
- Base de datos
- Balanceo de carga
pista: Pub/Sub: uno publica, muchos reciben.
paso: SQS entrega a un consumidor; SNS difunde.
paso: SNS publica a todos los suscriptores de un tema.
```

```practica
id: cl4-eventbridge
pregunta: EventBridge se diferencia de SNS en que...
opciones:
- No entrega eventos
- [x] Enruta eventos por REGLAS según su contenido hacia distintos destinos
- Solo envía correos
- Es una base de datos
pista: Bus de eventos con reglas de enrutado.
paso: SNS difunde a sus suscriptores por igual.
paso: EventBridge filtra y enruta según patrones del evento.
```
