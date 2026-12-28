# Módulo 25: GraphQL, Kafka y colas clásicas: AppSync, MSK y Amazon MQ

**Objetivo:** dar a cada pantalla solo los datos que pide, conservar la historia de lo que ocurrió y repartir tareas sin perder ninguna.

**Vienes de:** [Módulo 24: Más bases de datos: cada pregunta, su motor](/curso/cloud/24).

La aplicación móvil descarga fichas enormes para mostrar un número. Contabilidad quiere releer las ventas de ayer. Y un correo se perdió porque el programa que lo enviaba se cayó a la mitad.

Necesitas Docker, la AWS CLI y Python 3. Este laboratorio descarga dos motores: reserva unos 2 GB de disco.

## Punto de partida

```bash
mkdir -p ~/labs/cloud/aurora/mensajes && cd ~/labs/cloud/aurora/mensajes
```

`mensajes/docker-compose.yml`

```yaml
# Usa bridge para aislar la red del laboratorio y expone solo el endpoint 4566.
# docker.sock permite crear contenedores auxiliares de servicios; no exponer este socket en producción.
name: aurora-mensajes
services:
  floci:
    image: floci/floci:2.7.0
    container_name: floci
    ports: ["4566:4566"]
    network_mode: bridge
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

Si vienes de otro capítulo, detén antes sus contenedores. `entorno` es un entorno virtual de Python con las dos librerías del laboratorio.

```bash
docker compose up -d > /dev/null 2>&1
for i in $(seq 40); do curl -sf localhost:4566/_floci/health > /dev/null && break; sleep 1; done
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_DEFAULT_REGION=us-east-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_PAGER=
python3 -m venv entorno && entorno/bin/pip install -q kafka-python==3.0.13 pika==1.3.2 && echo listo
```

```salida
listo
```

Las variables `export` viven solo en esa terminal. Si abres otra, repítelas.

## Aprende construyendo

### Tema 1: AppSync: la pantalla pide justo lo que usa · Integración · 45 min

#### Explicación

Con una API REST, el servidor decide qué devuelve cada dirección. Si la pantalla solo muestra el total, igual recibe el pedido entero.

Con **GraphQL** hay una sola dirección, y **el cliente escribe qué campos quiere**. Un **esquema** declara los tipos: lo que no está en él no se puede pedir.

**AWS AppSync** es GraphQL administrado. Un **resolver** conecta cada campo con un **origen de datos**, aquí una tabla de DynamoDB, sin escribir un servidor.

Las plantillas del resolver se escriben en **VTL**: dicen qué operación hacer en la tabla.

#### Ejemplos

```animacion
cl25-graphql
```

**Ejemplo 1 · El esquema y la API**

`mensajes/esquema.graphql`

```graphql
type Pedido {
  id: ID!
  cliente: String
  total: Int
}
type Query {
  pedido(id: ID!): Pedido
}
type Mutation {
  crear(id: ID!, cliente: String!, total: Int!): Pedido
}
schema {
  query: Query
  mutation: Mutation
}
```

`mensajes/montar.sh`

```bash
#!/bin/bash
# Crea la tabla, la API, el origen de datos y los dos resolvers
set -e
aws dynamodb create-table --table-name pedidos --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=id,AttributeType=S \
  --key-schema AttributeName=id,KeyType=HASH > /dev/null
API=$(aws appsync create-graphql-api --name tienda --authentication-type API_KEY --query graphqlApi.apiId --output text)
aws appsync start-schema-creation --api-id $API --definition fileb://esquema.graphql > /dev/null
while [ "$(aws appsync get-schema-creation-status --api-id $API --query status --output text)" = PROCESSING ]; do sleep 1; done
aws appsync create-data-source --api-id $API --name tabla --type AMAZON_DYNAMODB \
  --dynamodb-config tableName=pedidos,awsRegion=us-east-1 \
  --service-role-arn arn:aws:iam::000000000000:role/appsync > /dev/null

resolver() {   # resolver <tipo> <campo> <plantilla de la petición>
  aws appsync create-resolver --api-id $API --type-name $1 --field-name $2 --data-source-name tabla \
    --request-mapping-template "$3" --response-mapping-template '$util.toJson($ctx.result)' > /dev/null
}
resolver Mutation crear '{"version":"2018-05-29","operation":"PutItem",
  "key":{"id":$util.dynamodb.toDynamoDBJson($ctx.args.id)},
  "attributeValues":{"cliente":$util.dynamodb.toDynamoDBJson($ctx.args.cliente),
                     "total":$util.dynamodb.toDynamoDBJson($ctx.args.total)}}'
