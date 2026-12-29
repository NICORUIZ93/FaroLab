# Módulo 13: Contenedores y Docker Compose

**Objetivo:** meter cada servicio de `reparto-ms` en su propia imagen Docker, levantar el sistema entero con un solo comando, darle a cada contenedor sus direcciones con variables de entorno y hacer que cada uno espere a lo que necesita.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 12, con Docker encendido, `curl` y `python3`. Todos los comandos se ejecutan desde la carpeta `reparto-ms`. Antes de empezar, cierra los servicios y la pasarela que tengas abiertos en otras terminales, y apaga lo anterior con `docker compose down`.

**Si un aviso tarda:** justo después de levantar todo desde cero, notificaciones puede demorar hasta 5 minutos en mostrar los primeros avisos, porque empezó a escuchar antes de que el tópico tuviera todas sus particiones. No se pierden; el capítulo 21 lo corrige.


**Vienes de:** [Módulo 12: Evolución de contratos (Expand & Contract) y reproceso DLT](/curso/spring-microservices/12).

**Sigues con:** [Módulo 14: Decisiones de arquitectura (ADR) y diagramas C4 en Git](/curso/spring-microservices/14).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

Hasta ahora Docker solo corría la infraestructura: las bases de datos, Kafka, Connect, Redis, Prometheus y Jaeger. Tus servicios los arrancabas tú, uno por terminal, además de la pasarela de mentira.

En este capítulo todo eso pasa a `compose.yaml`: siete servicios Java y la pasarela. Terminan siendo 17 contenedores que arrancan con un comando.

```mermaid
flowchart LR
    jar["7 servicios .jar"] --> img["7 imágenes Docker"]
    py["pasarela.py"] --> comp
    img --> comp["compose.yaml"]
    comp --> salud["healthcheck + depends_on"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class img,comp,salud nuevo
```

#### Ejemplos

```animacion
ms12-donde-estamos
```

Empaqueta todos los servicios y mira lo que quedó:

```salida
$ ./gradlew bootJar -q
$ ls -1 */build/libs/*.jar
auth-service/build/libs/auth-service-0.0.1-SNAPSHOT.jar
conductores-service/build/libs/conductores-service-0.0.1-SNAPSHOT.jar
config-server/build/libs/config-server-0.0.1-SNAPSHOT.jar
eureka-server/build/libs/eureka-server-0.0.1-SNAPSHOT.jar
gateway/build/libs/gateway-0.0.1-SNAPSHOT.jar
notificaciones-service/build/libs/notificaciones-service-0.0.1-SNAPSHOT.jar
pagos-service/build/libs/pagos-service-0.0.1-SNAPSHOT.jar
pedidos-service/build/libs/pedidos-service-0.0.1-SNAPSHOT.jar
```

Son ocho archivos, pero `config-server` ya no lo usa ningún servicio, así que no lo metemos en Docker. Quedan siete.

#### Comprueba que funciona

1. Ejecuta `./gradlew bootJar` y después `ls -1 */build/libs/*.jar`. Debes ver: un `.jar` por cada módulo.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `ls` no encuentra archivos, no estás en la carpeta raíz `reparto-ms` o la compilación falló: lee el primer error. Si `./gradlew` dice `Permission denied`, ejecuta `chmod +x gradlew`.

### Tema 2: Una imagen por servicio: el Dockerfile por capas · Fundamentos · 20 min

#### Explicación

Una **imagen** es un paquete cerrado con el programa y lo que necesita para correr: aquí, Java 25 y tu `.jar`. Un **contenedor** es esa imagen funcionando. Así el servicio corre igual en tu computador y en el servidor, sin instalar Java en ninguno.

La imagen se arma por **capas**, y Docker guarda cada una para reutilizarla. Por eso el `Dockerfile` separa las librerías, que casi nunca cambian, de tu código, que cambia a diario.

El archivo tiene dos etapas. La primera abre el `.jar` con `-Djarmode=tools … extract --layers`. La segunda copia las partes: librerías primero, tu código al final.

#### Ejemplos

```animacion
ms12-imagen
```

**Ejemplo 1 · La imagen de conductores-service**

`conductores-service/Dockerfile`

```dockerfile
FROM eclipse-temurin:25-jre-alpine AS builder
WORKDIR /builder
COPY build/libs/*-SNAPSHOT.jar application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM eclipse-temurin:25-jre-alpine
WORKDIR /application
COPY --from=builder /builder/extracted/dependencies/ ./
COPY --from=builder /builder/extracted/spring-boot-loader/ ./
COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
COPY --from=builder /builder/extracted/application/ ./
ENTRYPOINT ["java", "-jar", "application.jar"]
```

```salida
$ docker build -t reparto/conductores-service:0.0.1 conductores-service
...
#14 naming to docker.io/reparto/conductores-service:0.0.1 done
$ docker image ls reparto/conductores-service
IMAGE                               ID             DISK USAGE   CONTENT SIZE   EXTRA
reparto/conductores-service:0.0.1   45c1a712faa8        489MB          160MB
```

**Ejemplo 2 · Las capas**

