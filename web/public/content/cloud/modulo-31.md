# Módulo 31: Proyecto final: facturar sin perder ni duplicar

**Objetivo:** construir, probar y romper a propósito un servicio de facturación, y demostrar con una prueba automática que cumple lo pedido.

**Vienes de:** [Módulo 30: Oracle Cloud](/curso/cloud/30). Usas lo de los módulos 16, 21 y 27.

## El encargo

La tienda Aurora pide esto:

1. Cada pedido **pagado** genera una factura y un correo al cliente.
2. Un pedido sin pagar no genera nada.
3. Si el pago llega **dos veces**, hay una sola factura y un solo correo.
4. Un pedido con datos rotos se aparta para revisarlo y no frena a los demás.
5. Nadie puede borrar una factura antes de tiempo.
6. Si alguien borra un pedido por error, se puede recuperar.

Antes de seguir, dibuja en papel qué servicios usarías para cada punto. Después compara.

| Punto | Pieza |
| --- | --- |
| 1 y 2 | Flujo de DynamoDB, Pipes con filtro, SQS y Lambda |
| 3 | Escritura condicional en S3 |
| 4 | Cola de mensajes muertos |
| 5 | S3 Object Lock |
| 6 | Recuperación a un punto en el tiempo (PITR) |

Trabajas con **Floci**, el emulador local de AWS. Necesitas Docker, AWS CLI y Python 3.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/proyecto && cd ~/labs/cloud/aurora/proyecto
```

`proyecto/docker-compose.yml`

```yaml
name: aurora-proyecto
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]   # para que Lambda abra contenedores
    network_mode: bridge
```

Si vienes de otro capítulo, detén antes sus contenedores, porque usan el mismo nombre o puerto.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
export COLA=arn:aws:sqs:us-east-1:000000000000 ROL=arn:aws:iam::000000000000:role/facturacion
python3 -m venv venv && venv/bin/pip install -q boto3 && echo listo
```

```salida
listo
```

Las variables `export` viven solo en esa terminal. Si abres otra, repítelas.

## Aprende construyendo

### Tema 1: Los cimientos: datos, archivos y colas · Experto · 45 min

#### Explicación

Primero se crea lo que **guarda** cosas, con sus protecciones puestas desde el principio. Añadirlas después de un accidente ya no sirve.

La tabla publica un **flujo** (*stream*): una lista de cada cambio. Así quien cobra no necesita saber que existe la facturación.

El bucket nace con **Object Lock** y la cola con un destino para los mensajes que fallan tres veces.

#### Ejemplos

```animacion
cl31-cimientos
```

**Ejemplo 1 · Crear todo con sus protecciones**

`proyecto/cimientos.sh`

```bash
#!/bin/bash
# Tabla con flujo y PITR, bucket que no deja borrar y cola con destino para fallos
set -e
aws iam create-role --role-name facturacion --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":"sts:AssumeRole","Principal":{"Service":["lambda.amazonaws.com","pipes.amazonaws.com"]}}]}' --query Role.RoleName --output text

aws dynamodb create-table --table-name pedidos --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH \
  --stream-specification StreamEnabled=true,StreamViewType=NEW_IMAGE \
  --tags Key=proyecto,Value=facturacion --query TableDescription.TableName --output text
aws dynamodb update-continuous-backups --table-name pedidos \
  --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true \
  --query ContinuousBackupsDescription.PointInTimeRecoveryDescription.PointInTimeRecoveryStatus --output text

aws s3api create-bucket --bucket aurora-facturas --object-lock-enabled-for-bucket > /dev/null
aws s3api put-object-lock-configuration --bucket aurora-facturas --object-lock-configuration \
  '{"ObjectLockEnabled":"Enabled","Rule":{"DefaultRetention":{"Mode":"COMPLIANCE","Days":1}}}'

aws sqs create-queue --queue-name muertos --query QueueUrl --output text | sed 's#.*/##'
aws sqs create-queue --queue-name facturar --attributes '{"VisibilityTimeout":"10",
  "RedrivePolicy":"{\"deadLetterTargetArn\":\"arn:aws:sqs:us-east-1:000000000000:muertos\",\"maxReceiveCount\":\"3\"}"}' \
  --query QueueUrl --output text | sed 's#.*/##'
aws ses verify-email-identity --email-address facturas@aurora.co && echo "remitente verificado"
```