resolver Query pedido '{"version":"2018-05-29","operation":"GetItem",
  "key":{"id":$util.dynamodb.toDynamoDBJson($ctx.args.id)}}'

aws appsync get-graphql-api --api-id $API --query graphqlApi.uris.GRAPHQL --output text > url.txt
aws appsync create-api-key --api-id $API --query apiKey.id --output text > clave.txt
echo "API lista"
```

```bash
bash montar.sh
```

```salida
API lista
```

**Ejemplo 2 · Preguntar**

`mensajes/gql.sh`

```bash
#!/bin/bash
# gql.sh '<consulta>': la envía a la API con su clave
curl -s "$(cat url.txt)" -H "x-api-key: $(cat clave.txt)" -H 'content-type: application/json' \
  -d "$(python3 -c 'import json,sys; print(json.dumps({"query": sys.argv[1]}))' "$1")"
echo
```

```bash
bash gql.sh 'mutation { crear(id: "1", cliente: "ana", total: 50000) { id } }'
bash gql.sh '{ pedido(id: "1") { total } }'
bash gql.sh '{ pedido(id: "1") { cliente total } }'
bash gql.sh '{ pedido(id: "1") { precio } }' | grep -o "Field 'precio' in type 'Pedido' is undefined"
```

```salida
{"data":{"crear":{"id":"1"}}}
{"data":{"pedido":{"total":50000}}}
{"data":{"pedido":{"cliente":"ana","total":50000}}}
Field 'precio' in type 'Pedido' is undefined
```

La misma dirección respondió formas distintas según lo pedido. El campo inventado se rechazó **antes** de tocar la tabla.

La clave de API identifica a la aplicación, no a la persona. Para saber quién pregunta se usa Cognito, del módulo 10.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. **Rompe y comprueba · 3 min:** crea un pedido con `total: "mucho"`. Responde un error de tipo y no guarda nada: el esquema también valida lo que entra.

**Si no ves eso:** si ves `UnauthorizedException`, falta la cabecera `x-api-key`; revisa que `clave.txt` no esté vacío.

### Tema 2: MSK: un diario que se puede releer · Experto · 45 min

#### Explicación

Una cola entrega cada mensaje y lo **borra**. **Kafka** funciona como un diario: anota cada **evento** y lo conserva; leer no lo gasta.

El diario se divide en **temas**, y cada tema en **particiones**. Los eventos con la misma **clave** van a la misma partición y por eso conservan su orden.

Cada **grupo de consumidores** recuerda por dónde va. Facturación y análisis leen lo mismo sin estorbarse.

**Amazon MSK** es Kafka administrado. Floci usa **Redpanda**, que habla el mismo protocolo que Kafka.

#### Ejemplos

```animacion
cl25-diario
```

**Ejemplo 1 · Escribir los eventos**

`mensajes/publicar.py`

```python
# publicar.py <servidor>: anota lo que les pasa a dos pedidos
import sys

from kafka import KafkaProducer
from kafka.admin import KafkaAdminClient, NewTopic

KafkaAdminClient(bootstrap_servers=sys.argv[1]).create_topics([NewTopic("pedidos", 2, 1)])
productor = KafkaProducer(bootstrap_servers=sys.argv[1])
for pedido, hecho in [("p1", "creado"), ("p2", "creado"), ("p1", "pagado"), ("p1", "enviado")]:
    productor.send("pedidos", key=pedido.encode(), value=hecho.encode())
productor.flush()
print("4 eventos anotados")
```

```bash
CLUSTER=$(aws kafka create-cluster-v2 --cluster-name eventos --query ClusterArn --output text --provisioned \
  '{"BrokerNodeGroupInfo":{"InstanceType":"kafka.t3.small","ClientSubnets":["subnet-1"]},"KafkaVersion":"3.6.0","NumberOfBrokerNodes":1}')
