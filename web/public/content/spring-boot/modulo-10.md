# Módulo 10: Concurrencia

**Objetivo:** sacar el trabajo lento de la petición con `@Async`, encender los hilos virtuales de Java 25 con una propiedad, consultar varias zonas en paralelo con `CompletableFuture`, llevar el MDC de los logs a los hilos de las tareas y reconocer por qué `@Async` no funciona dentro del mismo bean.

**Punto de partida:** si vienes del capítulo 9, sigue con tu proyecto. Si empiezas aquí, descarga [`reparto-api-cap9.zip`](/starters/reparto-api-cap9.zip) (el proyecto tal como queda al final del capítulo 9, compilado y comprobado), descomprímelo con `unzip reparto-api-cap9.zip -d ~` y entra con `cd ~/reparto-api`. El `.zip` trae también la carpeta `servicio-zonas` del capítulo 9, al lado de `reparto-api`. Necesitas JDK 25 (capítulo 0, tema 1) y Docker abierto (capítulo 3).

**Para practicar:** el proyecto `reparto-api` del capítulo 9 y, para el tema 4, el servicio de zonas en otra terminal. En cada ejemplo, escribe o reemplaza los archivos que aparecen con su ruta completa y reinicia con `./gradlew bootRun --args='--spring.profiles.active=dev'`. Mira con cuidado el nombre del hilo en cada log: es lo que este capítulo cambia.

**Vienes de:** [Módulo 9: Clientes HTTP y caché](/curso/spring-boot/9).

**Sigues con:** [Módulo 11: Mensajería con RabbitMQ](/curso/spring-boot/11).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 5 min

#### Explicación

En el capítulo 8, `NotificacionListener` avisa al cliente después del commit. Ahora el proveedor de SMS se pone lento: tarda 2 segundos. Como el listener se ejecuta en el mismo **hilo** de la petición (el trabajador que atiende ese `POST`), el cliente que crea un pedido espera esos 2 segundos. En este capítulo aprendes a repartir el trabajo entre varios hilos.

```mermaid
flowchart LR
    req["hilo de la petición<br/>POST /pedidos"] --> svc["PedidoService.crear"]
    svc -->|"después del commit"| lis["NotificacionListener"]
    lis -->|"@Async (nuevo)"| task["otro hilo<br/>envía el SMS"]
    req -.->|"responde 201 sin esperar"| cli["cliente"]
    classDef nuevo fill:#fff3bf,stroke:#e8590c,stroke-width:2px,color:#222
    class task nuevo
```

#### Ejemplos

```animacion
sb10-donde-estamos
```

**Ejemplo 1 · Un SMS lento hace lenta la API**

Solo cambia `NotificacionListener.java`: antes de mandar el SMS espera 2 segundos (`Thread.sleep` simula al proveedor lento).