```salida
$ docker history --format 'table {{.CreatedBy}}\t{{.Size}}' reparto/conductores-service:0.0.1 | head -7
CREATED BY                                      SIZE
ENTRYPOINT ["java" "-jar" "application.jar"]    0B
COPY /builder/extracted/application/ ./ # bu…   32.8kB
COPY /builder/extracted/snapshot-dependencie…   4.1kB
COPY /builder/extracted/spring-boot-loader/ …   4.1kB
COPY /builder/extracted/dependencies/ ./ # b…   92.3MB
WORKDIR /application                            8.19kB
```

Las librerías pesan 92.3 MB y tu código 32.8 kB. Cambia un valor en cualquier clase de `conductores-service`, empaqueta y construye otra vez:

```salida
$ ./gradlew :conductores-service:bootJar -q
$ docker build --progress=plain -t reparto/conductores-service:0.0.1 conductores-service
...
#7 [builder 3/4] COPY build/libs/*-SNAPSHOT.jar application.jar
#7 DONE 0.1s
#8 [builder 4/4] RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted
#8 DONE 0.9s
#9 [stage-1 3/6] COPY --from=builder /builder/extracted/dependencies/ ./
#9 CACHED
#10 [stage-1 4/6] COPY --from=builder /builder/extracted/spring-boot-loader/ ./
#10 CACHED
#12 [stage-1 5/6] COPY --from=builder /builder/extracted/snapshot-dependencies/ ./
#12 CACHED
#13 [stage-1 6/6] COPY --from=builder /builder/extracted/application/ ./
#13 DONE 0.0s
```

`CACHED` en las librerías: solo se rehízo la última capa, la de tu código.

**Ejemplo 3 · Las siete imágenes**

El mismo `Dockerfile` sirve para todos. Cópialo a las otras seis carpetas y construye:

```salida
$ for s in auth-service eureka-server pedidos-service pagos-service notificaciones-service gateway; do cp conductores-service/Dockerfile $s/; done
$ for s in auth-service eureka-server conductores-service pedidos-service pagos-service notificaciones-service gateway; do docker build -q -t reparto/$s:0.0.1 $s >/dev/null; done
$ docker image ls --format 'table {{.Repository}}\t{{.Tag}}\t{{.Size}}' 'reparto/*'
REPOSITORY                       TAG       SIZE
reparto/pedidos-service          0.0.1     535MB
reparto/conductores-service      0.0.1     489MB
reparto/eureka-server            0.0.1     424MB
reparto/gateway                  0.0.1     464MB
reparto/pagos-service            0.0.1     408MB
reparto/auth-service             0.0.1     368MB
reparto/notificaciones-service   0.0.1     401MB
```

Los tamaños no se suman: la base `eclipse-temurin:25-jre-alpine` se guarda una sola vez y la comparten las siete.

#### Comprueba que funciona

1. Construye la imagen de `conductores-service`. Debes ver: `naming to docker.io/reparto/conductores-service:0.0.1 done`.
2. Ejecuta el mismo `docker build` otra vez con `--progress=plain`. Debes ver: `CACHED` en los pasos `COPY`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Una imagen por servicio: el Dockerfile por capas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si falla el `COPY build/libs/*-SNAPSHOT.jar`, falta el `.jar`: ejecuta `./gradlew bootJar`. Si `docker build` no logra conectarse, Docker está apagado.

### Tema 3: Docker Compose con todo el sistema · Aplicación · 30 min

#### Explicación

**Docker Compose** lee `compose.yaml` y crea un contenedor por cada entrada de `services`, todos en una red propia. Dentro de esa red, el nombre de la entrada es la dirección: `pedidos-service` llama a `http://conductores-service:8082`.

A tu archivo solo le faltan tus servicios y la pasarela. La infraestructura de los capítulos anteriores se queda como está, incluidas las dos puertas de Kafka: `localhost:9092` para tu computador y `kafka:19092` para los contenedores.

#### Ejemplos

```animacion
ms12-compose
```

**Ejemplo 1 · La pasarela, dentro de un contenedor**

`pasarela.py` escucha en `localhost`. Dentro de un contenedor eso significa «solo me atiendo a mí mismo». Cambia su última línea por estas dos:

`pasarela.py`

```python
# En un contenedor hay que escuchar en todas las interfaces, no solo en localhost
ThreadingHTTPServer((os.environ.get('ESCUCHA', 'localhost'), 8099), Pasarela).serve_forever()
```

```salida
$ tail -1 pasarela.py
ThreadingHTTPServer((os.environ.get('ESCUCHA', 'localhost'), 8099), Pasarela).serve_forever()
```

Si la corres a mano sigue igual que antes, porque sin la variable `ESCUCHA` usa `localhost`.

**Ejemplo 2 · Los ocho contenedores nuevos**

Pega esto al final de `compose.yaml`, dentro de `services`, con el mismo sangrado que `redis`. En `depends_on`, por ahora, solo va la lista de quién depende de quién.

`compose.yaml (se agrega al final)`

<details>
<summary>Red de seguridad: ver código completo (81 líneas)</summary>

