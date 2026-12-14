# Módulo 26: Gobierno y calidad automática en CI: Spotless, Checkstyle y SonarQube

**Objetivo:** blindar cualquier repositorio **Gradle 9 + Java 25** contra deuda técnica, estilos dispares, imports muertos y código riesgoso integrando **Spotless 8** (formato automático), **Checkstyle** (`maxWarnings = 0`) y **SonarQube / SonarCloud** (*Quality Gates* en GitHub Actions) dentro de `./gradlew check`, comprobando el ciclo real de fallo → autocorrección → build en verde.

## Aprende construyendo

### Tema 1: Por qué las revisiones manuales fallan sin guardianes automáticos en ./gradlew check · Experto · 20 min

#### Explicación

En equipos reales, perder tiempo comentando en un Pull Request *"sobra un espacio aquí"*, *"dejaste un import sin usar"* o *"falta llave en ese if"* desgasta a quienes revisan y deja pasar errores sutiles cuando hay prisa por entregar. Si una regla importa, **debe vivir en código dentro de `./gradlew check`** para fallar igual en la máquina del desarrollador y en GitHub Actions.

Dividimos esa defensa automática en tres capas complementarias:
1. **Spotless:** aplica formato reproducible con cero discusiones (sangría, espacios al final de línea, imports muertos).
2. **Checkstyle:** hace cumplir reglas estructurales y de mantenibilidad (`maxWarnings = 0`).
3. **SonarQube / SonarCloud:** analiza deuda acumulada, duplicación entre archivos, bugs complejos, vulnerabilidades y exige umbrales mínimos de cobertura mediante un **Quality Gate**.

#### Ejemplos

```animacion
sb26-calidad-ci
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Commit["./gradlew check"] --> Spot["Spotless 8 (formato e imports)"]
  Spot --> Test["JUnit Test Suite"]
  Test --> Cs["Checkstyle (maxWarnings = 0)"]
  Cs -->|"En GitHub Actions"| Sonar["SonarQube Quality Gate"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `com.diffplug.spotless:8.12.0` | Garantiza formato idéntico en todo el equipo (compatible con Gradle 9) | Diffs ruidosos llenos de tabuladores, espacios finales e imports muertos |
| Plugin `checkstyle` (`maxWarnings = 0`) | Bloquea el build ante bloques vacíos, líneas >120 o `if` sin llaves | Advertencias acumuladas que nadie corrige con el tiempo |
| `SonarQube` Quality Gate | Detecta duplicación, código muerto, posibles NPE y caída de cobertura | La deuda técnica crece silenciosamente aunque pasen las pruebas |

**Bloque comentado en `build.gradle.kts`:**

```kotlin
plugins {
    java
    // Registra checkstyleMain y checkstyleTest como tareas obligatorias de `./gradlew check`
    checkstyle
    id("org.springframework.boot") version "4.2.0"
    id("io.spring.dependency-management") version "1.1.7"
    // Plugin 8.x compatible con Gradle 9: registra spotlessCheck y spotlessApply
    id("com.diffplug.spotless") version "8.12.0"
}
```

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home ./gradlew check
```

