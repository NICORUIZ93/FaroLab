# Módulo 21: Automatizar: Scheduler, Pipes y SES

**Objetivo:** que la tienda haga cosas sin que nadie pulse un botón: ejecutar a una hora, pasar solo los pedidos que importan de un sitio a otro y avisar por correo.

**Vienes de:** [Módulo 20: Entrega continua: CodeBuild, CodeDeploy y CodePipeline](/curso/cloud/20).

Vas a usar colas como punto de llegada, porque en ellas puedes leer exactamente lo que se entregó. Necesitas Docker, la AWS CLI y Python 3.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/auto && cd ~/labs/cloud/aurora/auto
```

`auto/docker-compose.yml`

```yaml
name: aurora-auto
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]   # para que Lambda abra contenedores
    network_mode: bridge
```

Si vienes de otro capítulo, detén antes sus contenedores, porque usan el mismo nombre y puerto.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
export COLA=arn:aws:sqs:us-east-1:000000000000 URL=http://localhost:4566/000000000000
export ROL=arn:aws:iam::000000000000:role/automatiza
aws iam create-role --role-name automatiza --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":"sts:AssumeRole","Principal":{"Service":["scheduler.amazonaws.com","pipes.amazonaws.com","lambda.amazonaws.com"]}}]}' --query Role.RoleName --output text
for c in tareas pedidos grandes fallidos; do aws sqs create-queue --queue-name $c > /dev/null; done
echo "colas listas"
```

```salida
automatiza
colas listas
```

Las variables `export` viven solo en esa terminal. Si abres otra, repítelas.

## Aprende construyendo

### Tema 1: EventBridge Scheduler: hacer algo a una hora · Integración · 30 min

#### Explicación

Una tienda tiene trabajos que dependen del reloj: cerrar la caja a las 11 de la noche o recordar un carrito abandonado dentro de una hora. Dejar un computador encendido esperando esa hora es frágil.

**EventBridge Scheduler** guarda un **horario** y, cuando llega, llama al destino que le digas con el mensaje que le digas. El destino puede ser una cola, una función o casi cualquier servicio.

Hay dos formas principales. `at(...)` ejecuta **una vez** en una fecha exacta, en hora UTC. `rate(...)` repite cada cierto tiempo. También existe `cron(...)` para «los lunes a las 8».

#### Ejemplos

```animacion
cl21-horario
```

**Ejemplo 1 · Una tarea única y otra repetida**

`auto/destino.sh`

```bash
#!/bin/bash
# destino.sh <cola> <mensaje>: describe a quién llamar y con qué
printf '{"Arn":"%s:%s","RoleArn":"%s","Input":"%s"}' "$COLA" "$1" "$ROL" "$2"
```

`auto/leer.sh`

```bash
#!/bin/bash
# leer.sh <cola>: muestra y retira los mensajes que hayan llegado
for i in $(seq 10); do
  aws sqs receive-message --queue-url "$URL/$1" --max-number-of-messages 10 --query 'Messages[].[Body, ReceiptHandle]' --output text |
  while IFS=$'\t' read -r cuerpo recibo; do
    [ "$cuerpo" = None ] && continue
    echo "$cuerpo"; aws sqs delete-message --queue-url "$URL/$1" --receipt-handle "$recibo"
  done
done | sort | uniq -c | awk '{$1=""; print substr($0,2)}'
```

La hora de la tarea única se calcula 20 segundos en el futuro, para no tener que esperar.

```bash
dentro_de() { python3 -c "import datetime as d; print((d.datetime.now(d.timezone.utc)+d.timedelta(seconds=$1)).strftime('%Y-%m-%dT%H:%M:%S'))"; }
aws scheduler create-schedule --name recordatorio --schedule-expression "at($(dentro_de 20))" --flexible-time-window Mode=OFF --action-after-completion DELETE --target "$(bash destino.sh tareas recordar-carrito)" > /dev/null
aws scheduler create-schedule --name latido --schedule-expression "rate(1 minute)" --flexible-time-window Mode=OFF --target "$(bash destino.sh tareas revisar-stock)" > /dev/null
aws scheduler list-schedules --query 'Schedules[].Name' --output text
sleep 75
bash leer.sh tareas
aws scheduler list-schedules --query 'Schedules[].Name' --output text
```

```salida
latido	recordatorio
recordar-carrito
revisar-stock
latido
```

El recordatorio llegó una vez y se borró solo por `--action-after-completion DELETE`. El otro sigue y volverá cada minuto.

**Ejemplo 2 · Pausar sin borrar**

```bash
aws scheduler update-schedule --name latido --state DISABLED --schedule-expression "rate(1 minute)" --flexible-time-window Mode=OFF --target "$(bash destino.sh tareas revisar-stock)" > /dev/null
aws scheduler get-schedule --name latido --query State --output text
```

```salida
DISABLED
```

