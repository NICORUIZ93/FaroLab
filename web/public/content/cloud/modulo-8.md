# Módulo 8: API Gateway: tu función como una API web

**Objetivo:** aprender **API Gateway**, el servicio que da a tus funciones una **dirección web con rutas** (`GET /productos`, `POST /productos`): crear una API HTTP, conectar rutas a Lambda, leer parámetros y cuerpos, construir una API real de productos guardada en DynamoDB, y conocer la API REST clásica con CORS.

Necesitas Docker, la AWS CLI v2, `jq` y `zip` (capítulo 0 y módulo 4). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/api`; todos los archivos están completos aquí. Cada salida es la que dio Floci 2.7.0 con la AWS CLI y `curl` al ejecutar el ejemplo.

> **La dirección de la API en Floci:** en AWS real la API vive en `https://<id>.execute-api.<región>.amazonaws.com/<ruta>`. En Floci se usa una dirección equivalente que no necesita configurar nombres de dominio: `http://localhost:4566/restapis/<id>/<etapa>/_user_request_/<ruta>`. Todo lo demás (rutas, integraciones, etapas) funciona igual que en AWS.

**Vienes de:** [Módulo 7: Lambda: funciones sin servidores](/curso/cloud/7).

**Sigues con:** [Módulo 9: CloudWatch: registros, métricas y alarmas](/curso/cloud/9).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci, las cuatro variables de la AWS CLI y el **rol** que usarán las funciones (módulo 5).

`api/docker-compose.yml`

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

`api/confianza.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "lambda.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

```bash
cd ~/labs/cloud/aurora/api
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
aws iam create-role --role-name rol-lambda --assume-role-policy-document file://confianza.json --query Role.RoleName --output text
```

```salida
rol-lambda
```

El rol existe y puedes seguir.

## Aprende construyendo

### Tema 1: De una función a una dirección web · Básico · 50 min

#### Explicación

En el módulo 7 una función tenía una **URL de función**: una sola dirección. Una aplicación real necesita **varias rutas** (`/productos`, `/pedidos`), distintos **métodos** (leer con `GET`, crear con `POST`) y control sobre quién entra. Eso lo da **API Gateway**: es la «puerta de entrada» de tu aplicación. Recibe cada petición web y la **reenvía** al servicio que corresponda (casi siempre una función Lambda).

Las piezas de una **API HTTP** (la versión moderna y sencilla):

- **API**: el conjunto; tiene un identificador (`id`) que aparece en su dirección.
- **Integración**: a qué servicio se reenvía. Con `AWS_PROXY` hacia Lambda, API Gateway entrega la petición completa a la función y devuelve tal cual lo que ella responda.
- **Ruta** (*route*): un método y una ruta (`GET /productos`) conectados a una integración.
- **Etapa** (*stage*): una versión publicada de la API (`v1`, `prod`). Con la opción `--auto-deploy`, cada cambio se publica solo.
- **Permiso**: la función debe permitir que API Gateway la invoque (`lambda add-permission`), si no, la llamada es rechazada.

#### Ejemplos

```animacion
fl08-api
```

![Captura real: se crea la API, la integración con la función eco, la ruta GET /productos y una petición curl devuelve el JSON de la función](./figures/m08-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| API | Agrupa rutas bajo una dirección | No hay puerta de entrada |
| Integración `AWS_PROXY` | Reenvía la petición completa a Lambda | API Gateway no sabe a quién llamar |
| Ruta | Une método y ruta con una integración | La petición recibe `404` |
| Etapa | Publica la API bajo un nombre | La API existe pero nadie puede llamarla |
| Permiso de Lambda | Autoriza a API Gateway a invocar | La función rechaza la llamada |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La función que atenderá**

Una función «eco» que devuelve lo que recibió, para ver exactamente qué le entrega API Gateway:

`api/eco.py`

```python
import json

def lambda_handler(event, context):
    cuerpo = {
        # la API HTTP (v2) entrega rawPath y requestContext.http; la REST (v1), path y httpMethod
        "metodo": event.get("httpMethod") or event["requestContext"]["http"]["method"],
        "ruta": event.get("rawPath") or event["path"],
        "consulta": event.get("queryStringParameters"),
        "parametros": event.get("pathParameters"),
        "cuerpo": event.get("body"),
    }
    return {"statusCode": 200, "headers": {"content-type": "application/json"}, "body": json.dumps(cuerpo)}
