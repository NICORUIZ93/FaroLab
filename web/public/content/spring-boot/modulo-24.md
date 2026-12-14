# Módulo 24: Productividad y criterio corporativo con Lombok (y contraste con records)

**Objetivo:** dominar **Project Lombok 1.18.42** sobre **OpenJDK 25** y **Spring Boot 4.2** con criterio profesional: entender cuándo usar **`record`** nativo del lenguaje frente a Lombok, configurar correctamente `compileOnly` + `annotationProcessor`, aprovechar anotaciones seguras (`@Slf4j`, `@RequiredArgsConstructor`, `@Builder`), evitar la trampa de `@Data` en entidades JPA y comprobar el bytecode real generado con `javap`.

## Aprende construyendo

### Tema 1: Por qué Lombok sigue en repos corporativos y cuándo preferir record de Java 25 · Experto · 20 min

#### Explicación

Mucha gente pregunta por qué en proyectos nuevos ya no todo usa Lombok, mientras que al entrar a trabajar en una empresa casi todos los repositorios Spring Boot lo incluyen. Ambos hechos son ciertos y tienen una explicación técnica precisa:

- Para **DTOs inmutables** (`CrearPedidoRequest`, `PedidoResponse`), **Java 16–25 ya resuelve el problema nativamente con `record`**, sin depender de ningún procesador de anotaciones ni hacks del compilador.
- Sin embargo, **`record` NO reemplaza** otras comodidades muy presentes en proyectos corporativos: generar el campo `log` (`@Slf4j`), generar el constructor de inyección de dependencias (`@RequiredArgsConstructor`) o construir objetos internos complejos con valores opcionales (`@Builder`).

#### Ejemplos

```animacion
sb24-lombok-record
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TB
  Q{"¿Qué clase estás escribiendo?"} -->|"DTO de entrada/salida API"| Rec["Usa record nativo de Java 25 (cero Lombok)"]
  Q -->|"Servicio o Controller Spring"| Svc["Usa Lombok seguro: @Slf4j + @RequiredArgsConstructor"]
  Q -->|"Entidad JPA (@Entity)"| Ent["@Getter + constructor vacío (NUNCA @Data)"]
```

**Entiende cada pieza antes de programar:**

| Caso de uso | Herramienta elegida | Motivo técnico |
|---|---|---|
| `CrearPedidoRequest` / `PedidoResponse` | `record` nativo de Java 25 | Inmutable por diseño, compatible con Jackson/OpenAPI sin Lombok |
| `PedidoService` / `PedidoController` | `@Slf4j` + `@RequiredArgsConstructor` | Evita repetir `LoggerFactory` y constructores de dependencias `final` |
| `PedidoInterno` | `@Getter` + `@Builder` | Construcción fluida sin exponer setters mutables |

```java
// 1) DTO HTTP: usa `record` nativo de Java 25 (Lombok aquí sería redundante)
public record CrearPedidoRequest(String cliente, long totalCentavos) {
}

// 2) Servicio de negocio: Lombok seguro evita boilerplate manteniendo código limpio
@Slf4j                   // Genera: private static final Logger log = LoggerFactory.getLogger(PedidoService.class);
@Service                 // Registra el bean en el ApplicationContext de Spring
@RequiredArgsConstructor // Genera el constructor único con cada campo `final` para inyección automática
public class PedidoService {
    private final PedidoMapper mapper;
}
```

```bash
./gradlew check
```