`src/main/java/co/reparto/api/notificacion/NotificacionListener.java`

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificacionListener {

    private static final Logger log = LoggerFactory.getLogger(NotificacionListener.class);

    private final Notificador notificador;

    public NotificacionListener(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) throws InterruptedException {
        log.info("Enviando SMS a {} (pedido {})...", evento.cliente(), evento.pedidoId());
        Thread.sleep(2000);
        notificador.avisar(evento.cliente(), "recibimos tu pedido " + evento.pedidoId());
    }
}
```

```salida
$ time curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":29,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:23:31","conductor":null}
real	0m2.513s
user	0m0.008s
sys	0m0.000s
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:23:31.793-05:00  INFO 12444 --- [reparto-api] [nio-8080-exec-1] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 29)...
2026-12-09T00:23:33.794-05:00  INFO 12444 --- [reparto-api] [nio-8080-exec-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 29
```

`real 0m2…`: crear un pedido tarda más de 2 segundos, y casi todo es el SMS. Los dos logs del SMS están en el hilo `nio-8080-exec-1`, el mismo que atiende la petición.

#### Comprueba que funciona

1. Mira la terminal de `bootRun`. Debes ver: `Enviando SMS a Ana Gómez` y, 2 segundos después, `SMS desde 00000 para Ana Gómez`, las dos en el hilo `nio-8080-exec-…`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la respuesta llega enseguida, no reiniciaste la aplicación después de guardar. Si no sale ningún `SMS desde`, el listener no tiene `@TransactionalEventListener` o el pedido no se creó (mira el código HTTP de la respuesta).

### Tema 2: @Async y @EnableAsync · Fundamentos · 15 min

#### Explicación

**Qué es:** en la panadería, quien te atiende no se queda mirando el horno: le pasa la orden al panadero y atiende al siguiente cliente. **`@Async`** hace eso con un método: quien lo llama no espera; Spring lo pone en la fila de un **ejecutor de tareas** (task executor) y otro hilo lo corre.

**Para qué sirve:** el cliente de Reparto no necesita esperar a que salga su SMS para saber que el pedido se creó. Con `@Async`, el `POST` responde enseguida y el SMS sale en paralelo.

**Cómo se hace:** pones `@EnableAsync` en la clase principal y `@Async` en el método del listener. Spring Boot ya trae un ejecutor configurado (`applicationTaskExecutor`), cuyos hilos se llaman `task-1`, `task-2`…

#### Ejemplos

```animacion
sb10-async
```

**Ejemplo 1 · El POST ya no espera el SMS**

Cambian la clase principal (`@EnableAsync`) y una línea de `NotificacionListener.java` (`@Async`).

`src/main/java/co/reparto/api/RepartoApiApplication.java`

```java
package co.reparto.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.resilience.annotation.EnableResilientMethods;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
// Registra los records @ConfigurationProperties sin declararlos uno por uno
@ConfigurationPropertiesScan
@EnableScheduling
// Activa los proxies necesarios para ejecutar métodos @Async en hilos separados
@EnableAsync
@EnableResilientMethods
public class RepartoApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(RepartoApiApplication.class, args);
	}

}
```

`src/main/java/co/reparto/api/notificacion/NotificacionListener.java` <!-- v2 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificacionListener {

    private static final Logger log = LoggerFactory.getLogger(NotificacionListener.class);

    private final Notificador notificador;

    public NotificacionListener(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    @Async
    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) throws InterruptedException {
        log.info("Enviando SMS a {} (pedido {})...", evento.cliente(), evento.pedidoId());
        Thread.sleep(2000); // simula un proveedor de SMS lento
        notificador.avisar(evento.cliente(), "recibimos tu pedido " + evento.pedidoId());
    }
}
```

```salida
$ time curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":30,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:24:07","conductor":null}
real	0m0.792s
user	0m0.005s
sys	0m0.010s
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:24:07.887-05:00  INFO 13832 --- [reparto-api] [         task-1] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 30)...
2026-12-09T00:24:09.888-05:00  INFO 13832 --- [reparto-api] [         task-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 30
```

La respuesta llegó en menos de medio segundo. El SMS se envió igual, pero en el hilo `task-1`, mientras la petición ya había terminado.

**Ejemplo 2 · Dos pedidos, dos hilos**

Sin cambiar código, crea dos pedidos seguidos:

```salida
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":31,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:24:45","conductor":null}
$ curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000}'
{"id":32,"cliente":"Luis Peña","direccion":"Carrera 7 # 72-10","valor":25000,"estado":"CREADO","creadoEn":"2026-12-09T00:24:45","conductor":null}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:24:45.495-05:00  INFO 15221 --- [reparto-api] [         task-1] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 31)...
2026-12-09T00:24:45.770-05:00  INFO 15221 --- [reparto-api] [         task-2] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Luis Peña (pedido 32)...
2026-12-09T00:24:47.502-05:00  INFO 15221 --- [reparto-api] [         task-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 31
2026-12-09T00:24:47.771-05:00  INFO 15221 --- [reparto-api] [         task-2] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Luis Peña: recibimos tu pedido 32
```

Cada SMS va en su propio hilo (`task-1` y `task-2`) y los dos esperan a la vez: terminan casi al mismo tiempo, no uno 2 segundos después del otro.

#### Comprueba que funciona

1. Agrega `@EnableAsync` y `@Async`, reinicia y crea un pedido con `time curl …`. Debes ver: un `real` de menos de un segundo.
2. Crea dos pedidos seguidos. Debes ver: los dos `Enviando SMS…` en hilos distintos (`task-1` y `task-2`) y los dos `SMS desde…` casi a la misma hora.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «@Async y @EnableAsync», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sigue tardando 2 segundos y el hilo es `nio-8080-exec-…`, falta `@EnableAsync` en `RepartoApiApplication` o el `import` de `Async` no es `org.springframework.scheduling.annotation.Async`.

### Tema 3: Hilos virtuales (spring.threads.virtual.enabled) · Aplicación · 15 min

#### Explicación

