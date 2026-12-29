# Módulo 12: Evolución de contratos (Expand & Contract) y reproceso DLT

**Objetivo:** cambiar el nombre de un dato del evento `PedidoCreado` sin que ningún cliente reciba un aviso roto, y lograr que un mensaje que no se puede procesar termine en un tópico de errores desde donde lo recuperes.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 11, con Docker encendido, `curl` y `python3`. Solo necesitas tres servicios: `auth-service`, `pedidos-service` y `notificaciones-service`.

**Si un aviso tarda:** justo después de levantar todo desde cero, notificaciones puede demorar hasta 5 minutos en mostrar los primeros avisos, porque empezó a escuchar antes de que el tópico tuviera todas sus particiones. No se pierden; el capítulo 21 lo corrige.

**Vienes de:** [Módulo 11: Patrón Saga y acciones compensatorias](/curso/spring-microservices/11).

**Sigues con:** [Módulo 13: Contenedores y Docker Compose](/curso/spring-microservices/13).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 25 min

#### Explicación

El **contrato** de un evento son los nombres y tipos de sus datos. `pedidos-service` publica `PedidoCreado` y `notificaciones-service` lo lee para avisar al cliente. Son dos programas que se despliegan por separado, y cada uno tiene su propia copia de la clase.

El compilador solo protege dentro de un módulo. Si el productor renombra un dato, el consumidor sigue compilando.

#### Ejemplos

```animacion
ms12-roto
```

**Ejemplo 1 · Arranca lo necesario**

```bash
docker compose up -d postgres-pedidos kafka connect
./gradlew :auth-service:bootRun            # terminal 2
./gradlew :pedidos-service:bootRun         # terminal 3
./gradlew :notificaciones-service:bootRun  # terminal 4
```

En la terminal 1, registra el conector del capítulo 9 (si `curl` no conecta, Kafka Connect aún está arrancando: espera y repite) y define los atajos:

```bash
curl -s -X POST localhost:8085/connectors -H 'Content-Type: application/json' -d @pedidos-outbox.json
```

```bash
token() {
  curl -s -u "$1:clave-$1" -d grant_type=client_credentials -d "scope=$2" localhost:9000/oauth2/token |
    python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])'
}
ANA=$(token ana 'pedidos:read pedidos:write')
crear() {
  curl -s -X POST localhost:8081/pedidos -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' \
    -d "{\"cliente\":\"$1\",\"direccion\":\"$2\",\"valor\":18000}" -w ' -> %{http_code}\n'
}
```

Crea un pedido y mira la terminal de notificaciones:

```salida
$ crear "Ana Gómez" "Calle 80 # 15-20"
{"id":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
```

```salida
$ ./gradlew :notificaciones-service:bootRun
INFO Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
```

**Ejemplo 2 · El cambio que parece inocente**

El equipo de pedidos decide que `direccion` se llamará `direccionEntrega`. Lo cambia solo en su servicio:

`pedidos-service/src/main/java/co/reparto/pedidos/evento/PedidoCreado.java`

```java
package co.reparto.pedidos.evento;

public record PedidoCreado(int version, long pedidoId, String cliente, String direccionEntrega, int valor) {

    public PedidoCreado(long pedidoId, String cliente, String direccion, int valor) {
        this(2, pedidoId, cliente, direccion, valor);
    }
}
```

El compilador señala el único uso interno. En `PedidosMetricas`, cambia `evento.direccion()` por `evento.direccionEntrega()`. Reinicia `pedidos-service` y crea otro pedido:

```salida
$ crear "Luis Peña" "Calle 80 # 15-20"
{"id":2,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
```

```salida
$ ./gradlew :notificaciones-service:bootRun
INFO Aviso a Luis Peña: recibimos tu pedido 2 para null
```

No hubo excepción ni error en ningún log. Jackson no encontró `direccion`, dejó `null` y el cliente recibió un aviso sin dirección.

#### Comprueba que funciona

1. El primer aviso trae la dirección y el segundo dice `para null`.
2. La respuesta del `POST` fue `201` en los dos: desde fuera nada se ve mal.
3. **Si no ves eso:** revisa que reiniciaste `pedidos-service` y no `notificaciones-service`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 2: Expand: publicar los dos nombres · Experto · 20 min