```yaml
  auth-service:
    build: ./auth-service
    image: 'reparto/auth-service:0.0.1'
    ports:
      - '9000:9000'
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
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI: http://auth-service:9000/oauth2/jwks
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      - postgres-conductores
      - eureka-server
      - auth-service
  pedidos-service:
    build: ./pedidos-service
    image: 'reparto/pedidos-service:0.0.1'
    ports:
      - '8081:8081'
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-pedidos:5432/pedidos
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
      SPRING_HTTP_SERVICECLIENT_CONDUCTORES_BASE_URL: http://conductores-service:8082
      SPRING_HTTP_SERVICECLIENT_PAGOS_BASE_URL: http://pagos-service:8084
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI: http://auth-service:9000/oauth2/jwks
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      - postgres-pedidos
      - kafka
      - eureka-server
      - auth-service
  pagos-service:
    build: ./pagos-service
    image: 'reparto/pagos-service:0.0.1'
    ports:
      - '8084:8084'
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-pagos:5432/pagos
      PASARELA_URL: http://pasarela:8099
    depends_on:
      - postgres-pagos
      - pasarela
  notificaciones-service:
    build: ./notificaciones-service
    image: 'reparto/notificaciones-service:0.0.1'
    ports:
      - '8083:8083'
    environment:
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
    depends_on:
      - kafka
  gateway:
    build: ./gateway
    image: 'reparto/gateway:0.0.1'
    ports:
      - '8080:8080'
    environment:
      SPRING_DATA_REDIS_HOST: redis
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      - redis
      - eureka-server
  pasarela:
    image: 'python:3.14-alpine'
    command: ['python3', '/pasarela.py']
    environment:
      ESCUCHA: 0.0.0.0
    volumes:
      - './pasarela.py:/pasarela.py:ro'
```

</details>

```salida
$ docker compose up -d 2>&1 | grep Started
 Container reparto-ms-auth-service-1 Started 
 Container reparto-ms-eureka-server-1 Started 
 Container reparto-ms-jaeger-1 Started 
 Container reparto-ms-kafka-1 Started 
 Container reparto-ms-notificaciones-service-1 Started 
 Container reparto-ms-pasarela-1 Started 
 Container reparto-ms-postgres-conductores-1 Started 
 Container reparto-ms-postgres-pagos-1 Started 
 Container reparto-ms-prometheus-1 Started 
 Container reparto-ms-postgres-pedidos-1 Started 
 Container reparto-ms-redis-1 Started 
 Container reparto-ms-conductores-service-1 Started 
 Container reparto-ms-pagos-service-1 Started 
 Container reparto-ms-pedidos-service-1 Started 
 Container reparto-ms-connect-1 Started 
 Container reparto-ms-gateway-1 Started 
```

Espera unos dos minutos: los siete programas Java arrancan a la vez. Después pregúntale a Eureka quién se registró y crea el conector de Debezium, como en capítulos anteriores:

```salida
$ curl -s -H 'Accept: application/json' localhost:8761/eureka/apps | grep -o '"app":"[A-Z-]*"'
"app":"GATEWAY"
"app":"CONDUCTORES-SERVICE"
"app":"PEDIDOS-SERVICE"
$ curl -s -o /dev/null -w 'conector: %{http_code}\n' -X POST -H 'Content-Type: application/json' -d @pedidos-outbox.json localhost:8085/connectors
conector: 201
```

**Ejemplo 3 · El flujo completo, por el gateway**

Define en tu terminal el pedidor de tokens y un `curl` que ya lleva el token de Ana:

```bash
token() {
  curl -s -u "$1:clave-$1" -d grant_type=client_credentials -d "scope=$2" localhost:9000/oauth2/token |
    python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
ANA=$(token ana 'pedidos:read pedidos:write')
pide() { curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -w ' -> %{http_code}\n' "$@"; }
```

```salida
$ pide -X POST localhost:8082/conductores -d '{"nombre":"Carlos Ruiz","placa":"ABC123"}'
{"id":1,"nombre":"Carlos Ruiz","placa":"ABC123"} -> 201
$ pide -X POST localhost:8080/api/pedidos -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
$ pide -X PUT localhost:8080/api/pedidos/1/confirmacion/1
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200
$ pide -X PUT localhost:8080/api/pedidos/1/entrega
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ENTREGADO","conductorId":1,"conductor":null} -> 200
```

Espera medio minuto y mira qué pasó al otro lado. Los logs son JSON, así que `grep -o` recorta solo el mensaje:

```salida
$ docker compose logs notificaciones-service | grep -o 'Aviso[^"]*'
Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
Aviso: el pedido 1 fue entregado por el conductor 1
$ docker compose logs pasarela | tail -1
pasarela-1  | COBRADO {'pedidoId': 1, 'valor': 18000} clave=pedido-1 -> R-1
```

El pedido cruzó el gateway, se cobró en la pasarela y los avisos llegaron por Kafka. Ningún programa corrió fuera de Docker.

#### Comprueba que funciona

