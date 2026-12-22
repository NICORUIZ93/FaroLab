# Módulo 9: CloudWatch: registros, métricas y alarmas

**Objetivo:** aprender **CloudWatch**, el servicio que te dice **qué está pasando** en tu aplicación: guardar y buscar **registros** (logs), medir con **métricas**, convertir registros en métricas y avisar con **alarmas** cuando algo se sale de lo normal.

Necesitas Docker, la AWS CLI v2 y `jq` (capítulo 0 y módulo 4). El «Punto de partida» levanta Floci desde cero, así que puedes empezar este módulo sin haber hecho otro. Trabajas en `~/labs/cloud/aurora/observabilidad`. Cada salida es la que dio Floci 2.7.0 con la AWS CLI al ejecutar el ejemplo.

**Vienes de:** [Módulo 8: API Gateway: tu función como una API web](/curso/cloud/8).

**Sigues con:** [Módulo 10: CloudFormation: tu infraestructura escrita en un archivo](/curso/cloud/10).

## Punto de partida

Crea la carpeta de trabajo, el archivo de Compose de Floci y las cuatro variables de la AWS CLI. Si ya tienes Floci corriendo, el bloque no hace daño: Compose lo deja como está.

`observabilidad/docker-compose.yml`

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
cd ~/labs/cloud/aurora/observabilidad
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

### Tema 1: Registros: grupos, flujos y eventos · Básico · 45 min

#### Explicación

Cuando una aplicación falla a las 3 de la mañana, lo único que tienes para saber por qué son sus **registros**: las líneas de texto que escribió (`pedido 3 creado`, `ERROR pago fallido`). Guardarlas en archivos de un servidor es frágil: si el servidor muere, se llevan los registros con él. **CloudWatch Logs** los guarda aparte, centralizados y buscables.

Se organiza en tres niveles:

- **Grupo de registros** (*log group*): el conjunto de una aplicación o función (`/tienda/app`). Aquí se decide cuánto tiempo se **conservan** (retención).
- **Flujo de registros** (*log stream*): la secuencia de un origen concreto dentro del grupo (`servidor-1`, un contenedor).
- **Evento**: una línea con su **marca de tiempo** (en milisegundos desde 1970) y su **mensaje**.

Las funciones Lambda (módulo 7) escriben solas en un grupo llamado `/aws/lambda/<nombre-de-la-función>`: todo lo que imprimen con `print` acaba allí.

#### Ejemplos

```animacion
fl09-registros
```