#### Explicación

**Expand & Contract** cambia un contrato en tres pasos. **Expand:** el productor publica el dato con el nombre viejo y el nuevo. **Migrate:** cada consumidor pasa al nuevo cuando pueda. **Contract:** se retira el viejo.

Funciona porque un consumidor ignora los campos que no conoce. Spring Boot 4 usa Jackson 3, que lo hace por defecto; a esa tolerancia se le llama **Tolerant Reader**.

#### Ejemplos

```animacion
ms12-expand
```

`pedidos-service/src/main/java/co/reparto/pedidos/evento/PedidoCreado.java`

```java
package co.reparto.pedidos.evento;

// Expand: el dato viaja con los dos nombres hasta que nadie lea el viejo
public record PedidoCreado(int version, long pedidoId, String cliente, String direccion,
        String direccionEntrega, int valor) {

    public PedidoCreado(long pedidoId, String cliente, String direccion, int valor) {
        this(3, pedidoId, cliente, direccion, direccion, valor);
    }
}
```

En `PedidosMetricas` vuelve a valer `evento.direccion()`. Reinicia `pedidos-service`, sin tocar notificaciones:

```salida
$ crear "Sara Gil" "Calle 80 # 15-20"
{"id":3,"cliente":"Sara Gil","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
```

```salida
$ ./gradlew :notificaciones-service:bootRun
INFO Aviso a Sara Gil: recibimos tu pedido 3 para Calle 80 # 15-20
```

Mira lo que quedó guardado en el tópico. Conviven tres formas del mismo evento:

```salida
$ docker compose exec -T kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:19092 --topic pedidos --from-beginning --timeout-ms 8000 2>/dev/null
{"version":2,"pedidoId":2,"cliente":"Luis Peña","direccionEntrega":"Calle 80 # 15-20","valor":18000}
{"version":3,"pedidoId":3,"cliente":"Sara Gil","direccion":"Calle 80 # 15-20","direccionEntrega":"Calle 80 # 15-20","valor":18000}
{"version":2,"pedidoId":1,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}
```

El orden no es el de creación: el tópico tiene 3 particiones y Kafka solo garantiza el orden dentro de cada una.

#### Comprueba que funciona

1. El pedido 3 avisa con dirección, con el consumidor sin cambios.
2. El evento 3 trae `direccion` y `direccionEntrega` con el mismo valor.
3. **Si no ves eso:** el consumidor falla ante campos desconocidos; busca `FAIL_ON_UNKNOWN_PROPERTIES` en su configuración y quítalo.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Expand: publicar los dos nombres», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 3: Migrate y Contract: retirar el nombre viejo · Experto · 30 min

#### Explicación

Ahora el consumidor lee el nombre nuevo. Pero en el tópico siguen los eventos antiguos, que solo traen `direccion`, y Kafka los conserva 7 días por defecto. Si algo obliga a releerlos, el código nuevo debe entenderlos.

Por eso el consumidor lee `direccionEntrega` y, si no viene, `direccion`. Ese respaldo se quita cuando ya no quede ningún evento viejo.

#### Ejemplos

```animacion
ms12-migrate
```

**Ejemplo 1 · Migrate**

`notificaciones-service/src/main/java/co/reparto/notificaciones/evento/PedidoCreado.java`

```java
package co.reparto.notificaciones.evento;

public record PedidoCreado(long pedidoId, String cliente, String direccion, String direccionEntrega) {

    // Los eventos anteriores a Expand solo traen "direccion" y siguen en el tópico
    public String destino() {
        return direccionEntrega != null ? direccionEntrega : direccion;
    }
}
```

En `NotificacionesListener`, cambia `evento.direccion()` por `evento.destino()`. Detén notificaciones, devuelve su grupo al principio del tópico y arráncalo otra vez. Si Kafka responde que el grupo está `Stable`, espera 30 segundos y repite:

```bash
docker compose exec -T kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:19092 --group notificaciones --topic pedidos --reset-offsets --to-earliest --execute
```