```

```bash
zip -q eco.zip eco.py
aws lambda create-function --function-name eco --runtime python3.12 --handler eco.lambda_handler --zip-file fileb://eco.zip --role arn:aws:iam::000000000000:role/rol-lambda --query State --output text
```

```salida
Active
```

**Ejemplo 2 · Crear la API, la integración, la ruta y la etapa**

Cuatro comandos; guardamos cada identificador en una variable:

```bash
api=$(aws apigatewayv2 create-api --name tienda --protocol-type HTTP --query ApiId --output text)
integ=$(aws apigatewayv2 create-integration --api-id $api --integration-type AWS_PROXY --integration-uri arn:aws:lambda:us-east-1:000000000000:function:eco --payload-format-version 2.0 --query IntegrationId --output text)
aws apigatewayv2 create-route --api-id $api --route-key 'GET /productos' --target integrations/$integ --query RouteKey --output text
aws apigatewayv2 create-stage --api-id $api --stage-name v1 --auto-deploy --query StageName --output text
```

```salida
GET /productos
v1
```

`--route-key 'GET /productos'` es el método y la ruta; `--payload-format-version 2.0` es el formato moderno del evento que recibe la función.

**Ejemplo 3 · Permitir que API Gateway llame a la función**

```bash
aws lambda add-permission --function-name eco --statement-id apigw --action lambda:InvokeFunction --principal apigateway.amazonaws.com --query 'length(Statement)>`0`' --output text
```

```salida
True
```

En AWS real, olvidar este paso da un error `500`: la API existe pero la función no acepta su llamada.

**Ejemplo 4 · Llamar a la API**

```bash
base=http://localhost:4566/restapis/$api/v1/_user_request_
curl -s -m 60 $base/productos
echo
```

```salida
{"metodo": "GET", "ruta": "/productos", "consulta": null, "parametros": null, "cuerpo": null}
```

Tu petición `GET /productos` pasó por API Gateway, llegó a la función `eco` y su respuesta volvió al `curl`. El JSON muestra qué datos recibe tu función: método, ruta, consulta, parámetros y cuerpo.

#### Comprueba que funciona

1. Crea otra función `hola` que devuelva `{"mensaje": "Hola"}` con `statusCode 200` y conéctala a una ruta `GET /hola`.
2. Llama a la ruta con `curl` y comprueba la respuesta.
3. **Rompe y comprueba · 2 min:** predice qué responde la API si pides una ruta que no existe (`/nada`). Responde `404 Not Found` y la función ni se entera. Compruébalo con `curl -i`.

**Si no ves eso:** si `curl` devuelve `404` en una ruta que sí creaste, revisa que la etapa del `base` coincida con la que creaste (`v1`) y que la ruta esté escrita igual (con `/` inicial); si devuelve un error del lado del servidor, comprueba el permiso (`add-permission`) y que el ARN de la función sea correcto; si la primera llamada tarda, es el arranque en frío de la función.

### Tema 2: Rutas, parámetros y cuerpos · Intermedio · 50 min

#### Explicación

Una API se vuelve útil cuando la función puede saber **qué le piden**. API Gateway le entrega todo en el evento:

- **Parámetros de ruta**: partes variables del camino. La ruta `GET /productos/{id}` acepta `/productos/7` y entrega `{"id": "7"}` en `pathParameters`.
- **Parámetros de consulta** (*query string*): lo que va después de `?` (`/productos?color=azul`) llega en `queryStringParameters`.
- **Cuerpo** (`body`): los datos que envía un `POST` o `PUT`, como texto. Si el cliente avisa que es JSON (`content-type: application/json`), llega tal cual y tu función lo convierte con `json.loads`.
- **Método**: en `requestContext.http.method`.

Dos ideas más:

- Una **ruta voladora** `$default` atrapa todo lo que no coincide con otra ruta; sin ella, lo no definido da `404`.
- Una **misma función puede atender varias rutas** y decidir según método y ruta, o puedes usar una función por ruta. Lo habitual es una función por recurso (todo lo de productos junto).

#### Ejemplos

```animacion
fl08-rutas
```

![Captura real: GET /productos/7 entrega el parámetro id, la consulta color y un POST llega con su cuerpo JSON](./figures/m08-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `{id}` en la ruta | Captura una parte variable del camino | Una ruta por cada producto |
| `queryStringParameters` | Recibe filtros opcionales | No hay forma de filtrar sin crear rutas |
| `body` | Trae los datos que se envían | Un `POST` no puede crear nada |
| Método en la ruta | Distingue leer de crear | Todo se trataría igual |

Más ejemplos, de a un escalón:

Estos ejemplos usan la función `eco` y la API del tema 1; si empiezas aquí, repite del tema 1 los ejemplos 1 a 3.

**Ejemplo 1 · Más rutas hacia la misma función**

```bash
aws apigatewayv2 create-route --api-id $api --route-key 'GET /productos/{id}' --target integrations/$integ --query RouteKey --output text
aws apigatewayv2 create-route --api-id $api --route-key 'POST /productos' --target integrations/$integ --query RouteKey --output text
aws apigatewayv2 get-routes --api-id $api --query 'Items[].RouteKey' --output text | tr '\t' '\n' | sort
```

```salida
GET /productos/{id}
POST /productos
GET /productos
GET /productos/{id}
POST /productos
```

(La primera pareja son las rutas que acabas de crear; luego, el listado completo ordenado: ya hay tres rutas.)

**Ejemplo 2 · Un parámetro de ruta y uno de consulta**

```bash
curl -s -m 60 "$base/productos/7?color=azul"
echo
```

```salida
{"metodo": "GET", "ruta": "/productos/7", "consulta": {"color": "azul"}, "parametros": {"id": "7"}, "cuerpo": null}
```

`7` llegó como `parametros.id` y `color=azul` como `consulta`. Los valores siempre llegan **como texto**: tu función convierte lo que necesite.

**Ejemplo 3 · Enviar datos con un POST**

```bash
curl -s -m 60 -X POST -H 'content-type: application/json' -d '{"sku":"ZA-40","precio":189900}' $base/productos
echo
```

```salida
{"metodo": "POST", "ruta": "/productos", "consulta": null, "parametros": null, "cuerpo": "{\"sku\":\"ZA-40\",\"precio\":189900}"}
```

El cuerpo llega como **texto**: la función lo convierte con `json.loads(event["body"])` antes de usarlo (tema 3).

**Ejemplo 4 · Lo que no está definido**

```bash
curl -s -m 60 -o /dev/null -w '%{http_code}\n' $base/nada
curl -s -m 60 -o /dev/null -w '%{http_code}\n' -X DELETE $base/productos
```

```salida
404
404
```

`/nada` no existe y `DELETE /productos` no está definido (solo `GET` y `POST`): ambos dan `404`. La API solo responde a las combinaciones método-ruta que creaste.

#### Comprueba que funciona

1. Añade una ruta `GET /clientes/{id}/pedidos` y llámala con un identificador: comprueba que `parametros.id` llega bien.
2. Envía un `POST` sin la cabecera `content-type` y observa cómo llega el cuerpo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pides `/productos/7/extra`. La ruta `GET /productos/{id}` solo cubre un nivel: la API responde `404`. Compruébalo con `curl -s -o /dev/null -w '%{http_code}\n'`.

**Si no ves eso:** si `parametros` llega vacío, la ruta no lleva `{id}` entre llaves; si el cuerpo llega codificado en un texto raro, el cliente no envió `content-type: application/json` (API Gateway lo entrega en base64, y el evento trae `isBase64Encoded` verdadero).

### Tema 3: Una API real: productos con DynamoDB · Experto · 60 min

#### Explicación

Ahora todo junto: una **API de productos** que guarda y lee en **DynamoDB** (módulo 2), con una sola función que atiende cuatro rutas. La función decide qué hacer según el **método** y si hay un **`sku`** en la ruta:

| Petición | Qué hace | Respuesta |
|---|---|---|
| `GET /productos` | Lista todos | `200` y la lista |
| `GET /productos/{sku}` | Lee uno | `200` y el producto, o `404` si no existe |
| `POST /productos` | Crea o reemplaza uno | `201` y el producto |
| `DELETE /productos/{sku}` | Borra uno | `200` y confirmación |

Dos detalles que importan:

- Dentro de Lambda, el código llega a Floci (y en AWS real, a DynamoDB) **sin que le pases claves**: la función usa el **rol** con el que se ejecuta. Floci además le entrega la dirección de su endpoint en una variable de entorno, así que `boto3` (la biblioteca de AWS para Python, ya incluida en Lambda) funciona sin configurar nada.
- DynamoDB devuelve los números como `Decimal`; hay que convertirlos para poder escribir JSON.

#### Ejemplos

```animacion
fl08-productos
```

![Captura real: un POST crea el producto, un GET lo lee, un GET de uno inexistente devuelve 404 y DELETE lo borra](./figures/m08-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Una función por recurso | Agrupa la lógica de productos | Cuatro funciones casi iguales |
| Códigos de estado (`201`, `404`) | Dicen al cliente qué pasó | El cliente no distingue éxito de error |
| `boto3` con el rol | Accede a DynamoDB sin claves en el código | Habría secretos escritos en la función |
| Conversión de `Decimal` | DynamoDB devuelve `Decimal`, JSON no lo admite | `Object of type Decimal is not JSON serializable` |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La tabla y la función**

`api/productos.py`

```python
import json
import boto3