![Captura real: se crean el grupo y el flujo, se escriben tres eventos y get-log-events los devuelve en orden](./figures/m09-tema1-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Grupo | Reúne los registros de una aplicación | Todos los registros mezclados |
| Flujo | Separa los orígenes (servidor, contenedor) | No sabes de quién es cada línea |
| Marca de tiempo | Ordena los eventos | No puedes reconstruir qué pasó primero |
| Retención | Limita cuánto se guarda | Pagas por guardar registros viejos para siempre |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear grupo y flujo**

```bash
aws logs create-log-group --log-group-name /tienda/app
aws logs put-retention-policy --log-group-name /tienda/app --retention-in-days 7
aws logs create-log-stream --log-group-name /tienda/app --log-stream-name servidor-1
aws logs describe-log-groups --query 'logGroups[].[logGroupName,retentionInDays]' --output text
```

```salida
/tienda/app	7
```

La retención de **7 días** hace que CloudWatch borre solo los registros más viejos.

**Ejemplo 2 · Escribir eventos**

`put-log-events` recibe una lista de eventos con su marca de tiempo en milisegundos (`date +%s` da segundos: se le añade `000`):

```bash
ahora=$(date +%s)000
aws logs put-log-events --log-group-name /tienda/app --log-stream-name servidor-1 --log-events timestamp=$ahora,message='INFO pedido 1 creado' timestamp=$((ahora+1)),message='ERROR pago fallido pedido 2' timestamp=$((ahora+2)),message='INFO pedido 3 creado' --query 'length(nextSequenceToken)>`0`' --output text
```

```salida
True
```

La respuesta trae un *token de secuencia* (para el siguiente envío en AWS real); aquí solo comprobamos que existe.

**Ejemplo 3 · Leer un flujo**

```bash
aws logs get-log-events --log-group-name /tienda/app --log-stream-name servidor-1 --query 'events[].message' --output text | tr '\t' '\n'
```

```salida
INFO pedido 1 creado
ERROR pago fallido pedido 2
INFO pedido 3 creado
```

Los eventos salen en el orden de sus marcas de tiempo.

**Ejemplo 4 · Los registros de una función Lambda**

Cada función tiene su grupo con un nombre fijo. Así se ve el de una función (el módulo 7 las crea; aquí listamos por prefijo, que en una cuenta nueva no devuelve nada):

```bash
aws logs describe-log-groups --log-group-name-prefix /aws/lambda --query 'length(logGroups)' --output text
aws logs describe-log-groups --log-group-name-prefix /tienda --query 'logGroups[].logGroupName' --output text
```

```salida
0
/tienda/app
```

El prefijo `/aws/lambda` sirve para ver los de todas tus funciones; `--log-group-name-prefix` evita traer cientos de grupos.

#### Comprueba que funciona

1. Crea un grupo `/prueba/api` con retención de 3 días y un flujo `a`.
2. Escribe dos mensajes y léelos de vuelta con `get-log-events`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes en un flujo que no existe. CloudWatch responde `ResourceNotFoundException`: el flujo (y el grupo) deben crearse antes. Compruébalo con `--log-stream-name fantasma`.

**Si no ves eso:** si `create-log-group` dice `ResourceAlreadyExistsException`, el grupo ya existe (sigue con el siguiente paso); si `put-log-events` rechaza la marca de tiempo, está en segundos y debe estar en **milisegundos** (añade `000`).

### Tema 2: Buscar en los registros · Intermedio · 45 min

#### Explicación

Una aplicación genera miles de líneas; leerlas todas es imposible. `filter-log-events` busca en **todos los flujos** de un grupo a la vez, con un **patrón de filtro**:

- **Una palabra**: `ERROR` devuelve las líneas que la contienen.
- **Una frase exacta**, entre comillas dobles: `'"pedido 3"'`.
- **Varias alternativas** con `?`: `'?ERROR ?WARN'` (líneas con ERROR **o** WARN).
- **Registros JSON** (muy recomendados): si tu aplicación escribe cada línea como JSON (`{"nivel":"ERROR","pedido":2}`), puedes filtrar por **campo**: `'{ $.nivel = "ERROR" && $.ms > 500 }'`.

También puedes acotar por **tiempo** (`--start-time`, en milisegundos). Escribir los registros en JSON desde el primer día es la práctica que más ayuda después: permite preguntas como «dame los errores que tardaron más de 500 ms».

#### Ejemplos

```animacion
fl09-buscar
```

![Captura real: filtro por palabra, por alternativas y por campos JSON sobre los registros de la tienda](./figures/m09-tema2-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `filter-log-events` | Busca en todos los flujos a la vez | Leerías flujo por flujo |
| Patrón de texto | Encuentra palabras o frases | Tendrías que filtrar con `grep` fuera de la nube |
| Patrón JSON | Filtra por campo y valor | Solo puedes buscar texto suelto |
| Rango de tiempo | Reduce el volumen | Buscas entre días de registros |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Buscar por palabra y por frase**

Con los registros del tema 1:

```bash
aws logs filter-log-events --log-group-name /tienda/app --filter-pattern ERROR --query 'events[].message' --output text
aws logs filter-log-events --log-group-name /tienda/app --filter-pattern '"pedido 3"' --query 'events[].message' --output text
aws logs filter-log-events --log-group-name /tienda/app --filter-pattern '?INFO ?ERROR' --query 'length(events)' --output text
```

```salida
ERROR pago fallido pedido 2
INFO pedido 3 creado
3
```

**Ejemplo 2 · Escribir registros en JSON**

Un archivo plantilla con tres eventos JSON; `AHORA` se sustituye por la hora actual en milisegundos:

`observabilidad/plantilla.json`

```json
[
  {"timestamp": AHORA, "message": "{\"nivel\":\"INFO\",\"pedido\":1,\"ms\":120}"},
  {"timestamp": AHORA, "message": "{\"nivel\":\"ERROR\",\"pedido\":2,\"ms\":900}"},
  {"timestamp": AHORA, "message": "{\"nivel\":\"ERROR\",\"pedido\":3,\"ms\":100}"}
]
```

```bash
aws logs create-log-group --log-group-name /tienda/api
aws logs create-log-stream --log-group-name /tienda/api --log-stream-name s1
sed "s/AHORA/$(date +%s)000/" plantilla.json > eventos.json
aws logs put-log-events --log-group-name /tienda/api --log-stream-name s1 --log-events file://eventos.json --query 'length(nextSequenceToken)>`0`' --output text
```

```salida
True
```

**Ejemplo 3 · Filtrar por campos**

```bash
aws logs filter-log-events --log-group-name /tienda/api --filter-pattern '{ $.nivel = "ERROR" }' --query 'length(events)' --output text
aws logs filter-log-events --log-group-name /tienda/api --filter-pattern '{ $.nivel = "ERROR" && $.ms > 500 }' --query 'events[].message' --output text
```

```salida
2
{"nivel":"ERROR","pedido":2,"ms":900}
```

Hay dos errores; solo uno tardó más de 500 ms. Esa pregunta es imposible con texto suelto y trivial con JSON.

**Ejemplo 4 · Acotar por tiempo y ver el final**

```bash
aws logs filter-log-events --log-group-name /tienda/api --start-time $(( $(date +%s) - 3600 ))000 --query 'length(events)' --output text
aws logs tail /tienda/api --since 1h --format short | cut -c1-60
```

```salida
3
2026-12-15T21:51:11 {"nivel":"INFO","pedido":1,"ms":120}
2026-12-15T21:51:11 {"nivel":"ERROR","pedido":2,"ms":900}
2026-12-15T21:51:11 {"nivel":"ERROR","pedido":3,"ms":100}
```

`--start-time` limita a la última hora (3600 segundos). `aws logs tail` muestra los eventos más recientes de un grupo; con `--follow` los seguiría en vivo, como `tail -f`.

#### Comprueba que funciona

1. Filtra los eventos con `pedido` igual a 3 usando un patrón JSON.
2. Busca los que tengan nivel `ERROR` **o** `INFO` con el patrón `?`.
3. **Rompe y comprueba · 2 min:** predice qué pasa si escribes un patrón JSON con un campo que no existe (`{ $.usuario = "ana" }`). No da error: simplemente devuelve **cero** eventos. Compruébalo: un filtro que no coincide con nada se ve igual que un filtro mal escrito, así que prueba primero con un campo que sabes que existe.

**Si no ves eso:** si un patrón JSON devuelve 0 y esperabas resultados, comprueba que las llaves llevan espacios (`{ $.nivel = "ERROR" }`) y que los textos van entre comillas dobles; si falla `aws logs tail`, tu CLI es antigua: usa `filter-log-events`.

### Tema 3: Métricas: medir con números · Intermedio · 50 min

#### Explicación

Los registros cuentan **historias**; las **métricas** cuentan **números en el tiempo**: pedidos por minuto, milisegundos de respuesta, errores. Se grafican, se comparan y disparan alarmas. Conceptos:

- **Espacio de nombres** (*namespace*): una carpeta para tus métricas (`Tienda`).
- **Métrica**: un nombre y su serie de valores (`Pedidos`).
- **Dimensiones**: etiquetas que separan una misma métrica (`Entorno=dev`).
- **Estadísticas**: CloudWatch agrupa los valores en **periodos** y calcula `Sum` (suma), `Average` (promedio), `Maximum`, `Minimum` o `SampleCount` (cuántos valores hubo).

AWS publica métricas de sus servicios por su cuenta (por ejemplo, las de Lambda), y tú puedes publicar las tuyas con `put-metric-data`. Hay además un puente muy útil: un **filtro de métrica** convierte las líneas de registro que cumplen un patrón en una métrica, **sin tocar el código** de la aplicación.

#### Ejemplos

```animacion
fl09-metricas
```

![Captura real: dos valores de Pedidos se agrupan en suma 12, promedio 6, máximo 7; y un filtro de métrica convierte una línea ERROR en la métrica Errores](./figures/m09-tema3-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Namespace | Agrupa tus métricas | Se mezclan con las de otras aplicaciones |
| Dimensiones | Separan entornos o servicios | No distingues `dev` de `prod` |
| Estadísticas | Resumen de varios valores por periodo | Tendrías cientos de puntos sueltos |
| Filtro de métrica | Mide a partir de los registros | Habría que modificar el código para contar errores |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Publicar una métrica propia**

```bash
aws cloudwatch put-metric-data --namespace Tienda --metric-name Pedidos --value 5 --unit Count --dimensions Entorno=dev
aws cloudwatch put-metric-data --namespace Tienda --metric-name Pedidos --value 7 --unit Count --dimensions Entorno=dev
aws cloudwatch list-metrics --namespace Tienda --query 'Metrics[].MetricName' --output text
```

```salida
Pedidos
```

Publicamos dos valores (5 y 7). `list-metrics` muestra las métricas del espacio `Tienda`.

**Ejemplo 2 · Leer estadísticas**

Pedimos el resumen del último cuarto de hora. Las horas van en segundos desde 1970 (`date +%s`), una forma que funciona igual en Mac y Linux:

```bash
aws cloudwatch get-metric-statistics --namespace Tienda --metric-name Pedidos --dimensions Name=Entorno,Value=dev --start-time $(( $(date +%s) - 600 )) --end-time $(( $(date +%s) + 300 )) --period 900 --statistics Sum Average Maximum SampleCount --query 'Datapoints[0].[Sum,Average,Maximum,SampleCount]' --output text
```

```salida
12.0	6.0	7.0	2.0
```

En ese periodo hubo **2** valores (`SampleCount`), cuya suma es **12**, promedio **6** y máximo **7**.

**Ejemplo 3 · Un filtro de métrica sobre los registros**

Cada línea de `/tienda/app` que contenga `ERROR` sumará 1 a la métrica `Errores`:

```bash
aws logs put-metric-filter --log-group-name /tienda/app --filter-name errores --filter-pattern ERROR --metric-transformations metricName=Errores,metricNamespace=Tienda,metricValue=1
aws logs describe-metric-filters --log-group-name /tienda/app --query 'metricFilters[].filterName' --output text
```

```salida
errores
```

(Si empiezas aquí, crea antes el grupo del tema 1.) El filtro solo cuenta los eventos **nuevos**, escritos después de crearlo.

**Ejemplo 4 · Generar un error y ver la métrica**

```bash
aws logs put-log-events --log-group-name /tienda/app --log-stream-name servidor-1 --log-events timestamp=$(date +%s)000,message='ERROR base de datos caida' --query 'length(nextSequenceToken)>`0`' --output text
sleep 3
aws cloudwatch get-metric-statistics --namespace Tienda --metric-name Errores --start-time $(( $(date +%s) - 600 )) --end-time $(( $(date +%s) + 300 )) --period 900 --statistics Sum --query 'Datapoints[0].Sum' --output text
```

```salida
True
1.0
```

La línea `ERROR` apareció en los registros y, sin tocar ninguna aplicación, la métrica `Errores` suma **1**. Las líneas `ERROR` anteriores al filtro no cuentan.

#### Comprueba que funciona

1. Publica tres valores de una métrica `Latencia` (por ejemplo 100, 200, 300 ms) y calcula su promedio con `get-metric-statistics`.
2. Escribe dos líneas `ERROR` más y comprueba que la suma de `Errores` sube.
3. **Rompe y comprueba · 2 min:** predice qué devuelve `get-metric-statistics` si pides una métrica que nunca publicaste. No da error: devuelve `Datapoints` vacío (`None` con `--output text`). Compruébalo con `--metric-name Fantasma`.

**Si no ves eso:** si `get-metric-statistics` devuelve `None`, el rango de tiempo no cubre el momento en que publicaste (ensánchalo) o las dimensiones no coinciden exactamente con las que usaste al publicar; si el filtro no cuenta, el patrón no coincide con el texto de tus líneas.

### Tema 4: Alarmas: que la nube te avise · Experto · 55 min

#### Explicación

Nadie mira una gráfica las 24 horas. Una **alarma** vigila una métrica por ti y **actúa** cuando se sale de lo normal. Se define con:

- La **métrica** y su **estadística** (suma de `Pedidos`).
- El **periodo** (60 s) y cuántos periodos seguidos deben incumplir (`--evaluation-periods`).
- El **umbral** (`--threshold 10`) y el **operador** (`GreaterThanThreshold`: mayor que).
- Las **acciones**: a qué avisar cuando cambia de estado (casi siempre un tema SNS, módulo 4).

Una alarma siempre está en uno de tres **estados**: `OK` (todo bien), `ALARM` (se cumple la condición) o `INSUFFICIENT_DATA` (aún no hay datos para decidir). Al cambiar de estado ejecuta su acción: así una métrica de errores termina mandando un mensaje al equipo.

#### Ejemplos

```animacion
fl09-alarmas
```

![Captura real: una alarma con umbral 10 pasa de INSUFFICIENT_DATA a ALARM cuando llega un valor 20, y otra con umbral 1000 queda en OK](./figures/m09-tema4-terminal.png)

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Umbral y operador | Definen qué es «anormal» | La alarma no sabe cuándo saltar |
| Periodos de evaluación | Evitan falsas alarmas por un pico aislado | Cada valor suelto dispara la alarma |
| Estado `OK`/`ALARM`/`INSUFFICIENT_DATA` | Resumen de la salud de la métrica | Hay que revisar números a mano |
| Acción SNS | Avisa al equipo | La alarma cambia de estado y nadie se entera |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear una alarma**

Se activa cuando la **suma** de `Pedidos` en un minuto supera 10:

```bash
aws cloudwatch put-metric-alarm --alarm-name pico-pedidos --namespace Tienda --metric-name Pedidos --dimensions Name=Entorno,Value=dev --statistic Sum --period 60 --evaluation-periods 1 --threshold 10 --comparison-operator GreaterThanThreshold
aws cloudwatch describe-alarms --alarm-names pico-pedidos --query 'MetricAlarms[0].[AlarmName,Threshold]' --output text
```

```salida
pico-pedidos	10.0
```

**Ejemplo 2 · Ver cómo evalúa**

Los pedidos publicados en el tema 3 suman 12 en el último minuto, más de 10. Esperamos a que la alarma evalúe:

```bash
for i in $(seq 30); do [ "$(aws cloudwatch describe-alarms --alarm-names pico-pedidos --query 'MetricAlarms[0].StateValue' --output text)" = ALARM ] && break; sleep 2; done
aws cloudwatch describe-alarms --alarm-names pico-pedidos --query 'MetricAlarms[0].StateValue' --output text
```

```salida
ALARM
```

(Si empiezas aquí, publica antes los valores 5 y 7 del tema 3, o uno mayor que 10.) Una alarma con umbral lejano se queda en `OK`:

```bash
aws cloudwatch put-metric-alarm --alarm-name calma --namespace Tienda --metric-name Pedidos --dimensions Name=Entorno,Value=dev --statistic Sum --period 60 --evaluation-periods 1 --threshold 1000 --comparison-operator GreaterThanThreshold
for i in $(seq 30); do [ "$(aws cloudwatch describe-alarms --alarm-names calma --query 'MetricAlarms[0].StateValue' --output text)" = OK ] && break; sleep 2; done
aws cloudwatch describe-alarms --alarm-names calma --query 'MetricAlarms[0].StateValue' --output text
```

```salida
OK
```

**Ejemplo 3 · Avisar a un equipo**

Conectamos la alarma a un tema SNS con una cola suscrita (como en el módulo 4). Cuando pase a `ALARM`, llegará un mensaje a la cola:

```bash
t=$(aws sns create-topic --name alertas --query TopicArn --output text)
q=$(aws sqs create-queue --queue-name avisos-ops --query QueueUrl --output text)
qa=$(aws sqs get-queue-attributes --queue-url $q --attribute-names QueueArn --query Attributes.QueueArn --output text)
aws sns subscribe --topic-arn $t --protocol sqs --notification-endpoint $qa --query 'length(SubscriptionArn)>`0`' --output text
aws cloudwatch put-metric-alarm --alarm-name errores-altos --namespace Tienda --metric-name Errores --statistic Sum --period 60 --evaluation-periods 1 --threshold 0 --comparison-operator GreaterThanThreshold --alarm-actions $t
aws cloudwatch describe-alarms --alarm-names errores-altos --query 'MetricAlarms[0].AlarmActions[0]' --output text
```

```salida
True
arn:aws:sns:us-east-1:000000000000:alertas
```

La alarma `errores-altos` salta cuando hay **más de 0** errores en un minuto, y su acción es publicar en `alertas`.

**Ejemplo 4 · Que llegue el aviso**

La métrica `Errores` ya tiene un valor 1 (tema 3), así que la alarma pasará a `ALARM`. Esperamos el mensaje en la cola y lo leemos:

```bash
for i in $(seq 30); do m=$(aws sqs receive-message --queue-url $q --query 'Messages[0].Body' --output text); [ "$m" != None ] && break; sleep 2; done
echo "$m" | jq -r '.Subject'
echo "$m" | jq -r '.Message | fromjson | [.AlarmName, .NewStateValue] | @tsv'
```

```salida
ALARM: "errores-altos"
errores-altos	ALARM
```

Todo el camino funciona: una línea `ERROR` en los registros → métrica `Errores` → alarma → tema SNS → cola del equipo. En AWS real, en vez de una cola suscribirías un correo, un chat o una función que abra un incidente.

#### Comprueba que funciona

1. Crea una alarma para `Latencia` con promedio mayor que 250 y comprueba su estado.
2. Fuerza el estado a mano con `aws cloudwatch set-alarm-state --alarm-name <nombre> --state-value ALARM --state-reason prueba` y comprueba que llega el aviso a la cola.
3. **Rompe y comprueba · 2 min:** predice en qué estado queda una alarma sobre una métrica que no recibe datos. Queda en `INSUFFICIENT_DATA`: no hay datos para decidir, ni `OK` ni `ALARM`. Compruébalo con una alarma sobre `Fantasma`.

**Si no ves eso:** si la alarma no cambia de estado, comprueba que el espacio de nombres, el nombre de la métrica y las **dimensiones** son idénticos a los de los datos; si no llega el mensaje a la cola, revisa que la suscripción SNS apunta al ARN de la cola y que la alarma lleva `--alarm-actions` con el ARN del tema (no el nombre).

**Para ir más allá:** [Guía de CloudWatch](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html) · [Sintaxis de filtros de registros](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/FilterAndPatternSyntax.html) · [Métricas](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/cloudwatch_concepts.html) · [Alarmas](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/AlarmThatSendsEmail.html)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cl9-cloudwatch
pregunta: CloudWatch reúne...
opciones:
- Solo facturas
- [x] Logs, métricas y alarmas de tus servicios para observarlos y avisar ante problemas
- El código fuente
- Los buckets
pista: La observabilidad de AWS.
paso: Para operar hay que ver qué pasa y ser avisado.
paso: CloudWatch junta logs, métricas y alarmas.
```

```practica
id: cl9-alarma
pregunta: Una alarma de CloudWatch sirve para...
opciones:
- Borrar logs
- [x] Disparar una acción o notificación cuando una métrica cruza un umbral
- Compilar código
- Crear un bucket
pista: Avisa cuando algo se sale de lo normal.
paso: Mirar métricas a mano no escala.
paso: La alarma vigila una métrica y actúa al superar el umbral.
```