```salida
$ ./gradlew :notificaciones-service:bootRun
INFO Aviso a Luis Peña: recibimos tu pedido 2 para Calle 80 # 15-20
INFO Aviso a Sara Gil: recibimos tu pedido 3 para Calle 80 # 15-20
INFO Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
```

Hasta el pedido 2, publicado por la versión rota, tiene ahora su dirección.

**Ejemplo 2 · Contract**

El productor deja de publicar `direccion`:

`pedidos-service/src/main/java/co/reparto/pedidos/evento/PedidoCreado.java`

```java
package co.reparto.pedidos.evento;

// Contract: el nombre viejo ya no se publica
public record PedidoCreado(int version, long pedidoId, String cliente, String direccionEntrega, int valor) {

    public PedidoCreado(long pedidoId, String cliente, String direccion, int valor) {
        this(4, pedidoId, cliente, direccion, valor);
    }
}
```

En `PedidosMetricas`, usa `evento.direccionEntrega()`. Reinicia pedidos, crea el pedido de Juan y vuelve a releer todo:

```salida
$ crear "Juan Mora" "Calle 80 # 15-20"
{"id":4,"cliente":"Juan Mora","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
```

```salida
$ ./gradlew :notificaciones-service:bootRun
INFO Aviso a Luis Peña: recibimos tu pedido 2 para Calle 80 # 15-20
INFO Aviso a Sara Gil: recibimos tu pedido 3 para Calle 80 # 15-20
INFO Aviso a Ana Gómez: recibimos tu pedido 1 para Calle 80 # 15-20
INFO Aviso a Juan Mora: recibimos tu pedido 4 para Calle 80 # 15-20
```

**Ejemplo 3 · Quitar el respaldo antes de tiempo**

Prueba a dejar en el `record` del consumidor solo `direccionEntrega` y relee:

```salida
$ ./gradlew :notificaciones-service:bootRun
INFO Aviso a Luis Peña: recibimos tu pedido 2 para Calle 80 # 15-20
INFO Aviso a Sara Gil: recibimos tu pedido 3 para Calle 80 # 15-20
INFO Aviso a Ana Gómez: recibimos tu pedido 1 para null
INFO Aviso a Juan Mora: recibimos tu pedido 4 para Calle 80 # 15-20
```

El evento de Ana es anterior a Expand. Deshaz este cambio: el respaldo se queda.

#### Comprueba que funciona

1. Con el respaldo, los cuatro avisos traen dirección.
2. Sin él, solo el pedido 1 dice `para null`.
3. **Si no ves eso:** confirma que el reinicio de offsets mostró `NEW-OFFSET 0` en las tres particiones.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Migrate y Contract: retirar el nombre viejo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 4: Un mensaje ilegible y el tópico de errores · Experto · 30 min

#### Explicación

Un mensaje **venenoso** es uno que el consumidor no puede leer. El fallo ocurre antes de llegar a tu código: Kafka pide el siguiente, vuelve a ser el mismo y vuelve a fallar. La partición queda detenida.

La solución son dos piezas. `ErrorHandlingDeserializer` convierte el fallo de lectura en un error manejable. Un **recuperador** copia ese mensaje a `pedidos-dlt` (*Dead Letter Topic*) y deja seguir a los demás.

#### Ejemplos

```animacion
ms12-venenoso
```

**Ejemplo 1 · Provoca el bucle**

Envía a mano un evento cuyo `pedidoId` es un texto, y después un pedido normal:

```bash
printf '__TypeId__:pedidoCreado\t2\t{"pedidoId":"uno","cliente":"Ana","direccionEntrega":"Calle 1"}\n' |
  docker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server kafka:19092 \
    --topic pedidos --property parse.key=true --property parse.headers=true
```

```salida
$ crear "Marta Díaz" "Cra 7 # 1"
{"id":5,"cliente":"Marta Díaz","direccion":"Cra 7 # 1","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
```

```salida
$ ./gradlew :notificaciones-service:bootRun
ERROR Consumer exception
ERROR Consumer exception
ERROR Consumer exception
```

