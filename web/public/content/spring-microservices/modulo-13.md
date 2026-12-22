# Módulo 13: Contenedores y Docker Compose

**Objetivo:** meter cada servicio de `reparto-ms` en su propia imagen Docker por capas, levantar el sistema entero con un solo `docker compose up -d`, darle a cada contenedor su configuración con variables de entorno y hacer que cada servicio espere a lo que necesita con `healthcheck` y `depends_on`.

**Para practicar:** el proyecto `reparto-ms`. Todos los comandos se ejecutan desde la carpeta `reparto-ms`. Antes de empezar, cierra los servicios que tengas abiertos con `java -jar` en otras terminales.

**Vienes de:** [Módulo 12: Evolución de contratos (Expand & Contract) y reproceso DLT](/curso/spring-microservices/12).

**Sigues con:** [Módulo 14: Decisiones de arquitectura (ADR) y diagramas C4 en Git](/curso/spring-microservices/14).

## Aprende construyendo

### Tema 1: Dónde estamos · Básico · 5 min

#### Explicación

Hasta ahora Docker solo corría la infraestructura (las dos bases de datos, Kafka y Redis) y tú abrías una terminal por cada servicio con `java -jar`. Seis terminales, en orden y sin equivocarte. En este capítulo cada servicio pasa a ser un contenedor más del mismo `compose.yaml`: el sistema completo arranca con un comando y se apaga con otro.

```mermaid
flowchart LR
    jar["6 archivos .jar<br/>(una terminal cada uno)"] --> img["6 imágenes Docker<br/>(nuevo)"]
    img --> comp["compose.yaml<br/>10 contenedores (nuevo)"]
    comp --> salud["healthcheck + depends_on<br/>(nuevo)"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class img,comp,salud nuevo
```

#### Ejemplos

