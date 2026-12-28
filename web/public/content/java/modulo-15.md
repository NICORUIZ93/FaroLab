# Módulo 15: Logging profesional con SLF4J y Logback

**Objetivo:** dejar `System.out.println` y registrar como en producción: niveles que se cambian sin recompilar, contexto por petición y archivos que rotan.

**Vienes de:** [Módulo 14: La JVM en producción: memoria, GC, diagnóstico y empaquetado](/curso/java/14).

**Sigues con:** [Módulo 16: Proyecto final integrador: Tienda Aurora de cero a producción](/curso/java/16).

## Punto de partida

```bash
mkdir -p ~/labs/java/aurora/m15 && cd ~/labs/java/aurora/m15
```

Necesitas Java 25. Los tres `.jar` se descargan a mano desde Maven Central, el almacén público de librerías de Java. Maven o Gradle hacen esto por ti en un proyecto real.

```bash
M=https://repo1.maven.org/maven2
mkdir -p lib
curl -sfLo lib/slf4j-api.jar $M/org/slf4j/slf4j-api/2.0.17/slf4j-api-2.0.17.jar
curl -sfLo lib/logback-core.jar $M/ch/qos/logback/logback-core/1.6.10/logback-core-1.6.10.jar
curl -sfLo lib/logback-classic.jar $M/ch/qos/logback/logback-classic/1.6.10/logback-classic-1.6.10.jar
ls lib
```

```salida
logback-classic.jar
logback-core.jar
slf4j-api.jar
```

En Windows usa WSL o Git Bash. Allí el separador del *classpath* cambia: en Windows nativo es `;` en lugar de `:`.

## Aprende construyendo

### Tema 1: SLF4J y niveles · Experto · 40 min

#### Explicación

`println` no tiene niveles, no se puede silenciar y solo escribe en la consola.

**SLF4J** es la fachada: tu código usa `Logger`. **Logback** es la implementación que decide qué se imprime y dónde.

Niveles de más a menos grave: `error`, `warn`, `info`, `debug`, `trace`. Con nivel `INFO`, los `debug` se descartan sin tocar el código.

Escribe `log.info("monto={}", monto)`: el texto solo se arma si ese nivel está activo.

#### Ejemplos

```animacion
jlog15-niveles
```

**Ejemplo 1 · Niveles controlados desde fuera**

Logback lee `logback.xml` del classpath. `${NIVEL:-INFO}` toma la variable de entorno o usa `INFO`. El patrón aquí omite la hora para que tu salida coincida; en la práctica añade `%d{yyyy-MM-dd HH:mm:ss.SSS}`.

`m15/logback.xml`

```xml
<configuration>
  <statusListener class="ch.qos.logback.core.status.NopStatusListener" />
  <appender name="consola" class="ch.qos.logback.core.ConsoleAppender">
    <encoder><pattern>%-5level %logger - %msg%n</pattern></encoder>
  </appender>
  <root level="${NIVEL:-INFO}">
    <appender-ref ref="consola" />
  </root>
</configuration>
```

`m15/Niveles.java`

```java
import org.slf4j.LoggerFactory;
import java.util.List;

void main() {
    var log = LoggerFactory.getLogger("pedidos");
    log.info("servicio arrancado puerto={}", 8080);
    log.debug("carrito={}", List.of("A1", "A2"));
    log.warn("stock bajo sku={} quedan={}", "A1", 2);
    log.error("stock agotado sku={}", "A1");
}
```

```bash
java -cp "lib/*:." Niveles.java
echo "--- con NIVEL=DEBUG"
NIVEL=DEBUG java -cp "lib/*:." Niveles.java
```

```salida
INFO  pedidos - servicio arrancado puerto=8080
WARN  pedidos - stock bajo sku=A1 quedan=2
ERROR pedidos - stock agotado sku=A1
--- con NIVEL=DEBUG
INFO  pedidos - servicio arrancado puerto=8080
DEBUG pedidos - carrito=[A1, A2]
WARN  pedidos - stock bajo sku=A1 quedan=2
ERROR pedidos - stock agotado sku=A1
```

#### Comprueba que funciona

1. Ejecuta el bloque: la línea `DEBUG` solo sale la segunda vez.
2. **Rompe y comprueba · 2 min:** quita `lib/logback-classic.jar` del classpath. SLF4J avisa que no hay implementación y no imprime nada tuyo.

**Si no ves eso:** ejecuta desde la carpeta que contiene `logback.xml` y deja el `.` en el classpath.

### Tema 2: MDC: saber de qué petición es cada línea · Experto · 45 min

#### Explicación

Con muchas peticiones a la vez, «pago recibido» no sirve si no dice de qué pedido.

El **MDC** guarda pares clave y valor en el **hilo** actual. El patrón `%X{pedidoId}` los imprime en cada línea sin pasarlos a mano.

Los hilos de un *pool* se **reutilizan**: si no limpias, la siguiente petición hereda el id anterior. `try` con `MDC.putCloseable` limpia solo.

Un hilo nuevo no hereda el MDC.

#### Ejemplos

```animacion
jlog15-mdc
```

**Ejemplo 1 · Un hilo reutilizado**

El archivo de este tema cambia el patrón para incluir el MDC.

`m15/logback.xml`