Los errores no paran. En dos pruebas de este capítulo el log creció entre 1,6 y 2 millones de líneas en 5 segundos, con `RecordDeserializationException`, y el aviso de Marta nunca salió porque su pedido quedó detrás, en la misma partición. Detén el servicio con Ctrl+C.

**Ejemplo 2 · Apartar el mensaje**

`notificaciones-service/src/main/resources/application.yml`

```yaml
spring:
  application:
    name: notificaciones-service
  kafka:
    bootstrap-servers: localhost:9092
    consumer:
      auto-offset-reset: earliest
      # Envuelve al deserializador: un mensaje ilegible llega como error, no como bucle
      value-deserializer: org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
      properties:
        spring.deserializer.value.delegate.class: org.springframework.kafka.support.serializer.JacksonJsonDeserializer
        # Mapea explícitamente los alias seguros para destrabar el consumo del offset atascado
        spring.json.type.mapping: pedidoCreado:co.reparto.notificaciones.evento.PedidoCreado,pedidoEntregado:co.reparto.notificaciones.evento.PedidoEntregado
        # Conserva la cabecera __TypeId__: sin ella no se podría releer desde el tópico de errores
        spring.json.remove.type.headers: false

server:
  port: 8083
```

`notificaciones-service/src/main/java/co/reparto/notificaciones/KafkaErroresConfig.java`

```java
package co.reparto.notificaciones;

import java.util.Map;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.serialization.ByteArraySerializer;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.DelegatingByTypeSerializer;
import org.springframework.kafka.support.serializer.JacksonJsonSerializer;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaErroresConfig {

    @Bean
    NewTopic pedidosDlt() {
        // Mismas particiones que "pedidos": cada mensaje cae en la partición de su origen
        return TopicBuilder.name("pedidos-dlt").partitions(3).replicas(1).build();
    }

    @Bean
    DefaultErrorHandler manejadorDeErrores(ProducerFactory<?, ?> base) {
        var json = new JacksonJsonSerializer<Object>();
        json.setAddTypeInfo(false); // se conserva el __TypeId__ original

        // byte[] si no se pudo leer; objeto si se leyó pero el código falló
        var valores = new DelegatingByTypeSerializer(
                Map.of(byte[].class, new ByteArraySerializer(), Object.class, json), true);
        var fabrica = new DefaultKafkaProducerFactory<String, Object>(
                base.getConfigurationProperties(), new StringSerializer(), valores);
        var recuperador = new DeadLetterPublishingRecoverer(new KafkaTemplate<>(fabrica));

        // 2 reintentos separados 1 s; después, al tópico de errores
        return new DefaultErrorHandler(recuperador, new FixedBackOff(1000L, 2));
    }
}
```

Arranca de nuevo. El mensaje malo sale de la fila y el pedido de Marta se avisa. Míralo en el tópico de errores:

```salida
$ docker compose exec -T kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:19092 --topic pedidos-dlt --from-beginning --timeout-ms 7000 --property print.key=true --property print.headers=true 2>/dev/null | grep -aoE 'kafka_dlt-(original-topic|exception-message):[^,]*|[0-9]+\s[{].*'
kafka_dlt-exception-message:failed to deserialize
kafka_dlt-original-topic:pedidos
2	{"pedidoId":"uno","cliente":"Ana","direccionEntrega":"Calle 1"}
```

Junto al mensaje viajan cabeceras con el motivo, el tópico, la partición y la posición de origen.

#### Comprueba que funciona

1. Sin la configuración nueva, el log no para de crecer; con ella, se detiene.
2. `pedidos-dlt` contiene el mensaje tal como se envió.
3. **Si no ves eso:** comprueba que `value-deserializer` es `ErrorHandlingDeserializer` y que el delegado está en `properties`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Un mensaje ilegible y el tópico de errores», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 5: Recuperar lo que falló por un error tuyo · Experto · 30 min

#### Explicación

El otro caso es un mensaje correcto que tu código no sabe manejar. El manejador lo intenta 3 veces y lo envía a `pedidos-dlt`. No se pierde: se arregla el código y se procesa de nuevo.

