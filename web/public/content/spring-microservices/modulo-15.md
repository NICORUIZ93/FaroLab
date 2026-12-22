# Módulo 15: Fitness Functions en CI con ArchUnit

**Objetivo:** automatizar las reglas de arquitectura de `reparto-ms` con **ArchUnit 1.4.1** sobre **Java 25** y **Spring Boot 4.2** para impedir en cada ejecución de CI que el dominio importe capas web o que un controlador salte al repositorio JPA, verificando en vivo una violación real provocada.

**Vienes de:** [Módulo 14: Decisiones de arquitectura (ADR) y diagramas C4 en Git](/curso/spring-microservices/14).

**Sigues con:** [Módulo 16: FinOps en microservicios: Right-Sizing y Tail Sampling](/curso/spring-microservices/16).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En un equipo de varios desarrolladores, documentar en una wiki que «el paquete `domain` no debe depender de Spring Web» no evita que alguien importe `@RestController` en una entidad durante una entrega urgente. Sin verificación automática, las arquitecturas limpias se degradan en silencio hasta formar código acoplado.

Una **Fitness Function** arquitectónica es una prueba automatizada de JUnit 5 que inspecciona el bytecode compilado del proyecto y falla el build en segundos si alguien viola las fronteras entre paquetes.

#### Ejemplos

**Recorrido interactivo — del acoplamiento silencioso a reglas verificadas en CI con ArchUnit:**

```animacion
ms13-archunit
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `archunit-junit5:1.4.1` | Analiza bytecode Java 25 (`major version 69`) desde JUnit 5 | Versiones anteriores fallan al leer clases compiladas con JDK 25 |
| `@AnalyzeClasses(packages = ...)` | Define el paquete raíz real a inspeccionar (`co.reparto.pedidos`) | ArchUnit no encuentra clases o evalúa reglas vacías (`failOnEmptyShould`) |
| Reglas `@ArchTest` en CI | Bloquean el Pull Request apenas aparece un `import` prohibido | Los controladores terminan inyectando repositorios JPA directamente |

```bash
./gradlew compileTestJava
```

```salida
> Task :compileTestJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Confirma en qué paquete raíz vive tu microservicio (`co.reparto.pedidos`) y la estructura de subpaquetes (`..domain..`, `..application..`, `..web..`).
2. Verifica que `build.gradle.kts` separa pruebas de dominio sin requerir Docker para correr ArchUnit.
3. **Si no ves eso:** revisa tus carpetas en `src/main/java/co/reparto/pedidos/`.

---

### Tema 2: Configurar ArchUnit 1.4.1 en Java 25 y paquetes de `reparto-ms` · Experto · 20 min

#### Explicación

ArchUnit lee directamente los archivos `.class` compilados usando ASM embebido. En proyectos con **Java 25** (`class file major version 69`), necesitas al menos **`com.tngtech.archunit:archunit-junit5:1.4.1`** en `testImplementation`.

Además, ArchUnit falla por defecto si una regla `noClasses().that()...` no encuentra ninguna clase candidata en el paquete (`failOnEmptyShould`), protegiéndote contra errores tipográficos en el nombre del paquete.

#### Ejemplos

**Recorrido interactivo — configurar `build.gradle.kts` compatible con Java 25:**

```animacion
ms13-archunit
```

**Archivo — `pedidos-service/build.gradle.kts` (bloque de dependencias)**

```kotlin
dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-jackson")

    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    // ArchUnit verifica en CI las reglas entre paquetes sin arrancar contexto Spring ni BD
    testImplementation("com.tngtech.archunit:archunit-junit5:1.4.1")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
```

```bash
./gradlew dependencies --configuration testCompileClasspath | grep archunit
```

```salida
\--- com.tngtech.archunit:archunit-junit5:1.4.1
```

#### Comprueba que funciona

1. Añade `testImplementation("com.tngtech.archunit:archunit-junit5:1.4.1")` en `build.gradle.kts`. **Debes ver:** la dependencia resuelta en `testCompileClasspath`.
2. Comprueba que tu carpeta `src/main/java/co/reparto/pedidos/domain` contiene al menos una clase (`PedidoEntidad.java` u `OutboxEvent.java`).
3. **Si no ves eso:** ejecuta `./gradlew --refresh-dependencies` para descargar la versión `1.4.1`.

---

### Tema 3: Regla 1: el dominio no depende de la capa web · Experto · 20 min

#### Explicación

El paquete `..domain..` concentra las entidades y reglas de negocio de `reparto-ms`. Nunca debe conocer controladores HTTP (`..web..`) ni anotaciones de Spring Web (`org.springframework.web..`), para que el dominio sea fácil de probar y evolucione sin depender de HTTP.

