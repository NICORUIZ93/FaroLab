# Módulo 15: ECS y Fargate: contenedores en la nube

**Objetivo:** llevar un contenedor a producción sin administrar servidores. Describirás tu aplicación en una **definición de tarea**, un **servicio** de ECS mantendrá vivas las copias que pidas, un balanceador repartirá el tráfico y publicarás una versión nueva sin cortar el servicio.

Necesitas Docker, la AWS CLI v2, `jq` y `curl` (módulo 0). El «Punto de partida» levanta Floci y crea la red y el balanceador, así que puedes empezar aquí. Trabajas en `~/labs/cloud/aurora/contenedores`. Cada salida es la que dio Floci 2.7.0 al ejecutar el ejemplo.

> **Qué hace Floci aquí y qué no:** cada tarea de ECS es un **contenedor de Docker real**, que el servicio repone si muere y registra en el balanceador. Lo que no se nota es el aislamiento de Fargate ni los grupos de seguridad, que se guardan sin filtrar tráfico.

**Vienes de:** [Módulo 14: Redes en la nube: VPC, grupos de seguridad y balanceadores de carga](/curso/cloud/14).

**Sigues con:** [Módulo 16: Proyecto integrador: una tienda de pedidos en la nube](/curso/cloud/16).

## Punto de partida

`contenedores/docker-compose.yml`

```yaml
name: aurora-contenedores
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566", "8080:8080"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock"]
```

`contenedores/preparar.sh`

```bash
#!/bin/bash
# Red mínima y un ALB en el 8080 con un grupo de destinos vacío. El detalle de cada pieza está en el módulo 14
set -e
vpc=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 --query Vpc.VpcId --output text)
subred() { aws ec2 create-subnet --vpc-id "$vpc" --cidr-block "$1" --availability-zone "us-east-1$2" --query Subnet.SubnetId --output text; }
s1=$(subred 10.0.1.0/24 a); s2=$(subred 10.0.2.0/24 b)
alb=$(aws elbv2 create-load-balancer --name tienda --subnets "$s1" "$s2" --query 'LoadBalancers[0].LoadBalancerArn' --output text)
destinos=$(aws elbv2 create-target-group --name tienda --protocol HTTP --port 80 --vpc-id "$vpc" --target-type ip --health-check-path /health \
  --health-check-interval-seconds 5 --healthy-threshold-count 2 --unhealthy-threshold-count 2 --query 'TargetGroups[0].TargetGroupArn' --output text)
aws elbv2 create-listener --load-balancer-arn "$alb" --protocol HTTP --port 8080 --default-actions Type=forward,TargetGroupArn="$destinos" > /dev/null
printf 's1=%s\ns2=%s\ndestinos=%s\n' "$s1" "$s2" "$destinos" > ecs.env
echo "red y balanceador listos"
```

```bash
cd ~/labs/cloud/aurora/contenedores
docker compose up -d > /dev/null 2>&1
for i in $(seq 30); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
bash preparar.sh
. ./ecs.env
```

```salida
red y balanceador listos
```

## Aprende construyendo

### Tema 1: La definición de tarea: tu receta versionada · Integración · 45 min

#### Explicación

**ECS** (*Elastic Container Service*) ejecuta contenedores en AWS. Antes de arrancar nada, le describes tu aplicación en una **definición de tarea**: qué imagen usar, cuánta CPU y memoria, qué puerto y qué variables. Es como un `docker run` escrito en un archivo.

Cada vez que la registras obtienes una **revisión**: `tienda:1`, `tienda:2`. Las anteriores no se modifican nunca. Eso es lo que permite volver atrás: basta con pedir la revisión de antes.

Hay dos roles que se confunden mucho:

- **Rol de ejecución:** lo usa ECS para preparar la tarea, por ejemplo descargar la imagen y leer secretos.
- **Rol de la tarea:** lo usa **tu código** para llamar a AWS, por ejemplo leer un bucket. Debe tener solo lo que necesita.

Una **tarea** es una ejecución de esa receta. Registrar la receta no arranca nada.

#### Ejemplos