1. Ejecuta `docker compose up -d` y, dos minutos después, la consulta a Eureka. Debes ver: `GATEWAY`, `CONDUCTORES-SERVICE` y `PEDIDOS-SERVICE`.
2. Haz el flujo del ejemplo 3. Debes ver: `ENTREGADO` con código `200`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Docker Compose con todo el sistema», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si dice que un puerto está ocupado, quedó un servicio abierto en otra terminal. Si `token` muestra un error de Python o ves `000`, el sistema aún está arrancando: espera. Si el gateway responde `503`, el servicio todavía no aparece en Eureka. Si un contenedor dice `Exited`, mira `docker compose logs <servicio>`.

### Tema 4: Variables de entorno por servicio · Aplicación · 25 min

#### Explicación

Los `application.yml` apuntan a `localhost`, y dentro de un contenedor `localhost` es el contenedor mismo. Las **variables de entorno** reemplazan esas direcciones sin tocar el `.jar`: Spring convierte `SPRING_DATASOURCE_URL` en `spring.datasource.url`. Mayúsculas, y guiones bajos donde había puntos.

El caso del token merece atención. Lo pides desde tu computador, así que el emisor escrito dentro dice `localhost:9000`. El servicio debe seguir exigiendo ese emisor, pero descargar las llaves desde `auth-service:9000`. De eso se encarga `JWK_SET_URI`.

#### Ejemplos

```animacion
ms12-variables
```

**Ejemplo 1 · Lo que recibió pedidos-service**

```salida
$ docker compose exec pedidos-service env | grep -E '^(SPRING|EUREKA|MANAGEMENT)_' | sort
EUREKA_CLIENT_SERVICEURL_DEFAULTZONE=http://eureka-server:8761/eureka
MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT=http://jaeger:4318/v1/traces
SPRING_DATASOURCE_URL=jdbc:postgresql://postgres-pedidos:5432/pedidos
SPRING_HTTP_SERVICECLIENT_CONDUCTORES_BASE_URL=http://conductores-service:8082
SPRING_HTTP_SERVICECLIENT_PAGOS_BASE_URL=http://pagos-service:8084
SPRING_KAFKA_BOOTSTRAP_SERVERS=kafka:19092
SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI=http://auth-service:9000/oauth2/jwks
$ docker compose logs pedidos-service | grep -o 'Database: jdbc[^"]*' | head -1
Database: jdbc:postgresql://postgres-pedidos:5432/pedidos (PostgreSQL 17.12)
```

A continuación vas a romper tres cosas, una por una. Después de cada prueba deja `compose.yaml` como estaba.

**Ejemplo 2 · Sin ESCUCHA**

Borra las líneas `environment:` y `ESCUCHA: 0.0.0.0` de `pasarela`, recréala y confirma un pedido nuevo con el mismo conductor, que quedó libre al entregar:

```salida
$ docker compose up -d pasarela
 Container reparto-ms-pasarela-1 Recreate 
 Container reparto-ms-pasarela-1 Recreated 
 Container reparto-ms-pasarela-1 Starting 
 Container reparto-ms-pasarela-1 Started 
$ pide -X POST localhost:8081/pedidos -d '{"cliente":"Sara Gil","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":2,"cliente":"Sara Gil","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
$ pide -X PUT localhost:8081/pedidos/2/confirmacion/1
{"id":2,"cliente":"Sara Gil","direccion":"Calle 80 # 15-20","valor":18000,"estado":"PENDIENTE_PAGO","conductorId":1,"conductor":null} -> 202
```

`PENDIENTE_PAGO` con `202`: la pasarela está encendida, pero nadie de fuera puede hablarle. Devuelve las dos líneas, ejecuta `docker compose up -d pasarela` y confirma de nuevo:

```salida
$ pide -X PUT localhost:8081/pedidos/2/confirmacion/1
{"id":2,"cliente":"Sara Gil","direccion":"Calle 80 # 15-20","valor":18000,"estado":"ASIGNADO","conductorId":1,"conductor":null} -> 200
```

**Ejemplo 3 · Sin JWK_SET_URI**

Borra esa variable de `pedidos-service`, ejecuta `docker compose up -d pedidos-service` y espera a que arranque:

```salida
$ pide localhost:8081/pedidos
 -> 401
$ docker compose logs pedidos-service | grep -o 'Unable to resolve the Configuration with the provided Issuer' | head -1
Unable to resolve the Configuration with the provided Issuer
```

Un token válido recibe `401`. El servicio intentó descargar las llaves de `localhost:9000`, donde no hay nadie.

**Ejemplo 4 · Sin la dirección de la base**

Devuelve la variable anterior y repite ese `up`. Ahora borra `SPRING_DATASOURCE_URL` de `conductores-service`, ejecuta `docker compose up -d conductores-service` y espera un minuto:

```salida
$ docker compose ps -a conductores-service --format 'table {{.Service}}\t{{.Status}}'
SERVICE               STATUS
conductores-service   Exited (1) 33 seconds ago
$ docker compose logs conductores-service | grep -oE 'Connection to localhost:5434 refused\.' | head -1
Connection to localhost:5434 refused.
```