tabla = boto3.resource("dynamodb").Table("Productos")

def numero(valor):
    # DynamoDB devuelve Decimal; JSON necesita int o float
    return int(valor) if valor == int(valor) else float(valor)

def responder(codigo, datos):
    return {
        "statusCode": codigo,
        "headers": {"content-type": "application/json"},
        "body": json.dumps(datos, default=numero),
    }

def lambda_handler(event, context):
    metodo = event["requestContext"]["http"]["method"]
    sku = (event.get("pathParameters") or {}).get("sku")

    if metodo == "GET" and sku:
        item = tabla.get_item(Key={"sku": sku}).get("Item")
        return responder(200, item) if item else responder(404, {"error": "no existe"})
    if metodo == "GET":
        return responder(200, tabla.scan()["Items"])
    if metodo == "POST":
        producto = json.loads(event["body"])
        tabla.put_item(Item=producto)
        return responder(201, producto)
    if metodo == "DELETE" and sku:
        tabla.delete_item(Key={"sku": sku})
        return responder(200, {"borrado": sku})
    return responder(400, {"error": "peticion no soportada"})
```

```bash
aws dynamodb create-table --table-name Productos --attribute-definitions AttributeName=sku,AttributeType=S --key-schema AttributeName=sku,KeyType=HASH --billing-mode PAY_PER_REQUEST --query TableDescription.TableStatus --output text
zip -q productos.zip productos.py
aws lambda create-function --function-name productos --runtime python3.12 --handler productos.lambda_handler --zip-file fileb://productos.zip --role arn:aws:iam::000000000000:role/rol-lambda --query State --output text
```

```salida
ACTIVE
Active
```

**Ejemplo 2 · Las cuatro rutas**

Una nueva API, una integración, cuatro rutas y la etapa. Un `for` en una línea crea las rutas:

```bash
api2=$(aws apigatewayv2 create-api --name productos-api --protocol-type HTTP --query ApiId --output text)
integ2=$(aws apigatewayv2 create-integration --api-id $api2 --integration-type AWS_PROXY --integration-uri arn:aws:lambda:us-east-1:000000000000:function:productos --payload-format-version 2.0 --query IntegrationId --output text)
for r in 'GET /productos' 'GET /productos/{sku}' 'POST /productos' 'DELETE /productos/{sku}'; do aws apigatewayv2 create-route --api-id $api2 --route-key "$r" --target integrations/$integ2 --query RouteKey --output text; done
aws apigatewayv2 create-stage --api-id $api2 --stage-name v1 --auto-deploy --query StageName --output text
aws lambda add-permission --function-name productos --statement-id apigw --action lambda:InvokeFunction --principal apigateway.amazonaws.com --query 'length(Statement)>`0`' --output text
```

```salida
GET /productos
GET /productos/{sku}
POST /productos
DELETE /productos/{sku}
v1
True
```

**Ejemplo 3 · Crear y leer productos**

```bash
base2=http://localhost:4566/restapis/$api2/v1/_user_request_
curl -s -m 60 -X POST -H 'content-type: application/json' -d '{"sku":"ZA-40","nombre":"Zapatilla Aurora","precio":189900}' $base2/productos
echo
curl -s -m 60 -X POST -H 'content-type: application/json' -d '{"sku":"CA-M","nombre":"Camiseta Faro","precio":59900}' $base2/productos > /dev/null
curl -s -m 60 $base2/productos/ZA-40
echo
curl -s -m 60 $base2/productos | jq -c '[.[].sku] | sort'
```

```salida
{"sku": "ZA-40", "nombre": "Zapatilla Aurora", "precio": 189900}