```bash
bash cimientos.sh
```

```salida
facturacion
pedidos
ENABLED
muertos
facturar
remitente verificado
```

`COMPLIANCE` significa que **nadie** puede borrar esa versión durante el plazo, tampoco un administrador. Aquí es un día; en una empresa lo fija la ley.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Explica por qué en producción probarías primero con el modo `GOVERNANCE`: un permiso especial permite deshacer un error de configuración.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Los cimientos: datos, archivos y colas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si algo ya existe, ejecuta `docker compose down` y `docker compose up -d`.

### Tema 2: El flujo: filtrar, encolar y facturar una vez · Experto · 60 min

#### Explicación

**Pipes** lee el flujo de la tabla, deja pasar solo los pedidos pagados y los pone en la cola. No hay código para eso.

La función escribe la factura con `IfNoneMatch="*"`: **solo si no existe**. Si ya estaba, es un pago repetido y no envía otro correo. A esto se le llama ser **idempotente**.

Si un mensaje falla, la función devuelve **solo ese**. Los demás del mismo lote no se repiten.

**Lo que este diseño no cubre:** si la factura se guarda y el correo falla, el reintento la encuentra hecha y no reenvía. Resolverlo es tu reto del tema 4.

#### Ejemplos

```animacion
cl31-flujo
```

**Ejemplo 1 · La tubería y la función**

`proyecto/filtro.json`

```json
{
  "DynamoDBStreamParameters": { "StartingPosition": "TRIM_HORIZON" },
  "FilterCriteria": { "Filters": [ { "Pattern": "{\"dynamodb\": {\"NewImage\": {\"estado\": {\"S\": [\"pagado\"]}}}}" } ] }
}
```
`proyecto/salida.json`

```json
{
  "InputTemplate": "{\"id\": \"<$.dynamodb.NewImage.id.S>\", \"total\": \"<$.dynamodb.NewImage.total.N>\", \"correo\": \"<$.dynamodb.NewImage.correo.S>\"}"
}
```
`proyecto/facturar.py`

```python
# Crea una factura por pedido pagado, sin duplicar, y avisa al cliente
import json

import boto3
from botocore.exceptions import ClientError

s3 = boto3.client("s3")
ses = boto3.client("sesv2")


def facturar(pedido):
    total = int(pedido["total"])  # un total que no sea número falla aquí
    try:
        s3.put_object(Bucket="aurora-facturas", Key=f"{pedido['id']}.txt",
                      Body=f"Pedido {pedido['id']}: {total} pesos".encode(), IfNoneMatch="*")
    except ClientError as error:
        if error.response["Error"]["Code"] == "PreconditionFailed":
            print("ya estaba facturado:", pedido["id"])
            return
        raise
    ses.send_email(
        FromEmailAddress="facturas@aurora.co",
        Destination={"ToAddresses": [pedido["correo"]]},
        Content={"Simple": {"Subject": {"Data": f"Factura {pedido['id']}"},
                            "Body": {"Text": {"Data": f"Total: {total} pesos"}}}})


def handler(evento, contexto):
    fallidos = []
    for registro in evento["Records"]:
        try:
            facturar(json.loads(registro["body"]))
        except Exception as error:
            print("falló:", registro["body"], error)
            fallidos.append({"itemIdentifier": registro["messageId"]})
    return {"batchItemFailures": fallidos}
```
`proyecto/flujo.sh`

```bash
#!/bin/bash
# Publica la función, la conecta a la cola y crea la tubería desde la tabla
set -e
python3 -m zipfile -c facturar.zip facturar.py
aws lambda create-function --function-name facturar --runtime python3.12 --handler facturar.handler \
  --role $ROL --timeout 10 --zip-file fileb://facturar.zip --query FunctionName --output text
aws lambda wait function-active-v2 --function-name facturar
aws lambda create-event-source-mapping --function-name facturar --event-source-arn $COLA:facturar \
  --function-response-types ReportBatchItemFailures --query 'FunctionResponseTypes[0]' --output text
ORIGEN=$(aws dynamodb describe-table --table-name pedidos --query Table.LatestStreamArn --output text)
aws pipes create-pipe --name pagados --role-arn $ROL --source $ORIGEN --target $COLA:facturar \
  --source-parameters file://filtro.json --target-parameters file://salida.json --query Name --output text
```