Buscó la base dentro de su propio contenedor y se cerró. Devuelve la línea.

#### Comprueba que funciona

1. Ejecuta el `env` del ejemplo 1. Debes ver: siete variables.
2. Repite el ejemplo 4. Debes ver: `Exited (1)` y `Connection to localhost:5434 refused`; al devolver la línea y repetir el `up`, el servicio queda `Up`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Variables de entorno por servicio», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `exec` dice que el servicio no está corriendo, mira sus logs. Si una variable no aparece, quedó mal sangrada: va debajo de `environment:`, con dos espacios más.

### Tema 5: Healthchecks y depends_on · Aplicación · 25 min

#### Explicación

Un contenedor **encendido** no es un contenedor **listo**: Java tarda en abrir su puerto. Un **healthcheck** es una pregunta que Docker repite dentro del contenedor hasta que responde bien; entonces lo marca `healthy`. Con `condition: service_healthy`, quien depende de él espera.

Cada pieza se pregunta distinto: las bases con `pg_isready`, Kafka abriendo su puerto, Connect con `curl` y tus servicios con `nc -z`, que la imagen alpine ya trae.

#### Ejemplos

```animacion
ms12-healthcheck
```

**Ejemplo 1 · El problema**

Con el archivo actual, apaga todo, súbelo y pregunta de inmediato:

```salida
$ docker compose down
$ docker compose up -d
$ curl -s -o /dev/null -w '%{http_code}\n' localhost:8085/connectors
000
$ curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/api/pedidos
000
```

`000` significa que nadie contestó, aunque `docker compose ps` diga `Up` en todo.

**Ejemplo 2 · El archivo completo, con esperas**

Este es el `compose.yaml` final. Suma los `healthcheck`, las condiciones y un contenedor `registrar-conector`, que corre una vez, registra el conector y termina. El gateway lo espera, así que la puerta no se abre antes de tiempo.

`compose.yaml`

<details>
<summary>Red de seguridad: ver código completo (245 líneas)</summary>