El **reproceso** es un segundo consumidor, apagado por defecto, que lee `pedidos-dlt` y llama al mismo código. No republica en `pedidos`, porque eso entregaría el evento otra vez a todos los consumidores.

#### Ejemplos

```animacion
ms12-reproceso
```

**Ejemplo 1 · Un error nuevo en el aviso**

Alguien resume la dirección para un SMS. En `NotificacionesListener`:

```java
    // Enruta mensajes deserializados según su tipo concreto sin if/instanceof manuales
    @KafkaHandler
    public void alCrear(PedidoCreado evento) {
        // Resumen para el SMS. Error: falla si la dirección tiene menos de 16 caracteres
        String resumen = evento.destino().substring(0, 16);
        log.info("Aviso a {}: recibimos tu pedido {} para {}", evento.cliente(), evento.pedidoId(), resumen);
    }
```

Reinicia notificaciones y crea dos pedidos, uno con dirección corta. Tras un reinicio, Kafka puede tardar cerca de un minuto en entregarle mensajes:

```salida
$ crear "Rosa Díaz" "Cll 9"
{"id":6,"cliente":"Rosa Díaz","direccion":"Cll 9","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
$ crear "Luis Peña" "Calle 80 # 15-20"
{"id":7,"cliente":"Luis Peña","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","conductorId":null,"conductor":null} -> 201
```

```salida
$ ./gradlew :notificaciones-service:bootRun
INFO Aviso a Luis Peña: recibimos tu pedido 7 para Calle 80 # 15-20
```

El de Luis sale; el de Rosa no. Está en el tópico de errores:

```salida
$ docker compose exec -T kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:19092 --topic pedidos-dlt --from-beginning --timeout-ms 7000 --property print.key=true --property print.headers=true 2>/dev/null | grep -aoE 'kafka_dlt-(original-topic|exception-message):[^,]*|[0-9]+\s[{].*'
…
kafka_dlt-exception-message:Listener method '…NotificacionesListener.alCrear(…PedidoCreado)' threw exception; Range [0
kafka_dlt-original-topic:pedidos
6	{"pedidoId":6,"cliente":"Rosa Díaz","direccion":null,"direccionEntrega":"Cll 9"}
```

**Ejemplo 2 · El consumidor de reproceso**

`notificaciones-service/src/main/java/co/reparto/notificaciones/ReprocesoListener.java`

```java
package co.reparto.notificaciones;

import co.reparto.notificaciones.evento.PedidoCreado;
import co.reparto.notificaciones.evento.PedidoEntregado;
import org.springframework.kafka.annotation.KafkaHandler;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/** Vuelve a procesar "pedidos-dlt". Apagado salvo que arranques con reparto.reproceso=true. */
@Component
@KafkaListener(id = "reproceso", topics = "pedidos-dlt", groupId = "notificaciones-reproceso",
        containerFactory = "fabricaReproceso", autoStartup = "${reparto.reproceso:false}")
public class ReprocesoListener {

    private final NotificacionesListener original;

    public ReprocesoListener(NotificacionesListener original) {
        this.original = original;
    }

    // El mismo código de siempre, sin volver a publicar nada en "pedidos"
    @KafkaHandler
    public void alCrear(PedidoCreado evento) {
        original.alCrear(evento);
    }

    @KafkaHandler
    public void alEntregar(PedidoEntregado evento) {
        original.alEntregar(evento);
    }
}
```

Agrega a `KafkaErroresConfig` la fábrica que usa (con los `import` de `ConcurrentKafkaListenerContainerFactory`, su `Configurer`, `ConsumerFactory` y `CommonContainerStoppingErrorHandler`):

```java
    @Bean
    ConcurrentKafkaListenerContainerFactory<Object, Object> fabricaReproceso(
            ConcurrentKafkaListenerContainerFactoryConfigurer ajustes, ConsumerFactory<Object, Object> consumidores) {
        var fabrica = new ConcurrentKafkaListenerContainerFactory<>();
        ajustes.configure(fabrica, consumidores);
        // Si vuelve a fallar, se detiene y el mensaje sigue en "pedidos-dlt"
        fabrica.setCommonErrorHandler(new CommonContainerStoppingErrorHandler());
        return fabrica;
    }
```