```xml
<configuration>
  <statusListener class="ch.qos.logback.core.status.NopStatusListener" />
  <appender name="consola" class="ch.qos.logback.core.ConsoleAppender">
    <encoder><pattern>%-5level [%X{pedidoId:--}] %msg%n</pattern></encoder>
  </appender>
  <root level="${NIVEL:-INFO}">
    <appender-ref ref="consola" />
  </root>
</configuration>
```

`m15/Contexto.java`

```java
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import java.util.concurrent.Executors;

static final Logger log = LoggerFactory.getLogger("pedidos");

void main() throws Exception {
    try (var hilo = Executors.newSingleThreadExecutor()) {      // un solo hilo, siempre reutilizado
        log.info("mal: sin limpiar");
        hilo.submit(() -> { MDC.put("pedidoId", "P-1"); log.info("pago recibido"); }).get();
        hilo.submit(() -> log.info("tarea sin pedido")).get();
        hilo.submit(MDC::clear).get();

        log.info("bien: putCloseable");
        hilo.submit(() -> {
            try (var c = MDC.putCloseable("pedidoId", "P-2")) { log.info("pago recibido"); }
        }).get();
        hilo.submit(() -> log.info("tarea sin pedido")).get();
    }
}
```

```bash
java -cp "lib/*:." Contexto.java
```

```salida
INFO  [-] mal: sin limpiar
INFO  [P-1] pago recibido
INFO  [P-1] tarea sin pedido
INFO  [-] bien: putCloseable
INFO  [P-2] pago recibido
INFO  [-] tarea sin pedido
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y compara las dos líneas «tarea sin pedido».
2. Explica por qué el error es grave: un log atribuye una acción al pedido de otro cliente.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «MDC: saber de qué petición es cada línea», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `%X{pedidoId:--}` muestra `-` cuando no hay valor.

### Tema 3: Archivos, rotación y lo que no se registra · Experto · 45 min

#### Explicación

En un servidor los logs van a archivos que **rotan**: al llegar a un tamaño o a un día se empieza otro y se borran los viejos. Sin límite, llenan el disco.

En contenedores suele bastar la consola: la plataforma la recoge.

Pasa la excepción como **último argumento**, sin `{}`: Logback imprime la traza completa.

Nunca registres claves, tokens ni tarjetas. Lo que entra al log se copia a muchos sitios.

#### Ejemplos

```animacion
jlog15-archivo
```

**Ejemplo 1 · Un archivo con rotación**

`m15/logback.xml`

```xml
<configuration>
  <statusListener class="ch.qos.logback.core.status.NopStatusListener" />
  <appender name="archivo" class="ch.qos.logback.core.rolling.RollingFileAppender">
    <file>logs/app.log</file>
    <rollingPolicy class="ch.qos.logback.core.rolling.SizeAndTimeBasedRollingPolicy">
      <fileNamePattern>logs/app.%d{yyyy-MM-dd}.%i.log.gz</fileNamePattern>
      <maxFileSize>10MB</maxFileSize>
      <maxHistory>7</maxHistory>          <!-- días que se conservan -->
      <totalSizeCap>200MB</totalSizeCap>  <!-- tope de disco -->
    </rollingPolicy>
    <encoder><pattern>%-5level %msg%n</pattern></encoder>
  </appender>
  <root level="INFO">
    <appender-ref ref="archivo" />
  </root>
</configuration>
```

`m15/Archivo.java`

```java
import org.slf4j.LoggerFactory;

static String enmascarar(String tarjeta) {
    return "**** " + tarjeta.substring(tarjeta.length() - 4);
}

void main() {
    var log = LoggerFactory.getLogger("cobros");
    log.info("cobrando tarjeta={}", enmascarar("4111111111111111"));   // número de prueba
    try {
        throw new IllegalStateException("banco caído");
    } catch (IllegalStateException e) {
        log.error("cobro fallido pedido={}", "P-9", e);
    }
}
```

```bash
rm -rf logs
java -cp "lib/*:." Archivo.java
head -3 logs/app.log
grep -c "4111111111111111" logs/app.log
```

```salida
INFO  cobrando tarjeta=**** 1111
ERROR cobro fallido pedido=P-9
java.lang.IllegalStateException: banco caído
0
```

#### Comprueba que funciona

1. Ejecuta el bloque: la consola no muestra nada propio, todo fue al archivo, y el número completo aparece 0 veces.
2. **Rompe y comprueba · 2 min:** cambia el último `log.error` para usar `e.getMessage()` en un `{}`. Pierdes la traza y ya no sabes dónde falló.

**Si no ves eso:** los comentarios XML van entre `<!--` y `-->`.

## Autoevaluación del capítulo

```practica
id: j15-nivel-debug
pregunta: Con el nivel raíz en INFO, ¿cuántas líneas salen de log.debug, log.info y log.error?
texto: 2
paso: INFO imprime INFO y lo más grave.
paso: debug es menos grave y se descarta.
```

```practica
id: j15-mdc-limpiar
pregunta: ¿Por qué hay que limpiar el MDC en un pool de hilos?
opciones:
- [x] El hilo se reutiliza y arrastra el contexto
- Porque el MDC ocupa el disco
- Para que compile
solucion: La siguiente tarea heredaría el id.
paso: El MDC vive en el hilo.
paso: El pool no destruye el hilo.
```

## Qué sigue

En el [módulo 16](/curso/java/16) juntas todo el curso en la tienda final.
