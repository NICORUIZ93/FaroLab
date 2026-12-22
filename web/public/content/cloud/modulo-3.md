# Módulo 3: SQS: colas de mensajes

**Objetivo:** aprender **SQS**, el servicio de colas de AWS: enviar, recibir y borrar mensajes, entender el tiempo de visibilidad, manejar los mensajes que fallan con una cola de mensajes muertos (DLQ) y usar colas FIFO cuando el orden y los duplicados importan.

Necesitas Docker y la AWS CLI (capítulo 0). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/sqs`. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Vienes de:** [Módulo 2: DynamoDB: bases de datos que escalan](/curso/cloud/2).

**Sigues con:** [Módulo 4: SNS y EventBridge: avisar a muchos a la vez](/curso/cloud/4).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está.

`sqs/docker-compose.yml`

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
cd ~/labs/cloud/aurora/sqs
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
aws sts get-caller-identity --query Account --output text
```

```salida
000000000000
```

`000000000000` es la cuenta de Floci: la CLI y Floci se entienden y puedes seguir.

> **Si `aws sqs …` dice `InvalidClientTokenId`:** la CLI no está usando el endpoint de Floci y está llamando a la AWS real. Usa la **AWS CLI v2** (`aws --version` debe empezar por `aws-cli/2`) y comprueba que `AWS_ENDPOINT_URL` está exportada en esa terminal.

## Aprende construyendo

### Tema 1: Colas y mensajes: enviar, recibir y borrar · Básico · 45 min

#### Explicación

Una **cola** es una fila de mensajes entre dos partes que no tienen por qué estar vivas a la vez. El **productor** deja mensajes; el **consumidor** los recoge cuando puede. Sirve para desacoplar: si tu tienda recibe 500 pedidos en un minuto pero el programa que los procesa solo puede con 50, la cola los guarda y el consumidor los toma a su ritmo, sin perder ninguno.

SQS (*Simple Queue Service*) trabaja con tres operaciones:

- **`send-message`** deja un mensaje (texto de hasta 256 KB) en la cola.
- **`receive-message`** pide mensajes. SQS **no los quita**: los esconde un rato y te da un **`ReceiptHandle`**, un recibo que identifica *esta* recepción.
- **`delete-message`** borra el mensaje usando ese recibo. Solo borrando le dices a SQS «ya lo procesé».

Esa separación entre recibir y borrar es la idea central de SQS: si tu programa se cae a mitad de procesar, nunca llegó a borrar, y el mensaje reaparece para otro intento. Por eso SQS garantiza **«al menos una vez»**: un mensaje puede llegar más de una vez, así que procesarlo dos veces no debe romper nada.

Una cola se identifica por su **URL** (`http://localhost:4566/000000000000/pedidos`) y por su **ARN**, el nombre único global (`arn:aws:sqs:us-east-1:000000000000:pedidos`). Casi todos los comandos piden la URL.

#### Ejemplos

```animacion
fl03-mensajes
```

