# Módulo 5: Construcción de proyectos con Gradle (y contraste con Maven)

**Objetivo:** organizar el código de **Tienda Aurora** en un proyecto multi-módulo real con **Gradle 9** (`Kotlin DSL`) y **Java 25**, garantizar compilaciones reproducibles con `./gradlew`, ejecutar la aplicación en caliente desde la terminal y comprender la equivalencia exacta frente a **Maven** (`pom.xml`).

**Vienes de:** [Módulo 4: Archivos, fechas, dinero y texto con la librería estándar](/curso/java/4).

**Sigues con:** [Módulo 6: Pruebas unitarias modernas con JUnit 5](/curso/java/6).

**Si usas Mac:** al pegar comandos, la Terminal no ignora lo que va después de `#` y lo trata como parte del comando. Antes de empezar, ejecuta `setopt interactivecomments` en cada ventana que abras; así los comentarios no se ejecutan.

## Aprende construyendo

### Tema 1: Estructura estándar de proyecto y build.gradle.kts desde cero · Integración · 60 min

#### Explicación

En los módulos anteriores compilabas archivos sueltos con `javac MiClase.java`. En un proyecto real con decenas de clases, librerías externas y pruebas automáticas, ese enfoque se vuelve ingobernable: necesitas una herramienta de construcción (*build tool*) que descubra fuentes, resuelva dependencias, compile con la versión exacta del JDK y empaquete entregables reproducibles.

Gradle sigue la convención de directorios estándar de Java: el código de producción vive en `src/main/java` y los recursos (archivos de configuración o plantillas) en `src/main/resources`. Con el archivo **`build.gradle.kts`** (escrito en Kotlin tipado, con autocompletado en tu IDE) declaras el plugin `java-library`, el repositorio `mavenCentral()` y un bloque **`java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }`** para que el proyecto compile siempre con Java 25 aunque el sistema tenga otro JDK predeterminado.

#### Ejemplos

```animacion
j05-gradle-estructura
```

[Laboratorio visual interactivo: Anatomía de Gradle y herramientas de build](/visuals/temas/java/modulo-8-build-tools.html)

- **`java.toolchain(25)`:** garantiza compilar y probar con OpenJDK 25 sin depender del `PATH` local.

**Archivo — `dominio/build.gradle.kts`:**

```kotlin
plugins {
    // java-library habilita compilación, JAR y visibilidad explícita api vs implementation
    `java-library`
}

group = "com.aurora"
version = "1.0.0"

repositories {
    // Origen estándar donde Gradle descarga JUnit 5 y Mockito
    mavenCentral()
}

java {
    // Fija Java 25 aunque el equipo o servidor CI tenga otro JDK en PATH
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

dependencies {
    // BOM alinea versiones compatibles entre módulos de JUnit 5
    testImplementation(platform("org.junit:junit-bom:5.12.1"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
    testImplementation("org.mockito:mockito-core:5.24.0")
    testImplementation("org.mockito:mockito-junit-jupiter:5.24.0")
}

tasks.test {
    // Obligatorio en Gradle para descubrir y correr @Test de JUnit 5
    useJUnitPlatform()
}
```

**Archivo — `settings.gradle.kts`**, en la raíz `tienda-aurora/`. Le dice a Gradle qué carpetas son parte del proyecto (en el tema 3 se suma `:app`):

```kotlin
rootProject.name = "tienda-aurora"

include(":dominio")
```

**Las clases del dominio.** Son las reglas de la tienda, y los módulos 6 y 7 las prueban. Escríbelas todas; juntas forman el proyecto que vas a compilar. La número once, `ProcesadorPedido.java`, la copias en el tema 3.

`dominio/src/main/java/com/aurora/dominio/Producto.java`

```java
package com.aurora.dominio;

// precioCentavos: dinero en long, sin decimales (módulo 0)
public record Producto(String sku, String nombre, long precioCentavos) {
}
```

`dominio/src/main/java/com/aurora/dominio/LineaPedido.java`

```java
package com.aurora.dominio;

public record LineaPedido(Producto producto, int cantidad) {
}
```

`dominio/src/main/java/com/aurora/dominio/Recibo.java`

```java
package com.aurora.dominio;

public record Recibo(String referenciaPago, String correoCliente, long totalCentavos) {
}
```

`dominio/src/main/java/com/aurora/dominio/SinStockException.java`