```animacion
cl15-ecs-tarea
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `family` y revisión | Identifican cada versión de la receta | No puedes volver a la anterior |
| `cpu` y `memory` | Reservan recursos; Fargate solo acepta ciertas combinaciones | AWS rechaza el registro |
| `essential: true` | Si este contenedor muere, la tarea termina | La tarea queda «viva» sin su aplicación |
| Etiqueta fija en la imagen | Todas las copias son iguales | Con `latest`, dos copias pueden ser distintas |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Registra la receta**

`contenedores/tarea.json`

```json
{
  "family": "tienda",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [
    {
      "name": "web",
      "image": "traefik/whoami:v1.12.0",
      "essential": true,
      "portMappings": [{ "containerPort": 80, "protocol": "tcp" }],
      "environment": [{ "name": "WHOAMI_NAME", "value": "version-1" }]
    }
  ]
}
```

```bash
aws ecs create-cluster --cluster-name aurora --query cluster.status --output text
aws ecs register-task-definition --cli-input-json file://tarea.json --query 'taskDefinition.[family,revision,status]' --output text
echo "tareas en ejecución: $(aws ecs list-tasks --cluster aurora --query 'length(taskArns)' --output text)"
```

```salida
ACTIVE
tienda	1	ACTIVE
tareas en ejecución: 0
```

**Ejemplo 2 · Ejecuta una tarea suelta**

```bash
tarea=$(aws ecs run-task --cluster aurora --launch-type FARGATE --task-definition tienda:1 --network-configuration "awsvpcConfiguration={subnets=[$s1]}" --query 'tasks[0].taskArn' --output text)
for i in $(seq 30); do [ "$(aws ecs describe-tasks --cluster aurora --tasks $tarea --query 'tasks[0].lastStatus' --output text)" = RUNNING ] && break; sleep 1; done
aws ecs describe-tasks --cluster aurora --tasks $tarea --query 'tasks[0].[lastStatus,launchType,cpu,memory]' --output text
aws ecs stop-task --cluster aurora --task $tarea --reason 'fin de la prueba' > /dev/null
sleep 3
echo "tareas en ejecución: $(aws ecs list-tasks --cluster aurora --query 'length(taskArns)' --output text)"
```

```salida
RUNNING	FARGATE	256	512
tareas en ejecución: 0
```

La detuviste y nadie la repuso. Una tarea suelta sirve para trabajos que terminan, como una migración o un reporte. Para algo que debe estar siempre encendido hace falta un servicio.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1. Debe decir `tienda 1 ACTIVE` y cero tareas.
2. Ejecuta el ejemplo 2 y comprueba que, tras detenerla, el número vuelve a cero.
3. **Rompe y comprueba · 2 min:** predice qué pasa con una memoria que Fargate no admite. Cambia `"memory": "512"` por `"300"` y registra de nuevo. Se rechaza con `No Fargate configuration exists for given values`: con 256 de CPU solo se admiten 512, 1024 o 2048 de memoria. Restaura el valor.

**Si no ves eso:** si la tarea no llega a `RUNNING`, `docker logs floci` dice si falló la descarga de la imagen.

### Tema 2: El servicio: copias que se reponen solas · Integración · 50 min

#### Explicación

Un **servicio** de ECS recibe un número deseado de copias y se encarga de que siempre existan. Si una muere, arranca otra. Compara lo que hay con lo que pediste, una y otra vez, igual que un Deployment de Kubernetes.

Además se conecta al balanceador: cada tarea nueva se **registra sola** en el grupo de destinos y empieza a recibir tráfico cuando está sana. Al apagarla, primero deja de recibir peticiones y después termina.

Quién pone las máquinas depende del modo:

| | **Fargate** | **EC2** |
|---|---|---|
| Servidores | Los administra AWS | Los administras tú |
| Pagas por | CPU y memoria de cada tarea | Las máquinas, estén llenas o no |
| Conviene | Empezar, cargas variables, equipos pequeños | Uso alto y constante, GPU, control del sistema |

#### Ejemplos

```animacion
cl15-ecs-fargate
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `desiredCount: 2` | Dos copias, en zonas distintas | Una caída deja sin servicio |
| `loadBalancers` | Registra y retira tareas solo | Hay que anotar cada IP a mano |
| `healthCheckGracePeriodSeconds` | Da tiempo a arrancar antes de juzgar | ECS mata tareas lentas en bucle |

Más ejemplos, de a un escalón:

**Ejemplo 1 · Dos copias detrás del balanceador**

`contenedores/contar.sh`

```bash
#!/bin/bash
# contar.sh <veces>: qué versión respondió, cuántas veces, y cuántas copias distintas hubo
lineas=$(for i in $(seq "$1"); do
  r=$(curl -s -m 3 localhost:8080/ | tr -d '\r'); version=$(echo "$r" | sed -n 's/^Name: //p')
  echo "${version:-ERROR} $(echo "$r" | sed -n 's/^Hostname: //p')"
done)
echo "$lineas" | cut -d' ' -f1 | sort | uniq -c | awk '{printf "%s=%s ", $2, $1}'
echo "· copias distintas: $(echo "$lineas" | grep -v '^ERROR' | cut -d' ' -f2 | sort -u | grep -c .)"
```