{"sku": "ZA-40", "nombre": "Zapatilla Aurora", "precio": 189900}

["CA-M","ZA-40"]
```

El `POST` respondió `201` con el producto; el `GET` por sku lo leyó de DynamoDB; y el listado trae los dos.

**Ejemplo 4 · Un producto inexistente y borrar**

```bash
curl -s -m 60 -o /dev/null -w '%{http_code}\n' $base2/productos/NO-EXISTE
curl -s -m 60 -X DELETE $base2/productos/CA-M
echo
curl -s -m 60 $base2/productos | jq -c '[.[].sku]'
aws dynamodb scan --table-name Productos --select COUNT --query Count --output text
```

```salida
404
{"borrado": "CA-M"}

["ZA-40"]
1
```

Un sku inexistente da `404`, el `DELETE` quita `CA-M`, y el escaneo directo de la tabla confirma que ahora hay solo **1** producto: lo que hizo la API quedó guardado de verdad en DynamoDB.

#### Comprueba que funciona

1. Crea tres productos con `POST` y comprueba que `GET /productos` los lista.
2. Borra uno y comprueba con `aws dynamodb scan` que desapareció de la tabla.
3. **Rompe y comprueba · 2 min:** predice qué pasa si envías un `POST` con un cuerpo que no es JSON válido (`-d 'esto no es json'`). La función lanza una excepción en `json.loads` y la API responde con un error `500`. Compruébalo con `-o /dev/null -w '%{http_code}\n'`. Un código más cuidadoso atraparía el error y devolvería `400`.

**Si no ves eso:** si el `GET` responde `500`, mira los registros de la función (`aws logs filter-log-events --log-group-name /aws/lambda/productos`) para ver la excepción; si dice que la tabla no existe, crea `Productos` antes de la primera llamada; si un número sale como texto, la conversión de `Decimal` no se aplicó.

### Tema 4: API REST clásica y CORS · Experto · 50 min

#### Explicación

API Gateway tiene **dos familias**:

| | API HTTP (v2) | API REST (v1) |
|---|---|---|
| Comando | `apigatewayv2` | `apigateway` |
| Enfoque | Sencilla, rápida, barata | Más funciones (claves de uso, planes, validación de peticiones, caché) |
| Configuración | Rutas con `GET /productos` | Recursos y métodos por separado |
| Cuándo | La opción por defecto | Si necesitas esas funciones extra |

En la **API REST** construyes el árbol a mano: un **recurso** por cada tramo de la ruta (`/productos`), un **método** en cada recurso (`GET`), una **integración** por método, y publicas con un **despliegue** (*deployment*) en una **etapa**.

Y un tema de la web real: **CORS**. Un navegador solo deja que una página (`https://tienda.com`) llame a una API de **otro origen** si la API responde con cabeceras que lo permiten (`Access-Control-Allow-Origin`). Sin ellas, el navegador bloquea la respuesta aunque la API funcione. En las APIs HTTP se activa con una configuración, sin escribir código.