```java
package com.aurora.dominio;

// Error de negocio con sus datos, para que quien lo atrape no tenga que leer el texto
public class SinStockException extends RuntimeException {
    private final String sku;
    private final int solicitado;
    private final int disponible;

    public SinStockException(String sku, int solicitado, int disponible) {
        super("Sin stock para " + sku + ": pediste " + solicitado + ", disponible " + disponible);
        this.sku = sku;
        this.solicitado = solicitado;
        this.disponible = disponible;
    }

    public String getSku() { return sku; }
    public int getSolicitado() { return solicitado; }
    public int getDisponible() { return disponible; }
}
```

`dominio/src/main/java/com/aurora/dominio/PagoRechazadoException.java`

```java
package com.aurora.dominio;

public class PagoRechazadoException extends RuntimeException {
    public PagoRechazadoException(String mensaje) {
        super(mensaje);
    }
}
```

`dominio/src/main/java/com/aurora/dominio/PasarelaPago.java`

```java
package com.aurora.dominio;

// Interfaz: el dominio pide cobrar, sin saber qué banco lo hace
public interface PasarelaPago {
    String cobrar(String correo, long montoCentavos);
}
```

`dominio/src/main/java/com/aurora/dominio/NotificadorCliente.java`

```java
package com.aurora.dominio;

public interface NotificadorCliente {
    void enviarRecibo(Recibo recibo);
}
```

`dominio/src/main/java/com/aurora/dominio/InventarioMemoria.java`

```java
package com.aurora.dominio;

import java.util.HashMap;
import java.util.Map;

public class InventarioMemoria {
    private final Map<String, Integer> existencias = new HashMap<>();

    // merge suma a lo que ya había; si el SKU es nuevo, lo crea
    public void registrarStock(String sku, int unidades) {
        existencias.merge(sku, unidades, Integer::sum);
    }

    public int consultarStock(String sku) {
        return existencias.getOrDefault(sku, 0);
    }

    public void descontarStock(String sku, int unidades) {
        int disponible = consultarStock(sku);
        if (unidades > disponible) {
            throw new SinStockException(sku, unidades, disponible);
        }
        existencias.put(sku, disponible - unidades);
    }
}
```

`dominio/src/main/java/com/aurora/dominio/CalculadoraPedido.java`

```java
package com.aurora.dominio;

import java.util.List;

public class CalculadoraPedido {
    public long calcularSubtotal(List<LineaPedido> lineas) {
        if (lineas == null || lineas.isEmpty()) {
            throw new IllegalArgumentException("El pedido debe tener al menos una línea");
        }
        return lineas.stream()
                .mapToLong(l -> l.producto().precioCentavos() * l.cantidad())
                .sum();
    }

    // AURORA10 descuenta 10 %, VIP20 20 %; cualquier otro cupón (o ninguno) no descuenta
    public long aplicarCupon(long subtotal, String cupon) {
        int porcentaje = switch (cupon == null ? "" : cupon) {
            case "AURORA10" -> 10;
            case "VIP20" -> 20;
            default -> 0;
        };
        return subtotal - subtotal * porcentaje / 100;
    }

    // IVA del 19 %, redondeado al centavo más cercano (el + 50 hace el redondeo)
    public long calcularTotalConIva(long base) {
        return (base * 119 + 50) / 100;
    }
}
```

`dominio/src/main/java/com/aurora/dominio/ValidadorSku.java`

```java
package com.aurora.dominio;

public class ValidadorSku {
    // Tres letras mayúsculas, un guion y tres números: CAF-001
    public static boolean esValido(String sku) {
        return sku != null && sku.matches("[A-Z]{3}-[0-9]{3}");
    }
}
```

```bash
gradle :dominio:compileJava
```