**Ejemplo 3 · Primero el arreglo, después el reproceso**

```java
    // Enruta mensajes deserializados según su tipo concreto sin if/instanceof manuales
    @KafkaHandler
    public void alCrear(PedidoCreado evento) {
        // Resumen para el SMS. Error: falla si la dirección tiene menos de 16 caracteres
        String resumen = evento.destino().substring(0, Math.min(16, evento.destino().length()));
        log.info("Aviso a {}: recibimos tu pedido {} para {}", evento.cliente(), evento.pedidoId(), resumen);
    }
```

El mensaje ilegible del tema 4 sigue en `pedidos-dlt` y detendría el reproceso. Ya lo revisaste, así que márcalo como leído en su partición (la 2) y arranca:

```bash
docker compose exec -T kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:19092 --group notificaciones-reproceso --topic pedidos-dlt:2 --reset-offsets --to-offset 1 --execute
./gradlew :notificaciones-service:bootRun --args='--reparto.reproceso=true'
```

```salida
$ ./gradlew :notificaciones-service:bootRun --args='--reparto.reproceso=true'
INFO Aviso a Rosa Díaz: recibimos tu pedido 6 para Cll 9
```

#### Comprueba que funciona

1. Antes del arreglo, el aviso de Rosa no aparece y el de Luis sí.
2. Con `reparto.reproceso=true`, sale el aviso de Rosa.
3. **Si no ves eso:** `autoStartup` es `false` por defecto; revisa que pasaste el argumento dentro de `--args`.

---

**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Recuperar lo que falló por un error tuyo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.
### Tema 6: El error más común: reprocesar antes de arreglar · Experto · 30 min

#### Explicación

En pleno incidente apetece vaciar el tópico de errores cuanto antes. Si el código sigue roto, los mensajes vuelven a fallar, y según la configuración pueden desaparecer de la cola que estás mirando.

Las reglas: primero se despliega el arreglo, después se reprocesa, y el reproceso se detiene ante el primer fallo en vez de avanzar.

#### Ejemplos

```animacion
ms12-antes-de-arreglar
```

**Ejemplo 1 · Qué pasa con el manejador por defecto**

Para verlo, partimos de cero (`docker compose down -v` y los pasos del tema 1), con el error del tema 5 y dos pedidos: el de Ana con dirección `Cra 7 # 1` y el de Luis. Hacemos que la fábrica de reproceso use el mismo manejador que el consumidor normal:

```java
    // Solo para el experimento: en vez de detenerse, aparta como cualquier consumidor
    fabrica.setCommonErrorHandler(manejadorDeErrores);   // recíbelo como parámetro del método
```

Arranca con el reproceso encendido, sin arreglar nada, y lista los tópicos:

```salida
$ docker compose exec -T kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:19092 --list
__consumer_offsets
connect-configs
connect-offsets
connect-status
pedidos
pedidos-dlt
pedidos-dlt-dlt
```

```salida
$ docker compose exec -T kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:19092 --describe --group notificaciones-reproceso
GROUP                    TOPIC           PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG
notificaciones-reproceso pedidos-dlt     0          1               1               0
notificaciones-reproceso pedidos-dlt     2          -               0               -
notificaciones-reproceso pedidos-dlt     1          -               0               -
```

Apareció `pedidos-dlt-dlt`, y el grupo de reproceso da por leído el mensaje de Ana. Si ahora arreglas el código y reprocesas, a Ana no se la avisa.

**Ejemplo 2 · Detenerse en vez de avanzar**

Vuelve a `CommonContainerStoppingErrorHandler`. Con el error aún presente, crea el pedido de Sara con dirección `Cll 9`, espera a verlo en `pedidos-dlt` con el comando del tema 4 y arranca el reproceso:

```salida
$ ./gradlew :notificaciones-service:bootRun --args='--reparto.reproceso=true'
ERROR Error handler threw an exception
```

El consumidor de reproceso se detuvo y no confirmó el mensaje. Arregla el código y repite:

```salida
$ ./gradlew :notificaciones-service:bootRun --args='--reparto.reproceso=true'
INFO Aviso a Sara Gil: recibimos tu pedido 3 para Cll 9
```

**Ejemplo 3 · Recuperar y saltar**

Ana quedó atrás porque su posición ya estaba confirmada. Con el código arreglado, detén el servicio, devuelve el grupo al principio y reprocesa: sale su aviso. `notificaciones-service` no recuerda lo que ya avisó, así que quien ya recibió el suyo lo recibe otra vez.

```bash
docker compose exec -T kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:19092 --group notificaciones-reproceso --topic pedidos-dlt --reset-offsets --to-earliest --execute
```

Un mensaje ilegible detiene el reproceso siempre. Cuando ya lo revisaste y lo descartas, avanza una posición en su partición (aquí, la 0):

```bash
docker compose exec -T kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:19092 --group notificaciones-reproceso --topic pedidos-dlt:0 --reset-offsets --shift-by 1 --execute
```

#### Comprueba que funciona

1. Con el manejador por defecto aparece `pedidos-dlt-dlt`.
2. Con el que se detiene, `pedidos-dlt-dlt` no crece y el mensaje se procesa tras el arreglo.
3. **Si no ves eso:** mira con `--describe` la columna `CURRENT-OFFSET`: indica hasta dónde dio por leído el reproceso.

**Rompe y comprueba · 2 min:** usa el manejador de errores por defecto con un mensaje inválido y revisa los tópicos. Aparecerá `pedidos-dlt-dlt` acumulando fallos en bucle; vuelve al manejador que se detiene.

**Para ir más allá:** [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html), el nombre que da Martin Fowler a Expand & Contract.

### Tema 7: Pruebas de contrato con Pact · Experto · 50 min

#### Explicación

Probar dos servicios juntos es lento y frágil; probarlos por separado con datos inventados deja pasar un campo renombrado. Una **prueba de contrato** lo resuelve: el **consumidor** escribe qué espera, eso genera un archivo (el *pact*), y el **proveedor** comprueba que lo cumple.

Cada uno prueba solo, sin levantar al otro. En equipos reales el archivo se comparte con un **Pact Broker**; aquí ambos lados viven en el mismo proyecto.

#### Ejemplos

```animacion
msx-pact
```

**Preparación** (proyecto aparte; usa el Gradle Wrapper de tu `reparto-ms`)

```bash
mkdir -p ~/ms-extra/pact/src && cd ~/ms-extra/pact
cp -r ~/reparto-ms/gradle ~/reparto-ms/gradlew .
```

`settings.gradle.kts`

```kotlin
rootProject.name = "pact"
```

`build.gradle.kts`

```kotlin
plugins { java }

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
repositories { mavenCentral() }

dependencies {
    testImplementation(platform("org.junit:junit-bom:5.13.4"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testImplementation("au.com.dius.pact.consumer:junit5:4.6.17")
    testImplementation("au.com.dius.pact.provider:junit5:4.6.17")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.test {
    useJUnitPlatform()
    systemProperty("pact.rootDir", "build/pacts")
    testLogging { events("passed", "failed") }
}
```

`src/test/java/demo/ConsumidorTest.java`

```java
package demo;

import static org.junit.jupiter.api.Assertions.assertTrue;

import au.com.dius.pact.consumer.MockServer;
import au.com.dius.pact.consumer.dsl.PactDslJsonBody;
import au.com.dius.pact.consumer.dsl.PactDslWithProvider;
import au.com.dius.pact.consumer.junit5.PactConsumerTestExt;
import au.com.dius.pact.consumer.junit5.PactTestFor;
import au.com.dius.pact.core.model.PactSpecVersion;
import au.com.dius.pact.core.model.RequestResponsePact;
import au.com.dius.pact.core.model.annotations.Pact;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

@ExtendWith(PactConsumerTestExt.class)
@PactTestFor(providerName = "conductores", pactVersion = PactSpecVersion.V3)
class ConsumidorTest {
    @Pact(consumer = "pedidos")
    RequestResponsePact contrato(PactDslWithProvider builder) {
        return builder.given("existe el conductor 7")
                .uponReceiving("buscar un conductor")
                .path("/conductores/7").method("GET")
                .willRespondWith().status(200)
                .body(new PactDslJsonBody().integerType("id", 7).stringType("nombre", "Lucía"))
                .toPact();
    }

    @Test
    void pedidosLeeElNombre(MockServer servidor) throws Exception {
        var peticion = HttpRequest.newBuilder(URI.create(servidor.getUrl() + "/conductores/7")).build();
        var cuerpo = HttpClient.newHttpClient().send(peticion, BodyHandlers.ofString()).body();
        assertTrue(cuerpo.contains("\"nombre\""));
    }
}
```