`contenedores/esperar.sh`

```bash
#!/bin/bash
# esperar.sh <n>: espera a que haya exactamente n destinos sanos en el balanceador (máximo 90 s)
. ./ecs.env
for i in $(seq 45); do
  sanos=$(aws elbv2 describe-target-health --target-group-arn "$destinos" --query "length(TargetHealthDescriptions[?TargetHealth.State=='healthy'])" --output text)
  [ "$sanos" = "$1" ] && break; sleep 2
done
echo "destinos sanos: $sanos"
```

```bash
aws ecs create-service --cluster aurora --service-name tienda --task-definition tienda:1 --desired-count 2 --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[$s1,$s2]}" \
  --load-balancers targetGroupArn=$destinos,containerName=web,containerPort=80 --query 'service.[status,desiredCount]' --output text
bash esperar.sh 2
bash contar.sh 20
```

```salida
ACTIVE	2
destinos sanos: 2
version-1=20 · copias distintas: 2
```

Nadie registró direcciones: el servicio lo hizo.

**Ejemplo 2 · Mata una copia y mira qué pasa**

```bash
victima=$(aws ecs list-tasks --cluster aurora --service-name tienda --query 'taskArns[0]' --output text)
aws ecs stop-task --cluster aurora --task $victima > /dev/null
sleep 25
bash esperar.sh 2
aws ecs list-tasks --cluster aurora --service-name tienda --output text | grep -c "$victima" | awk '{print "la copia detenida sigue ahí: " ($1 ? "sí" : "no")}'
bash contar.sh 20
```

```salida
destinos sanos: 2
la copia detenida sigue ahí: no
version-1=20 · copias distintas: 2
```

Vuelve a haber dos y una es nueva. A diferencia de la tarea suelta del tema 1, aquí alguien vigila.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1. Debe haber dos destinos sanos y dos copias distintas.
2. Sube a tres copias con `aws ecs update-service --cluster aurora --service tienda --desired-count 3 --query service.desiredCount`, espera con `bash esperar.sh 3` y vuelve a dos.
3. **Rompe y comprueba · 3 min:** predice qué pasa si borras el contenedor con Docker, sin avisarle a ECS. Hazlo con `docker rm -f` sobre uno de los que muestra `docker ps --filter name=floci-aws-ecs` y espera unos segundos. Vuelve a haber dos: el servicio notó la ausencia y repuso la copia.

**Si no ves eso:** si `contar.sh` muestra `ERROR`, el balanceador aún no tiene destinos sanos: corre `bash esperar.sh 2`.

### Tema 3: Publicar una versión nueva sin cortes · Experto · 50 min

#### Explicación

Actualizar un servicio es pedirle otra revisión de la receta. ECS hace un **despliegue gradual** (*rolling update*): enciende copias nuevas, espera a que estén sanas en el balanceador, y solo entonces apaga las viejas.

Dos números controlan el ritmo:

- `minimumHealthyPercent`: cuántas copias deben seguir en pie. Con 100, nunca baja de las que pediste.
- `maximumPercent`: hasta cuántas puede haber a la vez. Con 200, puede duplicarlas mientras cambia.

Si la versión nueva no arranca, sin protección ECS lo intentaría una y otra vez. El **interruptor de despliegue** (*deployment circuit breaker*) lo detecta y vuelve a la versión anterior.

Volver atrás a mano también es fácil: se actualiza el servicio a la revisión de antes, que sigue guardada.

#### Ejemplos