```salida
> Task :dominio:compileJava
> Task :dominio:classes

BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Crea `settings.gradle.kts`, `dominio/build.gradle.kts` y los diez archivos `.java` de arriba, y ejecuta `gradle :dominio:compileJava` desde `tienda-aurora/`. Debes ver: `BUILD SUCCESSFUL`.
2. **Rompe y comprueba · 2 min:** renombra la carpeta `dominio/src/main/java` a `dominio/src/fuente` y ejecuta `gradle :dominio:compileJava --rerun-tasks`. Debes ver: `> Task :dominio:compileJava NO-SOURCE`, porque Gradle solo busca código en `src/main/java`. Devuélvele su nombre.

---

### Tema 2: Wrapper reproducible (./gradlew), repositorios y dependencias transitivas · Integración · 60 min

#### Explicación

Instalar Gradle a mano en cada computador o servidor de integración continua falla en cuanto cambian las versiones (por ejemplo, Gradle 7 no puede leer bytecode de Java 25). Para eliminarlo, Gradle genera el **Gradle Wrapper**: dos pequeños scripts ejecutables (`gradlew` para macOS/Linux y `gradlew.bat` para Windows) acompañados de `gradle/wrapper/gradle-wrapper.properties`, donde queda fijada la URL exacta de Gradle que el proyecto descargará automáticamente si no existe en caché.

Cuando declaras una librería en `dependencies`, Gradle consulta los repositorios declarados (`mavenCentral()`) y descarga también sus **dependencias transitivas** (las librerías que esa librería necesita internamente), construyendo un grafo unificado sin conflictos de versiones.

#### Ejemplos

```animacion
j05-gradle-wrapper
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Dev["Equipo o CI ejecuta ./gradlew"] --> Props["Lee gradle-wrapper.properties"]
  Props --> Cache["Usa o descarga Gradle 9.9.4"]
  Cache --> Build["Lee settings.gradle.kts y build.gradle.kts"]
  Build --> Maven["Resuelve dependencias transitivas en mavenCentral()"]
```

**Generación y verificación real del wrapper (OpenJDK 25 + Gradle 9.9.4).** El tercer comando necesita el submódulo `:app`: ejecútalo después del tema 3.

```bash
gradle wrapper
./gradlew --version
./gradlew :app:dependencies --configuration runtimeClasspath
```

Salida verificada en laboratorio:

```salida
------------------------------------------------------------
Gradle 9.9.4
------------------------------------------------------------
...
Launcher JVM:  25.0.5.1 (Homebrew 25.0.5.1)
OS:            Mac OS X 27.2.1 aarch64

> Task :app:dependencies

------------------------------------------------------------
Project ':app'
------------------------------------------------------------

runtimeClasspath - Runtime classpath of source set 'main'.
\--- project ':dominio'
```

#### Comprueba que funciona

1. Ejecuta `gradle wrapper` en la raíz `tienda-aurora/` y comprueba que se crean `gradlew`, `gradlew.bat` y `gradle/wrapper/gradle-wrapper.properties`.
2. Ejecuta `./gradlew --version` y confirma que `Gradle 9.9.4` coincide con `distributionUrl`.
3. **Rompe y comprueba · 2 min:** edita `gradle/wrapper/gradle-wrapper.properties` dejando un `distributionUrl` sin red o versión inexistente (`gradle-0.0-bin.zip`), intenta `./gradlew --version` y observa el error controlado de descarga antes de restaurar la URL original.

---

### Tema 3: Plugin application, tareas personalizadas y ejecución en caliente · Integración · 60 min

#### Explicación

El plugin `java-library` compila librerías reutilizables, pero no sabe cuál es la clase con el método `main` para lanzar un programa. En el submódulo ejecutable aplicamos el plugin **`application`** y declaramos `application { mainClass = "com.aurora.app.TiendaAuroraApp" }`. Con eso Gradle habilita automáticamente la tarea `:app:run` para levantar la aplicación en vivo junto con todo su `runtimeClasspath`.

Además, como `build.gradle.kts` es código Kotlin real, puedes registrar tus propias tareas operativas con `tasks.register("nombre")` para imprimir metadatos del proyecto, validar configuraciones o automatizar pasos repetitivos del equipo.

#### Ejemplos

```animacion
j05-gradle-run
```

Antes de ejecutar: copia `ProcesadorPedido.java` (está en la «Red de seguridad» del tema 4) junto a las demás clases del dominio, y cambia la última línea de `settings.gradle.kts` a `include(":dominio", ":app")`.

**Archivo — `app/build.gradle.kts` y `app/src/main/java/com/aurora/app/TiendaAuroraApp.java`:**

```kotlin
plugins {
    // application añade la tarea :run para ejecutar `main` directo desde Gradle
    application
}

group = "com.aurora"
version = "1.0.0"

repositories {
    mavenCentral()
}

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

dependencies {
    // Dependencia interna acíclica: :app usa :dominio, nunca al revés
    implementation(project(":dominio"))
}

application {
    // Punto de entrada invocado por `./gradlew :app:run`
    mainClass = "com.aurora.app.TiendaAuroraApp"
}