`update-schedule` reemplaza el horario completo: hay que repetir todos los datos, no solo el que cambia.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Crea uno con `--schedule-expression "cron(0 8 ? * MON *)"` y explica cuándo correrá: los lunes a las 8:00 UTC, que en Bogotá son las 3:00. Para usar tu hora, agrega `--schedule-expression-timezone America/Bogota`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «EventBridge Scheduler: hacer algo a una hora», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `leer.sh` no muestra nada, espera medio minuto y repítelo.

### Tema 2: Cuando el destino falla: reintentos y cola de muertos · Integración · 25 min

#### Explicación

Un horario puede dispararse a las 3 de la mañana contra un destino que alguien borró. Si nadie lo ve, la tarea se pierde en silencio.

Cada horario tiene una **política de reintentos**: cuántas veces insistir. Cuando se rinde, puede guardar el mensaje en una **cola de muertos** (*dead-letter queue*, DLQ).

Esa cola no arregla nada por sí sola. Sirve para enterarte, ver por qué falló y volver a enviar lo perdido.

#### Ejemplos

```animacion
cl21-muertos
```

**Ejemplo 1 · Un destino que no existe**

```bash
aws scheduler create-schedule --name roto --schedule-expression "at($(dentro_de 10))" --flexible-time-window Mode=OFF --action-after-completion DELETE --target "{\"Arn\":\"$COLA:no-existe\",\"RoleArn\":\"$ROL\",\"Input\":\"cerrar-caja\",\"RetryPolicy\":{\"MaximumRetryAttempts\":0},\"DeadLetterConfig\":{\"Arn\":\"$COLA:fallidos\"}}" > /dev/null
sleep 30
aws sqs receive-message --queue-url $URL/fallidos --message-attribute-names All --query 'Messages[0].[MessageAttributes.ERROR_MESSAGE.StringValue, MessageAttributes.SCHEDULE_ARN.StringValue]' --output text | tr '\t' '\n'
```

```salida
The specified queue does not exist.
arn:aws:scheduler:us-east-1:000000000000:schedule/default/roto
```

El mensaje dice qué horario falló y por qué. En producción se pone una alarma sobre esa cola: un mensaje en ella significa que algo no se hizo.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** predice qué pasa con el mismo horario sin `DeadLetterConfig`. No queda rastro en ninguna cola: la tarea simplemente no ocurrió.

**Si no ves eso:** si aparece `None`, la hora aún no llegó; espera y vuelve a consultar.

### Tema 3: EventBridge Pipes: pasar solo lo que importa · Experto · 40 min

#### Explicación

A menudo hay que leer de un sitio, descartar casi todo, cambiar la forma del mensaje y entregarlo en otro. Escribir una función solo para eso es código que alguien tendrá que mantener.

**EventBridge Pipes** hace ese recorrido con configuración. Un **pipe** (tubería) tiene un **origen**, un **filtro**, un **enriquecimiento** opcional y un **destino**.

El filtro describe la forma que debe tener un mensaje para pasar. Lo que no cumple se retira del origen y **no llega a ningún lado**, así que un filtro mal escrito pierde pedidos.

La **plantilla de entrada** decide qué recibe el destino. `<$.body.total>` toma el campo `total` del cuerpo original.

#### Ejemplos

```animacion
cl21-pipe
```

**Ejemplo 1 · Solo los pedidos de más de 100.000**

`auto/origen.json`

```json
{
  "FilterCriteria": { "Filters": [ { "Pattern": "{\"body\": {\"total\": [{\"numeric\": [\">\", 100000]}]}}" } ] }
}
```

`auto/salida.json`

```json
{
  "InputTemplate": "{\"pedido\": <$.body.id>, \"valor\": <$.body.total>}"
}
```

```bash
aws pipes create-pipe --name solo-grandes --role-arn $ROL --source $COLA:pedidos --target $COLA:grandes --source-parameters file://origen.json --target-parameters file://salida.json --query Name --output text
sleep 5
aws sqs send-message --queue-url $URL/pedidos --message-body '{"id": 1, "total": 40000, "cliente": "Luis"}' > /dev/null
aws sqs send-message --queue-url $URL/pedidos --message-body '{"id": 2, "total": 250000, "cliente": "Ana"}' > /dev/null
sleep 15
bash leer.sh grandes
aws sqs get-queue-attributes --queue-url $URL/pedidos --attribute-names ApproximateNumberOfMessages --query Attributes.ApproximateNumberOfMessages --output text
```

```salida
solo-grandes
{"pedido": 2, "valor": 250000}
0
```

Llegó solo el pedido 2, sin el nombre del cliente. El pedido 1 ya no está en `pedidos`: la última línea es `0`.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** predice qué pasa si envías `{"id": 3, "total": "250000"}` con comillas. No pasa el filtro: es un texto, y la regla compara números. Ese pedido se pierde sin error.

**Si no ves eso:** revisa el estado con `aws pipes describe-pipe --name solo-grandes --query CurrentState`; debe decir `RUNNING`.

### Tema 4: SES: enviar correos, y cierre · Experto · 45 min

#### Explicación

**Amazon SES** (*Simple Email Service*) envía correos desde tu programa: confirmaciones, facturas, recuperación de contraseña.

