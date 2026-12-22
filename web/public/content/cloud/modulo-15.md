# Módulo 15: ECS y Fargate: contenedores en la nube

**Objetivo:** llevar un contenedor a producción en AWS sin administrar servidores. Se define la **task definition** de **ECS** (qué imagen correr, con cuánta CPU/memoria, qué puerto y variables) y se ejecuta con **Fargate**, el modo en el que AWS pone y mantiene el cómputo por ti. Las tareas corren en la subred privada y los grupos de seguridad del módulo anterior.

**Vienes de:** [Módulo 14: Redes en la nube: VPC, subredes y grupos de seguridad](/curso/cloud/14).

**Sigues con:** [Módulo 16: Proyecto final: una tienda de pedidos en la nube](/curso/cloud/16).

> **Nota:** este módulo opera sobre AWS. En este entorno no hay credenciales ni ECS real; los comandos `aws` y sus salidas corresponden a una cuenta real y sirven de referencia para reproducirlos.

## Aprende construyendo

### Tema 1: ECS: una definición de tarea para tu contenedor · Integración · 45 min

#### Explicación

`docker run` funciona en tu máquina, pero en la nube hace falta describir, de forma declarativa, **qué** correr y con qué recursos. En **ECS** (Elastic Container Service) eso se hace con una **task definition**: un JSON que indica la **imagen** (normalmente en ECR, el registro de AWS), la **CPU** y **memoria** reservadas, el **puerto** del contenedor y las **variables de entorno**. Registrar la definición no arranca nada todavía: crea la "receta" versionada (`pedidos-api:1`, `:2`...) que luego un servicio ejecutará.

El `networkMode: awsvpc` da a cada tarea su propia interfaz de red dentro de la VPC, de modo que la tarea obtiene una IP de tu subred y queda sujeta a tus grupos de seguridad, igual que cualquier otro recurso.

#### Ejemplos

```animacion
cl15-ecs-tarea
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `image` (ECR) | Dice qué contenedor ejecutar | ECS no sabe qué correr |
| `cpu` / `memory` | Reservan recursos para la tarea | La tarea no arranca o es matada por falta de recursos |
| `networkMode: awsvpc` | Da IP propia en la VPC y aplica grupos de seguridad | La tarea no encaja en tu diseño de red |

**Registro de la definición de tarea:**

```bash
aws ecs register-task-definition --cli-input-json file://task-def.json
```

```salida
"taskDefinitionArn": ".../pedidos-api:1"
"status": "ACTIVE"
```

#### Comprueba que funciona

Registra la misma definición con un cambio menor (otra variable de entorno): ECS crea la versión `:2` y deja la `:1` intacta. Esa inmutabilidad versionada permite volver a una versión anterior con solo apuntar el servicio a `:1`. Lo verificas listando `aws ecs list-task-definitions`.

### Tema 2: Fargate: ejecutar la tarea sin administrar servidores · Integración · 40 min

#### Explicación

ECS puede ejecutar tus tareas de dos maneras: sobre máquinas **EC2** que tú creas, parchas y escalas, o con **Fargate**, donde **AWS pone y administra el cómputo**. Con Fargate no hay servidores que mantener: declaras un **servicio** con cuántas réplicas quieres (`desired-count`), en qué subredes y con qué grupos de seguridad, y AWS arranca las tareas, las vigila y reemplaza las que fallen.

Al poner las tareas en la **subred privada** con el grupo `sg-api`, encajan en el diseño del módulo anterior: reciben tráfico solo a través del balanceador en la subred pública y solo ellas pueden hablar con la base. Escalar es cambiar `desired-count`; AWS se encarga del resto.

#### Ejemplos

```animacion
cl15-ecs-fargate
```

**Creación del servicio en Fargate con 2 réplicas:**

```bash
aws ecs create-service --cluster aurora --service-name pedidos \
  --task-definition pedidos-api:1 --desired-count 2 --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-priv],securityGroups=[sg-api]}"
```

```salida
{ "run": 2, "desired": 2 }
```

#### Comprueba que funciona

Detén a mano una de las dos tareas y observa el servicio: Fargate detecta que el conteo real (1) no cuadra con el deseado (2) y arranca otra para volver a 2. Luego sube `--desired-count` a 3 y confirma que aparece una tercera. Esa reconciliación automática hacia el número deseado es lo que te ahorra administrar servidores.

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

## Qué sigue

En el **Módulo 16** integras todo en el proyecto final: la tienda de pedidos corriendo en la nube, con sus contenedores en Fargate sobre la red (VPC, subredes y grupos de seguridad) que diseñaste.