// Tarea personalizada para inspeccionar metadatos y módulos activos
tasks.register("resumenProyecto") {
    group = "aurora"
    description = "Muestra metadata y dependencias del submódulo ejecutable"
    doLast {
        println("Subproyecto: ${project.name} (${project.group}:${project.version})")
        println("Clase principal: ${application.mainClass.get()}")
        println("Módulos incluidos en settings: ${rootProject.subprojects.map { it.path }}")
    }
}
```

```java
package com.aurora.app;

import com.aurora.dominio.CalculadoraPedido;
import com.aurora.dominio.InventarioMemoria;
import com.aurora.dominio.LineaPedido;
import com.aurora.dominio.NotificadorCliente;
import com.aurora.dominio.PasarelaPago;
import com.aurora.dominio.ProcesadorPedido;
import com.aurora.dominio.Producto;
import com.aurora.dominio.Recibo;

import java.util.List;

public class TiendaAuroraApp {
    public static void main(String[] args) {
        Producto cafe = new Producto("CAF-001", "Café de Origen 250g", 1490L);
        Producto pan = new Producto("PAN-002", "Pan de Masa Madre", 850L);

        InventarioMemoria inventario = new InventarioMemoria();
        inventario.registrarStock("CAF-001", 10);
        inventario.registrarStock("PAN-002", 8);

        // Puertos externos implementados con lambdas locales para probar en vivo desde consola
        PasarelaPago pasarelaLocal = (correo, monto) -> "TX-AUR-" + monto;
        NotificadorCliente notificadorConsola = recibo ->
                System.out.println("[CORREO SIMULADO -> " + recibo.correoCliente() + "] Ref=" + recibo.referenciaPago());

        // Orquesta el dominio puro (:dominio) junto a los adaptadores concretos de :app
        ProcesadorPedido procesador = new ProcesadorPedido(
                inventario,
                new CalculadoraPedido(),
                pasarelaLocal,
                notificadorConsola
        );

        Recibo recibo = procesador.confirmar(
                "ana@tienda-aurora.co",
                List.of(new LineaPedido(cafe, 2), new LineaPedido(pan, 1)),
                "AURORA10"
        );

        System.out.println("Recibo emitido: " + recibo);
        System.out.println("Stock restante CAF-001: " + inventario.consultarStock("CAF-001"));
        System.out.println("Stock restante PAN-002: " + inventario.consultarStock("PAN-002"));
    }
}
```

**Ejecución en caliente comprobada en OpenJDK 25:**

```bash
./gradlew :app:run
```

```salida
> Task :dominio:jar
> Task :app:run
[CORREO SIMULADO -> ana@tienda-aurora.co] Ref=TX-AUR-4102
Recibo emitido: Recibo[referenciaPago=TX-AUR-4102, correoCliente=ana@tienda-aurora.co, totalCentavos=4102]
Stock restante CAF-001: 8
Stock restante PAN-002: 7

BUILD SUCCESSFUL in 1s
```

#### Comprueba que funciona

1. Ejecuta `./gradlew :app:run` y confirma el cobro `TX-AUR-4102` y la resta de inventario (`CAF-001: 8`, `PAN-002: 7`).
2. Ejecuta `./gradlew :app:resumenProyecto` y valida que imprime la clase principal y los submódulos `[:app, :dominio]`.
3. **Rompe y comprueba · 2 min:** cambia temporalmente `mainClass` a una clase inexistente `"com.aurora.app.NoExiste"` y ejecuta `./gradlew :app:run`. Observa el `ClassNotFoundException` y restaura `"com.aurora.app.TiendaAuroraApp"`.

---

### Tema 4: Proyectos multi-módulo (:dominio y :app) sin dependencias circulares · Integración · 60 min

#### Explicación

Separar el código en submódulos dentro de un mismo repositorio protege las fronteras de arquitectura desde el compilador. En **Tienda Aurora**, el submódulo **`:dominio`** contiene reglas puras (`Producto`, `CalculadoraPedido`, `InventarioMemoria`, `ProcesadorPedido`), mientras que **`:app`** ensambla la aplicación ejecutable e implementa `implementation(project(":dominio"))`.

El archivo raíz **`settings.gradle.kts`** declara qué submódulos pertenecen al árbol mediante `include(":dominio", ":app")`. La regla de oro es unidireccional: `:app` puede ver `:dominio`, pero `:dominio` nunca puede depender de `:app`, porque introduciría una dependencia circular y acoplaría el negocio con la interfaz de usuario o el transporte.

- **Grafo acíclico (`:app → :dominio`):** obliga a que las reglas de negocio vivan libres de infraestructura.

#### Ejemplos

```animacion
j05-gradle-multimodulo
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TB
  Settings["settings.gradle.kts (tienda-aurora)"] --> App[":app (plugin application)"]
  Settings --> Dom[":dominio (plugin java-library)"]
  App -->|"implementation(project(':dominio'))"| Dom