```bash
bash flujo.sh
```

```salida
facturar
ReportBatchItemFailures
pagados
```

El tiempo de la función (10 s) no puede superar el de invisibilidad de la cola. AWS recomienda dejar la cola en seis veces el de la función; aquí se acorta para ver los fallos en segundos.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Señala en `filtro.json` la línea que cumple el punto 2 del encargo: la que exige `estado` igual a `pagado`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El flujo: filtrar, encolar y facturar una vez», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la función no llega a activarse, comprueba que el Compose monta el socket de Docker.

### Tema 3: La prueba de aceptación · Experto · 45 min

#### Explicación

Un proyecto no está terminado porque «parece que funciona». Se termina cuando una **prueba automática** recorre lo que pidió el cliente y responde sí o no.

Esta prueba no mira el código: actúa como la tienda y observa el resultado. Sirve igual si mañana cambias la función por otra.

#### Ejemplos

```animacion
cl31-aceptacion
```

**Ejemplo 1 · Los cinco primeros puntos**

`proyecto/verificar.py`

<details>
<summary>Red de seguridad: ver código completo (63 líneas)</summary>

```python
# Actúa como la tienda y comprueba cada punto del encargo
import json
import time
import urllib.request

import boto3
from botocore.exceptions import ClientError

tabla, s3, sqs = boto3.client("dynamodb"), boto3.client("s3"), boto3.client("sqs")


def guardar(id_, estado, total):
    tipo = "N" if isinstance(total, int) else "S"
    tabla.put_item(TableName="pedidos", Item={
        "id": {"S": id_}, "estado": {"S": estado}, "total": {tipo: str(total)},
        "correo": {"S": f"{id_}@cliente.co"}})


def facturas():
    return sorted(v["Key"] for v in s3.list_object_versions(Bucket="aurora-facturas").get("Versions", []))


def correos():
    with urllib.request.urlopen("http://localhost:4566/_aws/ses") as respuesta:
        return sorted(m["Destination"]["ToAddresses"][0] for m in json.load(respuesta)["messages"])


def apartados():
    url = sqs.get_queue_url(QueueName="muertos")["QueueUrl"]
    datos = sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["ApproximateNumberOfMessages"])
    return int(datos["Attributes"]["ApproximateNumberOfMessages"])


def comprobar(texto, condicion, espera=60):
    fin = time.time() + espera
    while not condicion() and time.time() < fin:
        time.sleep(2)
    print("OK   " if condicion() else "FALLA", texto)


guardar("p1", "creado", 50000)
time.sleep(10)
comprobar("2. sin pagar no hay factura", lambda: facturas() == [], espera=0)

guardar("p1", "pagado", 50000)
comprobar("1. pagado: factura y correo", lambda: facturas() == ["p1.txt"] and correos() == ["p1@cliente.co"])

guardar("p1", "pagado", 50001)  # el mismo pago llega otra vez
time.sleep(15)
comprobar("3. repetido: una factura y un correo",
          lambda: facturas() == ["p1.txt"] and len(correos()) == 1, espera=0)

guardar("p2", "pagado", "gratis")  # dato roto
guardar("p3", "pagado", 8000)
comprobar("4. el bueno pasa", lambda: "p3.txt" in facturas())
comprobar("4. el roto queda apartado", lambda: apartados() == 1, espera=90)

version = s3.list_object_versions(Bucket="aurora-facturas", Prefix="p1.txt")["Versions"][0]["VersionId"]
try:
    s3.delete_object(Bucket="aurora-facturas", Key="p1.txt", VersionId=version)
    print("FALLA 5. la factura se pudo borrar")
except ClientError as error:
    print("OK    5. borrar la factura:", error.response["Error"]["Code"])
```

</details>

```bash
venv/bin/python verificar.py
```

```salida
OK    2. sin pagar no hay factura
OK    1. pagado: factura y correo
OK    3. repetido: una factura y un correo
OK    4. el bueno pasa
OK    4. el roto queda apartado
OK    5. borrar la factura: AccessDenied
```

La prueba tarda cerca de un minuto, sobre todo esperando los tres intentos del pedido roto.

