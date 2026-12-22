# Módulo 7: Lambda: funciones sin servidores

**Objetivo:** aprender **Lambda**, el servicio que ejecuta tu código **sin que administres ningún servidor**: crear y probar una función, configurarla (variables, memoria, tiempo), entender sus errores y registros, versionarla con alias y conectarla a disparadores reales (una cola SQS y una dirección web).

Necesitas Docker, la AWS CLI v2, `jq` y `zip` (capítulo 0 y módulo 4). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/funciones`; todos los archivos están completos aquí. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

> **Dos cosas que debes saber de Lambda en Floci:** cada función corre en **su propio contenedor Docker** (por eso el archivo de Compose monta el socket de Docker), y la **primera** vez que se invoca una función tarda unos segundos mientras Floci descarga la imagen del lenguaje y arranca el contenedor. Las siguientes llamadas son rápidas. En AWS real pasa algo parecido, y se llama **arranque en frío** (*cold start*).

**Vienes de:** [Módulo 6: Secrets Manager y SSM: secretos y configuración](/curso/cloud/6).

**Sigues con:** [Módulo 8: API Gateway: tu función como una API web](/curso/cloud/8).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está. El bloque también crea el **rol** que usarán las funciones (módulo 5): Lambda exige uno para ejecutar tu código.

`funciones/docker-compose.yml`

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

`funciones/confianza.json`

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
cd ~/labs/cloud/aurora/funciones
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

### Tema 1: Tu primera función · Básico · 50 min

#### Explicación

Normalmente, para ejecutar un programa necesitas un servidor: alquilarlo, instalarle el sistema, mantenerlo encendido aunque nadie lo use. **Lambda** elimina eso: subes **solo tu función** (un trozo de código) y AWS la ejecuta **cuando algo la llama**, en el momento justo, y la apaga después. Pagas únicamente por el tiempo que corre. A esto se le llama **computación sin servidores** (*serverless*): los servidores existen, pero no son asunto tuyo.

Una función Lambda se define con cuatro cosas:

- **Código**: un archivo comprimido en `.zip`.
- **Entorno de ejecución** (*runtime*): el lenguaje y su versión (`python3.12`, `nodejs20.x`).
- **Manejador** (*handler*): dónde empieza el código, con el formato `archivo.función`. `handler.lambda_handler` significa «en el archivo `handler.py`, la función `lambda_handler`».
- **Rol**: el permiso con el que se ejecuta (módulo 5).

Tu función recibe dos cosas: el **evento** (los datos de entrada, en JSON) y el **contexto** (información sobre la ejecución: nombre de la función, memoria, tiempo restante). Lo que **devuelve** es la respuesta.

#### Ejemplos

```animacion
fl07-funcion
```

![Captura real: se comprime handler.py, se crea la función saludo y se invoca con un nombre; la respuesta es el JSON que devolvió el código](./figures/m07-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `.zip` con el código | Es lo que Lambda ejecuta | No hay nada que correr |
| Runtime | Dice con qué lenguaje se ejecuta | Lambda no sabe cómo leer el código |
| Handler | Marca el punto de entrada | `Handler not found` al invocar |
| Rol | Los permisos de la función | Lambda rechaza crear la función |
| Evento y contexto | Datos de entrada e información de la ejecución | La función no sabe qué hacer |

Más ejemplos, de a un escalón:

**Ejemplo 1 · El código de la función**

Un archivo Python con una función que recibe un `evento`, saluda al `nombre` que traiga y devuelve un diccionario:

`funciones/handler.py`

```python
def lambda_handler(event, context):
    nombre = event.get("nombre", "mundo")
    return {"mensaje": f"Hola, {nombre}", "funcion": context.function_name}
```

Si el evento no trae `nombre`, usa `"mundo"`. `context.function_name` es el nombre con el que la creaste.

**Ejemplo 2 · Crear la función**

Se comprime el código y se crea la función. El `fileb://` indica «archivo binario»:

```bash
zip -q handler.zip handler.py
aws lambda create-function --function-name saludo --runtime python3.12 --handler handler.lambda_handler --zip-file fileb://handler.zip --role arn:aws:iam::000000000000:role/rol-lambda --query '[FunctionName,Runtime,State]' --output text
```

```salida
saludo	python3.12	Active
```