Para que nadie envíe en tu nombre, SES exige **verificar** la dirección o el dominio remitente. Una cuenta nueva de AWS empieza además en modo de prueba: solo puede escribir a direcciones también verificadas.

**Floci no envía nada a internet.** Guarda cada correo y lo muestra en `localhost:4566/_aws/ses`, así puedes revisarlo sin molestar a nadie. En AWS, además, debes vigilar rebotes y quejas.

#### Ejemplos

```animacion
cl21-correo
```

**Ejemplo 1 · Sin verificar no sale**

`auto/bandeja.sh`

```bash
#!/bin/bash
# Muestra los correos que Floci guardó: a quién, asunto y texto
curl -s localhost:4566/_aws/ses | python3 -c '
import json, sys
for m in json.load(sys.stdin)["messages"]:
    print(m["Destination"]["ToAddresses"][0], "|", m["Subject"], "|", m["Body"]["text_part"])
'
```

```bash
aws ses send-email --from tienda@aurora.co --destination ToAddresses=ana@cliente.co --message 'Subject={Data=Hola},Body={Text={Data=Prueba}}' 2>&1 | grep -o 'Email address is not verified'
aws ses verify-email-identity --email-address tienda@aurora.co
aws sesv2 create-email-template --template-name pedido --template-content '{"Subject":"Pedido {{id}} recibido","Text":"Total: {{valor}} pesos"}'
echo "plantilla creada"
```

```salida
Email address is not verified
plantilla creada
```

**Ejemplo 2 · Unir todo: pedido grande, correo automático**

El pipe deja los pedidos grandes en una cola. Una función la escucha y envía el correo con la **plantilla**, que separa el texto del programa.

`auto/avisar.py`

```python
# Usa plantilla de SES para desacoplar el texto del correo del código y editarlo sin redesplegar.
import json
import boto3


def handler(evento, contexto):
    ses = boto3.client("sesv2")
    for registro in evento["Records"]:
        pedido = json.loads(registro["body"])
        ses.send_email(
            FromEmailAddress="tienda@aurora.co",
            Destination={"ToAddresses": ["ventas@aurora.co"]},
            Content={"Template": {"TemplateName": "pedido",
                                  "TemplateData": json.dumps({"id": pedido["pedido"], "valor": pedido["valor"]})}},
        )
```

```bash
python3 -m zipfile -c avisar.zip avisar.py
aws lambda create-function --function-name avisar --runtime python3.12 --handler avisar.handler --role $ROL --timeout 30 --zip-file fileb://avisar.zip --query FunctionName --output text
aws lambda wait function-active-v2 --function-name avisar
aws lambda create-event-source-mapping --function-name avisar --event-source-arn $COLA:grandes --query BatchSize --output text
aws sqs send-message --queue-url $URL/pedidos --message-body '{"id": 4, "total": 980000, "cliente": "Marta"}' > /dev/null
sleep 25
bash bandeja.sh
```

```salida
avisar
10
ventas@aurora.co | Pedido 4 recibido | Total: 980000 pesos
```

Nadie ejecutó nada después de enviar el pedido: el pipe lo filtró, la cola lo sostuvo y la función envió el correo.

**Ejemplo 3 · Limpiar**

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Ejecuta los tres ejemplos en orden.
2. **Rompe y comprueba · 4 min:** antes de limpiar, borra la plantilla con `aws sesv2 delete-email-template --template-name pedido` y envía otro pedido grande. La función falla y el mensaje vuelve a la cola `grandes` para reintentarse.

**Si no ves eso:** mira los errores con `aws logs filter-log-events --log-group-name /aws/lambda/avisar --filter-pattern ERROR --query 'events[].message'`.

## Autoevaluación del capítulo

```practica
id: cl21-muertos
pregunta: Un cierre de caja programado no ocurrió y no hay ningún error visible. ¿Qué faltaba para enterarse?
opciones:
- [x] Una cola de muertos en el horario y una alarma sobre ella
- Un horario con una frecuencia mayor
- Una cuenta de AWS diferente
solucion: Sin cola de muertos, un disparo que falla no deja mensaje que revisar.
paso: El horario reintenta y, cuando se rinde, descarta el disparo.
paso: Con una cola de muertos queda el mensaje y el motivo, y una alarma te avisa.
```

```practica
id: cl21-filtro
pregunta: Un mensaje no cumple el filtro de un pipe que lee de una cola SQS. ¿Qué le pasa?
opciones:
- [x] Se retira de la cola y no llega al destino
- Se queda en la cola para otro consumidor
- Llega al destino marcado como inválido
solucion: El pipe consume el mensaje aunque lo descarte, así que un filtro equivocado pierde datos.
paso: El pipe lee el mensaje de la cola y evalúa el filtro.
paso: Si no coincide, lo da por procesado y la cola lo borra.
```

## Qué sigue

Con esto la tienda ya actúa sola. En el [módulo 16](/curso/cloud/16) puedes repasar el proyecto integrador y decidir qué tareas manuales le quitarías.