`src/test/java/demo/ProveedorTest.java`

```java
package demo;

import au.com.dius.pact.provider.junit5.HttpTestTarget;
import au.com.dius.pact.provider.junit5.PactVerificationContext;
import au.com.dius.pact.provider.junit5.PactVerificationInvocationContextProvider;
import au.com.dius.pact.provider.junitsupport.Provider;
import au.com.dius.pact.provider.junitsupport.State;
import au.com.dius.pact.provider.junitsupport.loader.PactFolder;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.TestTemplate;
import org.junit.jupiter.api.extension.ExtendWith;

@Provider("conductores")
@PactFolder("build/pacts")
class ProveedorTest {
    static final String RESPUESTA = "{\"id\":7,\"nombre\":\"Lucía\"}";
    static HttpServer servidor;

    @BeforeAll
    static void arrancar() throws IOException {
        servidor = HttpServer.create(new InetSocketAddress(9100), 0);
        servidor.createContext("/conductores/7", intercambio -> {
            var datos = RESPUESTA.getBytes(StandardCharsets.UTF_8);
            intercambio.getResponseHeaders().add("Content-Type", "application/json; charset=UTF-8");
            intercambio.sendResponseHeaders(200, datos.length);
            intercambio.getResponseBody().write(datos);
            intercambio.close();
        });
        servidor.start();
    }

    @AfterAll
    static void apagar() { servidor.stop(0); }

    @BeforeEach
    void destino(PactVerificationContext contexto) { contexto.setTarget(new HttpTestTarget("localhost", 9100)); }

    @State("existe el conductor 7")
    void existe() {}

    @TestTemplate
    @ExtendWith(PactVerificationInvocationContextProvider.class)
    void cumple(PactVerificationContext contexto) { contexto.verifyInteraction(); }
}
```

```bash
./gradlew test
```

```salida
ConsumidorTest > pedidosLeeElNombre(MockServer) PASSED
ProveedorTest > cumple(PactVerificationContext) > pedidos - buscar un conductor PASSED
```

#### Comprueba que funciona

1. Las dos pruebas pasan sin levantar ambos servicios a la vez.
2. **Rompe y comprueba · 3 min:** en `ProveedorTest` renombra el campo de la respuesta a `nombreCompleto`: la verificación falla, aunque el proveedor «funcione».

**Si no ves eso:** `ProveedorTest` necesita el archivo que crea `ConsumidorTest`: ejecuta las dos juntas.

## Autoevaluación del capítulo

```practica
id: ms12-expand
pregunta: El productor quiere renombrar un campo de un evento. ¿Qué hace primero?
opciones:
- Renombrarlo y avisar a los otros equipos
- [x] Publicar el nombre viejo y el nuevo a la vez
- Borrar el tópico para empezar limpio
- Cambiar el consumidor para que falle si falta
pista: Nadie debe romperse el día del despliegue.
paso: Los consumidores se despliegan en otro momento.
paso: Con los dos nombres, el viejo consumidor sigue funcionando y el nuevo ya puede cambiar.
```

```practica
id: ms12-dlt
pregunta: ¿Qué debe estar hecho antes de reprocesar el tópico de errores?
opciones:
- Vaciar el tópico principal
- Aumentar las particiones
- [x] Desplegar el arreglo de lo que hizo fallar los mensajes
- Reiniciar Kafka
pista: ¿Qué pasaría si el código sigue igual?
paso: Los mensajes volverían a fallar.
paso: Primero el arreglo, después el reproceso.
```