```

**Archivo — `settings.gradle.kts`:**

```kotlin
rootProject.name = "tienda-aurora"

include(":dominio", ":app")
```

```bash
./gradlew :app:resumenProyecto
```

```salida
> Task :app:resumenProyecto
Subproyecto: app (com.aurora:1.0.0)
Clase principal: com.aurora.app.TiendaAuroraApp
Módulos incluidos en settings: [:app, :dominio]

BUILD SUCCESSFUL in 310ms
```

<details>
<summary>Red de seguridad: comparar con el archivo completo — dominio/src/main/java/com/aurora/dominio/ProcesadorPedido.java</summary>

```java
package com.aurora.dominio;

import java.util.ArrayList;
import java.util.List;

public class ProcesadorPedido {
    private final InventarioMemoria inventario;
    private final CalculadoraPedido calculadora;
    private final PasarelaPago pasarelaPago;
    private final NotificadorCliente notificador;

    public ProcesadorPedido(
            InventarioMemoria inventario,
            CalculadoraPedido calculadora,
            PasarelaPago pasarelaPago,
            NotificadorCliente notificador
    ) {
        this.inventario = inventario;
        this.calculadora = calculadora;
        this.pasarelaPago = pasarelaPago;
        this.notificador = notificador;
    }

    public Recibo confirmar(String correoCliente, List<LineaPedido> lineas, String cupon) {
        if (correoCliente == null || !correoCliente.contains("@")) {
            throw new IllegalArgumentException("Correo inválido: " + correoCliente);
        }
        long subtotal = calculadora.calcularSubtotal(lineas);
        long conDescuento = calculadora.aplicarCupon(subtotal, cupon);
        long totalFinal = calculadora.calcularTotalConIva(conDescuento);

        // Descuenta stock antes de cobrar y recuerda qué líneas se descontaron por si falla el pago
        List<LineaPedido> descontadas = new ArrayList<>();
        for (LineaPedido linea : lineas) {
            inventario.descontarStock(linea.producto().sku(), linea.cantidad());
            descontadas.add(linea);
        }

        try {
            String referencia = pasarelaPago.cobrar(correoCliente, totalFinal);
            Recibo recibo = new Recibo(referencia, correoCliente, totalFinal);
            notificador.enviarRecibo(recibo);
            return recibo;
        } catch (RuntimeException error) {
            // Compensación: si falla la pasarela, devuelve el stock para no dejar saldo inconsistente
            for (LineaPedido linea : descontadas) {
                inventario.registrarStock(linea.producto().sku(), linea.cantidad());
            }
            throw error;
        }
    }
}
```

</details>

#### Comprueba que funciona

1. Ejecuta `./gradlew :dominio:jar` y comprueba que el dominio compila en solitario sin tocar `:app`.
2. **Rompe y comprueba · 2 min:** añade temporalmente `implementation(project(":app"))` dentro de `dominio/build.gradle.kts`, ejecuta `./gradlew :app:compileJava` y observa cómo Gradle detecta y detiene la dependencia circular antes de revertir la línea.

---

### Tema 5: Contraste práctico con Maven (pom.xml): cuándo elegir cada herramienta · Integración · 60 min

#### Explicación

En equipos empresariales Java verás dos estándares consolidados: **Gradle** y **Apache Maven**. Ambos comparten el mismo ecosistema de paquetes (**Maven Central**), la misma estructura `src/main/java` y los mismos frameworks (`JUnit 5`, `Mockito`, `Spring Boot`). La diferencia radica en cómo se describe y optimiza el build.

**Maven** usa un archivo XML estrictamente declarativo (**`pom.xml`**) con un ciclo de vida fijo (`validate → compile → test → package`). Es muy predecible y difícil de complicar en proyectos estándar. **Gradle** usa un grafo de tareas incremental escrito en **Kotlin DSL** (`build.gradle.kts`), caché local de salidas y un daemon residente que vuelve mucho más rápidas las compilaciones repetidas en proyectos medianos, Android o multi-módulo.

#### Ejemplos

```animacion
j05-gradle-vs-maven
```

**Equivalencia equivalente en `pom.xml` si migras a Maven:**

```xml
<project>
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.aurora</groupId>
    <artifactId>dominio</artifactId>
    <version>1.0.0</version>

    <properties>
        <!-- Equivalente en Maven al bloque java.toolchain(25) de Gradle -->
        <maven.compiler.release>25</maven.compiler.release>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.junit.jupiter</groupId>
            <artifactId>junit-jupiter</artifactId>
            <version>5.13.4</version>
            <!-- Equivalente en Maven a testImplementation(...) en Gradle -->
            <scope>test</scope>
        </dependency>
    </dependencies>
