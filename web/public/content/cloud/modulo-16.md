# Módulo 16: Proyecto integrador: una tienda de pedidos en la nube

**Objetivo:** juntar todo lo aprendido en **una aplicación completa** que funciona de punta a punta: un cliente inicia sesión, crea un pedido por una **API protegida**, el pedido se guarda en una **base de datos**, se encola, otra función lo **procesa** en segundo plano y, si algo falla, una **alarma avisa** al equipo. Todo en tu ordenador con Floci, y cada resultado comprobado.

Necesitas Docker, la AWS CLI v2, `jq`, `zip` y `curl`. El «Punto de partida» levanta Floci desde cero, así que no necesitas haber hecho los módulos anteriores, pero **sí conviene haberlos entendido**: aquí no se explica cada pieza desde cero, se **reutilizan**. Cada tema te dice a qué módulo volver si algo no te suena. Trabajas en `~/labs/cloud/aurora/final`. Cada salida es la que dio Floci 2.7.0 al ejecutar el ejemplo.

**Vienes de:** [Módulo 15: ECS y Fargate: contenedores en la nube](/curso/cloud/15).

**Sigues con:** la segunda parte, que empieza en el [Módulo 17: Datos en la nube: Athena, Glue, Kinesis y Firehose](/curso/cloud/17).

## Punto de partida

Crea la carpeta de trabajo, Floci y las variables.

`final/docker-compose.yml`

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
cd ~/labs/cloud/aurora/final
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

### Tema 1: El diseño y la base de datos y colas · Intermedio · 50 min

#### Explicación

Antes de escribir nada, **dibuja** lo que vas a construir. La tienda tiene este recorrido:

1. La persona inicia sesión en **Cognito** (módulo 13) y recibe un token.
2. Llama a la **API** (módulo 8) con ese token: `POST /pedidos` crea un pedido y `GET /pedidos` lista los suyos.
3. La función **`pedidos`** (módulo 7) valida el token, guarda el pedido en **DynamoDB** (módulo 2) con estado `nuevo` y deja un mensaje en una cola **SQS** (módulo 3).
4. La función **`procesar`** se activa sola con cada mensaje y cambia el estado a `procesado`.
5. Los registros de la función van a **CloudWatch** (módulo 9): si hay errores, una **alarma** avisa por **SNS** (módulo 4).

La parte de **datos** (tabla, colas, tema de avisos) la vamos a crear con una **plantilla de CloudFormation** (módulo 10): así se puede recrear igual cuando quieras. Las funciones y la API vienen en los temas siguientes.

#### Ejemplos

```animacion
fl14-diseno
```