```yaml
services:
  prometheus:
    image: 'prom/prometheus:v3.17.0'
    volumes:
      - './prometheus.yml:/etc/prometheus/prometheus.yml:ro'
      - './alertas.yml:/etc/prometheus/alertas.yml:ro'
    extra_hosts:
      - 'host.docker.internal:host-gateway'   # para que el contenedor alcance tus servicios
    ports:
      - '9090:9090'
  jaeger:
    image: 'jaegertracing/jaeger:2.11.0'
    ports:
      - '16686:16686'   # interfaz web y API de consulta
      - '4318:4318'     # aquí envían las trazas los servicios (OTLP)
  postgres-pedidos:
    healthcheck:
      test: ['CMD', 'pg_isready', '-U', 'pedidos', '-d', 'pedidos']
      interval: 5s
      timeout: 3s
      retries: 40
    image: 'postgres:17-alpine'
    # logical: el WAL guarda lo suficiente para reconstruir cada fila insertada
    command: ['postgres', '-c', 'wal_level=logical']
    environment:
      - 'POSTGRES_DB=pedidos'
      - 'POSTGRES_USER=pedidos'
      - 'POSTGRES_PASSWORD=pedidos'
    ports:
      - '5433:5432'
  postgres-pagos:
    healthcheck:
      test: ['CMD', 'pg_isready', '-U', 'pagos', '-d', 'pagos']
      interval: 5s
      timeout: 3s
      retries: 40
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=pagos'
      - 'POSTGRES_USER=pagos'
      - 'POSTGRES_PASSWORD=pagos'
    ports:
      - '5435:5432'
  postgres-conductores:
    healthcheck:
      test: ['CMD', 'pg_isready', '-U', 'conductores', '-d', 'conductores']
      interval: 5s
      timeout: 3s
      retries: 40
    image: 'postgres:17-alpine'
    environment:
      - 'POSTGRES_DB=conductores'
      - 'POSTGRES_USER=conductores'
      - 'POSTGRES_PASSWORD=conductores'
    ports:
      - '5434:5432'
  kafka:
    healthcheck:
      test: ['CMD', 'bash', '-c', '</dev/tcp/localhost/19092']
      interval: 5s
      timeout: 3s
      retries: 40
    image: 'apache/kafka:4.1.1'
    ports:
      - '9092:9092'
    environment:
      # Dos puertas: localhost:9092 para tus servicios y kafka:19092 para otros contenedores
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_LISTENERS: HOST://:9092,INTERNO://:19092,CONTROLLER://:9093
      KAFKA_ADVERTISED_LISTENERS: HOST://localhost:9092,INTERNO://kafka:19092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: HOST:PLAINTEXT,INTERNO:PLAINTEXT,CONTROLLER:PLAINTEXT
      KAFKA_INTER_BROKER_LISTENER_NAME: INTERNO
      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
  connect:
    healthcheck:
      test: ['CMD', 'curl', '-sf', 'http://localhost:8083/connectors']
      interval: 5s
      timeout: 3s
      retries: 40
    # Kafka Connect con los conectores de Debezium ya instalados
    image: 'quay.io/debezium/connect:3.3.1.Final'
    depends_on:
      kafka:
        condition: service_healthy
      postgres-pedidos:
        condition: service_healthy
    ports:
      - '8085:8083'     # API REST para crear y consultar conectores
    environment:
      BOOTSTRAP_SERVERS: kafka:19092
      GROUP_ID: reparto-connect
      CONFIG_STORAGE_TOPIC: connect-configs
      OFFSET_STORAGE_TOPIC: connect-offsets
      STATUS_STORAGE_TOPIC: connect-status
  redis:
    # Almacén en memoria compartido para sincronizar tokens de rate limit entre réplicas
    image: 'redis:8-alpine'
    ports:
      - '6379:6379'
  auth-service:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '9000']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./auth-service
    image: 'reparto/auth-service:0.0.1'
    ports:
      - '9000:9000'
  eureka-server:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8761']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./eureka-server
    image: 'reparto/eureka-server:0.0.1'
    ports:
      - '8761:8761'
  conductores-service:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8082']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI: http://auth-service:9000/oauth2/jwks
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      postgres-conductores:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      auth-service:
        condition: service_healthy
  pedidos-service:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8081']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./pedidos-service
    image: 'reparto/pedidos-service:0.0.1'
    ports:
      - '8081:8081'
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-pedidos:5432/pedidos
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
      SPRING_HTTP_SERVICECLIENT_CONDUCTORES_BASE_URL: http://conductores-service:8082
      SPRING_HTTP_SERVICECLIENT_PAGOS_BASE_URL: http://pagos-service:8084
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI: http://auth-service:9000/oauth2/jwks
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      postgres-pedidos:
        condition: service_healthy
      kafka:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      auth-service:
        condition: service_healthy
  pagos-service:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8084']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./pagos-service
    image: 'reparto/pagos-service:0.0.1'
    ports:
      - '8084:8084'
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-pagos:5432/pagos
      PASARELA_URL: http://pasarela:8099
    depends_on:
      postgres-pagos:
        condition: service_healthy
      pasarela:
        condition: service_started
  notificaciones-service:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8083']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./notificaciones-service
    image: 'reparto/notificaciones-service:0.0.1'
    ports:
      - '8083:8083'
    environment:
      SPRING_KAFKA_BOOTSTRAP_SERVERS: kafka:19092
    depends_on:
      kafka:
        condition: service_healthy
  gateway:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8080']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./gateway
    image: 'reparto/gateway:0.0.1'
    ports:
      - '8080:8080'
    environment:
      SPRING_DATA_REDIS_HOST: redis
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      redis:
        condition: service_started
      eureka-server:
        condition: service_healthy
      registrar-conector:
        condition: service_completed_successfully
  pasarela:
    image: 'python:3.14-alpine'
    command: ['python3', '/pasarela.py']
    environment:
      ESCUCHA: 0.0.0.0
    volumes:
      - './pasarela.py:/pasarela.py:ro'
  registrar-conector:
    # Corre una vez: espera a Connect y a las tablas de pedidos, registra el conector y termina
    image: 'curlimages/curl:8.24.0'
    command: ['-sS', '-o', '/dev/null', '-w', 'conector: %{http_code}\n', '-X', 'POST', '-H', 'Content-Type: application/json', '-d', '@/pedidos-outbox.json', 'http://connect:8083/connectors']
    volumes:
      - './pedidos-outbox.json:/pedidos-outbox.json:ro'
    depends_on:
      connect:
        condition: service_healthy
      pedidos-service:
        condition: service_healthy
```

</details>

```salida
$ docker compose down
$ docker compose up -d --wait
$ docker compose ps -a --format 'table {{.Service}}\t{{.Status}}'
SERVICE                  STATUS
auth-service             Up About a minute (healthy)
conductores-service      Up About a minute (healthy)
connect                  Up About a minute (healthy)
eureka-server            Up About a minute (healthy)
gateway                  Up 15 seconds (healthy)
jaeger                   Up About a minute
kafka                    Up About a minute (healthy)
notificaciones-service   Up About a minute (healthy)
pagos-service            Up About a minute (healthy)
pasarela                 Up About a minute
pedidos-service          Up About a minute (healthy)
postgres-conductores     Up About a minute (healthy)
postgres-pagos           Up About a minute (healthy)
postgres-pedidos         Up About a minute (healthy)
prometheus               Up About a minute
redis                    Up About a minute
registrar-conector       Exited (0) 16 seconds ago
$ docker compose logs registrar-conector
registrar-conector-1  | conector: 201
```

`--wait` devuelve la terminal cuando todo está sano, cerca de dos minutos en una máquina de dos núcleos. `registrar-conector` en `Exited (0)` es correcto: terminó su trabajo. Si repites el `up` sin apagar, responderá `409`: el conector ya existe.

**Ejemplo 3 · Sano no siempre es «ya me conocen»**

El gateway actualiza su lista de Eureka cada 30 segundos. En una de las pruebas, justo después de `--wait`, respondió:

