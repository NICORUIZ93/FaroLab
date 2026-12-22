# Módulo 11: Step Functions: flujos de trabajo con pasos, decisiones y reintentos

**Objetivo:** aprender **Step Functions**, el servicio que **ejecuta una receta de pasos**: «primero valida el pedido; si es grande, pide aprobación; si no, guárdalo; si algo falla, reintenta y, si sigue fallando, avisa». Tú dibujas el flujo como una **máquina de estados** y AWS lo ejecuta, recuerda dónde va y te enseña el historial de cada paso.

Necesitas Docker, la AWS CLI v2 y `zip` (capítulo 0). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/flujos`. Cada salida es la que dio Floci 2.7.0 al ejecutar el ejemplo.

> **Qué hace Floci aquí y qué no:** Floci ejecuta de verdad los estados `Pass`, `Choice`, `Wait`, `Succeed`, `Fail`, `Task` (con Lambda y con las integraciones de SQS y DynamoDB), `Parallel` y `Map`, con `Retry` y `Catch`, y guarda el historial de cada ejecución. Valida la estructura de la definición (rechaza una transición a un estado que no existe) pero **no comprueba** que el rol exista: AWS real sí lo haría.

**Vienes de:** [Módulo 10: CloudFormation: tu infraestructura escrita en un archivo](/curso/cloud/10).

**Sigues con:** [Módulo 12: RDS y ElastiCache: bases de datos y cachés administradas](/curso/cloud/12).

## Punto de partida

Crea la carpeta de trabajo, Floci, las cuatro variables de la AWS CLI y **dos roles** (módulo 5): uno que Step Functions asume para ejecutar el flujo y otro para las funciones Lambda.

`flujos/docker-compose.yml`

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

`flujos/confianza-sf.json`

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "states.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

`flujos/confianza-lambda.json`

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
cd ~/labs/cloud/aurora/flujos
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
aws iam create-role --role-name rol-sf --assume-role-policy-document file://confianza-sf.json --query Role.RoleName --output text
aws iam create-role --role-name rol-lambda --assume-role-policy-document file://confianza-lambda.json --query Role.RoleName --output text
```

```salida
rol-sf
rol-lambda
```

Quedan dos roles: `rol-sf` (para las máquinas de estados) y `rol-lambda` (para las funciones).

## Aprende construyendo

### Tema 1: Tu primera máquina de estados · Básico · 45 min

#### Explicación

Un **flujo de trabajo** es una secuencia de pasos con decisiones entre ellos. Programarlo a mano (con colas, funciones que se llaman entre sí y tablas que guardan «en qué paso voy») es frágil. **Step Functions** lo resuelve con una **máquina de estados**, un archivo JSON con:

- **`StartAt`**: el estado donde empieza.
- **`States`**: todos los estados, cada uno con un `Type` y, normalmente, un **`Next`** (el siguiente) o **`End: true`** (el último).
- Tipos básicos: **`Pass`** (pasa datos y puede inventar un resultado), **`Succeed`** (termina bien) y más adelante `Choice`, `Wait`, `Fail`, `Task`.

Una **ejecución** es una vez que corre la máquina con unos datos de entrada. Cada ejecución guarda su **historial**: qué estado entró, cuándo y con qué datos. Es oro para depurar.

#### Ejemplos

```animacion
fl11-primera-maquina
```