```salida
> Task :compileJava
> Task :test
> Task :check
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Revisa `CrearPedidoRequest.java` y `PedidoResponse.java`: confirma que no importan nada de `lombok.*`.
2. Revisa `PedidoService.java`: confirma que usa `@Slf4j` y `@RequiredArgsConstructor`.
3. **Rompe y comprueba · 2 min:** quita `final` de `private final PedidoMapper mapper;` en `PedidoService.java` y observa al compilar cómo `@RequiredArgsConstructor` deja de incluirlo en el constructor, provocando `NullPointerException` en tiempo de ejecución. Restaura `final`.

---

### Tema 2: Configurar Lombok 1.18.42+ en Gradle con compileOnly y annotationProcessor · Experto · 20 min

#### Explicación

Lombok actúa exclusivamente en **tiempo de compilación** (*annotation processing*) modificando el árbol sintáctico antes de generar el `.class`. Por eso en Gradle se cometen dos errores críticos: declararlo con `implementation` (empaquetaría 2 MB innecesarios en tu JAR final) o usar versiones anteriores a `1.18.40` sobre **Java 25** (fallan contra las APIs internas de `javac`).

La configuración corporativa exacta usa `org.projectlombok:lombok:1.18.42` tanto en **`compileOnly` + `annotationProcessor`** como en **`testCompileOnly` + `testAnnotationProcessor`** para que los tests también puedan usar `@Slf4j` o builders.

#### Ejemplos

```animacion
sb24-lombok-gradle
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `compileOnly("org.projectlombok:lombok:1.18.42")` | Permite compilar anotaciones `@Slf4j`/`@Builder` sin meter el JAR en producción | Sin `compileOnly` el código no compila; con `implementation` engorda el fat-JAR |
| `annotationProcessor("org.projectlombok:lombok:1.18.42")` | Activa el procesador dentro de `javac` en OpenJDK 25 | Las anotaciones se ignoran y faltan constructores y variable `log` |
| `testCompileOnly` + `testAnnotationProcessor` | Habilita Lombok también dentro de `src/test/java` | Fallan las pruebas si usan anotaciones Lombok propias |

**Bloque comentado en `build.gradle.kts`:**

```kotlin
val lombokVersion = "1.18.42" // Versión mínima recomendada >= 1.18.40 para compatibilidad total con Java 25

dependencies {
    // Solo disponible al compilar código principal (no viaja en el bootJar de producción)
    compileOnly("org.projectlombok:lombok:$lombokVersion")
    // Ejecuta la generación de constructores, getters y log durante javac
    annotationProcessor("org.projectlombok:lombok:$lombokVersion")

    // Misma configuración explícita para que JUnit pueda usar anotaciones Lombok en pruebas
    testCompileOnly("org.projectlombok:lombok:$lombokVersion")
    testAnnotationProcessor("org.projectlombok:lombok:$lombokVersion")
}
```

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew compileJava` con OpenJDK 25 y confirma compilación limpia.
2. Verifica con `jar tf build/libs/reparto-corporativo-0.0.1-SNAPSHOT.jar | grep lombok || echo "Sin lombok en runtime"` que Lombok **no** quedó empaquetado dentro del JAR ejecutable.
3. **Rompe y comprueba · 2 min:** comenta temporalmente `annotationProcessor("org.projectlombok:lombok:1.18.42")` dejando solo `compileOnly`, ejecuta `./gradlew compileJava --rerun-tasks` y observa cómo `javac` falla diciendo `cannot find symbol: variable log`. Restaura la línea.

---

### Tema 3: Anotaciones seguras en servicios: @Slf4j, @RequiredArgsConstructor y @Builder · Experto · 25 min

#### Explicación

Entre las decenas de anotaciones de Lombok, tres brillan en proyectos Spring Boot sin ocultar efectos peligrosos:
1. **`@Slf4j`:** inyecta el logger estándar SLF4J `log`, listo para `log.info(...)` o `log.warn(...)`.
2. **`@RequiredArgsConstructor`:** genera un constructor exactamente con todos los atributos `final` (y `@NonNull`). Como Spring Boot inyecta automáticamente cuando una clase tiene un único constructor, te ahorras escribir constructores gigantes al inyectar servicios y repositorios.
3. **`@Builder`:** implementa un constructor fluido limpio (`PedidoInterno.builder().id(...).build()`) muy útil en modelos internos con varios campos.

#### Ejemplos

```animacion
sb24-lombok-seguras
```

**Archivo comentado — `src/main/java/co/reparto/corp/PedidoService.java`:**

```java
package co.reparto.corp;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.concurrent.atomic.AtomicLong;

/**
 * Servicio de aplicación que combina @Slf4j y @RequiredArgsConstructor (ambas seguras en Spring).
 * Lombok genera un único constructor con todos los campos `final`, que Spring inyecta sin @Autowired.
 */