#### Ejemplos

```animacion
fl08-rest-cors
```

![Captura real: la API REST con recurso, método e integración responde igual que la HTTP; y con CORS configurado la respuesta trae Access-Control-Allow-Origin](./figures/m08-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Recurso | Un tramo de la ruta (`/productos`) | La API REST no tiene rutas |
| Método | `GET`, `POST`… sobre el recurso | El recurso existe pero no responde a nada |
| Despliegue | Publica los cambios en una etapa | La configuración no se aplica |
| CORS | Autoriza llamadas desde páginas de otro origen | El navegador bloquea la respuesta |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una API REST: el árbol de recursos**

Toda API REST empieza con un recurso raíz (`/`). Creamos la API, buscamos la raíz y colgamos `/productos`:

```bash
rid=$(aws apigateway create-rest-api --name tienda-rest --query id --output text)
raiz=$(aws apigateway get-resources --rest-api-id $rid --query 'items[0].id' --output text)
pid=$(aws apigateway create-resource --rest-api-id $rid --parent-id $raiz --path-part productos --query id --output text)
aws apigateway get-resources --rest-api-id $rid --query 'items[].path' --output text | tr '\t' '\n' | sort
```

```salida
/
/productos
```

**Ejemplo 2 · Método, integración y despliegue**

```bash
aws apigateway put-method --rest-api-id $rid --resource-id $pid --http-method GET --authorization-type NONE --query httpMethod --output text
aws apigateway put-integration --rest-api-id $rid --resource-id $pid --http-method GET --type AWS_PROXY --integration-http-method POST --uri arn:aws:apigateway:us-east-1:lambda:path/2015-03-31/functions/arn:aws:lambda:us-east-1:000000000000:function:eco/invocations --query type --output text
aws apigateway create-deployment --rest-api-id $rid --stage-name prod --query 'length(id)>`0`' --output text
```

```salida
GET
AWS_PROXY
True
```

El método es `GET` sin autorización, la integración es `AWS_PROXY` hacia la función `eco` (el `--uri` es un formato fijo de AWS que envuelve el ARN de la función) y el despliegue publica todo en la etapa `prod`.

**Ejemplo 3 · Llamar a la API REST**

```bash
curl -s -m 60 http://localhost:4566/restapis/$rid/prod/_user_request_/productos | jq -c '{ruta: .ruta, metodo: .metodo}'
```

```salida
{"ruta":"/productos","metodo":"GET"}
```

Es la misma función `eco`, atendida ahora por una API REST. (El evento de una API REST tiene otro formato —versión 1.0— que el de la HTTP: `path` y `httpMethod` en lugar de `rawPath` y `requestContext.http`. Por eso el código de `eco` acepta ambos.)

**Ejemplo 4 · Activar CORS en la API HTTP**

Volvemos a la API HTTP del tema 1 y permitimos llamadas desde otro origen:

```bash
aws apigatewayv2 update-api --api-id $api --cors-configuration AllowOrigins='*',AllowMethods='GET,POST',AllowHeaders='content-type' --query CorsConfiguration.AllowOrigins --output text
curl -s -m 60 -i -H 'Origin: http://mi-pagina.com' $base/productos | grep -i '^access-control-allow-origin'
```

```salida
*
Access-Control-Allow-Origin: *
```

La respuesta ahora lleva `Access-Control-Allow-Origin: *`: un navegador permitirá a cualquier página leerla. En producción pon el origen concreto (`https://tienda.com`) en lugar de `*`.

#### Comprueba que funciona

1. Añade a la API REST un recurso `/clientes` con método `GET` hacia la función `eco`, despliégalo y llámalo.
2. Cambia `AllowOrigins` a un origen concreto y comprueba la cabecera de la respuesta.
3. **Rompe y comprueba · 2 min:** añade a `/productos` un método `POST` (con su integración) **sin** volver a desplegar y llámalo. En **AWS real** la ruta nueva no responde hasta ejecutar `create-deployment`, porque los cambios de una API REST solo se publican al desplegar. **Floci es más permisivo**: sirve el método de inmediato y responde `200`. No te acostumbres: en AWS real, despliega siempre después de cambiar.

**Si no ves eso:** si la API REST devuelve `404`, revisa que hiciste `create-deployment` **después** de crear la integración y que la etapa del `curl` es la del despliegue (`prod`); si `put-integration` pide `--integration-http-method`, es siempre `POST` para Lambda aunque el método público sea `GET`.

**Para ir más allá:** [Guía de API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html) · [API HTTP](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api.html) · [Formato del evento 2.0](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html) · [Elegir entre HTTP y REST](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-vs-rest.html) · [CORS en API HTTP](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl8-apigw
pregunta: API Gateway convierte una Lambda en...
opciones:
- Una base de datos
- [x] Una API web (endpoint HTTP) que los clientes pueden llamar
- Un bucket
- Una cola
pista: Pone una puerta HTTP delante de la función.
paso: Una Lambda sola no tiene URL pública para clientes HTTP.
paso: API Gateway le da un endpoint y gestiona rutas, auth y límites.
```

```practica
id: cl8-ratelimit
pregunta: ¿Qué tarea transversal suele hacer API Gateway?
opciones:
- Compilar la función
- [x] Autenticación, throttling (límite de peticiones) y validación de entrada
- Guardar objetos
- Entrenar modelos
pista: Lo común a todas las peticiones, en la puerta.
paso: Validar y limitar en cada función se duplicaría.
paso: API Gateway lo centraliza antes de invocar la Lambda.
```