Con `noClasses().that().resideInAPackage("..domain..").should().dependOnClassesThat().resideInAnyPackage("..web..", "org.springframework.web..")`, JUnit 5 verifica esa frontera en cada compilación.

#### Ejemplos

**Recorrido interactivo — proteger `..domain..` con `ArchitectureFitnessTest`:**

```animacion
ms13-archunit
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Web["..web.. (Controllers)"] --> App["..application.. (Services)"]
  App --> Dom["..domain.. (Reglas puras)"]
  Arch["ArchUnit en CI"] -.->|"Falla si domain importa web"| Dom
```

**Archivo — `src/test/java/co/reparto/pedidos/ArchitectureFitnessTest.java`**

```java
package co.reparto.pedidos;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "co.reparto.pedidos")
class ArchitectureFitnessTest {

    // Protege el núcleo de dominio contra acoplamientos con controladores o tipos HTTP
    @ArchTest
    static final ArchRule dominioSinDependenciasWeb =
            noClasses().that().resideInAPackage("..domain..")
                    .should().dependOnClassesThat()
                    .resideInAnyPackage("..web..", "org.springframework.web..");
}
```

```bash
./gradlew test --tests co.reparto.pedidos.ArchitectureFitnessTest
```

```salida
ArchitectureFitnessTest > dominioSinDependenciasWeb PASSED

BUILD SUCCESSFUL in 8s
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test --tests co.reparto.pedidos.ArchitectureFitnessTest`. **Debes ver:** `dominioSinDependenciasWeb PASSED`.
2. Confirma que la prueba corre en pocos segundos sin arrancar bases de datos ni contenedores.
3. **Si no ves eso:** revisa que `@AnalyzeClasses(packages = "co.reparto.pedidos")` coincide exactamente con tu paquete base.

---

### Tema 4: Regla 2: los controladores no saltan al repositorio JPA · Experto · 20 min

#### Explicación

Otro atajo frecuente que rompe la arquitectura en capas ocurre cuando un controlador REST inyecta directamente un `JpaRepository` saltándose la capa `..application..`. Eso dispersa transacciones, auditoría y validaciones de seguridad entre endpoints HTTP.

Escribimos una segunda Fitness Function (`CapasFitnessTest`) que prohíbe a toda clase en `..web..` depender de clases asignables a `org.springframework.data.repository.Repository`.

#### Ejemplos

**Recorrido interactivo — bloquear acceso directo a JPA desde controladores:**

```animacion
ms13-archunit
```

**Archivo — `src/test/java/co/reparto/pedidos/CapasFitnessTest.java`**

```java
package co.reparto.pedidos;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "co.reparto.pedidos")
class CapasFitnessTest {

    // Obliga a pasar por ..application.. para no saltar transacciones, reglas ni auditoría
    @ArchTest
    static final ArchRule controladoresNoUsanRepositorios =
            noClasses().that().resideInAPackage("..web..")
                    .should().dependOnClassesThat()
                    .areAssignableTo(org.springframework.data.repository.Repository.class);
}
```

```bash
./gradlew test
```

```salida
ArchitectureFitnessTest > dominioSinDependenciasWeb PASSED
CapasFitnessTest > controladoresNoUsanRepositorios PASSED
BUILD SUCCESSFUL in 3s
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test`. **Debes ver:** ambas reglas (`dominioSinDependenciasWeb` y `controladoresNoUsanRepositorios`) en verde (`PASSED`).
2. Verifica que `PatronesLiveController` solo recibe `PatronesLiveService` y nunca `PedidoRepo` ni `OutboxRepo`.
3. **Si no ves eso:** mueve cualquier consulta JPA directa desde tu controlador hacia un servicio `@Transactional` en `..application..`.

---

### Tema 5: Prueba en caliente: provocar una violación real con `Infractora.java` · Experto · 25 min

#### Explicación

Una regla de arquitectura en la que nunca viste un fallo real no te da confianza. Probemos en vivo qué ocurre cuando alguien crea una clase `Infractora.java` dentro de `co.reparto.pedidos.domain` anotada con `@RestController`: Java compila perfectamente, pero al ejecutar `./gradlew test`, ArchUnit detiene el build con el nombre exacto del archivo y la clase infractora.

#### Ejemplos

**Recorrido interactivo — provocar la falla en vivo y restaurar la arquitectura:**

```animacion
ms13-archunit
```

```bash
# 1. Crear una clase infractora temporal dentro de ..domain..
cat > src/main/java/co/reparto/pedidos/domain/Infractora.java <<'EOF'
package co.reparto.pedidos.domain;

import org.springframework.web.bind.annotation.RestController;

@RestController
public class Infractora {
}
EOF

# 2. Ejecutar la suite en vivo (verás el rechazo exacto de ArchUnit)
./gradlew test --no-daemon

# 3. Limpiar la clase infractora y volver a verde
rm src/main/java/co/reparto/pedidos/domain/Infractora.java
./gradlew test --no-daemon
```