```animacion
cl15-ecs-despliegue
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Revisión nueva | La versión anterior queda intacta | No hay a dónde volver |
| `minimumHealthyPercent=100` | Mantiene la capacidad durante el cambio | Menos copias justo cuando hay riesgo |
| Comprobación de salud | Decide cuándo entra la nueva | El tráfico llega antes de que esté lista |
| `deploymentCircuitBreaker` | Detiene un despliegue que no arranca | Reintenta sin fin |

Más ejemplos, de a un escalón:

**Ejemplo 1 · De la versión 1 a la 2, con tráfico**

```bash
sed 's/version-1/version-2/' tarea.json > tarea2.json
aws ecs register-task-definition --cli-input-json file://tarea2.json --query 'taskDefinition.revision' --output text
(for i in $(seq 200); do curl -s -m 3 -o /dev/null -w '%{http_code}\n' localhost:8080/; sleep 0.2; done > codigos.txt) &
aws ecs update-service --cluster aurora --service tienda --task-definition tienda:2 --deployment-configuration "minimumHealthyPercent=100,maximumPercent=200,deploymentCircuitBreaker={enable=true,rollback=true}" --query 'service.taskDefinition' --output text | grep -o 'tienda:.*'
sleep 50
bash esperar.sh 2
bash contar.sh 20
echo "peticiones enviadas durante el cambio: $(grep -c . codigos.txt)"
echo "peticiones durante el cambio que fallaron: $(grep -vc '^200$' codigos.txt)"
```

```salida
2
tienda:2
destinos sanos: 2
version-2=20 · copias distintas: 2
peticiones enviadas durante el cambio: 200
peticiones durante el cambio que fallaron: 0
```

El tráfico no se cortó. Si corres `bash contar.sh 6` a los cinco segundos del cambio, verás las dos versiones a la vez y cuatro copias distintas: es `maximumPercent=200` en acción. Por eso la versión nueva y la vieja deben poder convivir, también con la misma base de datos.

**Ejemplo 2 · Volver atrás**

```bash
aws ecs update-service --cluster aurora --service tienda --task-definition tienda:1 --query 'service.desiredCount' --output text > /dev/null
sleep 20
bash esperar.sh 2
bash contar.sh 20
aws ecs list-task-definitions --family-prefix tienda --query 'taskDefinitionArns[]' --output text | tr '\t' '\n' | grep -o 'tienda:.*'
aws ecs delete-service --cluster aurora --service tienda --force > /dev/null
sleep 5
docker compose down > /dev/null 2>&1
```

```salida
destinos sanos: 2
version-1=20 · copias distintas: 2
tienda:1
tienda:2
```

Las dos revisiones siguen guardadas. Volver atrás es tan rápido como avanzar, y por eso conviene decidirlo pronto y no intentar arreglar con prisa.

#### Comprueba que funciona

1. Ejecuta el ejemplo 1 y mira cuántas peticiones fallaron durante el cambio.
2. Ejecuta el ejemplo 2. Todas las respuestas deben volver a ser `version-1`.
3. **Rompe y comprueba · 4 min:** predice qué pasa si la versión nueva usa una imagen que no existe. Registra una receta con `traefik/whoami:no-existe`, actualiza el servicio, espera un minuto y corre `bash contar.sh 20`. Las copias viejas siguen respondiendo y el despliegue queda `IN_PROGRESS` en `describe-services`.

**Si no ves eso:** si después del cambio siguen saliendo dos versiones, el despliegue no ha terminado: espera y repite `bash contar.sh 20`.

**Para ir más allá:** [Definiciones de tarea](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_definitions.html) · [Servicios de ECS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/ecs_services.html) · [Interruptor de despliegue](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/deployment-circuit-breaker.html) · [Fargate](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html)

## Autoevaluación del capítulo

```practica
id: cl15-registrar
pregunta: Al ejecutar aws ecs register-task-definition, ¿se arranca ya el contenedor o solo se crea la "receta" versionada que luego ejecuta un servicio?
texto: solo se crea la receta
texto: solo crea la receta
texto: no se arranca, solo crea la definicion
texto: solo la definicion
paso: Registrar la task definition crea una versión (pedidos-api:1), no ejecuta nada.
paso: Quien arranca las tareas es el servicio (create-service). Respuesta: solo se crea la receta versionada.
```

```practica
id: cl15-fargate-desired
pregunta: Un servicio Fargate tiene desired-count 2 y detienes una tarea a mano. ¿Cuántas tareas acabará corriendo el servicio tras reconciliar?
respuesta: 2
tolerancia: 0
paso: El servicio compara el conteo real con el deseado (2).
paso: Al faltar una, Fargate arranca otra para volver a 2. Respuesta: 2.
```

```practica
id: cl15-rol
pregunta: Tu código, dentro de la tarea, necesita leer un bucket de S3. ¿Dónde va ese permiso?
opciones:
- En el rol de ejecución
- [x] En el rol de la tarea
- En el balanceador
- En una clave dentro de la imagen
pista: ¿Quién hace la llamada: ECS o tu programa?
paso: El rol de ejecución lo usa ECS para preparar la tarea.
paso: Tu programa usa el rol de la tarea, con solo lo que necesita.
```

## Qué sigue

En el **Módulo 16** juntas las piezas del curso en una aplicación completa.