```salida
> Task :spotlessJavaCheck
> Task :test
> Task :checkstyleMain
> Task :check
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Configura `checkstyle` y `com.diffplug.spotless:8.12.0` en `build.gradle.kts`.
2. Ejecuta `./gradlew check` y confirma que ejecuta `spotlessCheck`, `test`, `checkstyleMain` y `checkstyleTest` en una sola orden.
3. **Rompe y comprueba · 2 min:** ejecuta `./gradlew test` en lugar de `./gradlew check` y comprende por qué CI nunca debe ejecutar solo `test`, ya que saltaría tanto Spotless como Checkstyle.

---

### Tema 2: Formato automático determinista con Spotless (spotlessCheck y spotlessApply) · Experto · 25 min

#### Explicación

A diferencia de linters que solo se quejan, **Spotless** trae dos comandos: **`spotlessCheck`** (usado en `./gradlew check` y CI para verificar sin modificar archivos) y **`spotlessApply`** (ejecutado por el desarrollador para formatear automáticamente todos los archivos antes de commitear).

Detalle crucial cuando usas MapStruct: debes fijar **`target("src/**/*.java")`** dentro de `spotless { java { ... } }` para excluir `build/generated/sources/...`, evitando que Spotless intente reformatear clases generadas automáticamente por compiladores.

#### Ejemplos

```animacion
sb26-spotless
```

**Configuración comentada en `build.gradle.kts`:**

```kotlin
spotless {
    java {
        // Solo formatea código escrito por el equipo; excluye PedidoMapperImpl en build/generated/
        target("src/**/*.java")
        leadingTabsToSpaces(4)   // Convierte tabuladores iniciales a 4 espacios consistentes
        removeUnusedImports()    // Elimina imports olvidados tras refactorizar
        trimTrailingWhitespace() // Limpia espacios invisibles al final de línea
        endWithNewline()         // Exige salto de línea final POSIX en cada archivo
    }
}
```

```bash
gradle spotlessApply && gradle check
```

```salida
> Task :spotlessJavaApply
> Task :spotlessApply
BUILD SUCCESSFUL in 265ms
```

#### Comprueba que funciona

1. Añade una línea en blanco con espacios al final dentro de `PedidoService.java` y corre `./gradlew spotlessCheck` para comprobar el diff exacto que detecta.
2. Ejecuta `./gradlew spotlessApply` y verifica que limpia los archivos en menos de medio segundo.
3. **Rompe y comprueba · 2 min:** inserta un tabulador `\t` al inicio de una línea en `PedidoController.java`, corre `./gradlew check` y observa el reporte de `spotlessJavaCheck` antes de arreglarlo con `spotlessApply`.

---

### Tema 3: Reglas de estilo y complejidad con Checkstyle (config/checkstyle/checkstyle.xml) · Experto · 25 min

#### Explicación

Checkstyle analiza el árbol sintáctico de cada `.java` para impedir malos hábitos que no son errores de formato sino riesgos de bugs: bloques `catch` vacíos (`EmptyBlock`) que tragan excepciones, `if` de una línea sin llaves (`NeedBraces`) donde es facilísimo equivocarse al añadir una segunda sentencia, expresiones redundantes (`SimplifyBooleanExpression`) o líneas kilométricas (`LineLength > 120`).

Fija **`maxWarnings = 0`** en `build.gradle.kts`: si solo emite advertencias que no rompen el build, en tres semanas hay 400 advertencias y nadie las lee.

#### Ejemplos

```animacion
sb26-checkstyle
```

**Archivo comentado — `config/checkstyle/checkstyle.xml` y bloque Gradle:**

```xml
<?xml version="1.0"?>
<!DOCTYPE module PUBLIC
    "-//Checkstyle//DTD Checkstyle Configuration 1.3//EN"
    "https://checkstyle.org/dtds/configuration_1_3.dtd">

<!-- Reglas corporativas mínimas y prácticas aplicadas en ./gradlew check -->
<module name="Checker">
    <property name="charset" value="UTF-8"/>
    <property name="severity" value="error"/>

    <!-- Evita líneas kilométricas difíciles de leer en revisiones de código -->
    <module name="LineLength">
        <property name="max" value="120"/>
    </module>

    <module name="TreeWalker">
        <!-- Impide acumular imports sin uso o redundantes de java.lang -->
        <module name="UnusedImports"/>
        <module name="RedundantImport"/>
        <!-- Bloquea bloques catch/if vacíos que oculten fallos silenciosamente -->
        <module name="EmptyBlock"/>
        <!-- Exige llaves {} en todos los if/for/while -->
        <module name="NeedBraces"/>
        <!-- Evita comparaciones innecesarias como `if (activo == true)` -->
        <module name="SimplifyBooleanExpression"/>
    </module>
</module>
```

```kotlin
checkstyle {
    toolVersion = "10.21.4"
    // Cero tolerancia: cualquier violación detiene ./gradlew check y genera reporte HTML
    maxWarnings = 0
    configFile = file("config/checkstyle/checkstyle.xml")
}
```

```bash
gradle check
```

```salida
> Task :checkstyleMain FAILED
[ant:checkstyle] [ERROR] .../PedidoService.java:7:8: Importación no usada - java.util.List. [UnusedImports]
```

#### Comprueba que funciona

1. Revisa el reporte HTML generado automáticamente tras un fallo en `build/reports/checkstyle/main.html`.
2. Confirma que el proyecto limpio pasa `checkstyleMain` y `checkstyleTest` con cero errores.
3. **Rompe y comprueba · 2 min:** escribe un `if (true) return;` sin llaves `{}` o un `catch (Exception e) {}` vacío temporalmente en una prueba, corre `./gradlew check` y comprueba los errores `[NeedBraces]` y `[EmptyBlock]` antes de limpiarlo.

---

### Tema 4: Análisis estático continuo y Quality Gates con SonarQube / SonarCloud en GitHub Actions · Experto · 25 min

#### Explicación

Mientras Spotless y Checkstyle se ejecutan localmente archivo por archivo, **SonarQube** (self-hosted en la empresa) o **SonarCloud** analiza el proyecto completo en busca de bugs sutiles (posibles `NullPointerException`, recursos sin cerrar, credenciales hardcodeadas), duplicación de código entre múltiples archivos y evolución de cobertura de pruebas (*JaCoCo*).

El punto clave en equipos corporativos es configurar un **Quality Gate**: una compuerta automática en el pipeline de **GitHub Actions** (`-Dsonar.qualitygate.wait=true`) que bloquea hacer *merge* a `main` si el código nuevo introduce vulnerabilidades o baja del porcentaje mínimo de cobertura acordado.

#### Ejemplos

```animacion
sb26-sonarqube
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  PR["Pull Request en GitHub"] --> Check["./gradlew check (Spotless + Tests + Checkstyle)"]
  Check --> Sonar["./gradlew sonar -Dsonar.qualitygate.wait=true"]
  Sonar --> Gate{"¿Cumple Quality Gate?"}
  Gate -->|"Sí"| Merge["Habilita Merge a main"]
  Gate -->|"No (bugs, duplicación o baja cobertura)"| Block["Bloquea PR hasta corregir"]