`State` en `Active` significa que está lista para recibir llamadas.

**Ejemplo 3 · Invocarla**

`invoke` ejecuta la función. El evento va en `--payload`, y la respuesta se guarda en un archivo (`respuesta.json`) porque la pantalla solo muestra los datos de la llamada:

```bash
aws lambda invoke --function-name saludo --payload '{"nombre":"Ana"}' --cli-binary-format raw-in-base64-out respuesta.json --query '[StatusCode,FunctionError]' --output text
cat respuesta.json
```

```salida
200	None
{"mensaje": "Hola, Ana", "funcion": "saludo"}
```

`StatusCode 200` significa que Lambda **ejecutó** la función; `FunctionError None` dice que tu código no falló. La **primera** invocación tardó varios segundos (arranque en frío); la siguiente es casi inmediata.

**Ejemplo 4 · Sin datos de entrada**

```bash
aws lambda invoke --function-name saludo --payload '{}' --cli-binary-format raw-in-base64-out respuesta.json --query StatusCode --output text
cat respuesta.json
aws lambda list-functions --query 'Functions[].FunctionName' --output text
```

```salida
200
{"mensaje": "Hola, mundo", "funcion": "saludo"}
saludo
```

Con un evento vacío, el código usa el valor por defecto `mundo`.

#### Comprueba que funciona

1. Escribe tu propia función `despedida` (en `despedida.py`) que devuelva `{"mensaje": "Adiós, <nombre>"}`.
2. Créala, invócala con tu nombre y comprueba la respuesta en el archivo.
3. **Rompe y comprueba · 2 min:** predice qué pasa si creas la función con el handler equivocado (`--handler handler.otra`). La función se crea, pero al invocarla el resultado es un error (`FunctionError` con `Runtime.HandlerNotFound`): Lambda no encuentra esa función dentro del archivo. Compruébalo y mira `respuesta.json`.

**Si no ves eso:** si `create-function` dice `InvalidParameterValueException` sobre el rol, el rol `rol-lambda` no existe (créalo con el «Punto de partida»); si la primera invocación parece colgada, espera: Floci está descargando la imagen de Python y puede tardar un minuto la primera vez; si `invoke` dice `ResourceNotFoundException`, el nombre de la función está mal escrito.

### Tema 2: Configuración, errores y registros · Intermedio · 50 min

#### Explicación

Una función se **configura** sin tocar su código:

- **Variables de entorno**: pares `NOMBRE=valor` que tu código lee (`os.environ`). Sirven para cosas que cambian por entorno (¡pero **no** para secretos! Esos se leen de Secrets Manager, módulo 6).
- **Memoria** (`--memory-size`, de 128 a 10240 MB): AWS reparte la **potencia de CPU en proporción a la memoria**. Más memoria, más rápido y más caro por segundo.
- **Tiempo límite** (`--timeout`, hasta 900 s): si la función tarda más, Lambda la corta.

Cuando el **código falla** (una excepción), Lambda no lo oculta: la llamada igual devuelve `StatusCode 200` (Lambda cumplió su parte) pero con **`FunctionError: Unhandled`** y, en la respuesta, el tipo de error y la traza. Siempre revisa `FunctionError`, no solo el código de estado.

Todo lo que tu función **imprime** (`print`) va a los **registros** (*logs*) de CloudWatch, y con `--log-type Tail` puedes ver las últimas líneas en la misma llamada.

#### Ejemplos

```animacion
fl07-configuracion
```