En el punto 2 y en el 3 se **espera antes de mirar**: comprobar que algo no ocurre exige darle tiempo de ocurrir.

#### Comprueba que funciona

1. Ejecuta la prueba.
2. **Rompe y comprueba · 10 min:** quita `, IfNoneMatch="*"` de `facturar.py`, reinicia con `docker compose down` y `up -d`, y repite `cimientos.sh`, `flujo.sh` y la prueba. El punto 3 debe decir `FALLA`.
3. Deja el código como estaba.

**Si no ves eso:** la prueba supone que todo está recién creado; reinicia y repite los tres pasos.

### Tema 4: El accidente, la entrega y el cierre · Experto · 45 min

#### Explicación

Falta el punto 6. **PITR** permite restaurar la tabla a cómo estaba en un momento anterior, siempre en una **tabla nueva**.

No se escribe encima de la tabla en uso: primero se revisa la copia y después se devuelve lo que falta.

Para entregar un proyecto se deja también cómo comprobarlo, qué no cubre y cómo apagarlo.

#### Ejemplos

```animacion
cl31-accidente
```

**Ejemplo 1 · Borrar un pedido y devolverlo**

`proyecto/rescate.sh`

```bash
#!/bin/bash
# Borra p3 por "error", restaura una copia y devuelve solo lo perdido
set -e
sleep 3; ANTES=$(date -u +%s); sleep 3
aws dynamodb delete-item --table-name pedidos --key '{"id":{"S":"p3"}}'
echo "quedan: $(aws dynamodb scan --table-name pedidos --query 'sort(Items[].id.S)' --output text)"
aws dynamodb restore-table-to-point-in-time --source-table-name pedidos --target-table-name pedidos-antes \
  --restore-date-time $ANTES --query TableDescription.TableName --output text
aws dynamodb wait table-exists --table-name pedidos-antes
aws dynamodb get-item --table-name pedidos-antes --key '{"id":{"S":"p3"}}' --query Item --output json > p3.json
aws dynamodb put-item --table-name pedidos --item file://p3.json
echo "quedan: $(aws dynamodb scan --table-name pedidos --query 'sort(Items[].id.S)' --output text)"
sleep 15
echo "facturas: $(aws s3api list-object-versions --bucket aurora-facturas --query 'length(Versions)')"
```

```bash
bash rescate.sh
```

```salida
quedan: p1	p2
pedidos-antes
quedan: p1	p2	p3
facturas: 2
```

Devolver `p3` generó un cambio en el flujo y la función volvió a recibirlo. Como era idempotente, **siguen siendo dos facturas**.

**Ejemplo 2 · Limpiar**

```bash
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

En AWS real, la factura en modo `COMPLIANCE` impediría vaciar el bucket hasta vencer el plazo.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos después de la prueba del tema 3.
2. **Tu reto:** haz que un correo fallido se reintente. Pista: guarda en DynamoDB si el correo ya salió y consulta ese dato, no solo la factura.
3. Escribe en tres líneas qué probaste, qué no y cómo se apaga.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El accidente, la entrega y el cierre», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta `rescate.sh` en la misma terminal donde definiste las variables.

## Autoevaluación del capítulo

```practica
id: cl31-idempotente
pregunta: El mismo pago llega dos veces por un reintento. ¿Qué evita la segunda factura?
opciones:
- [x] Escribirla solo si no existe
- Confiar en que la cola entregue una sola vez
- Borrar la primera y crear otra
solucion: Las colas pueden repetir; la escritura condicional hace que repetir no cambie nada.
paso: Usa el número de pedido como nombre del archivo.
paso: Si la condición falla, ya estaba hecho.
```

```practica
id: cl31-aceptacion
pregunta: ¿Cómo compruebas que un pedido sin pagar no genera factura?
opciones:
- [x] Esperar un tiempo razonable y mirar que no exista
- Mirar justo después de guardarlo
- Leer el filtro y darlo por bueno
solucion: Mirar de inmediato daría bien aunque el filtro estuviera roto.
paso: Guarda el pedido sin pagar.
paso: Espera más de lo que tarda el flujo y revisa.
```

## Qué sigue

Terminaste el curso. Repite este proyecto sin mirar, partiendo solo del encargo, y explica cada decisión a otra persona.