```salida
$ pide localhost:8080/api/pedidos
{{"timestamp":"2026-12-25T09:37:30.653Z","path":"/api/pedidos","status":503,"error":"Service Unavailable","requestId":"ebb341fa-9"}} -> 503
```

Medio minuto después, sin tocar nada (vuelve a pedir el token: `auth-service` se recreó):

```salida
$ pide localhost:8080/api/pedidos
[] -> 200
```

#### Comprueba que funciona

1. Ejecuta `docker compose down` y `docker compose up -d --wait`. Debes ver: que termina sin errores.
2. Ejecuta `docker compose logs registrar-conector`. Debes ver: `conector: 201`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Healthchecks y depends_on», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `--wait` falla, el mensaje nombra el contenedor: mira sus logs. Si uno queda `unhealthy`, revisa que el puerto de su `healthcheck` sea el del servicio. Si tu computador es lento, sube `retries`.

### Tema 6: El error más común: el servicio arranca antes que su base de datos · Aplicación · 15 min

#### Explicación

Si un servicio no declara su base en `depends_on`, Compose no la espera y, si subes solo ese servicio, ni la enciende. Spring intenta conectarse al arrancar, Flyway falla y el proceso se cierra.

El síntoma engaña, porque `up` dice `Started`. La pista está en el estado, con `docker compose ps -a`, y en la causa dentro del log.

#### Ejemplos

```animacion
ms12-error-base
```

**Ejemplo 1 · El error**

Apaga todo con `docker compose down`. Quita `postgres-conductores` del `depends_on` de `conductores-service`, que queda así:

`compose.yaml (solo cambia este servicio)`

```yaml
services:
  conductores-service:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8082']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI: http://auth-service:9000/oauth2/jwks
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      eureka-server:
        condition: service_healthy
      auth-service:
        condition: service_healthy
```

```salida
$ docker compose up -d conductores-service 2>&1 | grep -E 'Started|Healthy'
 Container reparto-ms-eureka-server-1 Started 
 Container reparto-ms-auth-service-1 Started 
 Container reparto-ms-eureka-server-1 Healthy 
 Container reparto-ms-auth-service-1 Healthy 
 Container reparto-ms-conductores-service-1 Started 
$ docker compose ps -a --format 'table {{.Service}}\t{{.Status}}'
SERVICE               STATUS
auth-service          Up About a minute (healthy)
conductores-service   Exited (1) 54 seconds ago
eureka-server         Up About a minute (healthy)
$ docker compose logs conductores-service | grep -oE 'UnknownHostException: postgres-conductores|Unable to obtain connection from database' | sort | uniq -c
      5 Unable to obtain connection from database
      1 UnknownHostException: postgres-conductores
```

`UnknownHostException`: la base ni siquiera existe en la red, porque nadie pidió encenderla.

**Ejemplo 2 · El arreglo**

Devuelve la dependencia:

`compose.yaml (solo cambia este servicio)`

```yaml
services:
  conductores-service:
    healthcheck:
      test: ['CMD', 'nc', '-z', 'localhost', '8082']
      interval: 5s
      timeout: 3s
      retries: 40
    build: ./conductores-service
    image: 'reparto/conductores-service:0.0.1'
    ports:
      - '8082:8082'
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres-conductores:5432/conductores
      EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka
      SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI: http://auth-service:9000/oauth2/jwks
      MANAGEMENT_OPENTELEMETRY_TRACING_EXPORT_OTLP_ENDPOINT: http://jaeger:4318/v1/traces
    depends_on:
      postgres-conductores:
        condition: service_healthy
      eureka-server:
        condition: service_healthy
      auth-service:
        condition: service_healthy
```

```salida
$ docker compose up -d --wait conductores-service 2>&1 | grep -E 'Started|Healthy'
 Container reparto-ms-auth-service-1 Healthy 
 Container reparto-ms-eureka-server-1 Healthy 
 Container reparto-ms-postgres-conductores-1 Started 
 Container reparto-ms-postgres-conductores-1 Healthy 
 Container reparto-ms-conductores-service-1 Started 
 Container reparto-ms-conductores-service-1 Healthy 
$ pide localhost:8082/conductores
[] -> 200
```

La lista sale vacía porque `down` descartó la base anterior. Antes de consultar vuelve a definir `ANA`: el `auth-service` nuevo firma con otras llaves y el token viejo ya no sirve.

#### Comprueba que funciona

1. Provoca el error y espera un minuto. Debes ver: `conductores-service   Exited (1)`.
2. Devuelve la dependencia y repite el `up`. Debes ver: `postgres-conductores-1 Healthy` antes de `conductores-service-1 Started`.

**Rompe y comprueba · 2 min:** quita la dependencia de base de datos de `conductores-service` en `compose.yaml` y levanta la pila. Verás `conductores-service Exited (1)` tras esperar; restáurala para recuperar el arranque ordenado.

**Si no ves eso:** si el servicio no se cae, no hiciste `docker compose down` y la base seguía encendida. Si sigue en `Exited` tras el arreglo, revisa el sangrado de `condition:`.

### Tema 7: Llevar un servicio a Kubernetes · Experto · 60 min