```

**Snippet comentado — `build.gradle.kts` (plugin Sonar) + `.github/workflows/ci-calidad.yml`:**

```yaml
# Pipeline de GitHub Actions con calidad completa antes de desplegar
name: CI Calidad Corporativa
on: [pull_request, push]

jobs:
  calidad:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0 # Historial completo requerido por Sonar para calcular "código nuevo"
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 25
      - name: Ejecutar Spotless, Checkstyle, Pruebas y SonarQube Quality Gate
        env:
          # Token guardado en GitHub Secrets (nunca en el repositorio)
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
        run: ./gradlew check sonar -Dsonar.qualitygate.wait=true
```

```bash
# Flujo equivalente que ejecutamos en local antes de subir PR (sin token remoto):
gradle spotlessApply && gradle check
```

```salida
> Task :spotlessCheck
> Task :test
> Task :checkstyleMain
> Task :check
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Identifica por qué `fetch-depth: 0` es obligatorio al usar Sonar en CI (permite distinguir deuda antigua de errores introducidos en el PR actual).
2. Revisa que `SONAR_TOKEN` siempre se inyecta mediante `${{ secrets.SONAR_TOKEN }}`, jamás escrito en texto claro.
3. **Rompe y comprueba · 2 min:** explica qué ocurriría si quitas `-Dsonar.qualitygate.wait=true`: el job de GitHub terminaría en verde aunque el tablero de SonarQube marcara *Failed* en el Quality Gate.

---

### Tema 5: Prueba en caliente: romper formato/reglas, ver fallar ./gradlew check y repararlo en vivo · Experto · 25 min

#### Explicación

La mejor forma de confiar en tus guardianes de calidad es provocarlos deliberadamente: introducimos un import no usado en `PedidoService.java`, vemos exactamente cómo **`spotlessJavaCheck`** y **`checkstyleMain`** detienen el build con el número de línea preciso, y lo reparamos al instante con **`spotlessApply`** devolviendo `./gradlew check` a verde.

#### Ejemplos

```animacion
sb26-calidad-vivo
```

```bash
# 1) Provocamos fallo con `import java.util.List;` sin usar en PedidoService.java
gradle check

# 2) Reparamos automáticamente con Spotless y volvemos a validar toda la cadena
gradle spotlessApply && gradle check
```

```salida
---CHECK FAIL---
> Task :spotlessJavaCheck FAILED
> Task :checkstyleMain FAILED
[ant:checkstyle] [ERROR] .../PedidoService.java:7:8: Importación no usada - java.util.List. [UnusedImports]
FAILURE: Build completed with 2 failures.

---SPOTLESS APPLY---
> Task :spotlessJavaApply
> Task :spotlessApply
BUILD SUCCESSFUL in 265ms

---CHECK RECOVERED---
> Task :spotlessJavaCheck
> Task :spotlessCheck
> Task :test
> Task :checkstyleMain
> Task :check
BUILD SUCCESSFUL in 1s
```

#### Comprueba que funciona

1. Introduce un `import java.util.List;` sin usar en `PedidoService.java` y corre `gradle check`.
2. Confirma ambos fallos (`spotlessJavaCheck` y `checkstyleMain` señalando línea y regla `[UnusedImports]`).
3. Ejecuta `gradle spotlessApply && gradle check` y confirma `BUILD SUCCESSFUL in 1s`. **Rompe y comprueba · 2 min:** escribe una línea de `140` caracteres en un comentario y observa cómo Checkstyle `[LineLength]` la detiene incluso cuando Spotless la considera bien indentada, demostrando por qué ambas herramientas se complementan.

---

## Taller 26: Pipeline de calidad local en verde con Spotless y Checkstyle

**Objetivo:** configurar y probar el flujo diario antes de cada commit sobre `reparto-corporativo`.

```bash
gradle spotlessApply
gradle check
```

```salida
> Task :spotlessJavaApply
> Task :spotlessCheck
> Task :test
> Task :checkstyleMain
> Task :checkstyleTest
> Task :check
BUILD SUCCESSFUL in 1s
```

**Para ir más allá:** consulta la documentación oficial de [Spotless Gradle](https://github.com/diffplug/spotless/tree/main/plugin-gradle), [Checkstyle Checks](https://checkstyle.org/checks.html) y [SonarScanner for Gradle](https://docs.sonarsource.com/sonarqube-server/latest/analyzing-source-code/scanners/sonarscanner-for-gradle/).