for i in $(seq 90); do [ "$(aws kafka describe-cluster-v2 --cluster-arn $CLUSTER --query ClusterInfo.State --output text)" = ACTIVE ] && break; sleep 2; done
KAFKA=localhost:$(docker port $(docker ps -qf name=floci-aws-msk) 9093/tcp | head -1 | sed 's/.*://')
sleep 5
entorno/bin/python publicar.py $KAFKA
```

```salida
4 eventos anotados
```

En AWS la dirección de los servidores se pide con `aws kafka get-bootstrap-brokers`. En este laboratorio se usa el puerto que Docker publicó.

**Ejemplo 2 · Dos grupos y una relectura**

`mensajes/leer.py`

```python
# leer.py <servidor> <grupo>: lee lo que ese grupo aún no ha visto
import sys

from kafka import KafkaConsumer

consumidor = KafkaConsumer("pedidos", bootstrap_servers=sys.argv[1], group_id=sys.argv[2],
                           auto_offset_reset="earliest", consumer_timeout_ms=5000)
historia = {}
for m in consumidor:
    historia.setdefault(m.key.decode(), []).append(m.value.decode())
consumidor.commit()
consumidor.close()
for pedido in sorted(historia):
    print(sys.argv[2], pedido, " -> ".join(historia[pedido]))
print(sys.argv[2], "leyó", sum(map(len, historia.values())))
```

```bash
entorno/bin/python leer.py $KAFKA facturacion
entorno/bin/python leer.py $KAFKA facturacion
entorno/bin/python leer.py $KAFKA auditoria
```

```salida
facturacion p1 creado -> pagado -> enviado
facturacion p2 creado
facturacion leyó 4
facturacion leyó 0
auditoria p1 creado -> pagado -> enviado
auditoria p2 creado
auditoria leyó 4
```

`facturacion` no repite lo que ya confirmó. `auditoria` llegó después y aun así leyó toda la historia, en orden para cada pedido.

El orden solo se garantiza **dentro de una partición**, no entre pedidos distintos.

#### Comprueba que funciona

1. Ejecuta los dos ejemplos.
2. Lee con un grupo nuevo, por ejemplo `analisis`. Recibe los 4 eventos: el diario no se gastó.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «MSK: un diario que se puede releer», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `publicar.py` dice que el tema ya existe, ya lo ejecutaste; usa solo `leer.py`.

### Tema 3: Amazon MQ: que ninguna tarea se pierda · Experto · 40 min

#### Explicación

Muchas empresas ya tienen programas que usan **RabbitMQ** o **ActiveMQ**. **Amazon MQ** ofrece esos mismos programas administrados, para migrarlos sin reescribirlos.

En una cola de trabajo, quien toma un mensaje debe **confirmarlo** (*ack*) al terminar. Si se cae antes, el mensaje vuelve a la cola.

Eso significa que una tarea puede ejecutarse **dos veces**. El trabajo debe tolerarlo: antes de enviar un correo, revisa si ya se envió.

Para un proyecto nuevo en AWS, SQS suele ser más sencillo.

#### Ejemplos

```animacion
cl25-cola
```

**Ejemplo 1 · Un trabajador que se cae**

`mensajes/enviar.py`

```python
# enviar.py <dirección>: deja tres correos pendientes
import sys

import pika

canal = pika.BlockingConnection(pika.URLParameters(sys.argv[1])).channel()
canal.queue_declare("correos", durable=True)
for para in ["ana", "luis", "marta"]:
    canal.basic_publish("", "correos", para.encode())
canal.connection.close()
print("3 correos en la cola")
```

`mensajes/trabajar.py`

```python
# trabajar.py <dirección> [caer]: envía los correos; con "caer" muere sin confirmar el primero
import os
import sys

import pika

canal = pika.BlockingConnection(pika.URLParameters(sys.argv[1])).channel()
canal.basic_qos(prefetch_count=1)
for metodo, _, cuerpo in canal.consume("correos", inactivity_timeout=3):
    if metodo is None:
        break
    otra = " (otra vez)" if metodo.redelivered else ""
    print(f"enviando a {cuerpo.decode()}{otra}", flush=True)
    if sys.argv[-1] == "caer":
        print("me caí antes de confirmar", flush=True)
        os._exit(1)
    canal.basic_ack(metodo.delivery_tag)
canal.connection.close()
```

```bash
aws mq create-broker --broker-name tareas --engine-type RABBITMQ --engine-version 3.13 \
  --host-instance-type mq.m5.large --deployment-mode SINGLE_INSTANCE --publicly-accessible \
  --auto-minor-version-upgrade --users Username=aurora,Password=Practica-12345 > /dev/null