#### Explicación

Compose sirve en una máquina. En **Kubernetes** declaras cuántas copias quieres y él las mantiene y las actualiza sin cortes. El nombre del **Service** reemplaza a Eureka (el DNS del clúster) y los **ConfigMap** y Secrets cubren buena parte de Config Server.

Spring Boot ofrece `/actuator/health/readiness` y `/liveness` cuando detecta Kubernetes: la primera decide si recibe tráfico y la segunda si hay que reiniciarlo. No hagas que `liveness` dependa de la base de datos.

#### Ejemplos

```animacion
msx-k8s
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-ms`)

```bash
mkdir -p ~/ms-extra/k8sapp/src ~/ms-extra/k8sapp/k8s && cd ~/ms-extra/k8sapp
cp -r ~/reparto-ms/gradle ~/reparto-ms/gradlew .
```

Necesitas el clúster local de k3d del curso de Kubernetes.

`settings.gradle.kts`

```kotlin
rootProject.name = "conductores"
```

`build.gradle.kts`

```kotlin
plugins {
    java
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
}

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
repositories { mavenCentral() }

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test {
    useJUnitPlatform()
    testLogging { showStandardStreams = false; events("passed", "failed") }
}

tasks.bootJar { archiveFileName = "conductores.jar" }
```

`src/main/java/demo/App.java`

```java
package demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class App {
    public static void main(String[] args) { SpringApplication.run(App.class, args); }
}
```

`src/main/java/demo/ConductorController.java`

```java
package demo;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ConductorController {
    private final String sede;

    ConductorController(@Value("${SEDE:sin-sede}") String sede) { this.sede = sede; }

    @GetMapping("/conductores/7")
    String buscar() { return "Lucía de " + sede; }
}
```

`src/main/resources/application.properties`

```properties
server.shutdown=graceful
```

`Dockerfile`

```dockerfile
FROM eclipse-temurin:25-jre
COPY build/libs/conductores.jar /app.jar
USER 1000
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

`k8s/conductores.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata: { name: conductores }
data: { SEDE: "Bosa" }
---
apiVersion: apps/v1
kind: Deployment
metadata: { name: conductores }
spec:
  replicas: 2
  selector: { matchLabels: { app: conductores } }
  template:
    metadata: { labels: { app: conductores } }
    spec:
      containers:
        - name: app
          image: conductores:1
          imagePullPolicy: IfNotPresent
          envFrom: [{ configMapRef: { name: conductores } }]
          ports: [{ containerPort: 8080 }]
          readinessProbe: { httpGet: { path: /actuator/health/readiness, port: 8080 } }
          livenessProbe: { httpGet: { path: /actuator/health/liveness, port: 8080 }, initialDelaySeconds: 20 }
          resources: { requests: { cpu: 100m, memory: 256Mi }, limits: { memory: 384Mi } }
---
apiVersion: v1
kind: Service
metadata: { name: conductores }
spec:
  selector: { app: conductores }
  ports: [{ port: 80, targetPort: 8080 }]
```

```bash
./gradlew bootJar
docker build -t conductores:1 .
k3d cluster create ms
k3d image import conductores:1 -c ms
kubectl apply -f k8s/
kubectl rollout status deploy/conductores
kubectl run prueba --image=alpine:3.25 --restart=Never --rm -i -q -- wget -qO- http://conductores/conductores/7
```

```salida
deployment "conductores" successfully rolled out
Lucía de Bosa
```

Al terminar: `k3d cluster delete ms`. La comprobación se hizo en un clúster k3s, el mismo Kubernetes que usa k3d; los comandos propios de k3d no se ejecutaron.

#### Comprueba que funciona

1. Responde `Lucía de Bosa` por el nombre del Service.
2. **Rompe y comprueba · 3 min:** cambia la ruta de `readinessProbe` a `/actuator/no-existe` y aplica: el despliegue se queda a medias (`0/1`), y las copias viejas **siguen respondiendo**.

**Si no ves eso:** `ImagePullBackOff`: falta `k3d image import`.

## Autoevaluación del capítulo

```practica
id: ms13-compose
pregunta: ¿Qué diferencia hay entre un contenedor encendido y uno sano?
opciones:
- Ninguna, son lo mismo
- [x] Encendido solo dice que el proceso arrancó; sano, que su healthcheck ya respondió bien
- Sano significa que no tiene errores en el código
- Encendido significa que ya recibió peticiones
pista: Piensa en los `000` del tema 5.
paso: Docker marca encendido al lanzar el proceso.
paso: healthy llega cuando la prueba dentro del contenedor responde bien.
```

```practica
id: ms13-red
pregunta: Dentro de la red de Compose, ¿con qué dirección llama pedidos-service a conductores-service?
opciones:
- localhost:8082
- [x] conductores-service:8082
- La IP pública del computador
- 0.0.0.0:8082
pista: Compose crea una red donde cada servicio se encuentra por su nombre.
paso: Dentro de un contenedor, localhost es el propio contenedor.
paso: El nombre de la entrada en services es su dirección.
```