![Captura real: la pila base crea la tabla Pedidos, la cola pedidos con su cola de fallidos y el tema de avisos](./figures/m14-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Tabla `Pedidos` | Guarda cada pedido con su estado | Los pedidos se pierden al terminar la función |
| Cola `pedidos` | Separa «recibir» de «procesar» | La API tardaría esperando el procesado |
| Cola de fallidos | Aparta mensajes que fallan 3 veces | Un mensaje malo se reintenta para siempre |
| Tema `avisos-ops` | Canal de alertas | Los errores pasan sin que nadie se entere |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La plantilla de datos**

`final/base.yaml`

```yaml
Resources:
  Tabla:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: Pedidos
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions:
        - AttributeName: id
          AttributeType: S
      KeySchema:
        - AttributeName: id
          KeyType: HASH
  Fallidos:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: pedidos-fallidos
  Cola:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: pedidos
      VisibilityTimeout: 30
      RedrivePolicy:
        deadLetterTargetArn: !GetAtt Fallidos.Arn
        maxReceiveCount: 3
  Avisos:
    Type: AWS::SNS::Topic
    Properties:
      TopicName: avisos-ops
```

La cola `pedidos` envía a `pedidos-fallidos` los mensajes que se reciben 3 veces sin éxito (la «cola de mensajes muertos» del módulo 3).

**Ejemplo 2 · Crear la pila**

```bash
aws cloudformation create-stack --stack-name base --template-body file://base.yaml > /dev/null
aws cloudformation wait stack-create-complete --stack-name base
aws cloudformation describe-stack-resources --stack-name base --query 'StackResources[].[LogicalResourceId,ResourceStatus]' --output text | sort
```

```salida
Avisos	CREATE_COMPLETE
Cola	CREATE_COMPLETE
Fallidos	CREATE_COMPLETE
Tabla	CREATE_COMPLETE
```

**Ejemplo 3 · Comprobar los recursos**

```bash
aws dynamodb list-tables --query 'TableNames' --output text
aws sqs list-queues --query 'QueueUrls' --output text | tr '\t' '\n' | sort
aws sqs get-queue-attributes --queue-url http://localhost:4566/000000000000/pedidos --attribute-names RedrivePolicy --query Attributes.RedrivePolicy --output text | jq -c .maxReceiveCount
```

```salida
Pedidos
http://localhost:4566/000000000000/pedidos
http://localhost:4566/000000000000/pedidos-fallidos
3
```

Existen la tabla, las dos colas y la regla de reenvío tras 3 intentos.

**Ejemplo 4 · Los usuarios con Cognito**

Los usuarios los gestiona Cognito (módulo 13). Un grupo, un cliente y una usuaria confirmada:

```bash
u=$(aws cognito-idp create-user-pool --pool-name tienda --policies 'PasswordPolicy={MinimumLength=8,RequireUppercase=true,RequireLowercase=true,RequireNumbers=true,RequireSymbols=false}' --auto-verified-attributes email --username-attributes email --query UserPool.Id --output text)
c=$(aws cognito-idp create-user-pool-client --user-pool-id $u --client-name web --explicit-auth-flows ALLOW_USER_PASSWORD_AUTH --query UserPoolClient.ClientId --output text)
aws cognito-idp sign-up --client-id $c --username ana@ejemplo.com --password Clave1234 > /dev/null
aws cognito-idp admin-confirm-sign-up --user-pool-id $u --username ana@ejemplo.com
aws cognito-idp admin-get-user --user-pool-id $u --username ana@ejemplo.com --query UserStatus --output text
```

```salida
CONFIRMED
```

#### Comprueba que funciona

1. Lista las salidas de recursos de la pila `base` y comprueba que son **4**.
2. Comprueba con `describe-stacks` que el estado es `CREATE_COMPLETE`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si intentas crear otra pila con el nombre `base`. CloudFormation responde `AlreadyExistsException`: el nombre de una pila es único. Compruébalo.

**Si no ves eso:** si `wait` se queda esperando, mira el estado con `describe-stacks`; si `u` o `c` salen vacíos al reutilizarlos en otro tema, recupéralos con `list-user-pools` y `list-user-pool-clients` como en el módulo 13.

### Tema 2: Las dos funciones: crear y procesar · Experto · 60 min

#### Explicación

La aplicación tiene dos funciones Lambda (módulo 7):

- **`pedidos`**: atiende la API. Primero **valida el token** preguntando a Cognito; si es válido, con `POST` crea el pedido (lo guarda en DynamoDB y manda su identificador a la cola) y con `GET` devuelve los pedidos **de esa persona** (filtrando por su correo). Cada paso escribe un **registro en JSON** (`nivel`, `evento`) para poder buscar y medir después (módulo 9).
- **`procesar`**: la activa la cola. Por cada mensaje, busca el pedido y le cambia el estado a `procesado`.

Los nombres de la tabla y de la cola no van escritos en el código: llegan como **variables de entorno**, así el mismo código sirve en cualquier entorno.

#### Ejemplos

```animacion
fl14-funciones
```

![Captura real: el rol, las dos funciones y la conexión de la cola con procesar; invocada sin token la función responde 401](./figures/m14-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Validar el token | Solo entra quien inició sesión | Cualquiera crea pedidos |
| Variables de entorno | Mismo código en varios entornos | Nombres escritos en el código |
| Registros JSON | Buscar y medir errores | Solo texto suelto |
| Activación por cola | Procesar en segundo plano | La API esperaría el procesado |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La función de la API**

`final/pedidos.py`

```python
import json
import os
import uuid

import boto3
from boto3.dynamodb.conditions import Attr

cognito = boto3.client("cognito-idp")
tabla = boto3.resource("dynamodb").Table(os.environ["TABLA"])
cola = boto3.client("sqs")


def responder(codigo, cuerpo):
    return {"statusCode": codigo, "headers": {"content-type": "application/json"}, "body": json.dumps(cuerpo)}


def quien(event):
    cabecera = event.get("headers", {}).get("authorization", "")
    if not cabecera.startswith("Bearer "):
        return None
    try:
        usuario = cognito.get_user(AccessToken=cabecera[7:])
    except Exception:
        return None
    return {a["Name"]: a["Value"] for a in usuario["UserAttributes"]}["email"]


def registrar(nivel, evento, **extra):
    print(json.dumps({"nivel": nivel, "evento": evento, **extra}))


def handler(event, context):
    email = quien(event)
    if email is None:
        registrar("WARN", "sin_token")
        return responder(401, {"error": "no autorizado"})
    if event["requestContext"]["http"]["method"] == "POST":
        datos = json.loads(event.get("body") or "{}")
        if "producto" not in datos:
            registrar("ERROR", "pedido_invalido", email=email)
            return responder(400, {"error": "falta producto"})
        pedido = {"id": uuid.uuid4().hex[:8], "email": email, "producto": datos["producto"], "estado": "nuevo"}
        tabla.put_item(Item=pedido)
        cola.send_message(QueueUrl=os.environ["COLA"], MessageBody=pedido["id"])
        registrar("INFO", "pedido_creado", id=pedido["id"])
        return responder(201, pedido)
    propios = tabla.scan(FilterExpression=Attr("email").eq(email))["Items"]
    return responder(200, sorted(propios, key=lambda p: p["producto"]))
```

**Ejemplo 2 · La función que procesa**

`final/procesar.py`

```python
import os

import boto3

tabla = boto3.resource("dynamodb").Table(os.environ["TABLA"])


def handler(event, context):
    for registro in event["Records"]:
        tabla.update_item(
            Key={"id": registro["body"]},
            UpdateExpression="SET estado = :e",
            ExpressionAttributeValues={":e": "procesado"},
        )
        print("procesado", registro["body"])
```

**Ejemplo 3 · El rol y las dos funciones**

`final/confianza.json`

```json
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}
```

```bash
aws iam create-role --role-name rol-lambda --assume-role-policy-document file://confianza.json --query Role.RoleName --output text
zip -q pedidos.zip pedidos.py
zip -q procesar.zip procesar.py
r=arn:aws:iam::000000000000:role/rol-lambda
aws lambda create-function --function-name pedidos --runtime python3.12 --handler pedidos.handler --zip-file fileb://pedidos.zip --role $r --timeout 30 --environment 'Variables={TABLA=Pedidos,COLA=http://localhost:4566/000000000000/pedidos}' --query FunctionName --output text
aws lambda create-function --function-name procesar --runtime python3.12 --handler procesar.handler --zip-file fileb://procesar.zip --role $r --timeout 30 --environment 'Variables={TABLA=Pedidos}' --query FunctionName --output text
aws lambda create-event-source-mapping --function-name procesar --event-source-arn arn:aws:sqs:us-east-1:000000000000:pedidos --batch-size 5 --query State --output text
```

```salida
rol-lambda
pedidos
procesar
Enabled
```

La cola `pedidos` ahora **activa** a `procesar` con cada mensaje (módulo 7, tema 3).

**Ejemplo 4 · Probar `pedidos` sin API**

Se puede invocar directamente una función con un evento de prueba. Sin cabecera de autorización debe rechazar:

```bash
aws lambda invoke --function-name pedidos --payload '{}' --cli-binary-format raw-in-base64-out salida.json --query StatusCode --output text
jq -c . salida.json
```

```salida
200
{"statusCode":401,"headers":{"content-type":"application/json"},"body":"{\"error\": \"no autorizado\"}"}
```

La función respondió **401** en su cuerpo: sin token no hace nada. (La primera invocación tarda unos segundos por el arranque en frío.)

#### Comprueba que funciona

1. Comprueba con `aws lambda list-functions --query 'Functions[].FunctionName'` que hay dos funciones.
2. Comprueba con `aws lambda list-event-source-mappings` que `procesar` está conectada a la cola.
3. **Rompe y comprueba · 2 min:** predice qué pasa si quitas las variables de entorno de `pedidos` (`aws lambda update-function-configuration --function-name pedidos --environment 'Variables={}'`) y vuelves a invocarla sin token. El código solo lee `TABLA` al **cargarse**, así que falla al iniciar con un error de variable que no existe, aunque no hayas llegado al token. Compruébalo con `invoke` y restaura las variables después.

**Si no ves eso:** si `create-function` dice que el rol no existe, crea primero el rol; si `invoke` tarda mucho, es el arranque en frío del contenedor de la función.

### Tema 3: La API protegida y la prueba de punta a punta · Experto · 60 min

#### Explicación

Exponemos `pedidos` en una **API HTTP** (módulo 8) con dos rutas: `POST /pedidos` y `GET /pedidos`. La seguridad ya está en la función: sin un token válido responde **401**.

La prueba que da confianza es la de **punta a punta**: actúas como lo haría un cliente real, sin atajos.

1. Pedir un token a Cognito.
2. Crear un pedido con `POST`.
3. Esperar unos segundos y comprobar que el pedido pasó de `nuevo` a **`procesado`** (lo hizo la otra función, sola, desde la cola).
4. Comprobar que otra persona **no ve** los pedidos de ana.

#### Ejemplos

```animacion
fl14-api
```

![Captura real: sin token la API responde 401; con el token de ana crea el pedido (estado nuevo); unos segundos después el pedido aparece procesado](./figures/m14-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| API HTTP + rutas | Dirección web de la función | La función no tiene URL |
| Prueba punta a punta | Verifica que todas las piezas encajan | Cada pieza funciona sola y el conjunto falla |
| Estado `nuevo` → `procesado` | Prueba que la cola y `procesar` funcionan | Nunca sabrías si el segundo plano corre |
| Filtro por correo | Cada persona ve solo lo suyo | Se verían los pedidos de todos |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La API**

```bash
api=$(aws apigatewayv2 create-api --name tienda --protocol-type HTTP --query ApiId --output text)
i=$(aws apigatewayv2 create-integration --api-id $api --integration-type AWS_PROXY --integration-uri arn:aws:lambda:us-east-1:000000000000:function:pedidos --payload-format-version 2.0 --query IntegrationId --output text)
aws apigatewayv2 create-route --api-id $api --route-key 'POST /pedidos' --target integrations/$i --query RouteKey --output text
aws apigatewayv2 create-route --api-id $api --route-key 'GET /pedidos' --target integrations/$i --query RouteKey --output text
aws apigatewayv2 create-stage --api-id $api --stage-name v1 --auto-deploy > /dev/null
url=http://localhost:4566/restapis/$api/v1/_user_request_/pedidos
```

```salida
POST /pedidos
GET /pedidos
```

La dirección de la API en Floci es la de `url` (el módulo 8 explica por qué).

**Ejemplo 2 · Sin token: 401**

```bash
curl -s -w ' %{http_code}\n' $url
```

```salida
{"error": "no autorizado"} 401
```

**Ejemplo 3 · Crear un pedido con el token**

```bash
u=$(aws cognito-idp list-user-pools --max-results 10 --query 'UserPools[0].Id' --output text)
c=$(aws cognito-idp list-user-pool-clients --user-pool-id $u --query 'UserPoolClients[0].ClientId' --output text)
ac=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query AuthenticationResult.AccessToken --output text)
curl -s -X POST -H 'content-type: application/json' -H "Authorization: Bearer $ac" -d '{"producto":"camiseta"}' $url | jq -c '{producto,estado}'
```

```salida
{"producto":"camiseta","estado":"nuevo"}
```

El pedido se creó con estado `nuevo`. Mientras, el mensaje ya viajó por la cola y la función `procesar` se ha activado sola. Esperamos y lo comprobamos:

```bash
sleep 8
curl -s -H "Authorization: Bearer $ac" $url | jq -c '.[] | {producto,estado}'
```

```salida
{"producto":"camiseta","estado":"procesado"}
```

El mismo pedido ahora está **`procesado`**: pasó por la API, la base de datos, la cola y la segunda función sin que tú hicieras nada más.

**Ejemplo 4 · Cada persona ve solo lo suyo**

Registramos a otro usuario, `luis`, y pedimos su lista:

```bash
aws cognito-idp admin-create-user --user-pool-id $u --username luis@ejemplo.com --temporary-password Temp1234 > /dev/null
aws cognito-idp admin-set-user-password --user-pool-id $u --username luis@ejemplo.com --password Luis12345 --permanent
al=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=luis@ejemplo.com,PASSWORD=Luis12345 --query AuthenticationResult.AccessToken --output text)
curl -s -H "Authorization: Bearer $al" $url
```

```salida
[]
```

La lista de luis está vacía (`[]`): la función filtra por el correo del token y ana y luis no se ven.

#### Comprueba que funciona

1. Crea un segundo pedido de ana (`pantalón`) y comprueba que su lista tiene **2**.
2. Crea un pedido de luis y comprueba que ahora cada uno ve **solo el suyo**.
3. **Rompe y comprueba · 2 min:** predice qué pasa si llamas con un método que no definiste (`PUT /pedidos`). La API responde **404**: no hay ruta para él. Compruébalo con `curl -X PUT`.

**Si no ves eso:** si `GET` no muestra `procesado`, espera unos segundos más (la función se activa al recibir el mensaje) y revisa que `list-event-source-mappings` la muestra `Enabled`; si todo da 401, el token es de acceso y no está vacío.

### Tema 4: Vigilar la aplicación y limpiar · Experto · 60 min

#### Explicación

Una aplicación sin vigilancia es una caja negra. Cerramos el proyecto con **observabilidad** (módulo 9):

- Los registros de `pedidos` van solos a `/aws/lambda/pedidos`, y como son JSON se buscan por campo.
- Un **filtro de métrica** cuenta las líneas con `nivel = ERROR` en una métrica `Errores`.
- Una **alarma** salta cuando hay más de 0 errores en un minuto y avisa por el tema `avisos-ops` a una cola que simula al equipo.

Y como todo lo que se crea cuesta, terminamos **limpiando**: borrar en orden inverso a como se creó es parte del trabajo.

#### Ejemplos

```animacion
fl14-observabilidad
```

![Captura real: un pedido sin producto genera un registro ERROR, la métrica suma 1, la alarma pasa a ALARM y llega el aviso a la cola del equipo](./figures/m14-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Registros JSON | Buscar por campo | Solo texto suelto |
| Filtro de métrica | Contar errores sin tocar el código | Habría que programar el contador |
| Alarma + SNS | Avisar al equipo | Los errores pasan desapercibidos |
| Limpieza | No dejar recursos olvidados | Se acumulan recursos (y gasto) |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El canal de avisos y la alarma**

```bash
t=$(aws sns list-topics --query 'Topics[0].TopicArn' --output text)
aws sqs create-queue --queue-name avisos-equipo > /dev/null
aws sns subscribe --topic-arn $t --protocol sqs --notification-endpoint arn:aws:sqs:us-east-1:000000000000:avisos-equipo --query 'length(SubscriptionArn)>`0`' --output text
aws logs put-metric-filter --log-group-name /aws/lambda/pedidos --filter-name errores --filter-pattern '{ $.nivel = "ERROR" }' --metric-transformations metricName=Errores,metricNamespace=Tienda,metricValue=1
aws cloudwatch put-metric-alarm --alarm-name pedidos-con-errores --namespace Tienda --metric-name Errores --statistic Sum --period 60 --evaluation-periods 1 --threshold 0 --comparison-operator GreaterThanThreshold --alarm-actions $t
aws cloudwatch describe-alarms --alarm-names pedidos-con-errores --query 'MetricAlarms[0].AlarmActions[0]' --output text
```

```salida
True
arn:aws:sns:us-east-1:000000000000:avisos-ops
```

El grupo de registros de `pedidos` ya existe porque la función se ejecutó. El filtro solo cuenta los eventos **nuevos**.

**Ejemplo 2 · Provocar un error**

Un pedido **sin producto** es inválido; la función lo registra como `ERROR` y responde 400:

```bash
u=$(aws cognito-idp list-user-pools --max-results 10 --query 'UserPools[0].Id' --output text)
c=$(aws cognito-idp list-user-pool-clients --user-pool-id $u --query 'UserPoolClients[0].ClientId' --output text)
ac=$(aws cognito-idp initiate-auth --client-id $c --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana@ejemplo.com,PASSWORD=Clave1234 --query AuthenticationResult.AccessToken --output text)
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'content-type: application/json' -H "Authorization: Bearer $ac" -d '{}' $url
```

```salida
400
```

**Ejemplo 3 · El error recorre todo el camino**

```bash
aws logs filter-log-events --log-group-name /aws/lambda/pedidos --filter-pattern '{ $.evento = "pedido_invalido" }' --query 'length(events) > `0`' --output text
for i in $(seq 30); do s=$(aws cloudwatch describe-alarms --alarm-names pedidos-con-errores --query 'MetricAlarms[0].StateValue' --output text); [ "$s" = ALARM ] && break; sleep 2; done; echo $s
for i in $(seq 15); do m=$(aws sqs receive-message --queue-url http://localhost:4566/000000000000/avisos-equipo --query 'Messages[0].Body' --output text); [ "$m" != None ] && break; sleep 2; done; echo "$m" | jq -r .Subject
```

```salida
True
ALARM
ALARM: "pedidos-con-errores"
```

La cadena completa: una petición inválida → registro `ERROR` → métrica `Errores` → alarma en `ALARM` → mensaje en el tema → llega a la cola del equipo. En un sistema real esa cola sería un correo, un chat o una guardia.

**Ejemplo 4 · Limpiar todo**

Se borra en orden inverso: primero lo que usa, luego lo usado.

```bash
aws apigatewayv2 delete-api --api-id $api > /dev/null
aws lambda delete-function --function-name pedidos > /dev/null
aws lambda delete-function --function-name procesar > /dev/null
aws cloudwatch delete-alarms --alarm-names pedidos-con-errores
aws cognito-idp delete-user-pool --user-pool-id $u
aws cloudformation delete-stack --stack-name base
aws cloudformation wait stack-delete-complete --stack-name base
aws sqs delete-queue --queue-url http://localhost:4566/000000000000/avisos-equipo
aws dynamodb list-tables --query 'length(TableNames)' --output text
aws sqs list-queues --query 'length(QueueUrls || `[]`)' --output text
aws lambda list-functions --query 'length(Functions)' --output text
```

```salida
0
0
0
```

No queda nada: ni tabla, ni colas, ni funciones. Tu entorno vuelve a estar como al principio, y como la parte de datos está en una plantilla, lo que construiste se puede **recrear entero** cuando quieras.

#### Comprueba que funciona

1. Antes de limpiar, genera dos errores más y comprueba que la métrica `Errores` suma más de 1.
2. Busca en los registros los eventos `pedido_creado` y cuéntalos.
3. **Rompe y comprueba · 2 min:** predice qué pasa si llamas a la API **después** de borrarla (con el ejemplo 4 ya ejecutado). Responde **404** («Invalid API id specified»): esa API ya no existe. Compruébalo con la variable `url`.

**Si no ves eso:** si la alarma no salta, revisa que el filtro de métrica se creó **después** de que la función registrara su primer evento (el grupo de registros debe existir) y que generaste el error **después** de crear el filtro; si no llega el aviso, comprueba que la cola está suscrita al tema.

**Para ir más allá:** [Arquitecturas de referencia de AWS](https://aws.amazon.com/architecture/) · [Marco de buena arquitectura](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html) · [Guía de CloudWatch](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html) · [Guía de Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl14-serverless
pregunta: Una arquitectura serverless típica de la tienda combina...
opciones:
- Un servidor único siempre encendido
- [x] API Gateway + Lambda + DynamoDB, pagando por uso y escalando solo
- Solo S3
- Solo una base relacional
pista: Sin servidores que administrar, por evento.
paso: API Gateway recibe la petición y dispara una Lambda.
paso: La Lambda lee/escribe en DynamoDB; todo escala y se paga por uso.
```

```practica
id: cl14-iac
pregunta: Para desplegar toda esa infraestructura de forma reproducible, ¿qué usas?
opciones:
- Clicks en la consola
- [x] Infraestructura como código (CloudFormation u otra plantilla), versionada en Git
- Copias manuales
- Correos
pista: Reproducible y versionable, no a mano.
paso: Hacerlo a mano no es repetible ni auditable.
paso: IaC lo declara en una plantilla versionada y lo aplica igual en cada entorno.
```