![Captura real: se crea la máquina hola, se ejecuta con una entrada y el historial muestra cada estado](./figures/m11-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `StartAt` | Dice por dónde empieza | Step Functions no sabe a qué estado entrar |
| `Next` / `End` | Une los estados en un camino | El flujo queda sin salida: la definición se rechaza |
| Rol de ejecución | Permisos con los que corre el flujo | Los pasos que llaman a otros servicios no tendrían permiso |
| Historial | Registro de cada paso | No sabes qué pasó cuando algo falla |

Más ejemplos, de a un escalón:

**Ejemplo 1 · La definición**

`flujos/hola.json`

```json
{
  "Comment": "Mi primera máquina",
  "StartAt": "Saludar",
  "States": {
    "Saludar": {
      "Type": "Pass",
      "Result": { "msg": "hola" },
      "Next": "Fin"
    },
    "Fin": { "Type": "Succeed" }
  }
}
```

`Saludar` reemplaza los datos por `{"msg":"hola"}` y pasa a `Fin`, que termina bien.

**Ejemplo 2 · Crear y ejecutar**

```bash
r=arn:aws:iam::000000000000:role/rol-sf
sm=arn:aws:states:us-east-1:000000000000:stateMachine
aws stepfunctions create-state-machine --name hola --definition file://hola.json --role-arn $r --query stateMachineArn --output text
e=$(aws stepfunctions start-execution --state-machine-arn $sm:hola --input '{"x":1}' --query executionArn --output text)
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws stepfunctions describe-execution --execution-arn $e --query '[status,output]' --output text
```

```salida
arn:aws:states:us-east-1:000000000000:stateMachine:hola
SUCCEEDED	{"msg":"hola"}
```

La ejecución terminó en `SUCCEEDED` y su salida es lo que fabricó `Saludar`. `start-execution` devuelve enseguida: por eso esperamos a que el estado deje de ser `RUNNING`.

**Ejemplo 3 · El historial**

```bash
aws stepfunctions get-execution-history --execution-arn $e --query 'events[].type' --output text | tr '\t' '\n'
```

```salida
ExecutionStarted
PassStateEntered
PassStateExited
SucceedStateEntered
SucceedStateExited
ExecutionSucceeded
```

Cada estado deja un evento de entrada (`...Entered`) y uno de salida (`...Exited`). Así reconstruyes el camino exacto que siguió la ejecución.

**Ejemplo 4 · Una definición mal hecha se rechaza**

```bash
aws stepfunctions create-state-machine --name mala --definition '{"StartAt":"X","States":{"X":{"Type":"Pass","Next":"Y"}}}' --role-arn $r 2>&1 | grep -o MISSING_TRANSITION_TARGET
aws stepfunctions list-state-machines --query 'stateMachines[].name' --output text
```

```salida
MISSING_TRANSITION_TARGET
hola
```

El estado `X` apunta a `Y`, que no existe: Step Functions lo detecta al crear la máquina, antes de ejecutarla. Solo existe `hola`.

#### Comprueba que funciona

1. Crea una máquina `dos-pasos` con dos estados `Pass` encadenados y comprueba que su ejecución termina en `SUCCEEDED`.
2. Mira su historial y cuenta cuántos estados se visitaron.
3. **Rompe y comprueba · 2 min:** predice qué pasa si `StartAt` apunta a un estado que no existe. La creación se rechaza con `InvalidDefinition`. Compruébalo con `--definition '{"StartAt":"X","States":{}}'`.

**Si no ves eso:** si la ejecución se queda en `RUNNING`, espera más (el bucle `for` espera hasta 30 segundos); si `create-state-machine` dice `InvalidDefinition`, lee el texto del error: indica qué campo falta o qué estado no existe.

### Tema 2: Decisiones, esperas y errores · Intermedio · 50 min

#### Explicación

Un flujo útil **decide**. Tres estados nuevos:

- **`Choice`**: elige el camino según los datos (`$.total > 100`). `$` es «los datos que llegan al estado» y `$.total` el campo `total`. Si ninguna regla coincide se usa **`Default`**.
- **`Wait`**: espera unos segundos (o hasta una fecha). Se usa para dar tiempo a otro sistema o para reintentar más tarde sin código.
- **`Fail`**: termina el flujo con un **error** con nombre (`Error`) y un texto (`Cause`).

Además controlas los datos con **`Parameters`** (armar un objeto nuevo con campos de la entrada) y **`ResultPath`** (dónde guardar el resultado de un paso sin perder la entrada). Los campos que terminan en `.$` toman su valor de los datos (`"nombre.$": "$.cliente"`).

#### Ejemplos

```animacion
fl11-decisiones
```

![Captura real: la misma máquina da normal con total 50 y grande con total 500; otra espera 2 segundos y falla con el error Roto](./figures/m11-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Choice` + `Default` | Caminos distintos según los datos | Todos los pedidos siguen el mismo camino |
| `Wait` | Pausa sin consumir código | Habrías que programar un temporizador |
| `Fail` con `Error`/`Cause` | Errores con nombre, fáciles de buscar | Un fallo anónimo difícil de diagnosticar |
| `Parameters` / `ResultPath` | Dar forma a los datos entre pasos | Los pasos pisan los datos de los anteriores |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una decisión**

`flujos/revisar.json`

```json
{
  "StartAt": "Revisar",
  "States": {
    "Revisar": {
      "Type": "Choice",
      "Choices": [
        { "Variable": "$.total", "NumericGreaterThan": 100, "Next": "Grande" }
      ],
      "Default": "Normal"
    },
    "Grande": { "Type": "Pass", "Result": "pedido grande", "End": true },
    "Normal": { "Type": "Pass", "Result": "pedido normal", "End": true }
  }
}
```

**Ejemplo 2 · Dos ejecuciones, dos caminos**

```bash
aws stepfunctions create-state-machine --name revisar --definition file://revisar.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:revisar --input '{"total":50}' --query executionArn --output text); sleep 2; aws stepfunctions describe-execution --execution-arn $e --query output --output text
e=$(aws stepfunctions start-execution --state-machine-arn $sm:revisar --input '{"total":500}' --query executionArn --output text); sleep 2; aws stepfunctions describe-execution --execution-arn $e --query output --output text
```

```salida
"pedido normal"
"pedido grande"
```
"pedido grande"
```

La misma máquina dio respuestas distintas según el dato de entrada.

**Ejemplo 3 · Esperar y fallar**

`flujos/espera.json`

```json
{
  "StartAt": "Esperar",
  "States": {
    "Esperar": { "Type": "Wait", "Seconds": 2, "Next": "Error" },
    "Error": { "Type": "Fail", "Error": "Roto", "Cause": "falla de prueba" }
  }
}
```

```bash
aws stepfunctions create-state-machine --name espera --definition file://espera.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:espera --query executionArn --output text)
aws stepfunctions describe-execution --execution-arn $e --query status --output text
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws stepfunctions describe-execution --execution-arn $e --query '[status,error,cause]' --output text
```

```salida
RUNNING
FAILED	Roto	falla de prueba
```

Primero `RUNNING` (está en el `Wait`); dos segundos después, `FAILED` con el error `Roto` y su causa.

**Ejemplo 4 · Dar forma a los datos**

`flujos/forma.json`

```json
{
  "StartAt": "Armar",
  "States": {
    "Armar": {
      "Type": "Pass",
      "Parameters": {
        "para.$": "$.cliente",
        "mensaje": "tu pedido está listo"
      },
      "ResultPath": "$.aviso",
      "End": true
    }
  }
}
```

```bash
aws stepfunctions create-state-machine --name forma --definition file://forma.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:forma --input '{"cliente":"ana","total":30}' --query executionArn --output text); sleep 2
aws stepfunctions describe-execution --execution-arn $e --query output --output text | jq -c .
```

```salida
{"cliente":"ana","total":30,"aviso":{"para":"ana","mensaje":"tu pedido está listo"}}
```

`Parameters` armó un objeto nuevo (`para` toma su valor de `$.cliente`) y `ResultPath: "$.aviso"` lo **añadió** a la entrada en vez de reemplazarla: `cliente` y `total` siguen ahí.

#### Comprueba que funciona

1. Cambia `Revisar` para que el umbral sea 1000 y comprueba que 500 ahora da «normal».
2. Ejecuta `espera` y comprueba que primero está `RUNNING` y luego `FAILED`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si paras con `stop-execution` una ejecución que está esperando. Queda en estado `ABORTED`. Compruébalo con una máquina que espere 30 segundos.

**Si no ves eso:** si el `Choice` no entra por la rama esperada, comprueba que el campo se llama exactamente igual que en la entrada (`$.total`) y que el valor es un **número**, no un texto; si `jq` no existe, instálalo (`brew install jq` / `sudo apt install jq`).

### Tema 3: Llamar a Lambda, reintentar y recuperarse · Intermedio · 55 min

#### Explicación

El estado **`Task`** hace trabajo real: llama a una función Lambda (módulo 7) y usa su respuesta. Lo que lo hace valioso es lo que Step Functions añade **sin que escribas código**:

- **`Retry`**: si el paso falla, lo reintenta N veces, esperando `IntervalSeconds` entre intentos (y aumentando con `BackoffRate`).
- **`Catch`**: si tras los reintentos sigue fallando, **atrapa** el error y manda el flujo por otro camino («plan B») en vez de terminar roto.
- **`ErrorEquals`**: a qué errores se aplica; `States.ALL` significa «a cualquiera».

Así un fallo temporal (la base de datos tardó) se resuelve solo y un fallo permanente se maneja con elegancia.

#### Ejemplos

```animacion
fl11-lambda-reintentos
```

![Captura real: una Task llama a la función doble y guarda el resultado en $.r; otra, con Retry y Catch, falla tres veces y se recupera](./figures/m11-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Task` con `Resource` | Llama a una función concreta | El flujo no hace nada útil |
| `Retry` | Absorbe fallos temporales | Un fallo momentáneo tumba el flujo |
| `Catch` | Un camino alternativo ante el fallo | El flujo termina en `FAILED` |
| `ResultPath` | Conserva la entrada junto al resultado | El resultado pisa los datos originales |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una función que duplica**

`flujos/doble.py`

```python
def handler(event, context):
    if event.get("falla"):
        raise ValueError("boom")
    return {"doble": event["n"] * 2}
```

```bash
zip -q doble.zip doble.py
aws lambda create-function --function-name doble --runtime python3.12 --handler doble.handler --zip-file fileb://doble.zip --role arn:aws:iam::000000000000:role/rol-lambda --query FunctionName --output text
```

```salida
doble
```

Duplica el campo `n`; si recibe `falla`, lanza un error a propósito.

**Ejemplo 2 · Una Task que la llama**

`flujos/tarea.json`

```json
{
  "StartAt": "Doblar",
  "States": {
    "Doblar": {
      "Type": "Task",
      "Resource": "arn:aws:lambda:us-east-1:000000000000:function:doble",
      "ResultPath": "$.r",
      "Next": "Fin"
    },
    "Fin": { "Type": "Succeed" }
  }
}
```

```bash
aws stepfunctions create-state-machine --name tarea --definition file://tarea.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:tarea --input '{"n":21}' --query executionArn --output text)
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws stepfunctions describe-execution --execution-arn $e --query '[status,output]' --output text
```

```salida
SUCCEEDED	{"n":21,"r":{"doble":42}}
```

La función respondió `{"doble":42}` y `ResultPath: "$.r"` lo guardó en el campo `r`, junto a la entrada original `n`. La primera vez tarda unos segundos: arranca el contenedor de la función.

**Ejemplo 3 · Reintentar y recuperarse**

`flujos/robusto.json`

```json
{
  "StartAt": "Doblar",
  "States": {
    "Doblar": {
      "Type": "Task",
      "Resource": "arn:aws:lambda:us-east-1:000000000000:function:doble",
      "Retry": [
        { "ErrorEquals": ["States.ALL"], "IntervalSeconds": 1, "MaxAttempts": 2, "BackoffRate": 1 }
      ],
      "Catch": [
        { "ErrorEquals": ["States.ALL"], "ResultPath": "$.error", "Next": "PlanB" }
      ],
      "Next": "Fin"
    },
    "PlanB": { "Type": "Pass", "Result": "recuperado", "End": true },
    "Fin": { "Type": "Succeed" }
  }
}
```

```bash
aws stepfunctions create-state-machine --name robusto --definition file://robusto.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:robusto --input '{"falla":true}' --query executionArn --output text)
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws stepfunctions describe-execution --execution-arn $e --query '[status,output]' --output text
```

```salida
SUCCEEDED	"recuperado"
```

La función **falla siempre**, pero la ejecución termina en `SUCCEEDED`: tras reintentar, `Catch` mandó el flujo a `PlanB`.

**Ejemplo 4 · Contar los intentos en el historial**

```bash
aws stepfunctions get-execution-history --execution-arn $e --query 'events[].type' --output text | tr '\t' '\n' | grep -c LambdaFunctionFailed
```

```salida
3
```

Fueron **3** fallos: el intento inicial más los 2 reintentos (`MaxAttempts: 2`). El historial te da la prueba de que reintentó.

#### Comprueba que funciona

1. Ejecuta `tarea` con `{"n":5}` y comprueba que `r.doble` vale 10.
2. Cambia `MaxAttempts` a 1 en `robusto` y comprueba que ahora hay 2 fallos en el historial.
3. **Rompe y comprueba · 2 min:** predice qué pasa si ejecutas `tarea` (sin `Catch`) con `{"falla":true}`. La ejecución termina en `FAILED`: sin red de seguridad, un error de la función rompe el flujo. Compruébalo: `describe-execution` muestra `FAILED` y el error `ValueError`, el de la función.

**Si no ves eso:** si la ejecución dice `FAILED` con un error de función no encontrada, el ARN de `Resource` no coincide con el de `aws lambda create-function` (revisa el nombre); si tarda mucho, es el arranque en frío del contenedor de la función.

### Tema 4: En paralelo, en lote y hablando con otros servicios · Experto · 55 min

#### Explicación

Los flujos reales hacen varias cosas a la vez y no siempre necesitan código:

- **`Parallel`**: ejecuta varias **ramas** a la vez con la misma entrada y devuelve una **lista** con el resultado de cada una.
- **`Map`**: repite un mismo conjunto de pasos **para cada elemento** de una lista (`ItemsPath`), como un `for` en la nube. `MaxConcurrency` limita cuántos a la vez.
- **Integraciones directas** (`arn:aws:states:::sqs:sendMessage`, `...:dynamodb:putItem`): el flujo llama **directamente** a otros servicios sin pasar por una función Lambda. Menos código, menos piezas.

Cuidado con los datos: el resultado de `Parallel` es una lista, y el `Map` espera una lista en `ItemsPath`. Un `Map` que reciba otra cosa **falla**.

#### Ejemplos

```animacion
fl11-paralelo-map
```

![Captura real: Parallel devuelve ["a","b"], Map recorre tres números y el flujo envía un mensaje a SQS y guarda un ítem en DynamoDB sin ninguna Lambda](./figures/m11-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `Parallel` | Hace varias cosas a la vez | Todo se encadena y tarda la suma |
| `Map` | Procesa cada elemento de una lista | Habría que repetir estados a mano |
| Integración directa | Llama a SQS o DynamoDB sin Lambda | Una función intermedia para nada |
| `ItemsPath` | Dice dónde está la lista | El `Map` falla con «Items must reference an array» |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos ramas a la vez**

`flujos/paralelo.json`

```json
{
  "StartAt": "Par",
  "States": {
    "Par": {
      "Type": "Parallel",
      "Branches": [
        { "StartAt": "A", "States": { "A": { "Type": "Pass", "Result": "a", "End": true } } },
        { "StartAt": "B", "States": { "B": { "Type": "Pass", "Result": "b", "End": true } } }
      ],
      "End": true
    }
  }
}
```

```bash
aws stepfunctions create-state-machine --name paralelo --definition file://paralelo.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:paralelo --query executionArn --output text)
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws stepfunctions describe-execution --execution-arn $e --query output --output text
```

```salida
["a","b"]
```

La salida es una **lista** con el resultado de cada rama, en el orden en que las definiste.

**Ejemplo 2 · Un Map sobre una lista**

`flujos/mapa.json`

```json
{
  "StartAt": "Mapa",
  "States": {
    "Mapa": {
      "Type": "Map",
      "ItemsPath": "$.items",
      "MaxConcurrency": 1,
      "ItemProcessor": {
        "ProcessorConfig": { "Mode": "INLINE" },
        "StartAt": "Marcar",
        "States": {
          "Marcar": {
            "Type": "Pass",
            "Parameters": { "numero.$": "$" },
            "End": true
          }
        }
      },
      "End": true
    }
  }
}
```

```bash
aws stepfunctions create-state-machine --name mapa --definition file://mapa.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:mapa --input '{"items":[1,2,3]}' --query executionArn --output text)
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws stepfunctions describe-execution --execution-arn $e --query output --output text
```

```salida
[{"numero":1},{"numero":2},{"numero":3}]
```

El `Map` ejecutó `Marcar` una vez por cada elemento de `items` y devolvió la lista de resultados.

**Ejemplo 3 · Enviar a SQS sin Lambda**

`flujos/enviar.json`

```json
{
  "StartAt": "Enviar",
  "States": {
    "Enviar": {
      "Type": "Task",
      "Resource": "arn:aws:states:::sqs:sendMessage",
      "Parameters": {
        "QueueUrl": "http://localhost:4566/000000000000/cola-flujo",
        "MessageBody.$": "$.texto"
      },
      "ResultPath": null,
      "End": true
    }
  }
}
```

`"ResultPath": null` descarta la respuesta de SQS y conserva la entrada.

```bash
aws sqs create-queue --queue-name cola-flujo > /dev/null
aws stepfunctions create-state-machine --name enviar --definition file://enviar.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:enviar --input '{"texto":"desde el flujo"}' --query executionArn --output text)
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws sqs receive-message --queue-url http://localhost:4566/000000000000/cola-flujo --query 'Messages[0].Body' --output text
```

```salida
desde el flujo
```

El mensaje llegó a la cola sin una sola línea de código. (En AWS real, en lugar de la URL fija se usa la de tu cola; aquí es la de Floci.)

**Ejemplo 4 · Guardar en DynamoDB sin Lambda**

`flujos/guardar.json`

```json
{
  "StartAt": "Guardar",
  "States": {
    "Guardar": {
      "Type": "Task",
      "Resource": "arn:aws:states:::dynamodb:putItem",
      "Parameters": {
        "TableName": "PedidosFlujo",
        "Item": { "id": { "S.$": "$.id" } }
      },
      "End": true
    }
  }
}
```

```bash
aws dynamodb create-table --table-name PedidosFlujo --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST > /dev/null
aws stepfunctions create-state-machine --name guardar --definition file://guardar.json --role-arn $r > /dev/null
e=$(aws stepfunctions start-execution --state-machine-arn $sm:guardar --input '{"id":"p1"}' --query executionArn --output text)
for i in $(seq 30); do s=$(aws stepfunctions describe-execution --execution-arn $e --query status --output text); [ "$s" != RUNNING ] && break; sleep 1; done
aws dynamodb scan --table-name PedidosFlujo --query 'Items[].id.S' --output text
```

```salida
p1
```

El flujo escribió el ítem `p1` directamente en la tabla.

#### Comprueba que funciona

1. Ejecuta `mapa` con `{"items":[10,20]}` y comprueba que la salida tiene dos elementos.
2. Ejecuta `guardar` con otro `id` y comprueba que la tabla tiene dos ítems.
3. **Rompe y comprueba · 2 min:** predice qué pasa si ejecutas `mapa` con una entrada sin `items` (`{"otro":1}`). Falla con `States.Runtime` y el texto «Items must reference an array». Compruébalo con `describe-execution` (`error` y `cause`).

**Si no ves eso:** si la integración de SQS o DynamoDB falla, comprueba que la cola o la tabla existen **antes** de ejecutar el flujo y que los nombres coinciden; si `Map` falla, la entrada no tiene la lista donde dice `ItemsPath`.

**Para ir más allá:** [Guía de Step Functions](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html) · [Lenguaje de estados (ASL)](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-amazon-states-language.html) · [Reintentos y captura de errores](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-error-handling.html) · [Integraciones de servicios](https://docs.aws.amazon.com/step-functions/latest/dg/connect-to-resource.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl11-stepfunctions
pregunta: Step Functions sirve para...
opciones:
- Guardar archivos
- [x] Orquestar un flujo de trabajo con pasos, decisiones, reintentos y manejo de errores
- Cifrar datos
- Servir HTML
pista: Un "director de orquesta" de varios pasos/Lambdas.
paso: Encadenar Lambdas a mano con la lógica de error es frágil.
paso: Step Functions define el flujo (pasos, decisiones, reintentos) de forma visual y declarativa.
```

```practica
id: cl11-reintento
pregunta: Una ventaja de Step Functions frente a encadenar Lambdas a mano es...
opciones:
- Es más barato siempre
- [x] Los reintentos y el manejo de errores son declarativos, no código repetido
- No usa Lambdas
- No permite decisiones
pista: La resiliencia va en la definición del flujo.
paso: Codificar reintentos en cada Lambda se repite y se equivoca.
paso: Step Functions los declara por paso, de forma uniforme.
```