for i in $(seq 90); do [ -n "$(docker ps -qf name=floci-aws-amazonmq)" ] && break; sleep 2; done
ROTA=localhost:$(docker port $(docker ps -qf name=floci-aws-amazonmq) 5672/tcp | head -1 | sed 's/.*://')
COLA=amqp://aurora:Practica-12345@$ROTA/%2F
for i in $(seq 60); do entorno/bin/python -c "import pika,sys; pika.BlockingConnection(pika.URLParameters(sys.argv[1]))" $COLA 2>/dev/null && break; sleep 2; done
entorno/bin/python enviar.py $COLA
entorno/bin/python trabajar.py $COLA caer
entorno/bin/python trabajar.py $COLA
```

```salida
3 correos en la cola
enviando a ana
me caí antes de confirmar
enviando a ana (otra vez)
enviando a luis
enviando a marta
```

El correo de Ana no se perdió. La marca `redelivered` avisa que ya se había entregado, así que conviene comprobar si el envío alcanzó a salir.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 3 min:** predice qué pasa si cambias `canal.basic_ack(metodo.delivery_tag)` por `pass` y ejecutas `enviar.py` y después `trabajar.py` dos veces. Cada vez solo llega el de Ana, la segunda marcado «(otra vez)»: con `prefetch_count=1`, sin confirmar no se entrega el siguiente. Restaura la línea.

**Si no ves eso:** si la conexión se rechaza, el servidor aún arranca; espera y repite.

### Tema 4: Elegir el mensajero y cerrar · Experto · 20 min

#### Explicación

Los tres temas resuelven problemas distintos. Elegir mal se nota tarde: cuando alguien pide releer algo que ya se borró.

Empieza por la pregunta: ¿es una **tarea**, un **aviso** o una **historia**? Después mira qué usan ya tus programas.

#### Ejemplos

```animacion
cl25-elegir
```

**Ejemplo 1 · La tabla de decisión**

| Necesitas | Servicio |
| --- | --- |
| Que una tarea se haga una vez | SQS |
| Avisar a varios a la vez | SNS o EventBridge |
| Releer lo que pasó, en orden | Kinesis o MSK |
| Migrar programas que usan RabbitMQ | Amazon MQ |
| Que la pantalla elija los campos | AppSync |

**Ejemplo 2 · Limpiar**

```bash
rm -f url.txt clave.txt
docker ps -aq --filter name=floci-aws- | xargs docker rm -f > /dev/null
docker compose down -v > /dev/null 2>&1 && echo "apagado"
```

```salida
apagado
```

#### Comprueba que funciona

1. Para estos casos, di el servicio antes de mirar la tabla: miniaturas de fotos, «pedido pagado» para tres equipos, y recalcular las ventas del mes.
2. Ejecuta la limpieza.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Elegir el mensajero y cerrar», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si queda algún contenedor, búscalo con `docker ps -a` y bórralo por su nombre.

## Autoevaluación del capítulo

```practica
id: cl25-historia
pregunta: Un equipo nuevo necesita procesar las ventas de la semana pasada. Se publicaron en una cola SQS y ya se atendieron. ¿Qué pasa?
opciones:
- [x] Los mensajes se borraron al atenderse; hacía falta un diario como Kafka
- Basta con conectar el equipo nuevo a la cola
- Hay que aumentar la retención de la cola ya vacía
solucion: Una cola borra lo confirmado; un diario conserva los eventos para releerlos.
paso: El consumidor borra el mensaje de la cola al terminar.
paso: En Kafka cada grupo lleva su posición y el evento permanece.
```

```practica
id: cl25-ack
pregunta: Un trabajador envía el correo y se cae justo antes de confirmar. ¿Qué ocurre?
opciones:
- [x] El mensaje vuelve a la cola y el correo puede enviarse dos veces
- El mensaje se pierde
- La cola sabe que el correo ya salió
solucion: Sin confirmación, el servidor lo entrega de nuevo.
paso: La cola no ve lo que hizo el programa, solo si confirmó.
paso: Por eso la tarea debe comprobar si ya se hizo.
```

## Qué sigue

En el [módulo 7](/curso/cloud/7) están SQS, SNS y EventBridge. En el proyecto integrador, escribe junto a cada flecha si es tarea, aviso o historia.