</project>
```

```bash
# Comparación directa de comando de pruebas en el mismo ecosistema
# Gradle: ./gradlew :dominio:test
# Maven:  ./mvnw test
```

```salida
> Task :dominio:test
BUILD SUCCESSFUL in 945ms
```

#### Comprueba que funciona

1. Revisa qué archivos identifican de inmediato la herramienta de un repositorio: `settings.gradle.kts` + `./gradlew` (Gradle) frente a `pom.xml` + `./mvnw` (Maven).
2. Comprueba en `./gradlew :app:dependencies --configuration runtimeClasspath` que las coordenadas `group:artifact:version` tienen exactamente el mismo origen (`mavenCentral()`) que en Maven.
3. **Rompe y comprueba · 2 min:** intenta ejecutar `mvn test` dentro de un proyecto solo Gradle y observa cómo Maven falla indicando que falta `pom.xml`, confirmando que nunca se mezclan archivos de arranque de ambas herramientas.

---

## Taller 5: Tienda Aurora como proyecto multi-módulo Gradle en caliente

**Objetivo:** construir desde cero la estructura multi-módulo `tienda-aurora` con `:dominio` y `:app`, generar el Gradle Wrapper y comprobar el funcionamiento en caliente desde la terminal.

1. Crea los archivos `settings.gradle.kts`, `dominio/build.gradle.kts` y `app/build.gradle.kts` con Java 25 toolchain.
2. Agrega los modelos de `:dominio` (`Producto`, `LineaPedido`, `SinStockException`, `PagoRechazadoException`, `Recibo`, `ValidadorSku`, `CalculadoraPedido`, `InventarioMemoria`, `PasarelaPago`, `NotificadorCliente`, `ProcesadorPedido`) y `TiendaAuroraApp.java` en `:app`.
3. Genera el wrapper (`gradle wrapper`) y ejecuta en vivo:

```bash
./gradlew --version
./gradlew :app:resumenProyecto
./gradlew :app:run
```

4. Verifica la salida exacta:

```salida
> Task :app:run
[CORREO SIMULADO -> ana@tienda-aurora.co] Ref=TX-AUR-4102
Recibo emitido: Recibo[referenciaPago=TX-AUR-4102, correoCliente=ana@tienda-aurora.co, totalCentavos=4102]
Stock restante CAF-001: 8
Stock restante PAN-002: 7

BUILD SUCCESSFUL in 1s
```

**Para ir más allá:** consulta la guía oficial de [Gradle Java Toolchains](https://docs.gradle.org/current/userguide/toolchains.html) y [Building Multi-Project Builds](https://docs.gradle.org/current/userguide/multi_project_builds.html).

## Autoevaluación del capítulo

```practica
id: jv5-wrapper
pregunta: ¿Para qué sirve el Gradle Wrapper (./gradlew)?
opciones:
- Para compilar más rápido
- [x] Para que todos usen la MISMA versión de Gradle, sin instalarla a mano
- Para subir el proyecto a producción
- Para ejecutar pruebas
pista: Hace la construcción reproducible en cualquier máquina.
paso: Sin wrapper, cada quien podría usar otra versión de Gradle.
paso: ./gradlew fija y descarga la versión exacta del proyecto.
```

```practica
id: jv5-maven
pregunta: ¿Cuál es el archivo de configuración de un proyecto Maven?
texto: pom.xml
texto: pom
pista: Project Object Model.
paso: Gradle usa build.gradle.kts.
paso: Maven usa pom.xml.
```