```salida
> Task :test FAILED
ArchitectureFitnessTest > dominioSinDependenciasWeb FAILED
CapasFitnessTest > controladoresNoUsanRepositorios PASSED
BUILD FAILED in 3s

java.lang.AssertionError: Architecture Violation [Priority: MEDIUM] - Rule 'no classes that reside in a package '..domain..' should depend on classes that reside in any package ['..web..', 'org.springframework.web..']' was violated (1 times):
Class <co.reparto.pedidos.domain.Infractora> is annotated with <org.springframework.web.bind.annotation.RestController> in (Infractora.java:0)

--- Tras eliminar Infractora.java ---
ArchitectureFitnessTest > dominioSinDependenciasWeb PASSED
CapasFitnessTest > controladoresNoUsanRepositorios PASSED
BUILD SUCCESSFUL in 3s
```

#### Comprueba que funciona

1. Crea `Infractora.java` temporalmente en `domain/` y ejecuta `./gradlew test`. **Debes ver:** el diagnóstico exacto con `Class <co.reparto.pedidos.domain.Infractora>`.
2. Elimina `Infractora.java` y vuelve a correr `./gradlew test`. **Debes ver:** `BUILD SUCCESSFUL` con ambas reglas en `PASSED`.
3. **Si no ves eso:** revisa que la clase temporal está bajo `src/main/java/co/reparto/pedidos/domain/` para que coincida con `"..domain.."`.

---

### Tema 6: El error más común: usar ArchUnit 1.4.0 en Java 25 (`major version 69`) · Experto · 15 min

#### Explicación

Si usas `archunit-junit5:1.4.0` (o inferior) en un proyecto compilado con **Java 25**, verás un error confuso: ArchUnit imprime advertencias `Unsupported class file major version 69`, omite silenciosamente todas las clases `.class` de tu proyecto y termina fallando porque la regla no evaluó ninguna clase (`failed to check any classes`).

La solución es directa: actualizar a **`archunit-junit5:1.4.1`** o superior, que actualiza el lector de bytecode ASM para soportar Java 25.

#### Ejemplos

**Recorrido interactivo — diagnosticar `Unsupported class file major version 69`:**

```animacion
ms13-archunit
```

```bash
# Error observado al usar archunit-junit5:1.4.0 con JDK 25:
# java.lang.IllegalArgumentException: Unsupported class file major version 69
# Rule '...domain..' failed to check any classes.

# Solución en build.gradle.kts: archunit-junit5:1.4.1
./gradlew test --tests "*FitnessTest"
```

```salida
ArchitectureFitnessTest > dominioSinDependenciasWeb PASSED
CapasFitnessTest > controladoresNoUsanRepositorios PASSED
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Revisa los reportes XML en `build/test-results/test/` si alguna vez ves `failed to check any classes`.
2. Confirma que `build.gradle.kts` fija `archunit-junit5:1.4.1` o superior para tu toolchain Java 25.
3. **Si no ves eso:** revisa en `JAVA_HOME` con qué JDK está compilando Gradle tus archivos `.class`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `PatronesLiveController` agregas temporalmente un campo `private OutboxRepo repo;` sin ni siquiera usarlo en un método, ¿lo aprobará el compilador y qué dirá `CapasFitnessTest`?
2. **Comprueba:** Java compila limpio, pero `controladoresNoUsanRepositorios` falla señalando exactamente la dependencia hacia `OutboxRepo`; quita el campo para restaurar el verde.

**Para ir más allá:** consulta la guía oficial de [ArchUnit User Guide](https://www.archunit.org/userguide/html/000_Index.html).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms15-fitness
pregunta: Una "fitness function" en CI (con ArchUnit) es...
opciones:
- Una prueba de rendimiento
- [x] Una prueba automática que verifica que la arquitectura cumple sus reglas (p. ej. dependencias permitidas)
- Un test de UI
- Un script de despliegue
pista: Mide que el diseño siga "en forma".
paso: Las reglas de arquitectura se violan con el tiempo si nadie las vigila.
paso: Una fitness function las comprueba en CI y falla si se rompen.
```

```practica
id: ms15-archunit
pregunta: ¿Qué podría verificar una regla de ArchUnit en microservicios?
opciones:
- Que la base de datos sea rápida
- [x] Que el dominio no importe clases de infraestructura (p. ej. de JPA o web)
- Que el JSON sea válido
- Que el servidor esté encendido
pista: Reglas sobre qué paquete puede depender de cuál.
paso: ArchUnit inspecciona las dependencias entre paquetes.
paso: Puede prohibir que el dominio dependa de infraestructura.
```