```animacion
ms12-donde-estamos
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El punto de partida: seis archivos .jar**

Empaqueta todos los servicios con `./gradlew bootJar` y mira lo que quedó:

```salida
$ ls -1 */build/libs/*.jar
conductores-service/build/libs/conductores-service-0.0.1-SNAPSHOT.jar
config-server/build/libs/config-server-0.0.1-SNAPSHOT.jar
eureka-server/build/libs/eureka-server-0.0.1-SNAPSHOT.jar
gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar
notificaciones-service/build/libs/notificaciones-service-0.0.1-SNAPSHOT.jar
pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar
```

Cada `.jar` es un servicio completo. Hoy los arrancas a mano; al final del capítulo cada uno vivirá dentro de su imagen y Docker Compose los arrancará por ti.

#### Comprueba que funciona

1. En la carpeta `reparto-ms` ejecuta `./gradlew bootJar`. Debes ver: `BUILD SUCCESSFUL`.
2. Ejecuta `ls -1 */build/libs/*.jar`. Debes ver: seis líneas, entre ellas `pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar` y `gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar`.

**Si no ves eso:** si `ls` dice que no hay archivos, no estás en la carpeta raíz `reparto-ms` (entra con `cd reparto-ms`) o `bootJar` falló: lee el primer error en rojo. Si `./gradlew` dice `Permission denied`, ejecuta `chmod +x gradlew`.

### Tema 2: Una imagen por servicio: el Dockerfile por capas · Básico · 20 min

#### Explicación

**Qué es:** una **imagen** Docker es como una lonchera cerrada: trae el programa y todo lo que necesita para correr (aquí, Java 25 y el `.jar`). Un **contenedor** es esa lonchera abierta y funcionando. La imagen se arma por **capas** (layers): cada instrucción del `Dockerfile` agrega una, y Docker guarda cada capa para no repetirla.

**Para qué sirve:** sin imagen, quien quiera correr `conductores-service` debe instalar el mismo Java que tú. Con imagen, corre igual en tu computador, en el de tu compañera y en el servidor. Y con capas, cuando cambias una línea de código Docker solo rehace la capa pequeña de tu código, no la de las librerías.

**Cómo se hace:** el `Dockerfile` tiene dos etapas. La primera abre el `.jar` con `java -Djarmode=tools … extract --layers`, que lo separa en librerías y código. La segunda copia primero las librerías (casi nunca cambian) y al final tu código. Construyes con `docker build`.

#### Ejemplos

```animacion
ms12-imagen
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · La imagen de conductores-service**

Crea este archivo dentro de la carpeta `conductores-service`. Sirve igual para cualquier servicio porque copia «el `.jar` que haya» en `build/libs`.

`conductores-service/Dockerfile`

```dockerfile
FROM eclipse-temurin:25-jre AS builder
WORKDIR /builder
COPY build/libs/*-SNAPSHOT.jar application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM eclipse-temurin:25-jre
WORKDIR /application
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
ENTRYPOINT ["java", "-jar", "application.jar"]
```

```salida
$ docker build -t reparto/conductores-service:0.0.1 conductores-service
#5 [builder 1/4] FROM docker.io/library/eclipse-temurin:25-jre@sha256:9d77fb5aea608a432ba5d27f56955e785b8f7f2f646672f702d1c662d4de556c
#6 [builder 2/4] WORKDIR /builder
#7 [stage-1 2/6] WORKDIR /application
#8 [builder 3/4] COPY build/libs/*-SNAPSHOT.jar application.jar
#9 [builder 4/4] RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted
#10 [stage-1 3/6] COPY --from=builder /builder/extracted/dependencies/ ./
#11 [stage-1 4/6] COPY --from=builder /builder/extracted/spring-boot-loader/ ./
#12 [stage-1 5/6] COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
#13 [stage-1 6/6] COPY --from=builder /builder/extracted/application/ ./
#14 naming to docker.io/reparto/conductores-service:0.0.1 done
$ docker image ls reparto/conductores-service
IMAGE                               ID             DISK USAGE   CONTENT SIZE   EXTRA
reparto/conductores-service:0.0.1   4e58b088cf21        623MB          187MB        
```

`naming to …/reparto/conductores-service:0.0.1`: la imagen quedó con ese nombre y la etiqueta `0.0.1`.

**Ejemplo 2 · Mirar las capas**

`docker history` lista las capas de la imagen, de la más nueva a la más vieja:

```salida
$ docker history --format 'table {{.CreatedBy}}\t{{.Size}}' reparto/conductores-service:0.0.1 | head -7
CREATED BY                                      SIZE
ENTRYPOINT ["java" "-jar" "application.jar"]    0B
COPY /builder/extracted/application/ ./ # bu…   20.5kB
COPY /builder/extracted/snapshot-dependencie…   4.1kB
COPY /builder/extracted/spring-boot-loader/ …   4.1kB
COPY /builder/extracted/dependencies/ ./ # b…   78.4MB
WORKDIR /application                            8.19kB
```

Las librerías pesan 78.4 MB y tu código 20.5 kB. Si vuelves a construir sin haber cambiado nada, Docker reutiliza todo:

```salida
$ docker build -t reparto/conductores-service:0.0.1 conductores-service
#4 [builder 1/4] FROM docker.io/library/eclipse-temurin:25-jre@sha256:9d77fb5aea608a432ba5d27f56955e785b8f7f2f646672f702d1c662d4de556c
#6 [stage-1 4/6] COPY --from=builder /builder/extracted/spring-boot-loader/ ./
#6 CACHED
#7 [stage-1 3/6] COPY --from=builder /builder/extracted/dependencies/ ./
#7 CACHED
#8 [stage-1 2/6] WORKDIR /application
#8 CACHED
#9 [builder 2/4] WORKDIR /builder
#9 CACHED
#10 [stage-1 5/6] COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
#10 CACHED
#11 [builder 4/4] RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted
#11 CACHED
#12 [builder 3/4] COPY build/libs/*-SNAPSHOT.jar application.jar
#12 CACHED
#13 [stage-1 6/6] COPY --from=builder /builder/extracted/application/ ./
#13 CACHED
```

`CACHED` en cada paso: no rehízo ninguna capa. Cuando cambies código, solo se rehará la última.

**Ejemplo 3 · Las seis imágenes**

Copia el mismo `Dockerfile` a las otras cinco carpetas (`config-server`, `eureka-server`, `pedidos-service`, `notificaciones-service` y `gateway`) y construye todas:

```salida
$ for s in config-server eureka-server conductores-service pedidos-service notificaciones-service gateway; do docker build -q -t reparto/$s:0.0.1 $s; done
sha256:25f0bbeec932e160764b5cb86e4724ff681cf021b68aaa0cfda314a2e008f570
sha256:767f6c3dde0cb38873349e0b190248261579d308f2c71dada72dc7a9b6fc686b
sha256:fe74da3f38b32b53e828802611199398bd57ab0c8e8a7a3cffa6fca3dea9a164
sha256:7a8862cc0c0f0e0a4b53adf1305ac18c91feafa5dee0ba4379644f1360f54185
sha256:b68d73db853d913045aaf7b67dd4d2801e323316608a0953c662c81f2192b50a
sha256:a417576e8858bbb940c3a06e48a983a228dbebac2d8484a6c79a33a8563ba99d
$ docker image ls --format 'table {{.Repository}}\t{{.Tag}}\t{{.Size}}' 'reparto/*'
REPOSITORY                       TAG       SIZE
reparto/conductores-service      0.0.1     623MB
reparto/config-server            0.0.1     552MB
reparto/eureka-server            0.0.1     584MB
reparto/gateway                  0.0.1     608MB
reparto/notificaciones-service   0.0.1     603MB
reparto/pedidos-service          0.0.1     667MB
```

Todas parten de `eclipse-temurin:25-jre`; esa base (unos 480 MB) se guarda una sola vez en disco y la comparten las seis.

#### Comprueba que funciona

1. Guarda `conductores-service/Dockerfile` y ejecuta `docker build -t reparto/conductores-service:0.0.1 conductores-service`. Debes ver: una línea que termina en `naming to docker.io/reparto/conductores-service:0.0.1 done`.
2. Ejecuta el mismo `docker build` otra vez. Debes ver: `CACHED` debajo de cada paso `COPY`.
3. Copia el `Dockerfile` a las otras cinco carpetas, construye con el `for` del ejemplo 3 y ejecuta `docker image ls 'reparto/*'`. Debes ver: seis imágenes con la etiqueta `0.0.1`.

**Si no ves eso:** si el paso `COPY build/libs/*-SNAPSHOT.jar` falla, falta el `.jar` de ese servicio: ejecuta `./gradlew bootJar`. Si `docker build` no logra conectarse a Docker, está apagado: ábrelo y repite.

### Tema 3: Docker Compose con todo el sistema · Intermedio · 25 min

#### Explicación

**Qué es:** **Docker Compose** es la lista de invitados de una fiesta: un archivo, `compose.yaml`, que dice qué contenedores hay, con qué imagen, en qué puerto y qué necesita cada uno. Cada entrada de `services` es un contenedor, y su nombre (`kafka`, `pedidos-service`) también es su dirección dentro de la red que Compose crea.

**Para qué sirve:** `reparto-ms` ya son diez piezas: dos bases de datos, Kafka, Redis, el servidor de configuración, Eureka, tres servicios y el gateway. Arrancarlas a mano en orden es lento y fácil de dañar. Con Compose, cualquiera clona el repositorio, ejecuta un comando y tiene el sistema completo.

**Cómo se hace:** agregas los seis servicios a `compose.yaml` con `build` (la carpeta de su `Dockerfile`), `image`, `ports`, `environment` y `depends_on`. Kafka recibe un segundo *listener* (`DOCKER://kafka:19092`) para que lo encuentren los otros contenedores. Arrancas con `docker compose up -d`.

#### Ejemplos

```animacion
ms12-compose
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Diez contenedores con un comando**

`compose.yaml` crece: los cuatro primeros servicios ya estaban (Kafka cambia) y los seis últimos son nuevos. El `volumes` de `config-server` le presta la carpeta `config` del proyecto.

`compose.yaml`

```yaml
services:
  postgres-pedidos:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=pedidos'
      - 'POSTGRES_USER=pedidos'
      - 'POSTGRES_PASSWORD=pedidos'
    ports:
      - '5433:5432'
  postgres-conductores:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=conductores'
      - 'POSTGRES_USER=conductores'
      - 'POSTGRES_PASSWORD=conductores'
    ports:
      - '5434:5432'
  kafka:
    image: 'apache/kafka:4.1.1'
    ports:
      - '9092:9092'
    environment:
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_LISTENERS: HOST://:9092,DOCKER://:19092,CONTROLLER://:9093
      KAFKA_ADVERTISED_LISTENERS: HOST://localhost:9092,DOCKER://kafka:19092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: HOST:PLAINTEXT,DOCKER:PLAINTEXT,CONTROLLER:PLAINTEXT
      KAFKA_INTER_BROKER_LISTENER_NAME: DOCKER
      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
  redis:
    image: 'redis:8-alpine'
    ports:
      - '6379:6379'
  config-server:
    build: ./config-server
    image: 'reparto/config-server:0.0.1'
    ports:
      - '8888:8888'
    volumes:
      - './config:/application/config:ro'
  eureka-server:
    build: ./eureka-server
    image: 'reparto/eureka-server:0.0.1'
    ports:
      - '8761:8761'
  conductores-service:
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
    depends_on:
      - config-server
      - eureka-server
      - postgres-conductores
  pedidos-service:
    build: ./pedidos-service
    image: 'reparto/pedidos-service:0.0.1'
    ports:
      - '8081:8081'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-pedidos:5432/pedidos
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
    depends_on:
      - config-server
      - eureka-server
      - postgres-pedidos
      - kafka
  notificaciones-service:
    build: ./notificaciones-service
    image: 'reparto/notificaciones-service:0.0.1'
    ports:
      - '8083:8083'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
    depends_on:
      - config-server
      - eureka-server
      - kafka
  gateway:
    build: ./gateway
    image: 'reparto/gateway:0.0.1'
    ports:
      - '8080:8080'
    environment:
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATA_REDIS_HOST: redis
    depends_on:
      - eureka-server
      - redis
```

```salida
$ docker compose up -d
 Network reparto-ms_default Created 
 Container reparto-ms-config-server-1 Started 
 Container reparto-ms-eureka-server-1 Started 
 Container reparto-ms-kafka-1 Started 
 Container reparto-ms-postgres-conductores-1 Started 
 Container reparto-ms-conductores-service-1 Started 
 Container reparto-ms-postgres-pedidos-1 Started 
 Container reparto-ms-redis-1 Started 
 Container reparto-ms-notificaciones-service-1 Started 
 Container reparto-ms-pedidos-service-1 Started 
 Container reparto-ms-gateway-1 Started 
$ docker compose ps --format 'table {{.Service}}\t{{.Status}}\t{{.Ports}}'
SERVICE                  STATUS         PORTS
conductores-service      Up 3 minutes   0.0.0.0:8082->8082/tcp
config-server            Up 3 minutes   0.0.0.0:8888->8888/tcp
eureka-server            Up 3 minutes   0.0.0.0:8761->8761/tcp
gateway                  Up 2 minutes   0.0.0.0:8080->8080/tcp
kafka                    Up 3 minutes   0.0.0.0:9092->9092/tcp
notificaciones-service   Up 3 minutes   0.0.0.0:8083->8083/tcp
pedidos-service          Up 2 minutes   0.0.0.0:8081->8081/tcp
postgres-conductores     Up 3 minutes   0.0.0.0:5434->5432/tcp
postgres-pedidos         Up 3 minutes   0.0.0.0:5433->5432/tcp
redis                    Up 3 minutes   0.0.0.0:6379->6379/tcp
```

Los diez dicen `Up`. Dale un minuto al sistema: cada servicio tarda en registrarse en Eureka.

**Ejemplo 2 · El flujo completo, por el gateway**

Pregúntale a Eureka quién se registró y recorre el flujo: crear un conductor, crear un pedido, asignarlo y entregarlo.

```salida
$ curl -s -H 'Accept: application/json' localhost:8761/eureka/apps | grep -o '"app":"[A-Z-]*"'
"app":"NOTIFICACIONES-SERVICE"
"app":"GATEWAY"
"app":"CONDUCTORES-SERVICE"
"app":"PEDIDOS-SERVICE"
$ curl -s -X POST localhost:8082/conductores -H 'Content-Type: application/json' -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"}
$ curl -s -X POST localhost:8080/api/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null}
$ curl -s -X PUT localhost:8080/api/pedidos/1/conductor/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1}
$ curl -s -X PUT localhost:8080/api/pedidos/1/entrega
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ENTREGADO","conductorId":1}
```

El pedido pasó por el gateway, `pedidos-service` consultó a `conductores-service` y publicó dos eventos en Kafka. `notificaciones-service` los recibió:

```salida
$ docker compose logs notificaciones-service | grep -i pedido | tail -3
notificaciones-service-1  | 2026-12-09T08:53:02.825Z  INFO 1 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
notificaciones-service-1  | 2026-12-09T08:53:08.876Z  INFO 1 --- [notificaciones-service] [ntainer#0-0-C-1] c.r.n.NotificacionesListener             : Aviso: el pedido 1 fue entregado por el conductor 1
```

Nada de esto corre en tu computador directamente: todo son contenedores hablándose por sus nombres.

#### Comprueba que funciona

1. Guarda `compose.yaml` y ejecuta `docker compose up -d`. Debes ver: diez líneas `Container reparto-ms-…-1 Started`.
2. Espera un minuto y ejecuta `curl -s -H 'Accept: application/json' localhost:8761/eureka/apps | grep -o '"app":"[A-Z-]*"'`. Debes ver: cuatro líneas, entre ellas `"app":"PEDIDOS-SERVICE"` y `"app":"GATEWAY"`.
3. Crea el conductor y el pedido del ejemplo 2 y asígnalo. Debes ver: `"estado":"ASIGNADO","conductorId":1`.
4. Ejecuta `docker compose logs notificaciones-service | grep -i pedido | tail -3`. Debes ver: `Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20`.

**Si no ves eso:** si `up` se queja de que un puerto ya está ocupado, todavía tienes un servicio abierto con `java -jar`: ciérralo. Si el gateway responde `503`, el servicio aún no aparece en Eureka: espera 30 segundos y repite. Si un contenedor dice `Exited`, mira por qué con `docker compose logs <servicio>`.

### Tema 4: Variables de entorno por servicio · Intermedio · 15 min

#### Explicación

**Qué es:** una **variable de entorno** es una nota pegada en la puerta del contenedor: un dato que el programa lee al arrancar. Spring Boot las convierte en propiedades con una regla fija (el *relaxed binding*): mayúsculas y guiones bajos en lugar de puntos y guiones. `SPRING_DATASOURCE_URL` reemplaza a `spring.datasource.url`.

**Para qué sirve:** en `application.yml` la base de datos está en `localhost:5434`. Dentro de un contenedor, `localhost` es el propio contenedor, y ahí no hay ninguna base. Con variables, la misma imagen sirve en tu computador, en Compose y en producción: solo cambian las notas de la puerta, no el `.jar`.

**Cómo se hace:** en el bloque `environment` de cada servicio pones las direcciones con nombres de Compose: `postgres-conductores:5432`, `kafka:19092`, `config-server:8888`, `eureka-server:8761`. Lo compruebas con `docker compose exec <servicio> env` y en el log de arranque.

#### Ejemplos

```animacion
ms12-variables
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Qué variables recibió pedidos-service**

`compose.yaml` queda igual que en el tema 3. Mira las variables dentro del contenedor y a qué base se conectó:

```salida
$ docker compose exec pedidos-service env | grep -E '^(SPRING|EUREKA)_' | sort
EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka
SPRING_CONFIG_IMPORT=optional:configserver:http://config-server:8888
SPRING_DATASOURCE_URL=jdbc:postgresql://postgres-pedidos:5432/pedidos
SPRING_KAFKA_BOOTSTRAP_SERVERS=kafka:19092
$ docker compose logs pedidos-service | grep 'Database: jdbc'
pedidos-service-1  | 2026-12-09T08:51:12.115Z  INFO 1 --- [pedidos-service] [           main] org.flywaydb.core.FlywayExecutor         : Database: jdbc:postgresql://postgres-pedidos:5432/pedidos (PostgreSQL 17.12)
```

El `application.yml` del `.jar` sigue diciendo `localhost:5433`, pero ganó la variable: Flyway se conectó a `postgres-pedidos:5432`.

**Ejemplo 2 · Sin la variable, localhost no es lo que crees**

Borra la línea `SPRING_DATASOURCE_URL` de `conductores-service`. El bloque queda así (lo demás de `compose.yaml` no cambia):

`compose.yaml`

```yaml
services:
  conductores-service:
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
    depends_on:
      config-server:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      postgres-conductores:
        condition: service_healthy
```

```salida
$ docker compose up -d conductores-service
 Container reparto-ms-conductores-service-1 Recreate 
 Container reparto-ms-conductores-service-1 Recreated 
 Container reparto-ms-conductores-service-1 Starting 
 Container reparto-ms-conductores-service-1 Started 
$ docker compose ps -a conductores-service --format 'table {{.Service}}\t{{.Status}}'
SERVICE               STATUS
conductores-service   Exited (1) 14 seconds ago
$ docker compose logs conductores-service | grep 'Caused by' | tail -2
conductores-service-1  | Caused by: org.postgresql.util.PSQLException: Connection to localhost:5434 refused. Check that the hostname and port are correct and that the postmaster is accepting TCP/IP connections.
conductores-service-1  | Caused by: java.net.ConnectException: Connection refused (connect failed)
```

`Connection to localhost:5434 refused`: el servicio buscó la base dentro de su propio contenedor. Devuelve la línea `SPRING_DATASOURCE_URL` a su sitio antes de seguir.

#### Comprueba que funciona

1. Ejecuta `docker compose exec pedidos-service env | grep -E '^(SPRING|EUREKA)_' | sort`. Debes ver: cuatro variables, entre ellas `SPRING_KAFKA_BOOTSTRAP_SERVERS=kafka:19092`.
2. Ejecuta `docker compose logs pedidos-service | grep 'Database: jdbc'`. Debes ver: `Database: jdbc:postgresql://postgres-pedidos:5432/pedidos`.
3. Borra `SPRING_DATASOURCE_URL` de `conductores-service`, ejecuta `docker compose up -d conductores-service` y, medio minuto después, `docker compose logs conductores-service | grep 'Caused by' | tail -2`. Debes ver: `Connection to localhost:5434 refused`. Devuelve la línea y repite el `up`: el servicio vuelve a quedar `Up`.

**Si no ves eso:** si `exec` dice que el servicio no está corriendo, el contenedor se cayó: mira `docker compose logs pedidos-service`. Si la variable no aparece, quedó mal sangrada en `compose.yaml`: debe ir debajo de `environment:`, con dos espacios más.

### Tema 5: Healthchecks y depends_on · Intermedio · 20 min

#### Explicación

**Qué es:** un **healthcheck** es el enfermero que pasa cada cinco segundos y pregunta «¿ya puedes atender?»: un comando que Docker ejecuta dentro del contenedor para marcarlo `healthy`. **`depends_on`** dice de quién depende un servicio, y con `condition: service_healthy` lo hace esperar hasta que ese otro esté sano.

**Para qué sirve:** en el tema 3 todos arrancaron a la vez. `pedidos-service` le pidió su configuración a `config-server` cuando este aún no atendía; como la importación es `optional:`, siguió sin ella y nadie lo notó: `/actuator/info` responde 404. Un contenedor «encendido» no es un contenedor «listo».

**Cómo se hace:** a las bases les pones `pg_isready`; a Kafka, `config-server` y `eureka-server`, una prueba de que su puerto ya abre (`bash -c '</dev/tcp/localhost/8888'`, porque la imagen no trae `curl`). En los servicios cambias la lista de `depends_on` por `condition: service_healthy`.

#### Ejemplos

```animacion
ms12-healthcheck
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El problema: encendido no es listo**

Con el `compose.yaml` del tema 3, pídele a `pedidos-service` su información y mira su log de arranque:

```salida
$ curl -s -o /dev/null -w '%{http_code}\n' localhost:8081/actuator/info
404
$ docker compose logs pedidos-service | grep -i 'config server' | head -3
pedidos-service-1  | 2026-12-09T08:50:21.010Z  INFO 1 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Fetching config from server at : http://config-server:8888
pedidos-service-1  | 2026-12-09T08:50:21.049Z  INFO 1 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Exception on Url - http://config-server:8888:org.springframework.web.client.ResourceAccessException: I/O error on GET request for "http://config-server:8888/application/default": Connection refused (connect failed). Will be trying the next url if available
pedidos-service-1  | 2026-12-09T08:50:21.052Z  WARN 1 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Could not locate PropertySource ([ConfigServerConfigDataResource@3bde62ff uris = array<String>['http://config-server:8888'], optional = true, profiles = 'default']): I/O error on GET request for "http://config-server:8888/application/default": Connection refused (connect failed)
```

`Connection refused` contra `config-server:8888`: arrancó antes que él y se quedó sin la configuración central (la que publica `/actuator/info`).

**Ejemplo 2 · Cada uno espera a quien necesita**

Agrega los `healthcheck` y cambia los `depends_on`. Apaga todo con `docker compose down` y vuelve a subir.

`compose.yaml`

```yaml
services:
  postgres-pedidos:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=pedidos'
      - 'POSTGRES_USER=pedidos'
      - 'POSTGRES_PASSWORD=pedidos'
    ports:
      - '5433:5432'
    healthcheck:
      test: ['CMD', 'pg_isready', '-U', 'pedidos', '-d', 'pedidos']
      interval: 5s
      timeout: 3s
      retries: 10
  postgres-conductores:
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=conductores'
      - 'POSTGRES_USER=conductores'
      - 'POSTGRES_PASSWORD=conductores'
    ports:
      - '5434:5432'
    healthcheck:
      test: ['CMD', 'pg_isready', '-U', 'conductores', '-d', 'conductores']
      interval: 5s
      timeout: 3s
      retries: 10
  kafka:
    image: 'apache/kafka:4.1.1'
    ports:
      - '9092:9092'
    environment:
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_LISTENERS: HOST://:9092,DOCKER://:19092,CONTROLLER://:9093
      KAFKA_ADVERTISED_LISTENERS: HOST://localhost:9092,DOCKER://kafka:19092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: HOST:PLAINTEXT,DOCKER:PLAINTEXT,CONTROLLER:PLAINTEXT
      KAFKA_INTER_BROKER_LISTENER_NAME: DOCKER
      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
    healthcheck:
      test: ['CMD', 'bash', '-c', '</dev/tcp/localhost/9092']
      interval: 5s
      timeout: 3s
      retries: 30
  redis:
    image: 'redis:8-alpine'
    ports:
      - '6379:6379'
  config-server:
    build: ./config-server
    image: 'reparto/config-server:0.0.1'
    ports:
      - '8888:8888'
    volumes:
      - './config:/application/config:ro'
    healthcheck:
      test: ['CMD', 'bash', '-c', '</dev/tcp/localhost/8888']
      interval: 5s
      timeout: 3s
      retries: 30
  eureka-server:
    build: ./eureka-server
    image: 'reparto/eureka-server:0.0.1'
    ports:
      - '8761:8761'
    healthcheck:
      test: ['CMD', 'bash', '-c', '</dev/tcp/localhost/8761']
      interval: 5s
      timeout: 3s
      retries: 30
  conductores-service:
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
    depends_on:
      config-server:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      postgres-conductores:
        condition: service_healthy
  pedidos-service:
    build: ./pedidos-service
    image: 'reparto/pedidos-service:0.0.1'
    ports:
      - '8081:8081'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-pedidos:5432/pedidos
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
    depends_on:
      config-server:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      postgres-pedidos:
        condition: service_healthy
      kafka:
        condition: service_healthy
  notificaciones-service:
    build: ./notificaciones-service
    image: 'reparto/notificaciones-service:0.0.1'
    ports:
      - '8083:8083'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
    depends_on:
      config-server:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      kafka:
        condition: service_healthy
  gateway:
    build: ./gateway
    image: 'reparto/gateway:0.0.1'
    ports:
      - '8080:8080'
    environment:
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATA_REDIS_HOST: redis
    depends_on:
      eureka-server:
        condition: service_healthy
      redis:
        condition: service_started
```

```salida
$ docker compose up -d
 Container reparto-ms-config-server-1 Started 
 Container reparto-ms-config-server-1 Waiting 
 Container reparto-ms-eureka-server-1 Started 
 Container reparto-ms-eureka-server-1 Waiting 
 Container reparto-ms-kafka-1 Started 
 Container reparto-ms-kafka-1 Waiting 
 Container reparto-ms-postgres-conductores-1 Started 
 Container reparto-ms-postgres-conductores-1 Waiting 
 Container reparto-ms-postgres-pedidos-1 Started 
 Container reparto-ms-postgres-pedidos-1 Waiting 
 Container reparto-ms-redis-1 Started 
 Container reparto-ms-postgres-conductores-1 Healthy 
 Container reparto-ms-postgres-pedidos-1 Healthy 
 Container reparto-ms-config-server-1 Healthy 
 Container reparto-ms-kafka-1 Healthy 
 Container reparto-ms-eureka-server-1 Healthy 
 Container reparto-ms-gateway-1 Started 
 Container reparto-ms-pedidos-service-1 Started 
 Container reparto-ms-conductores-service-1 Started 
 Container reparto-ms-notificaciones-service-1 Started 
$ docker compose ps --format 'table {{.Service}}\t{{.Status}}'
SERVICE                  STATUS
conductores-service      Up 2 minutes
config-server            Up 3 minutes (healthy)
eureka-server            Up 3 minutes (healthy)
gateway                  Up 2 minutes
kafka                    Up 3 minutes (healthy)
notificaciones-service   Up 2 minutes
pedidos-service          Up 2 minutes
postgres-conductores     Up 3 minutes (healthy)
postgres-pedidos         Up 3 minutes (healthy)
redis                    Up 3 minutes
```

Primero `Waiting`, después `Healthy` y solo entonces `Started` para los servicios. Ahora `pedidos-service` sí encontró su configuración:

```salida
$ docker compose logs pedidos-service | grep -i 'config server' | head -2
pedidos-service-1  | 2026-12-09T08:56:10.917Z  INFO 1 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Fetching config from server at : http://config-server:8888
pedidos-service-1  | 2026-12-09T08:56:10.943Z  INFO 1 --- [pedidos-service] [           main] o.s.c.c.c.ConfigServerConfigDataLoader   : Located environment: name=application, profiles=[default], label=null, version=null, state=null
$ curl -s localhost:8081/actuator/info
{"entorno":"desarrollo","soporte":"soporte-pedidos@reparto.co","sistema":"reparto-ms"}
```

#### Comprueba que funciona

1. Con el `compose.yaml` del tema 3 ejecuta `curl -s -o /dev/null -w '%{http_code}\n' localhost:8081/actuator/info`. Debes ver: `404`.
2. Guarda el `compose.yaml` con los `healthcheck`, ejecuta `docker compose down` y luego `docker compose up -d`. Debes ver: líneas `Waiting`, después `Container reparto-ms-config-server-1 Healthy` y al final los cuatro servicios `Started`.
3. Espera un minuto y ejecuta `curl -s localhost:8081/actuator/info`. Debes ver: `{"entorno":"desarrollo","soporte":"soporte-pedidos@reparto.co","sistema":"reparto-ms"}`.
4. Ejecuta `docker compose ps --format 'table {{.Service}}\t{{.Status}}'`. Debes ver: `(healthy)` en `config-server`, `eureka-server`, `kafka` y las dos bases.

**Si no ves eso:** si `up` se queda en `Waiting` y termina diciendo que una dependencia no quedó sana, el `test` del healthcheck está mal escrito: revisa el usuario de `pg_isready` y el puerto de `/dev/tcp/localhost/…`. Si `info` sigue en 404, no hiciste `down` antes del `up`.

### Tema 6: El error más común: el servicio arranca antes que su base de datos · Intermedio · 15 min

#### Explicación

**Qué es:** es llegar a trabajar antes de que abran la oficina. Sin `depends_on` hacia su base, Compose arranca `conductores-service` sin esperarla (o sin encenderla siquiera). El servicio intenta conectarse durante el arranque, Flyway no encuentra la base y la aplicación se cierra con `Unable to obtain connection from database`.

**Para qué sirve:** reconocer este error te ahorra horas. El síntoma engaña: `docker compose up` dice `Started` y parece que todo salió bien, pero medio minuto después el contenedor está `Exited (1)`. La pista está en la última línea `Caused by` del log, no en la salida de `up`.

**Cómo se hace:** provocas el error quitando `postgres-conductores` del `depends_on` y subiendo solo ese servicio; lees el estado con `docker compose ps -a` y la causa con `docker compose logs`. Lo arreglas devolviendo la dependencia con `condition: service_healthy`.

#### Ejemplos

```animacion
ms12-error-base
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · El error**

Apaga todo con `docker compose down`. En `compose.yaml`, deja el `depends_on` de `conductores-service` sin su base (lo demás no cambia):

`compose.yaml`

```yaml
services:
  conductores-service:
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
    depends_on:
      config-server:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
```

```salida
$ docker compose up -d conductores-service
 Container reparto-ms-config-server-1 Started 
 Container reparto-ms-eureka-server-1 Started 
 Container reparto-ms-config-server-1 Healthy 
 Container reparto-ms-eureka-server-1 Healthy 
 Container reparto-ms-conductores-service-1 Started 
$ docker compose ps -a --format 'table {{.Service}}\t{{.Status}}'
SERVICE               STATUS
conductores-service   Exited (1) 32 seconds ago
config-server         Up About a minute (healthy)
eureka-server         Up About a minute (healthy)
$ docker compose logs conductores-service | grep 'Caused by' | tail -3
conductores-service-1  | Caused by: org.flywaydb.core.internal.exception.sqlExceptions.FlywaySqlUnableToConnectToDbException: Unable to obtain connection from database: The connection attempt failed.
conductores-service-1  | Caused by: org.postgresql.util.PSQLException: The connection attempt failed.
conductores-service-1  | Caused by: java.net.UnknownHostException: postgres-conductores
```

Compose encendió lo que el servicio declaró (`config-server` y `eureka-server`) y nada más. `UnknownHostException: postgres-conductores`: la base ni siquiera existe en la red. Y el servicio no se queda esperando: se cierra.

**Ejemplo 2 · El arreglo**

Devuelve la dependencia con su condición:

`compose.yaml`

```yaml
services:
  conductores-service:
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_CONFIG_IMPORT: optional:configserver:http://config-server:8888
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
    depends_on:
      config-server:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      postgres-conductores:
        condition: service_healthy
```

```salida
$ docker compose up -d conductores-service
 Container reparto-ms-eureka-server-1 Waiting 
 Container reparto-ms-config-server-1 Waiting 
 Container reparto-ms-config-server-1 Healthy 
 Container reparto-ms-eureka-server-1 Healthy 
 Container reparto-ms-postgres-conductores-1 Started 
 Container reparto-ms-postgres-conductores-1 Waiting 
 Container reparto-ms-postgres-conductores-1 Healthy 
 Container reparto-ms-conductores-service-1 Started 
$ docker compose ps -a --format 'table {{.Service}}\t{{.Status}}'
SERVICE                STATUS
conductores-service    Up 36 seconds
config-server          Up 2 minutes (healthy)
eureka-server          Up 2 minutes (healthy)
postgres-conductores   Up 42 seconds (healthy)
$ curl -s localhost:8082/conductores
[]
```

Ahora Compose enciende la base, espera su `Healthy` y solo entonces arranca el servicio. La lista sale vacía porque `down` y `up` crearon una base nueva.

#### Comprueba que funciona

1. Ejecuta `docker compose down`, quita `postgres-conductores` del `depends_on` de `conductores-service` y ejecuta `docker compose up -d conductores-service`. Debes ver: `Container reparto-ms-conductores-service-1 Started`, sin ninguna línea de `postgres-conductores`.
2. Espera un minuto y ejecuta `docker compose ps -a --format 'table {{.Service}}\t{{.Status}}'`. Debes ver: `conductores-service   Exited (1)`.
3. Ejecuta `docker compose logs conductores-service | grep 'Caused by' | tail -3`. Debes ver: `Caused by: java.net.UnknownHostException: postgres-conductores`.
4. Devuelve la dependencia con `condition: service_healthy` y repite el `up`. Debes ver: `Container reparto-ms-postgres-conductores-1 Healthy` antes de `conductores-service-1 Started`, y `curl -s localhost:8082/conductores` responde `[]`.

**Si no ves eso:** si en el paso 2 el servicio sigue `Up`, no hiciste `docker compose down` y la base seguía encendida de antes. Si después del arreglo sigue `Exited`, revisa la sangría: `condition:` va debajo del nombre del servicio, no al lado.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms13-compose
pregunta: ¿Para qué sirve Docker Compose en microservicios?
opciones:
- Para escribir código Java
- [x] Para levantar varios servicios y sus dependencias (BD, broker) juntos con un solo comando
- Para desplegar en producción a escala
- Para cifrar datos
pista: Orquesta varios contenedores en local con un archivo.
paso: Arrancar cada contenedor a mano es tedioso.
paso: compose up levanta todo el conjunto definido en un archivo.
```

```practica
id: ms13-red
pregunta: En Docker Compose, un servicio llama a otro usando como host...
opciones:
- localhost siempre
- [x] El nombre del servicio definido en el compose (red interna)
- La IP pública
- 0.0.0.0
pista: Compose crea una red donde cada servicio es alcanzable por su nombre.
paso: Dentro de la red de compose, los servicios se resuelven por nombre.
paso: pedidos llama a usuarios usando http://usuarios, no localhost.
```