![Captura real: se crea la cola pedidos, se envía un mensaje, se recibe con su atributo y se borra](./figures/m03-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| URL de la cola | Es la dirección a la que apuntan todos los comandos | La CLI no sabe a qué cola hablar |
| `ReceiptHandle` | Identifica una recepción concreta para poder borrarla | No puedes confirmar que ya procesaste el mensaje |
| `delete-message` | Confirma el trabajo terminado | El mensaje reaparece y se procesa otra vez |
| Atributos del mensaje | Metadatos (origen, tipo) sin abrir el cuerpo | Hay que meter todo dentro del texto |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear la cola**

`create-queue` devuelve la URL; `list-queues` muestra todas. Guardamos la URL en una variable para no repetirla:

```bash
q=$(aws sqs create-queue --queue-name pedidos --query QueueUrl --output text)
echo $q
aws sqs list-queues --query QueueUrls --output text
```

```salida
http://localhost:4566/000000000000/pedidos
http://localhost:4566/000000000000/pedidos
```

**Ejemplo 2 · Enviar un mensaje con atributos**

El cuerpo es texto libre (aquí un JSON). Los atributos llevan nombre, tipo (`String`, `Number`) y valor:

```bash
aws sqs send-message --queue-url $q --message-body '{"pedido":1}' --message-attributes 'origen={DataType=String,StringValue=web}' --query MD5OfMessageBody --output text
aws sqs get-queue-attributes --queue-url $q --attribute-names ApproximateNumberOfMessages --query Attributes
```

```salida
bf4a8828bcb9feaeeb95c023d9c2fcc4
{
    "ApproximateNumberOfMessages": "1"
}
```

El `MD5OfMessageBody` es la huella del cuerpo: sirve para comprobar que llegó intacto. `ApproximateNumberOfMessages` dice cuántos mensajes esperan (es «aproximado» porque en AWS real la cifra tarda un instante en actualizarse).

**Ejemplo 3 · Recibir**

`--attribute-names All` pide también los metadatos de SQS, como cuántas veces se ha recibido ya:

```bash
m=$(aws sqs receive-message --queue-url $q --message-attribute-names All --attribute-names All --query 'Messages[0].[Body,MessageAttributes.origen.StringValue,Attributes.ApproximateReceiveCount,ReceiptHandle]' --output text)
echo "$m" | cut -f1-3
aws sqs get-queue-attributes --queue-url $q --attribute-names ApproximateNumberOfMessages ApproximateNumberOfMessagesNotVisible --query Attributes
```

```salida
{"pedido":1}	web	1
{
    "ApproximateNumberOfMessages": "0",
    "ApproximateNumberOfMessagesNotVisible": "1"
}
```

El mensaje **no se ha borrado**: ahora está «no visible» (escondido). Nadie más lo recibirá mientras dure su tiempo de visibilidad (30 s por defecto, tema 2).

**Ejemplo 4 · Borrar con el recibo**

Del paso anterior guardamos el recibo (`ReceiptHandle`, cuarta columna). Con él borramos:

```bash
r=$(echo "$m" | cut -f4)
aws sqs delete-message --queue-url $q --receipt-handle "$r" && echo borrado
aws sqs get-queue-attributes --queue-url $q --attribute-names ApproximateNumberOfMessages ApproximateNumberOfMessagesNotVisible --query Attributes
```

```salida
borrado
{
    "ApproximateNumberOfMessages": "0",
    "ApproximateNumberOfMessagesNotVisible": "0"
}
```

Ahora sí: ni esperando ni escondido. El mensaje desapareció para siempre.

#### Comprueba que funciona

1. Crea una cola `avisos`, envía tres mensajes y comprueba con `get-queue-attributes` que hay tres esperando.
2. Recíbelos con `--max-number-of-messages 10` y cuenta cuántos llegan.
3. **Rompe y comprueba · 2 min:** predice qué pasa si recibes un mensaje y **no** lo borras: tras vencer su tiempo de visibilidad vuelve a estar disponible, con `ApproximateReceiveCount` en 2. Eso es lo que protege tus mensajes cuando un consumidor se cae.

**Si no ves eso:** si `receive-message` no devuelve nada y la cola dice tener mensajes, están «no visibles» por una recepción anterior (espera su tiempo de visibilidad); si `send-message` falla con `QueueDoesNotExist`, revisa que la URL de `$q` sea la de la cola correcta.

### Tema 2: Tiempo de visibilidad, retrasos y envíos en lote · Intermedio · 50 min

#### Explicación

El **tiempo de visibilidad** (*visibility timeout*) es la cantidad de segundos que un mensaje permanece escondido tras recibirlo. Es tu plazo para procesarlo y borrarlo. Si vence antes de que borres, SQS asume que el consumidor falló y devuelve el mensaje a la cola.

- Muy corto: el mensaje reaparece mientras aún lo estás procesando y alguien lo procesa por duplicado.
- Muy largo: si el consumidor se cae, el mensaje tarda mucho en reintentarse.

Regla práctica: ponlo en **un poco más que lo que tarda tu procesamiento más lento**. Se fija en la cola y se puede cambiar por recepción con `--visibility-timeout`.

Otras tres herramientas:

- **Retraso (`--delay-seconds`)**: el mensaje existe pero nadie puede recibirlo hasta pasados N segundos. Útil para «recuérdame en 5 minutos».
- **Lotes (`send-message-batch`)**: hasta 10 mensajes en una sola llamada, más barato y rápido.
- **Sondeo largo (`--wait-time-seconds`)**: en vez de devolver vacío al instante, `receive-message` espera hasta N segundos a que llegue algo. Reduce llamadas vacías (y su costo en AWS real).

#### Ejemplos

```animacion
fl03-visibilidad
```

![Captura real: un mensaje recibido con visibilidad corta vuelve a la cola, el retraso lo esconde y el lote envía dos mensajes](./figures/m03-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Visibility timeout | Da un plazo para procesar antes de reintentar | Sin él dos consumidores tomarían el mismo mensaje a la vez |
| `--delay-seconds` | Pospone la entrega | Habría que programar el aplazamiento aparte |
| `send-message-batch` | Envía hasta 10 mensajes de una vez | Diez llamadas en lugar de una |
| Sondeo largo | Espera en vez de preguntar sin parar | Muchas respuestas vacías |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Un mensaje que reaparece**

Creamos una cola con visibilidad de 1 segundo, recibimos sin borrar y esperamos:

```bash
q2=$(aws sqs create-queue --queue-name rapida --attributes VisibilityTimeout=1 --query QueueUrl --output text)
aws sqs send-message --queue-url $q2 --message-body tarea1 --query 'length(MessageId)' --output text
aws sqs receive-message --queue-url $q2 --query 'Messages[0].Body' --output text
aws sqs receive-message --queue-url $q2 --query 'Messages[0].Body' --output text
sleep 2
aws sqs receive-message --queue-url $q2 --attribute-names All --query 'Messages[0].[Body,Attributes.ApproximateReceiveCount]' --output text
```

```salida
36
tarea1
None
tarea1	2
```

Primera recepción: llega. Segunda, enseguida: `None` (escondido). Tras 2 segundos: reaparece, ya con **2** recepciones. Así funciona el reintento automático.

**Ejemplo 2 · Un mensaje retrasado**

```bash
aws sqs send-message --queue-url $q --message-body tarde --delay-seconds 30 --query 'length(MessageId)' --output text
aws sqs get-queue-attributes --queue-url $q --attribute-names ApproximateNumberOfMessages ApproximateNumberOfMessagesDelayed --query Attributes
aws sqs receive-message --queue-url $q --query 'Messages[0].Body' --output text
```

```salida
36
{
    "ApproximateNumberOfMessages": "0",
    "ApproximateNumberOfMessagesDelayed": "1"
}
None
```

El mensaje cuenta como «retrasado», no como disponible, y `receive-message` no lo ve hasta que pasen los 30 segundos.

**Ejemplo 3 · Enviar en lote**

Cada entrada lleva un `Id` propio (solo sirve para reconocerla en la respuesta):

```bash
aws sqs purge-queue --queue-url $q && echo vacia
aws sqs send-message-batch --queue-url $q --entries Id=1,MessageBody=a Id=2,MessageBody=b Id=3,MessageBody=c --query 'length(Successful)'
aws sqs receive-message --queue-url $q --max-number-of-messages 10 --wait-time-seconds 1 --query 'length(Messages)'
```

```salida
vacia
3
3
```

`purge-queue` vacía la cola entera (en AWS real solo se permite una vez por minuto). Tres mensajes en una llamada; y `--max-number-of-messages 10` los recibe juntos, esperando hasta 1 segundo por si llegan más.

**Ejemplo 4 · Cambiar la visibilidad de un mensaje en curso**

Si tu proceso necesita más tiempo, amplía el plazo de *ese* mensaje sin recibirlo de nuevo:

```bash
r2=$(aws sqs receive-message --queue-url $q2 --query 'Messages[0].ReceiptHandle' --output text)
aws sqs change-message-visibility --queue-url $q2 --receipt-handle "$r2" --visibility-timeout 60 && echo ampliado
aws sqs get-queue-attributes --queue-url $q2 --attribute-names ApproximateNumberOfMessagesNotVisible --query Attributes.ApproximateNumberOfMessagesNotVisible --output text
```

```salida
ampliado
1
```

#### Comprueba que funciona

1. Crea una cola con `VisibilityTimeout=2`, envía un mensaje y demuestra que reaparece sin borrarlo.
2. Envía cinco mensajes con un solo `send-message-batch` y recíbelos todos con una llamada.
3. **Rompe y comprueba · 2 min:** predice qué pasa si envías 11 entradas en un lote. SQS limita a 10 entradas: la llamada falla con `TooManyEntriesInBatchRequest`. Divide en lotes de 10.

**Si no ves eso:** si el mensaje no reaparece, espera un segundo más que el tiempo de visibilidad; si `purge-queue` dice `PurgeQueueInProgress`, en AWS real hay que esperar un minuto entre purgas.

### Tema 3: Mensajes que fallan: cola de mensajes muertos (DLQ) · Intermedio · 50 min

#### Explicación

Hay mensajes que **nunca** se podrán procesar: un JSON roto, un pedido de un cliente que ya no existe. Con el reintento automático de SQS, ese mensaje «veneno» reaparecería para siempre, gastando tiempo en cada vuelta y tapando a los buenos.

La solución es una **cola de mensajes muertos** (*dead-letter queue*, **DLQ**): una cola normal que recibe los mensajes que fallaron demasiadas veces. La conectas con una **política de redirección** (`RedrivePolicy`) en la cola principal con dos datos:

- `deadLetterTargetArn`: el ARN de la DLQ.
- `maxReceiveCount`: cuántas recepciones se toleran antes de mover el mensaje.

Pasado ese número, SQS lo traslada solo a la DLQ. Allí no estorba y puedes inspeccionarlo, arreglar el fallo y reenviarlo. Una DLQ con mensajes es una **alarma**: algo falla en tu código.

#### Ejemplos

```animacion
fl03-dlq
```

![Captura real: el mensaje venenoso se recibe dos veces y, a la tercera, ya no está en la cola principal sino en la DLQ](./figures/m03-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| DLQ | Aparta los mensajes que no se pueden procesar | El mensaje veneno se reintenta eternamente |
| `maxReceiveCount` | Define cuántos intentos se toleran | Se mueve demasiado pronto o nunca |
| `deadLetterTargetArn` | Dice a dónde mover los fallidos | SQS no sabe qué cola es la DLQ |
| ARN de la cola | Nombre único que identifica la DLQ | La URL no sirve: la política pide el ARN |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear la DLQ y leer su ARN**

La DLQ es una cola cualquiera. Lo único especial es que otra apunta a ella:

```bash
dlq=$(aws sqs create-queue --queue-name ordenes-dlq --query QueueUrl --output text)
darn=$(aws sqs get-queue-attributes --queue-url $dlq --attribute-names QueueArn --query Attributes.QueueArn --output text)
echo $darn
```

```salida
arn:aws:sqs:us-east-1:000000000000:ordenes-dlq
```

**Ejemplo 2 · La cola principal con su política**

`RedrivePolicy` es un JSON dentro de un JSON (por eso las comillas escapadas). Archivo `redrive.json` con los atributos:

`sqs/atributos.json`

```json
{
  "VisibilityTimeout": "1",
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:us-east-1:000000000000:ordenes-dlq\",\"maxReceiveCount\":\"2\"}"
}
```

```bash
q3=$(aws sqs create-queue --queue-name ordenes --attributes file://atributos.json --query QueueUrl --output text)
aws sqs get-queue-attributes --queue-url $q3 --attribute-names RedrivePolicy --query Attributes.RedrivePolicy --output text
```

```salida
{"deadLetterTargetArn":"arn:aws:sqs:us-east-1:000000000000:ordenes-dlq","maxReceiveCount":"2"}
```

Visibilidad de 1 segundo (para no esperar en la práctica) y `maxReceiveCount` de 2: el mensaje se tolera dos veces.

**Ejemplo 3 · Un mensaje veneno viaja a la DLQ**

Enviamos un mensaje, lo recibimos **sin borrarlo** tres veces (simulando un consumidor que siempre falla):

```bash
aws sqs send-message --queue-url $q3 --message-body venenoso --query 'length(MessageId)' --output text
for i in 1 2 3; do aws sqs receive-message --queue-url $q3 --query 'Messages[0].Body' --output text; sleep 2; done
```

```salida
36
venenoso
venenoso
None
```

Las dos primeras veces llega; a la tercera ya **no** está en la cola principal.

**Ejemplo 4 · Encontrarlo en la DLQ**

```bash
aws sqs get-queue-attributes --queue-url $q3 --attribute-names ApproximateNumberOfMessages --query Attributes
aws sqs receive-message --queue-url $dlq --query 'Messages[0].Body' --output text
```

```salida
{
    "ApproximateNumberOfMessages": "0"
}
venenoso
```

La cola principal quedó vacía y el mensaje está en `ordenes-dlq`, intacto. Desde allí puedes inspeccionarlo con calma.

#### Comprueba que funciona

1. Crea una DLQ y una cola principal con `maxReceiveCount` de 3.
2. Envía un mensaje, recíbelo tres veces sin borrarlo y confirma que acaba en la DLQ.
3. **Rompe y comprueba · 2 min:** predice qué pasa si ahora recibes **y borras** el mensaje en el primer intento. Nunca llega a la DLQ: la DLQ solo recibe mensajes que **fallan** (se reciben sin borrar). Un consumidor que procesa bien jamás la llena.

**Si no ves eso:** si el mensaje no aparece en la DLQ, comprueba que el ARN de `RedrivePolicy` es el de la DLQ (no su URL) y que esperaste más que el tiempo de visibilidad entre recepciones; si `create-queue` da `InvalidAttributeValue`, el JSON de `RedrivePolicy` está mal escapado (usa un archivo, como arriba).

### Tema 4: Colas FIFO: orden y sin duplicados · Experto · 45 min

#### Explicación

Las colas **estándar** (las que usaste hasta ahora) son muy rápidas pero **no garantizan el orden** y pueden entregar un mensaje más de una vez. Para muchos casos está bien. Pero hay trabajos donde el orden importa («crear cuenta» antes que «cerrar cuenta») o duplicar es grave («cobrar»).

Para esos casos están las colas **FIFO** (*first in, first out*), cuyo nombre **debe terminar en `.fifo`**. Dan dos garantías:

- **Orden**: los mensajes de un mismo **grupo** (`--message-group-id`) salen en el orden en que entraron. Grupos distintos pueden procesarse en paralelo.
- **Sin duplicados**: si envías el mismo mensaje dos veces dentro de 5 minutos, solo entra uno. SQS reconoce el duplicado por un **identificador de deduplicación**, que puedes dar tú (`--message-deduplication-id`) o dejar que SQS lo calcule del contenido (`ContentBasedDeduplication`).

El precio: menos rendimiento que una cola estándar. Se usa FIFO solo donde hace falta.

#### Ejemplos

```animacion
fl03-fifo
```

![Captura real: dos mensajes iguales enviados a una cola FIFO se reducen a uno y los mensajes salen en orden dentro del grupo](./figures/m03-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Nombre `.fifo` | Marca la cola como FIFO | `FifoQueue=true` falla con otro nombre |
| `message-group-id` | Agrupa los mensajes que deben ir en orden | `send-message` a una FIFO se rechaza |
| Deduplicación | Descarta repetidos en 5 minutos | Un reintento del productor duplicaría el cobro |
| `ContentBasedDeduplication` | Calcula la huella desde el cuerpo | Hay que inventar un identificador por mensaje |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear una cola FIFO**

```bash
f=$(aws sqs create-queue --queue-name cobros.fifo --attributes FifoQueue=true,ContentBasedDeduplication=true --query QueueUrl --output text)
echo $f
```

```salida
http://localhost:4566/000000000000/cobros.fifo
```

**Ejemplo 2 · Duplicados descartados**

Enviamos dos veces el mismo cuerpo al mismo grupo:

```bash
aws sqs send-message --queue-url $f --message-body cobro-100 --message-group-id cliente-ana --query 'length(MessageId)' --output text
aws sqs send-message --queue-url $f --message-body cobro-100 --message-group-id cliente-ana --query 'length(MessageId)' --output text
aws sqs get-queue-attributes --queue-url $f --attribute-names ApproximateNumberOfMessages --query Attributes
```

```salida
36
36
{
    "ApproximateNumberOfMessages": "1"
}
```

Las dos llamadas responden con éxito (SQS no avisa del duplicado), pero **solo hay un mensaje**. Un productor que reintenta por error de red no cobra dos veces.

**Ejemplo 3 · Orden dentro del grupo**

Mensajes distintos del mismo grupo salen en orden:

```bash
for n in uno dos tres; do aws sqs send-message --queue-url $f --message-body $n --message-group-id cliente-ana --query 'length(MessageId)' --output text; done
aws sqs receive-message --queue-url $f --max-number-of-messages 10 --query 'Messages[].Body' --output text
```

```salida
36
36
36
cobro-100	uno	dos	tres
```

Salen en el orden de envío: el primero (`cobro-100`) y luego `uno`, `dos`, `tres`.

**Ejemplo 4 · Una cola FIFO exige grupo**

```bash
aws sqs send-message --queue-url $f --message-body sin-grupo 2>&1 | grep -o MissingParameter
```

```salida
MissingParameter
```

Sin `--message-group-id`, SQS rechaza el mensaje: en FIFO el grupo no es opcional.

#### Comprueba que funciona

1. Crea una cola FIFO con deduplicación por contenido y envía el mismo mensaje tres veces: debe haber uno.
2. Envía tres mensajes distintos a un grupo y recíbelos en orden.
3. **Rompe y comprueba · 2 min:** predice qué pasa si creas una cola con `FifoQueue=true` pero con un nombre **sin** `.fifo`. SQS la rechaza: el nombre debe terminar en `.fifo`. Compruébalo con `aws sqs create-queue --queue-name mala --attributes FifoQueue=true`.

**Si no ves eso:** si `create-queue` para FIFO falla, revisa el sufijo `.fifo`; si un mensaje distinto se descarta como duplicado, lleva el mismo cuerpo que otro enviado en los últimos 5 minutos: dale un `--message-deduplication-id` propio.

**Para ir más allá:** [Guía de SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html) · [Tiempo de visibilidad](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html) · [Colas de mensajes muertos](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html) · [Colas FIFO](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl3-sqs
pregunta: ¿Para qué sirve SQS?
opciones:
- Para servir páginas web
- [x] Es una cola de mensajes que desacopla productor y consumidor
- Para cifrar archivos
- Para autenticar usuarios
pista: "Queue Service": una cola.
paso: El productor envía mensajes a la cola sin esperar al consumidor.
paso: El consumidor los procesa a su ritmo, desacoplados.
```

```practica
id: cl3-visibility
pregunta: El "visibility timeout" de SQS sirve para...
opciones:
- Cifrar el mensaje
- [x] Ocultar un mensaje mientras un consumidor lo procesa, para que otro no lo tome a la vez
- Borrar la cola
- Acelerar el envío
pista: Evita que dos consumidores procesen el mismo mensaje.
paso: Al recibir un mensaje, queda oculto un tiempo.
paso: Si se procesa y borra a tiempo, nadie más lo ve; si no, reaparece.
```