@Slf4j                   // Crea `private static final Logger log = LoggerFactory.getLogger(PedidoService.class);`
@Service                 // Registra este servicio como bean de negocio en Spring
@RequiredArgsConstructor // Genera `public PedidoService(PedidoMapper mapper)`
public class PedidoService {

    // Al ser `final`, entra automáticamente en el constructor generado y queda inmutable
    private final PedidoMapper mapper;

    // Inicializado en línea: NO es parámetro del constructor porque ya tiene valor inicial
    private final AtomicLong secuencia = new AtomicLong(1L);

    /**
     * Registra un pedido en memoria y retorna el DTO mapeado con moneda corporativa.
     */
    public PedidoResponse crear(CrearPedidoRequest request) {
        // @Builder en PedidoInterno evita constructores con 4 argumentos difíciles de leer
        PedidoInterno interno = PedidoInterno.builder()
                .id(secuencia.getAndIncrement())
                .cliente(request.cliente())
                .totalCentavos(request.totalCentavos())
                .estado("CREADO")
                .build();

        PedidoResponse respuesta = mapper.aResponse(interno);
        log.info("Pedido corporativo creado id={} moneda={} total={}",
                respuesta.id(), respuesta.moneda(), respuesta.totalCentavos());
        return respuesta;
    }
}
```

```bash
curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos -H "Content-Type: application/json" -d '{"cliente":"Ana Gómez","totalCentavos":18500}'
```

```salida
INFO --- co.reparto.corp.PedidoService : Pedido corporativo creado id=1 moneda=COP total=18500
```

#### Comprueba que funciona

1. Observa cómo `secuencia` (`final` ya inicializado) **no** entra al constructor generado, mientras `mapper` (`final` sin inicializar) **sí** entra para que Spring lo inyecte.
2. Verifica en los logs en vivo el mensaje de `@Slf4j` con el nombre exacto de clase `co.reparto.corp.PedidoService`.
3. **Rompe y comprueba · 2 min:** añade un campo `private final String claveOpcional = "abc";` vs `private final String otraDependencia;` y observa con el compilador cuál exige que Spring aporte un bean.

---

### Tema 4: La trampa mortal: por qué nunca poner @Data en una @Entity JPA · Experto · 25 min

#### Explicación

La razón número uno por la que muchos desarrolladores rechazan Lombok es haber puesto **`@Data`** encima de una entidad JPA (`@Entity`). `@Data` equivale a `@Getter` + `@Setter` + **`@ToString`** + **`@EqualsAndHashCode`** + `@RequiredArgsConstructor`, y las dos resaltadas causan desastres en Hibernate:

1. **`@ToString` automático** incluye relaciones `@OneToMany` o `@ManyToOne(fetch = LAZY)`. En cuanto imprimes el objeto en un `log.info("{}", pedido)` fuera de sesión, dispara `LazyInitializationException` o consultas N+1 ocultas.
2. **`@EqualsAndHashCode` por todos los campos o por `id`** cambia el `hashCode()` en cuanto Hibernate asigna el `@Id` en la base de datos: si guardaste la entidad en un `Set` antes de `persist()`, nunca vuelve a encontrarse.

En clases JPA usa solo `@Getter` / `@Setter` específicos o escribe `equals`/`hashCode` manualmente sobre una clave de negocio natural. En objetos internos fuera de JPA como `PedidoInterno`, `@Getter` + `@Builder` es seguro y explícito.

#### Ejemplos

```animacion
sb24-lombok-entity
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Data["@Data sobre @Entity"] -->|"Genera @ToString"| LazyErr["Recorre relaciones LAZY -> LazyInitializationException"]
  Data -->|"Genera @EqualsAndHashCode"| HashErr["id null antes de persist -> rompe HashSet"]
```

**Archivo comentado — `src/main/java/co/reparto/corp/PedidoInterno.java`:**

```java
package co.reparto.corp;

import lombok.Builder;
import lombok.Getter;

/**
 * Modelo interno de pedido construido con Lombok seguro (@Getter + @Builder).
 * Evitamos @Data aquí: si luego se convierte en @Entity JPA, @ToString/@EqualsAndHashCode
 * generados automáticamente romperían relaciones LAZY y proxies de Hibernate.
 */