![Captura real: una función con variable ENTORNO que cambia de dev a prod, y una función que falla con ZeroDivisionError y deja FunctionError Unhandled](./figures/m07-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Variables de entorno | Cambian el comportamiento sin cambiar código | Habría que editar el código por entorno |
| Memoria | Fija recursos y velocidad | Pocas funciones intensivas se ejecutan a tiempo |
| Timeout | Evita funciones colgadas | Una función con un bucle infinito gastaría sin parar |
| `FunctionError` | Dice si el código falló | Creerías que funcionó porque el estado es 200 |
| Registros | Muestran qué hizo la función | No hay manera de depurar |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una función configurable**

El código lee la variable `ENTORNO` y la memoria asignada:

`funciones/conf.py`

```python
import os

def lambda_handler(event, context):
    return {"entorno": os.environ.get("ENTORNO"), "memoria": context.memory_limit_in_mb}
```

```bash
zip -q conf.zip conf.py
aws lambda create-function --function-name conf --runtime python3.12 --handler conf.lambda_handler --zip-file fileb://conf.zip --role arn:aws:iam::000000000000:role/rol-lambda --environment 'Variables={ENTORNO=dev}' --memory-size 256 --timeout 10 --query '[MemorySize,Timeout]' --output text
aws lambda invoke --function-name conf --payload '{}' --cli-binary-format raw-in-base64-out respuesta.json > /dev/null
cat respuesta.json
```

```salida
256	10
{"entorno": "dev", "memoria": "256"}
```

**Ejemplo 2 · Cambiar la configuración sin cambiar el código**

```bash
aws lambda update-function-configuration --function-name conf --environment 'Variables={ENTORNO=prod}' --query Environment.Variables.ENTORNO --output text
aws lambda invoke --function-name conf --payload '{}' --cli-binary-format raw-in-base64-out respuesta.json > /dev/null
cat respuesta.json
```

```salida
prod
{"entorno": "prod", "memoria": "256"}
```

El mismo código, otro entorno. (Si ejecutas la invocación justo después del cambio, Lambda puede tardar un instante en aplicarlo: repite si ves el valor viejo.)

**Ejemplo 3 · Una función que falla**

El código divide por cero:

`funciones/roto.py`

```python
def lambda_handler(event, context):
    return 1 / 0
```

```bash
zip -q roto.zip roto.py
aws lambda create-function --function-name roto --runtime python3.12 --handler roto.lambda_handler --zip-file fileb://roto.zip --role arn:aws:iam::000000000000:role/rol-lambda --query State --output text
aws lambda invoke --function-name roto --payload '{}' --cli-binary-format raw-in-base64-out error.json --query '[StatusCode,FunctionError]' --output text
jq -r '[.errorType, .errorMessage] | @tsv' error.json
```

```salida
Active
200	Unhandled
ZeroDivisionError	division by zero
```

`StatusCode` es 200, pero `FunctionError` dice **`Unhandled`**: el código falló. El archivo de respuesta trae el tipo de error y el mensaje (y una traza completa con las líneas del código).

**Ejemplo 4 · Ver lo que imprime la función**

`print` va a los registros. Con `--log-type Tail` ves las últimas líneas al instante:

`funciones/registro.py`

```python
def lambda_handler(event, context):
    print("procesando", event)
    return "ok"
```

```bash
zip -q registro.zip registro.py
aws lambda create-function --function-name registro --runtime python3.12 --handler registro.lambda_handler --zip-file fileb://registro.zip --role arn:aws:iam::000000000000:role/rol-lambda --query State --output text
aws lambda invoke --function-name registro --payload '{"pedido":7}' --cli-binary-format raw-in-base64-out respuesta.json --log-type Tail --query LogResult --output text | base64 -d | head -1
```

```salida
Active
procesando {'pedido': 7}
```

El resultado viene en base64 (por eso el `base64 -d`). En el módulo 9 veremos los registros con más detalle.

#### Comprueba que funciona

1. Crea una función que lea la variable `SALUDO` y la devuelva.
2. Cambia su valor con `update-function-configuration` y comprueba que la respuesta cambia sin editar el código.
3. **Rompe y comprueba · 2 min:** predice qué pasa si pones `--timeout 1` y la función hace una pausa de 3 segundos (`import time; time.sleep(3)`). Lambda corta la ejecución y `FunctionError` aparece con un mensaje de tiempo agotado (*Task timed out*). Compruébalo y mira `respuesta.json`.

**Si no ves eso:** si `FunctionError` aparece vacío (`None`) pero esperabas un error, tu código no lanzó la excepción: revisa que el handler apunte al archivo correcto; si `base64 -d` imprime basura, quitaste `--output text` o el `--query LogResult`.

### Tema 3: Actualizar código, versiones y alias · Experto · 50 min

#### Explicación

Cambiar una función en producción es delicado: si el cambio trae un error, falla para todos a la vez. Lambda ofrece dos herramientas para cambiar con red de seguridad:

- **Versiones**: una versión es una **foto inmutable** de la función (código y configuración) en un momento dado. `publish-version` crea la versión `1`, luego la `2`… y esas fotos **ya no cambian**. La versión «viva» que sigues editando se llama **`$LATEST`**.
- **Alias**: un **nombre fijo que apunta a una versión** (`estable`, `prueba`). Quienes llaman a la función usan el alias y no se enteran cuando tú lo mueves a otra versión.

El flujo seguro: editas `$LATEST` y lo pruebas; si funciona, publicas una versión; mueves el alias `estable` a la nueva versión. Si algo sale mal, mueves el alias de vuelta a la anterior: es un **retroceso** (*rollback*) inmediato.

También existe la invocación **asíncrona** (`--invocation-type Event`): Lambda acepta el evento, responde `202` de inmediato y ejecuta la función en segundo plano, sin esperar a que termine.

#### Ejemplos

```animacion
fl07-versiones
```

![Captura real: se publica la versión 1, el alias estable apunta a ella, se cambia el código y se publica la 2; el alias se mueve y se puede regresar](./figures/m07-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `$LATEST` | La versión en la que trabajas | No puedes editar mientras otros usan la función |
| Versión publicada | Foto que no cambia | Un cambio afecta a todos de inmediato |
| Alias | Nombre estable que se mueve entre versiones | Todos los clientes deben actualizar a qué versión llaman |
| Retroceso | Mover el alias atrás | Corregir un error exige otro despliegue |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Publicar una versión y crear un alias**

Partimos de la función `saludo` del tema 1:

```bash
aws lambda publish-version --function-name saludo --query Version --output text
aws lambda create-alias --function-name saludo --name estable --function-version 1 --query '[Name,FunctionVersion]' --output text
aws lambda invoke --function-name saludo:estable --payload '{"nombre":"Ana"}' --cli-binary-format raw-in-base64-out respuesta.json > /dev/null
cat respuesta.json
```

```salida
1
estable	1
{"mensaje": "Hola, Ana", "funcion": "saludo"}
```

`saludo:estable` es «la función saludo, a través del alias estable», que apunta a la versión 1.

**Ejemplo 2 · Cambiar el código sin afectar a `estable`**

Editamos el saludo (de «Hola» a «Buenas») y actualizamos el código de `$LATEST`:

```bash
sed -i.bak 's/Hola/Buenas/' handler.py
zip -q handler.zip handler.py
aws lambda update-function-code --function-name saludo --zip-file fileb://handler.zip --query LastUpdateStatus --output text
for i in $(seq 20); do [ "$(aws lambda get-function --function-name saludo --query Configuration.LastUpdateStatus --output text)" = Successful ] && break; sleep 1; done
aws lambda invoke --function-name saludo --payload '{"nombre":"Luis"}' --cli-binary-format raw-in-base64-out respuesta.json > /dev/null
cat respuesta.json
aws lambda invoke --function-name saludo:estable --payload '{"nombre":"Luis"}' --cli-binary-format raw-in-base64-out respuesta.json > /dev/null
cat respuesta.json
```

```salida
Successful
{"mensaje": "Buenas, Luis", "funcion": "saludo"}
{"mensaje": "Hola, Luis", "funcion": "saludo"}
```

La función sin alias (`$LATEST`) ya saluda con «Buenas», pero `estable` **sigue en «Hola»**: apunta a la foto de la versión 1, que no cambió. Los clientes del alias no notaron nada.

**Ejemplo 3 · Promover la nueva versión**

Publicamos la 2 y movemos el alias:

```bash
aws lambda publish-version --function-name saludo --query Version --output text
aws lambda update-alias --function-name saludo --name estable --function-version 2 --query FunctionVersion --output text
aws lambda invoke --function-name saludo:estable --payload '{"nombre":"Luis"}' --cli-binary-format raw-in-base64-out respuesta.json > /dev/null
cat respuesta.json
```

```salida
2
2
{"mensaje": "Buenas, Luis", "funcion": "saludo"}
```

**Ejemplo 4 · Retroceso inmediato e invocación asíncrona**

Si la versión 2 diera problemas, basta mover el alias a la 1. Y una invocación asíncrona devuelve `202` al instante:

```bash
aws lambda update-alias --function-name saludo --name estable --function-version 1 --query FunctionVersion --output text
aws lambda invoke --function-name saludo:estable --payload '{"nombre":"Luis"}' --cli-binary-format raw-in-base64-out respuesta.json > /dev/null
cat respuesta.json
aws lambda invoke --function-name saludo --invocation-type Event --payload '{}' --cli-binary-format raw-in-base64-out asincrona.json --query StatusCode --output text
```

```salida
1
{"mensaje": "Hola, Luis", "funcion": "saludo"}
202
```

El retroceso tardó un solo comando. `202` significa «aceptado»: la función corre en segundo plano y la respuesta de la función **no** llega a quien llamó (por eso se usa para tareas que no necesitan respuesta).

#### Comprueba que funciona

1. Publica una versión de tu función `despedida`, crea un alias `prod` que apunte a ella.
2. Cambia el código, actualiza `$LATEST` y comprueba que `prod` no cambió.
3. **Rompe y comprueba · 2 min:** predice qué pasa si intentas crear un alias con un nombre que ya existe. Lambda responde `ResourceConflictException`: para moverlo se usa `update-alias`, no `create-alias`.

**Si no ves eso:** si tras `update-function-code` la invocación devuelve el código viejo, la actualización aún no terminó: espera a que `LastUpdateStatus` sea `Successful` (el bucle del ejemplo 2 lo hace); si `invoke ...:estable` dice `ResourceNotFoundException`, el alias no existe (revisa con `list-aliases`).

### Tema 4: Disparadores: colas y direcciones web · Experto · 55 min

#### Explicación

Una función casi nunca se invoca a mano: la **dispara** otro servicio cuando algo ocurre. Dos disparadores muy comunes:

- **Una cola SQS** (módulo 3). Un **mapeo de origen de eventos** (*event source mapping*) hace que Lambda **lea la cola por ti**: toma mensajes en lotes, ejecuta tu función con ellos en el evento y, si la función termina bien, los borra. Si falla, los mensajes reaparecen (y, con una DLQ, acaban apartados). No escribes ningún código de lectura de la cola.
- **Una URL de función** (*function URL*): una dirección HTTP propia de la función. Quien la visita ejecuta la función; la respuesta debe llevar `statusCode`, `headers` y `body`, y los datos de la visita llegan en el evento (`queryStringParameters`, `body`).

Con estas dos piezas ya tienes los patrones más usados: **procesar trabajos en segundo plano** y **una API web mínima**.

#### Ejemplos

```animacion
fl07-disparadores
```

![Captura real: un mensaje en la cola trabajos dispara la función, que lo imprime en sus registros; y una URL de función responde a una petición HTTP](./figures/m07-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Mapeo de origen de eventos | Conecta una cola con una función | Tendrías que programar el sondeo de la cola |
| Lote (`batch-size`) | Procesa varios mensajes por invocación | Una invocación por mensaje, más lento y caro |
| URL de función | Da una dirección HTTP a la función | La función solo se invoca con la CLI o el SDK |
| `statusCode` y `body` | Controlan el estado, las cabeceras y el cuerpo de la respuesta web | Solo puedes devolver 200 con cuerpo JSON |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Conectar una cola a una función**

La función `registro` (tema 2) imprime lo que recibe. La conectamos a una cola nueva:

```bash
q=$(aws sqs create-queue --queue-name trabajos --query QueueUrl --output text)
qarn=$(aws sqs get-queue-attributes --queue-url $q --attribute-names QueueArn --query Attributes.QueueArn --output text)
aws lambda create-event-source-mapping --function-name registro --event-source-arn $qarn --batch-size 5 --query '[State,BatchSize]' --output text
```

```salida
Enabled	5
```

El mapeo queda `Enabled`: Lambda ya vigila la cola y entregará hasta 5 mensajes por invocación.

**Ejemplo 2 · Enviar un trabajo y ver que se procesó**

Enviamos un mensaje y esperamos a que la función lo imprima en sus registros:

```bash
aws sqs send-message --queue-url $q --message-body '{"trabajo":1}' --query 'length(MessageId)' --output text
for i in $(seq 30); do aws logs filter-log-events --log-group-name /aws/lambda/registro --query 'events[].message' --output text 2>/dev/null | grep -q trabajo && break; sleep 1; done
aws logs filter-log-events --log-group-name /aws/lambda/registro --query 'events[].message' --output text | tr '\t' '\n' | grep -c trabajo
aws sqs get-queue-attributes --queue-url $q --attribute-names ApproximateNumberOfMessages ApproximateNumberOfMessagesNotVisible --query Attributes --output text
```

```salida
36
1
0	0
```

Sin que tú llamaras a la función, Lambda tomó el mensaje de la cola, ejecutó `registro` (una línea con «trabajo» en sus registros) y borró el mensaje al terminar bien: la cola quedó en `0` y `0`.

**Ejemplo 3 · Una función como página web**

La respuesta de una URL de función debe tener `statusCode`, `headers` y `body`:

`funciones/web.py`

```python
import json

def lambda_handler(event, context):
    consulta = event.get("queryStringParameters") or {}
    nombre = consulta.get("nombre", "mundo")
    return {
        "statusCode": 200,
        "headers": {"content-type": "application/json"},
        "body": json.dumps({"mensaje": f"Hola, {nombre}"}),
    }
```

```bash
zip -q web.zip web.py
aws lambda create-function --function-name web --runtime python3.12 --handler web.lambda_handler --zip-file fileb://web.zip --role arn:aws:iam::000000000000:role/rol-lambda --query State --output text
aws lambda create-function-url-config --function-name web --auth-type NONE --query 'length(FunctionUrl)>`0`' --output text
```

```salida
Active
True
```

`--auth-type NONE` hace la URL pública (sin firma de IAM). Úsalo solo para pruebas.

**Ejemplo 4 · Visitar la URL**

```bash
u=$(aws lambda get-function-url-config --function-name web --query FunctionUrl --output text)
curl -s -m 30 "$u?nombre=Ana"; echo
curl -s -m 30 "$u"; echo
```

```salida
{"mensaje": "Hola, Ana"}
{"mensaje": "Hola, mundo"}
```

La función es ahora una **API web**: `?nombre=Ana` llega al evento como `queryStringParameters`, y el `body` que devuelves es lo que recibe quien visita. En AWS real la URL es `https://<id>.lambda-url.<región>.on.aws`; en Floci termina en `.localhost:4566`.

#### Comprueba que funciona

1. Envía tres mensajes a la cola `trabajos` y comprueba en los registros de `registro` que se procesaron.
2. Añade un parámetro `apellido` a `web.py`, actualiza el código y comprueba que la URL lo usa.
3. **Rompe y comprueba · 2 min:** predice qué pasa si la función de una URL devuelve solo un texto (`return "hola"`) en lugar del diccionario con `statusCode`. La URL responde `200` y el cuerpo es `"hola"` tal cual, con sus comillas: Lambda lo acepta, pero **pierdes el control** del código de estado, de las cabeceras y del tipo de contenido. Compruébalo con `curl -i`.

**Si no ves eso:** si el mensaje no se procesa, comprueba con `list-event-source-mappings` que el mapeo está `Enabled` y que apunta a la cola correcta; si `curl` tarda mucho la primera vez, es el arranque en frío de la función; si `curl` no resuelve el nombre de la URL, tu sistema no resuelve `*.localhost`: usa `curl --resolve` o prueba con `aws lambda invoke` pasando un evento con `queryStringParameters`.

**Para ir más allá:** [Guía de Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html) · [Versiones y alias](https://docs.aws.amazon.com/lambda/latest/dg/configuration-aliases.html) · [Lambda con SQS](https://docs.aws.amazon.com/lambda/latest/dg/with-sqs.html) · [URLs de funciones](https://docs.aws.amazon.com/lambda/latest/dg/lambda-urls.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl7-lambda
pregunta: AWS Lambda ejecuta tu código...
opciones:
- En un servidor que administras tú
- [x] Sin servidores que gestionar: corre por evento y pagas solo por lo que se ejecuta
- Solo una vez al día
- En tu máquina local
pista: "Serverless": sin administrar servidores.
paso: No aprovisionas ni mantienes servidores.
paso: Lambda corre tu función ante un evento y cobra por ejecución.
```

```practica
id: cl7-coldstart
pregunta: El "cold start" (arranque en frío) de una Lambda es...
opciones:
- Un error
- [x] La latencia extra la primera vez que se inicializa el entorno tras estar inactiva
- Un ahorro de costo
- Un tipo de base de datos
pista: La primera invocación tras un rato tarda más.
paso: Si la función estuvo inactiva, AWS debe inicializar su entorno.
paso: Esa inicialización añade latencia: el cold start.
```