**Qué es:** un hilo normal de Java (de **plataforma**) es caro: cada uno ocupa un hilo del sistema operativo, y por eso los servidores tienen pocos (Tomcat, 200). Un **hilo virtual** es liviano: Java crea miles y, mientras uno espera (la base de datos, el SMS, otro servicio), el hilo del sistema queda libre para otro.

**Para qué sirve:** casi todo lo que hace `reparto-api` es esperar: a PostgreSQL, a Redis, al servicio de zonas. Con hilos virtuales, esas esperas no bloquean hilos caros, y la misma máquina atiende muchas más peticiones a la vez.

**Cómo se hace:** imprimes `Thread.currentThread()` en el listener para ver qué hilo es, y luego pones `spring.threads.virtual.enabled: true` en `application.yml`. Spring Boot cambia Tomcat y el ejecutor de `@Async` a hilos virtuales.

#### Ejemplos

```animacion
sb10-virtuales
```

**Ejemplo 1 · ¿Qué hilo envía el SMS?**

Solo cambia el primer log de `NotificacionListener.java`: agrega `Thread.currentThread()`.

`src/main/java/co/reparto/api/notificacion/NotificacionListener.java` <!-- v3 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificacionListener {

    private static final Logger log = LoggerFactory.getLogger(NotificacionListener.class);

    private final Notificador notificador;

    public NotificacionListener(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    @Async
    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) throws InterruptedException {
        log.info("Enviando SMS a {} (pedido {}) en {}", evento.cliente(), evento.pedidoId(), Thread.currentThread());
        Thread.sleep(2000); // simula un proveedor de SMS lento
        notificador.avisar(evento.cliente(), "recibimos tu pedido " + evento.pedidoId());
    }
}
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:25:22.082-05:00  INFO 16707 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.pedido.PedidoService      : Pedido creado
2026-12-09T00:25:22.085-05:00  INFO 16707 --- [reparto-api] [nio-8080-exec-1] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 69 ms
2026-12-09T00:25:22.100-05:00  INFO 16707 --- [reparto-api] [         task-1] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 33) en Thread[#65,task-1,5,main]
```

`Thread[#…,task-1,5,main]` es un hilo de plataforma, y la petición la atendió `nio-8080-exec-1`, uno de los 200 hilos de Tomcat.

**Ejemplo 2 · Encender los hilos virtuales**

Solo cambia `application.yml`: el bloque `spring.threads.virtual.enabled`.

`src/main/resources/application.yml`

<details>
<summary>Red de seguridad: ver código completo (49 líneas)</summary>

```yaml
spring:
  application:
    name: reparto-api
  threads:
    virtual:
      enabled: true
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 2s
  cache:
    redis:
      time-to-live: 10m
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  revision-cada: 5s
  zonas-url: http://localhost:9090
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"

info:
  app:
    nombre: Reparto API
    descripcion: Pedidos de la empresa de domicilios

management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true
```

</details>

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:25:57.440-05:00  INFO 18271 --- [reparto-api] [omcat-handler-0] co.reparto.api.pedido.PedidoService      : Pedido creado
2026-12-09T00:25:57.445-05:00  INFO 18271 --- [reparto-api] [omcat-handler-0] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 67 ms
2026-12-09T00:25:57.460-05:00  INFO 18271 --- [reparto-api] [         task-1] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 34) en VirtualThread[#65,task-1]/runnable@ForkJoinPool-1-worker-1
```

Ahora el SMS corre en un `VirtualThread[#…,task-1]`, montado sobre un hilo del `ForkJoinPool` de Java, y la petición la atiende `tomcat-handler-…`, también virtual. Tu código no cambió: solo una línea de configuración.

#### Comprueba que funciona

1. Con el log del ejemplo 1, crea un pedido. Debes ver: `en Thread[#…,task-1,5,main]` en la línea `Enviando SMS…`.
2. Agrega `spring.threads.virtual.enabled: true`, reinicia y crea otro pedido. Debes ver: `en VirtualThread[#…,task-1]` en la misma línea, y el log de `PedidoService` en un hilo `tomcat-handler-…`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Hilos virtuales (spring.threads.virtual.enabled)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si sigue diciendo `Thread[#…`, el bloque `threads` quedó fuera de `spring:` en `application.yml` (revisa la sangría) o no reiniciaste.

### Tema 4: CompletableFuture · Aplicación · 20 min

#### Explicación

**Qué es:** si necesitas tres domicilios, no mandas uno, esperas que vuelva y mandas el siguiente: despachas los tres a la vez y esperas a que lleguen todos. Un **`CompletableFuture`** es la promesa de un resultado que llegará después; puedes lanzar varias y luego esperar a todas con `CompletableFuture.allOf(...)`.

**Para qué sirve:** comparar la tarifa en tres barrios exige tres consultas al servicio de zonas. Si cada una tarda 1 segundo y van en fila, son 3 segundos; en paralelo, poco más de 1.

**Cómo se hace:** creas `ZonaAsync` con un método `@Async` que devuelve `CompletableFuture<Zona>`, y en `TarifaController` lanzas una consulta por barrio, esperas todas con `allOf(...).join()` y armas la respuesta.

#### Ejemplos

```animacion
sb10-completable-future
```

**Ejemplo 1 · Tres barrios en fila**

Arranca el servicio de zonas con `java ServicioZonas.java lento 1`. `TarifaController.java` gana el endpoint `/tarifas/comparar`, que calcula barrio por barrio. Antes de medir, vacía la caché de zonas para que las tres consultas lleguen al servicio.

`src/main/java/co/reparto/api/tarifa/TarifaController.java`

```java
package co.reparto.api.tarifa;

import co.reparto.api.aop.Medido;
import co.reparto.api.config.RepartoProperties;
import co.reparto.api.zona.Zona;
import co.reparto.api.zona.ZonaClient;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TarifaController {

    private final RepartoProperties propiedades;
    // Cliente bloqueante: cada llamada espera respuesta antes de continuar
    private final ZonaClient zonas;

    public TarifaController(RepartoProperties propiedades, ZonaClient zonas) {
        this.propiedades = propiedades;
        this.zonas = zonas;
    }

    public record Tarifa(int km, String zona, long valor, long minutosMaximos) {
    }

    @Medido
    @GetMapping("/tarifas")
    Tarifa calcular(@RequestParam int km, @RequestParam String barrio) {
        Zona zona = zonas.consultar(barrio);
        long valor = propiedades.tarifaBase() + km * propiedades.valorKm() + zona.recargo();
        return new Tarifa(km, zona.zona(), valor, propiedades.tiempoMaximo().toMinutes());
    }

    @GetMapping("/tarifas/comparar")
    List<Tarifa> comparar(@RequestParam int km, @RequestParam List<String> barrios) {
        // Flujo secuencial: la latencia total suma el tiempo de cada consulta externa
        return barrios.stream()
                .map(barrio -> calcular(km, barrio))
                .toList();
    }
}
```

```salida
$ curl -s -u operador:operador123 -X DELETE localhost:8080/zonas/cache

$ time curl -s -u operador:operador123 "localhost:8080/tarifas/comparar?km=5&barrios=Chapinero,Kennedy,Teusaquillo"
[{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60},{"km":5,"zona":"SUR","valor":12000,"minutosMaximos":60},{"km":5,"zona":"CENTRO","valor":10000,"minutosMaximos":60}]
real	0m3.412s
user	0m0.005s
sys	0m0.004s
```

```salida
$ java ServicioZonas.java lento 1
Servicio de zonas escuchando en el puerto 9090 (modo lento)
Petición 1: GET /zonas/Chapinero -> 200
Petición 2: GET /zonas/Kennedy -> 200
Petición 3: GET /zonas/Teusaquillo -> 200
```

Tres segundos: una consulta detrás de otra.

**Ejemplo 2 · Tres barrios a la vez**

`ZonaAsync` es nuevo; `TarifaController.java` lo usa en `comparar`.

`src/main/java/co/reparto/api/zona/ZonaAsync.java`

```java
package co.reparto.api.zona;

import java.util.concurrent.CompletableFuture;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

// Bean separado para que el controlador llame a través del proxy @Async
@Component
public class ZonaAsync {

    private final ZonaClient cliente;

    public ZonaAsync(ZonaClient cliente) {
        this.cliente = cliente;
    }

    // Ejecuta cada consulta HTTP en su propio hilo y devuelve una promesa para combinarlas en paralelo
    @Async
    public CompletableFuture<Zona> consultar(String barrio) {
        return CompletableFuture.completedFuture(cliente.consultar(barrio));
    }
}
```

`src/main/java/co/reparto/api/tarifa/TarifaController.java` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (54 líneas)</summary>

```java
package co.reparto.api.tarifa;

import co.reparto.api.aop.Medido;
import co.reparto.api.config.RepartoProperties;
import co.reparto.api.zona.Zona;
import co.reparto.api.zona.ZonaAsync;
import co.reparto.api.zona.ZonaClient;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TarifaController {

    private final RepartoProperties propiedades;
    private final ZonaClient zonas;
    // Delega las consultas paralelas a un bean aparte para pasar por el proxy @Async
    private final ZonaAsync zonasAsync;

    public TarifaController(RepartoProperties propiedades, ZonaClient zonas, ZonaAsync zonasAsync) {
        this.propiedades = propiedades;
        this.zonas = zonas;
        this.zonasAsync = zonasAsync;
    }

    public record Tarifa(int km, String zona, long valor, long minutosMaximos) {
    }

    @Medido
    @GetMapping("/tarifas")
    Tarifa calcular(@RequestParam int km, @RequestParam String barrio) {
        return tarifa(km, zonas.consultar(barrio));
    }

    @GetMapping("/tarifas/comparar")
    List<Tarifa> comparar(@RequestParam int km, @RequestParam List<String> barrios) {
        // Materializa todos los futuros primero para que las llamadas arranquen a la vez y no en serie
        List<CompletableFuture<Zona>> pendientes = barrios.stream()
                .map(zonasAsync::consultar)
                .toList();
        // Espera a que completen todas las consultas en paralelo antes de construir la respuesta
        CompletableFuture.allOf(pendientes.toArray(CompletableFuture[]::new)).join();
        return pendientes.stream()
                .map(futura -> tarifa(km, futura.join()))
                .toList();
    }

    private Tarifa tarifa(int km, Zona zona) {
        long valor = propiedades.tarifaBase() + km * propiedades.valorKm() + zona.recargo();
        return new Tarifa(km, zona.zona(), valor, propiedades.tiempoMaximo().toMinutes());
    }
}
```

</details>

```salida
$ curl -s -u operador:operador123 -X DELETE localhost:8080/zonas/cache

$ time curl -s -u operador:operador123 "localhost:8080/tarifas/comparar?km=5&barrios=Chapinero,Kennedy,Teusaquillo"
[{"km":5,"zona":"NORTE","valor":11000,"minutosMaximos":60},{"km":5,"zona":"SUR","valor":12000,"minutosMaximos":60},{"km":5,"zona":"CENTRO","valor":10000,"minutosMaximos":60}]
real	0m1.408s
user	0m0.008s
sys	0m0.000s
```

```salida
$ java ServicioZonas.java lento 1
Servicio de zonas escuchando en el puerto 9090 (modo lento)
Petición 2: GET /zonas/Kennedy -> 200
Petición 1: GET /zonas/Teusaquillo -> 200
Petición 3: GET /zonas/Chapinero -> 200
```

Un poco más de 1 segundo para los tres: las consultas salieron juntas, cada una en su hilo. `ZonaAsync` es un bean aparte a propósito: el tema 6 explica por qué.

#### Comprueba que funciona

1. Arranca `java ServicioZonas.java lento 1`, guarda el `TarifaController.java` del ejemplo 1, reinicia, vacía la caché con el `DELETE` y mide `/tarifas/comparar`. Debes ver: un `real` de unos 3 segundos y tres peticiones en la terminal del servicio de zonas.
2. Guarda `ZonaAsync.java` y el `TarifaController.java` del ejemplo 2, reinicia, vacía la caché y repite. Debes ver: un `real` de poco más de 1 segundo y las mismas tres tarifas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «CompletableFuture», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el paso 2 sigue tardando 3 segundos, la caché no estaba vacía (falta el `DELETE`) o `ZonaAsync` no tiene `@Async`. Si responde muy rápido sin peticiones al servicio, las zonas salieron de Redis: vacía la caché antes de medir.

### Tema 5: Propagar el MDC entre hilos · Integración · 20 min

#### Explicación

**Qué es:** el **MDC** (Mapped Diagnostic Context) es una libreta de notas pegada al hilo: guardas ahí un dato, como el código de la petición, y cada log de ese hilo lo puede mostrar. El problema es que la libreta es del hilo: cuando `@Async` pasa el trabajo a otro hilo, la libreta no viaja con él.

**Para qué sirve:** si un cliente de Reparto dice «mi pedido falló», buscas en los logs por el código de su petición y ves todo lo que pasó. Si el log del SMS no tiene ese código, pierdes la pista justo en la parte asíncrona.

**Cómo se hace:** un filtro pone el código en el MDC (`MDC.put`), `logging.pattern.level` lo imprime en cada línea, y un bean `TaskDecorator` copia el MDC del hilo que pide la tarea al hilo que la ejecuta. Spring Boot aplica ese decorador a su ejecutor.

#### Ejemplos

```animacion
sb10-mdc
```

**Ejemplo 1 · El código se pierde en el hilo del SMS**

`SolicitudFilter` es nuevo y `application.yml` gana el bloque `logging.pattern.level`.

`src/main/java/co/reparto/api/config/SolicitudFilter.java`

```java
package co.reparto.api.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Le pone a cada petición un código corto y lo guarda en el MDC para que salga en los logs. */
@Component
public class SolicitudFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain cadena) throws ServletException, IOException {
        String solicitud = UUID.randomUUID().toString().substring(0, 8);
        MDC.put("solicitud", solicitud);
        response.setHeader("X-Solicitud", solicitud);
        try {
            cadena.doFilter(request, response);
        } finally {
            MDC.remove("solicitud");
        }
    }
}
```

`src/main/resources/application.yml` <!-- v2 -->

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```yaml
spring:
  application:
    name: reparto-api
  threads:
    virtual:
      enabled: true
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 2s
  cache:
    redis:
      time-to-live: 10m
  mvc:
    problemdetails:
      enabled: true
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    show-sql: true

reparto:
  tarifa-base: 5000
  valor-km: 800
  tiempo-maximo: 1h
  revision-cada: 5s
  zonas-url: http://localhost:9090
  jwt:
    secreto: "clave-de-desarrollo-de-reparto-api-con-32-bytes-o-mas"
  sms:
    remitente: "85432"

info:
  app:
    nombre: Reparto API
    descripcion: Pedidos de la empresa de domicilios

management:
  endpoint:
    health:
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info,metrics,loggers
  info:
    env:
      enabled: true

logging:
  pattern:
    level: "%5p [%X{solicitud:-sin-solicitud}]"
```

</details>

```salida
$ curl -si -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' | grep -i x-solicitud
X-Solicitud: 5f62c4f8
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:27:07.928-05:00  INFO [5f62c4f8] 21897 --- [reparto-api] [omcat-handler-0] co.reparto.api.pedido.PedidoService      : Pedido creado
2026-12-09T00:27:07.931-05:00  INFO [5f62c4f8] 21897 --- [reparto-api] [omcat-handler-0] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 31 ms
2026-12-09T00:27:07.974-05:00  INFO [sin-solicitud] 21897 --- [reparto-api] [         task-1] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 35) en VirtualThread[#65,task-1]/runnable@ForkJoinPool-1-worker-1
2026-12-09T00:27:09.977-05:00  INFO [sin-solicitud] 21897 --- [reparto-api] [         task-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 35
```

El log de `PedidoService` lleva el código de la petición, pero los dos del SMS dicen `sin-solicitud`: el hilo `task-1` no tiene MDC.

**Ejemplo 2 · Un TaskDecorator que copia el MDC**

Un archivo nuevo, `AsyncConfig.java`.

`src/main/java/co/reparto/api/config/AsyncConfig.java`

```java
package co.reparto.api.config;

import java.util.Map;
import org.slf4j.MDC;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.task.TaskDecorator;

@Configuration
public class AsyncConfig {

    /** Copia el MDC del hilo que pide la tarea al hilo que la ejecuta. */
    @Bean
    TaskDecorator copiarMdc() {
        return tarea -> {
            Map<String, String> mdc = MDC.getCopyOfContextMap();
            return () -> {
                if (mdc != null) {
                    MDC.setContextMap(mdc);
                }
                try {
                    tarea.run();
                } finally {
                    MDC.clear();
                }
            };
        };
    }
}
```

```salida
$ curl -si -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}' | grep -i x-solicitud
X-Solicitud: 9f506be2
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:27:29.108-05:00  INFO [9f506be2] 22941 --- [reparto-api] [omcat-handler-0] co.reparto.api.pedido.PedidoService      : Pedido creado
2026-12-09T00:27:29.111-05:00  INFO [9f506be2] 22941 --- [reparto-api] [omcat-handler-0] co.reparto.api.aop.MedirTiempoAspect     : PedidoService.crear(..) tardó 35 ms
2026-12-09T00:27:29.123-05:00  INFO [9f506be2] 22941 --- [reparto-api] [         task-1] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 36) en VirtualThread[#65,task-1]/runnable@ForkJoinPool-1-worker-2
2026-12-09T00:27:31.125-05:00  INFO [9f506be2] 22941 --- [reparto-api] [         task-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 36
```

Ahora las tres líneas tienen el mismo código, aunque las del SMS corren en otro hilo. El decorador toma la copia en el hilo de la petición y la pone en el hilo de la tarea; al terminar, la limpia con `MDC.clear()`.

#### Comprueba que funciona

1. Guarda `SolicitudFilter.java` y el bloque `logging.pattern.level`, reinicia y crea un pedido con `curl -si … | grep -i x-solicitud`. Debes ver: `X-Solicitud:` seguido de un código de 8 caracteres.
2. Busca ese código en la terminal de `bootRun`. Debes ver: el código en la línea de `PedidoService` y `[sin-solicitud]` en las dos líneas del SMS.
3. Guarda `AsyncConfig.java`, reinicia y repite. Debes ver: el mismo código en la línea de `PedidoService` y en las dos del SMS.
4. **Rompe y comprueba · 2 min:** comenta la línea `@Bean` sobre `copiarMdc()` en `AsyncConfig.java`, reinicia y crea un pedido con el `curl`; `PedidoService` conservará el código de `X-Solicitud`, pero las dos líneas del SMS volverán a imprimir `[sin-solicitud]` porque Spring Boot no registra el `TaskDecorator`. Descomenta `@Bean` y reinicia.

**Si no ves eso:** si ninguna línea muestra corchetes con el código, el patrón no está bajo `logging.pattern.level` o le faltan las comillas. Si el SMS sigue en `sin-solicitud`, el método de `AsyncConfig` no tiene `@Bean`.

### Tema 6: El error más común: @Async en el mismo bean · Integración · 15 min

#### Explicación

**Qué es:** es la autoinvocación del capítulo 8 otra vez. `@Async` también funciona con un proxy; si un método del bean llama a otro método `@Async` **del mismo bean** (`this.enviarSms(...)`), la llamada no pasa por el proxy y se ejecuta en el mismo hilo, esperando.

**Para qué sirve:** es fácil caer: separas el envío del SMS en un método aparte, le pones `@Async` y crees que ya es asíncrono. En Reparto, el `POST` vuelve a tardar 2 segundos y nadie entiende por qué.

**Cómo se hace:** compara el hilo de los logs y el tiempo del `curl`. El arreglo es poner el método `@Async` en **otro bean** (`AvisoService`) y llamarlo desde el listener a través de su proxy.

#### Ejemplos

```animacion
sb10-async-mismo-bean
```

**Ejemplo 1 · enviarSms con @Async dentro del listener**

`NotificacionListener.java` cambia: el listener ya no es `@Async`; llama a `enviarSms`, que sí lo es.

`src/main/java/co/reparto/api/notificacion/NotificacionListener.java` <!-- v4 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificacionListener {

    private static final Logger log = LoggerFactory.getLogger(NotificacionListener.class);

    private final Notificador notificador;

    public NotificacionListener(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) {
        log.info("Pedido {} recibido; el SMS sale aparte", evento.pedidoId());
        enviarSms(evento);
    }

    @Async
    public void enviarSms(PedidoCreado evento) {
        log.info("Enviando SMS a {} (pedido {})...", evento.cliente(), evento.pedidoId());
        try {
            Thread.sleep(2000); // simula un proveedor de SMS lento
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        notificador.avisar(evento.cliente(), "recibimos tu pedido " + evento.pedidoId());
    }
}
```

```salida
$ time curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":37,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:27:50","conductor":null}
real	0m2.388s
user	0m0.007s
sys	0m0.000s
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:27:50.175-05:00  INFO [e176c03a] 23972 --- [reparto-api] [omcat-handler-0] c.r.a.notificacion.NotificacionListener  : Pedido 37 recibido; el SMS sale aparte
2026-12-09T00:27:50.175-05:00  INFO [e176c03a] 23972 --- [reparto-api] [omcat-handler-0] c.r.a.notificacion.NotificacionListener  : Enviando SMS a Ana Gómez (pedido 37)...
2026-12-09T00:27:52.176-05:00  INFO [e176c03a] 23972 --- [reparto-api] [omcat-handler-0] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 37
```

`real 0m2…` otra vez, y todo pasa en el hilo de Tomcat: el `@Async` de `enviarSms` se ignoró, porque la llamada fue `this.enviarSms(...)`.

**Ejemplo 2 · El envío en AvisoService**

`AvisoService` es nuevo; `NotificacionListener.java` lo recibe por constructor.

`src/main/java/co/reparto/api/notificacion/AvisoService.java`

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class AvisoService {

    private static final Logger log = LoggerFactory.getLogger(AvisoService.class);

    private final Notificador notificador;

    public AvisoService(@Qualifier("notificadorSms") Notificador notificador) {
        this.notificador = notificador;
    }

    @Async
    public void enviarSms(PedidoCreado evento) {
        log.info("Enviando SMS a {} (pedido {})...", evento.cliente(), evento.pedidoId());
        try {
            Thread.sleep(2000); // simula un proveedor de SMS lento
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        notificador.avisar(evento.cliente(), "recibimos tu pedido " + evento.pedidoId());
    }
}
```

`src/main/java/co/reparto/api/notificacion/NotificacionListener.java` <!-- v5 -->

```java
package co.reparto.api.notificacion;

import co.reparto.api.pedido.PedidoCreado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificacionListener {

    private static final Logger log = LoggerFactory.getLogger(NotificacionListener.class);

    // Llama a otro bean para que @Async pase por su proxy y no se ignore por autoinvocación
    private final AvisoService avisos;

    public NotificacionListener(AvisoService avisos) {
        this.avisos = avisos;
    }

    // Espera al commit de la transacción antes de lanzar el envío en segundo plano
    @TransactionalEventListener
    public void alCrear(PedidoCreado evento) {
        log.info("Pedido {} recibido; el SMS sale aparte", evento.pedidoId());
        avisos.enviarSms(evento);
    }
}
```

```salida
$ time curl -s -u operador:operador123 -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000}'
{"id":38,"cliente":"Ana Gómez","direccion":"Calle 80 # 15-20","valor":18000,"estado":"CREADO","creadoEn":"2026-12-09T00:28:11","conductor":null}
real	0m0.398s
user	0m0.007s
sys	0m0.001s
```

```salida
$ ./gradlew bootRun --args='--spring.profiles.active=dev'
2026-12-09T00:28:11.264-05:00  INFO [268188a2] 24998 --- [reparto-api] [omcat-handler-0] c.r.a.notificacion.NotificacionListener  : Pedido 38 recibido; el SMS sale aparte
2026-12-09T00:28:11.267-05:00  INFO [268188a2] 24998 --- [reparto-api] [         task-1] c.reparto.api.notificacion.AvisoService  : Enviando SMS a Ana Gómez (pedido 38)...
2026-12-09T00:28:13.268-05:00  INFO [268188a2] 24998 --- [reparto-api] [         task-1] c.r.api.notificacion.NotificadorSms      : SMS desde 00000 para Ana Gómez: recibimos tu pedido 38
```

La respuesta vuelve en milisegundos y el SMS sale en `task-1`. La regla para recordar: `@Async`, `@Transactional`, `@Cacheable` y `@Retryable` solo funcionan cuando la llamada viene **desde otro bean**.

#### Comprueba que funciona

1. Guarda el `NotificacionListener.java` del ejemplo 1 (con `enviarSms` en la misma clase), reinicia y crea un pedido con `time curl …`. Debes ver: `real	0m2…` y las líneas `recibido`, `Enviando SMS` y `SMS desde` en el mismo hilo de Tomcat.
2. Crea `AvisoService.java`, guarda el listener del ejemplo 2, reinicia y repite. Debes ver: un `real` de menos de un segundo y `Enviando SMS…` en el hilo `task-1`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El error más común: @Async en el mismo bean», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si en el paso 2 sigue tardando 2 segundos, el listener todavía llama a su propio método: debe llamar a `avisos.enviarSms(evento)`, el bean que recibe por constructor.

## Autoevaluación del capítulo

```practica
id: sb10-async
pregunta: ¿Qué anotación hace que un método se ejecute en otro hilo, sin bloquear al que lo llamó?
texto: @Async
texto: Async
pista: Requiere habilitar el soporte asíncrono.
paso: Un método normal corre en el hilo que lo llama y lo bloquea.
paso: @Async lo ejecuta en un hilo aparte y devuelve el control enseguida.
```

```practica
id: sb10-carrera
pregunta: Cuando dos hilos cambian el mismo dato a la vez sin control, ocurre...
opciones:
- Un error de compilación
- [x] Una condición de carrera (race condition): el resultado depende del orden y puede corromperse
- Más velocidad siempre
- Nada
pista: El resultado se vuelve impredecible.
paso: Sin sincronización, dos hilos leen y escriben pisándose.
paso: Eso es una condición de carrera y produce datos incorrectos.
```