@Getter  // Solo genera getters limpios (sin setters mutables, ni equals/toString peligrosos)
@Builder // Habilita PedidoInterno.builder().id(...).cliente(...).build()
public class PedidoInterno {

    private final Long id;
    private final String cliente;
    private final long totalCentavos;
    private final String estado;
}
```

```bash
./gradlew test
```

```salida
> Task :test
BUILD SUCCESSFUL (PedidoMapperTest en verde con PedidoInterno.builder())
```

#### Comprueba que funciona

1. Confirma en `PedidoInterno.java` que solo lleva `@Getter` y `@Builder` (cero `@Data`).
2. Comprueba en cualquier `@Entity` de capítulos anteriores (Módulo 4) que si añadimos Lombok allí, se excluyen relaciones `@OneToMany` con `@ToString.Exclude` o se omite `@Data`.
3. **Rompe y comprueba · 2 min:** en un `HashSet<Pedido>` con `@Data`, agrega un objeto con `id = null`, cambia luego `id = 1L` y comprueba `set.contains(pedido)` devolviendo `false`.

---

### Tema 5: Prueba en caliente: inspeccionar el bytecode con javap y ejecutar bootRun + curl · Experto · 25 min

#### Explicación

Para quitar todo halo de "magia oscura" alrededor de Lombok, usamos **`javap -p`** (el desensamblador oficial del JDK) sobre el archivo compilado `PedidoService.class`. Ahí compruebas con tus propios ojos que no existe ninguna dependencia de Lombok en runtime: lo único que existe dentro del bytecode es Java estándar (`private static final Logger log` y el constructor `PedidoService(PedidoMapper)`).

#### Ejemplos

```animacion
sb24-lombok-javap
```

```bash
./gradlew check
/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home/bin/javap -p build/classes/java/main/co/reparto/corp/PedidoService.class
```

```salida
Compiled from "PedidoService.java"
public class co.reparto.corp.PedidoService {
  private static final org.slf4j.Logger log;
  private final co.reparto.corp.PedidoMapper mapper;
  private final java.util.concurrent.atomic.AtomicLong secuencia;
  public co.reparto.corp.PedidoResponse crear(co.reparto.corp.CrearPedidoRequest);
  public co.reparto.corp.PedidoService(co.reparto.corp.PedidoMapper);
  static {};
}
```

#### Comprueba que funciona

1. Ejecuta `./gradlew compileJava` y luego `javap -p build/classes/java/main/co/reparto/corp/PedidoService.class`.
2. Confirma las dos firmas generadas por Lombok (`log` y el constructor con `PedidoMapper`).
3. **Rompe y comprueba · 2 min:** agrega temporalmente `@AllArgsConstructor` junto a `@RequiredArgsConstructor` o quita `private final`, recompila y vuelve a correr `javap -p` para ver exactamente cómo cambian los constructores dentro del `.class`. Restaura el estado original.

---

## Taller 24: Lombok seguro inspeccionado en bytecode y en vivo

**Objetivo:** verificar Lombok `1.18.42` junto a OpenJDK 25 y Spring Boot 4.2, inspeccionar el bytecode real con `javap` y observar los logs de `@Slf4j` en vivo durante una petición `curl`.

```bash
./gradlew check
javap -p build/classes/java/main/co/reparto/corp/PedidoService.class
java -jar build/libs/reparto-corporativo-0.0.1-SNAPSHOT.jar
curl -sS -i -X POST http://127.0.0.1:18090/api/pedidos -H "Content-Type: application/json" -d '{"cliente":"Ana Gómez","totalCentavos":18500}'
```

```salida
private static final org.slf4j.Logger log;
public co.reparto.corp.PedidoService(co.reparto.corp.PedidoMapper);
INFO --- co.reparto.corp.PedidoService : Pedido corporativo creado id=1 moneda=COP total=18500
```

**Para ir más allá:** consulta la documentación oficial de [Project Lombok Features](https://projectlombok.org/features/) y las advertencias oficiales para entidades JPA.
