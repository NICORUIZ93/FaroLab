# Módulo 26: Calidad automática: Spotless, Checkstyle y SonarQube en CI

**Objetivo:** que ningún cambio con formato dispar, imports sobrantes o métodos demasiado enredados llegue al repositorio. Se instalan tres guardianes en un proyecto Gradle nuevo: **Spotless** (formato automático), **Checkstyle** (reglas de estilo y complejidad, sin tolerar avisos) y **SonarQube/SonarCloud** (análisis continuo con puerta de calidad), y se conectan a `./gradlew check`, a un gancho de Git y a GitHub Actions.

**Punto de partida:** este capítulo empieza un proyecto nuevo desde cero (tema 1), así que no necesitas los capítulos anteriores. Necesitas JDK 25 y Git. Para el tema 4 (SonarCloud) hace falta una cuenta propia; sin ella verás igualmente la configuración, pero la subida real del análisis no se puede reproducir.

**Para practicar:** un proyecto nuevo `reparto-api` (paquete `co.reparto.api`) dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/spring-boot/aurora`.

**Vienes de:** [Módulo 25: MapStruct: convertir objetos internos en respuestas HTTP sin escribir cada campo](/curso/spring-boot/25).

**Sigues con:** [Módulo 27: Migraciones de base de datos con Flyway](/curso/spring-boot/27).

## Aprende construyendo

### Tema 1: Un proyecto nuevo y por qué `check` solo no basta · Básico · 20 min

#### Explicación

Gradle trae una tarea llamada `check` que reúne las comprobaciones del proyecto: por defecto, solo las pruebas. Un proyecto recién generado la pasa, y también la pasa uno con código desordenado, imports que sobran y `if` sin llaves, porque ninguna prueba mira el **estilo**.

**Para qué sirve:** ver el problema antes de la solución. Las revisiones de código hechas a mano discuten sangrías y nombres en lugar de la lógica, y se cansan: lo repetitivo lo debe vigilar una máquina.

**Cómo se hace:** se genera un proyecto y se le agrega una clase que compila y «funciona», pero que mezcla pestañas y espacios, tiene un import con asterisco, un import sin uso y un `if` sin llaves.

**Por qué funciona (el problema):** el compilador y las pruebas solo comprueban que el programa haga lo correcto, no que esté escrito de forma legible. Para eso hacen falta herramientas que lean el código como texto.

#### Ejemplos

```animacion
sb26-calidad-ci
```

**Ejemplo 1 · Generar el proyecto**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project-kotlin -d language=java -d bootVersion=4.2.0 -d javaVersion=25 -d groupId=co.reparto -d artifactId=reparto-api -d name=reparto-api -d packageName=co.reparto.api -d dependencies=web -o reparto-api.zip
unzip -q reparto-api.zip -d reparto-api
cd reparto-api
./gradlew -q check 2>&1 | grep -v 'Picked\|Sharing'; echo "check del proyecto base: listo"
```

```salida
check del proyecto base: listo
```

**Ejemplo 2 · Una clase desordenada que pasa `check`**

`reparto-api/src/main/java/co/reparto/api/CalculadoraTarifa.java`

```java
package co.reparto.api;

import java.util.*;
import java.time.Instant;

public class CalculadoraTarifa {

	public long calcular(String destino, int pesoKg, boolean urgente) {
		long base = 0;
		if (destino.equals("Cali")) { base = 4500; } else { base = 3000; }
		long total = base * pesoKg;
		if (urgente) total = total + 2000;
		return total;
	}
}
```

```bash
./gradlew -q check 2>&1 | grep -v 'Picked\|Sharing'; echo "check con la clase desordenada: listo, sin quejas"
```

```salida
check con la clase desordenada: listo, sin quejas
```

Entiende cada pieza antes de seguir:

| Problema en la clase | Por qué molesta | ¿Lo detecta `check` ahora? |
|---|---|---|
| Pestañas en un archivo y espacios en otro | Los diffs se llenan de cambios invisibles | No |
| `import java.util.*;` | No se sabe qué clases se usan | No |
| `import java.time.Instant;` sin usar | Ruido que confunde | No |
| `if (urgente) total = ...` sin llaves | Fuente clásica de errores al agregar una segunda línea | No |
| Llaves y `else` en una sola línea | Difícil de leer y de depurar | No |

#### Comprueba que funciona

1. Corre `./gradlew -q check` en el proyecto generado. Debes ver: `check del proyecto base: listo` y ningún error.
2. Agrega la clase desordenada y corre `check`. Debes ver: `listo, sin quejas`.
3. Rompe y comprueba: en la clase, cambia `4500` por `"4500"`. Debes ver: error de compilación. Es la única clase de fallo que detecta hoy `check`. Devuélvelo.

**Si no ves eso:** `unzip: command not found` → instala `unzip`. Aparece una advertencia sobre `Sharing is only supported for boot loader classes` → es un aviso de la JVM del entorno, no un error de tu proyecto.

### Tema 2: Spotless: un solo formato, aplicado por una máquina · Intermedio · 25 min

#### Explicación

**Spotless** es un plugin de Gradle que da formato al código siguiendo reglas fijas. Tiene dos tareas: `spotlessCheck` (falla si algún archivo no cumple) y `spotlessApply` (reescribe los archivos para que cumplan).

**Para qué sirve:** que todo el equipo tenga el mismo formato sin discutirlo, y que quitar imports sin uso o espacios al final de línea deje de ser trabajo manual.

**Cómo se hace:** se agrega el plugin y un bloque `spotless { java { ... } }` con el formateador elegido (aquí `googleJavaFormat`), más `removeUnusedImports()`, `trimTrailingWhitespace()` y `endWithNewline()`. Como `spotlessCheck` queda enganchada a `check`, desde ese momento `./gradlew check` ya revisa el formato.

**Por qué funciona:** el formato sale de un programa (Google Java Format), no de una persona, así que el mismo código siempre produce el mismo resultado: es **determinista**.

#### Ejemplos

```animacion
sb26-spotless
```

**Ejemplo 1 · Agregar Spotless**

`reparto-api/build.gradle.kts`

```kotlin
plugins {
	java
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
	id("com.diffplug.spotless") version "8.12.0"
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}

spotless {
	java {
		googleJavaFormat()
		removeUnusedImports()
		trimTrailingWhitespace()
		endWithNewline()
	}
}
```

Sin número de versión después de `googleJavaFormat()`, Spotless elige una versión compatible con el JDK. Más abajo se ve por qué eso importa.

**Ejemplo 2 · `check` ahora se queja, y dice exactamente qué cambiar**

```bash
./gradlew -q spotlessCheck 2>&1 | grep -A14 'CalculadoraTarifa.java'
```

```salida
      src/main/java/co/reparto/api/CalculadoraTarifa.java
          @@ -1,15 +1,18 @@
           package·co.reparto.api;
           
           import·java.util.*;
          -import·java.time.Instant;
           
           public·class·CalculadoraTarifa·{
           
          -\tpublic·long·calcular(String·destino,·int·pesoKg,·boolean·urgente)·{
          -\t\tlong·base·=·0;
          -\t\tif·(destino.equals("Cali"))·{·base·=·4500;·}·else·{·base·=·3000;·}
          -\t\tlong·total·=·base·*·pesoKg;
          -\t\tif·(urgente)·total·=·total·+·2000;
          -\t\treturn·total;
```

Los puntos centrados (`·`) representan espacios y `\t` una pestaña. El `-` es lo que hay y el `+` lo que Spotless escribiría: pestañas por dos espacios, `else` en su propia línea y el import sin uso eliminado.

**Ejemplo 3 · Dejar que la máquina lo arregle**

```bash
./gradlew -q spotlessApply 2>&1 | grep -v 'Picked\|Sharing'
./gradlew -q spotlessCheck 2>&1 | grep -v 'Picked\|Sharing'; echo "spotlessCheck: listo"
sed -n '1,6p' src/main/java/co/reparto/api/CalculadoraTarifa.java
```

```salida
spotlessCheck: listo
package co.reparto.api;

import java.util.*;

public class CalculadoraTarifa {
```

Spotless quitó `java.time.Instant` (sin uso) y cambió el formato. **No** tocó `import java.util.*;` ni el `if` sin llaves: arreglar eso es trabajo de Checkstyle (tema 3), porque cambiarlo puede alterar el significado del código.

**Ejemplo 4 · `check` ya incluye el formato**

`--dry-run` lista las tareas que se ejecutarían sin ejecutarlas (por eso dice `SKIPPED`):

```bash
./gradlew check --dry-run --console=plain 2>&1 | grep -E '^:spotless'
```

```salida
:spotlessJava SKIPPED
:spotlessJavaCheck SKIPPED
:spotlessCheck SKIPPED
```

**Ejemplo 5 · Una versión del formateador que no sirve con el JDK 25**

```bash
cp build.gradle.kts ../build.guardado
sed -i 's/googleJavaFormat()/googleJavaFormat("1.28.0")/' build.gradle.kts
./gradlew spotlessCheck --console=plain 2>&1 | grep -o 'requires google-java-format of at least [0-9.]*'
cp ../build.guardado build.gradle.kts; echo "restaurado"
```

```salida
requires google-java-format of at least 1.30.0
restaurado
```

Es un fallo real de este entorno: las versiones viejas de Google Java Format no funcionan con JDK 25. Por eso el ejemplo 1 no fija la versión.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `id("com.diffplug.spotless")` | Aporta las tareas `spotlessCheck` y `spotlessApply` | No hay formato automático |
| `googleJavaFormat()` | Define cómo se escribe cada línea | Sin formateador, Spotless no cambia la disposición del código |
| `removeUnusedImports()` | Borra imports que no se usan | Los imports sobrantes se acumulan |
| `trimTrailingWhitespace()` + `endWithNewline()` | Limpian el final de líneas y archivos | Cambios invisibles en los diffs |
| `spotlessCheck` dentro de `check` | El formato se verifica en cada comprobación | Habría que acordarse de correrlo |

#### Comprueba que funciona

1. Con el plugin, corre `./gradlew -q spotlessCheck`. Debes ver: `The following files had format violations` y `CalculadoraTarifa.java`.
2. Corre `./gradlew -q spotlessApply` y luego `spotlessCheck`. Debes ver: `spotlessCheck: listo` y las líneas con sangría de dos espacios.
3. Rompe y comprueba: después de `spotlessApply`, vuelve a poner una pestaña al inicio de una línea y corre `spotlessCheck`. Debes ver: el archivo vuelve a la lista de violaciones. Corre `spotlessApply` otra vez.

**Si no ves eso:** `Plugin ... was not found` → revisa que `mavenCentral()` y el portal de plugins estén accesibles (proxy corporativo). Otra versión del JDK distinta de 25 → usa la que corresponde a tu toolchain.

### Tema 3: Checkstyle: reglas de estilo y complejidad sin tolerar avisos · Intermedio · 30 min

#### Explicación

Spotless decide cómo **se ve** el código; **Checkstyle** decide qué cosas **no se permiten**: imports con asterisco, `if` sin llaves, métodos con demasiadas ramas. Se configura con un archivo XML con la lista de reglas.

**Para qué sirve:** frenar costumbres que dan errores. Un método con muchas ramas (alta **complejidad ciclomática**: cuántos caminos distintos tiene) es difícil de probar y de entender.

**Cómo se hace:** el plugin `checkstyle` ya viene con Gradle. Se escribe `config/checkstyle/checkstyle.xml`, se fija `toolVersion`, y se le pide que **no tolere avisos** con `maxWarnings = 0`. Para que esa línea tenga efecto, las reglas deben marcarse con severidad `warning` (si fueran `error`, ya fallarían por sí solas).

**Por qué funciona:** `maxWarnings` es el número de avisos que Gradle acepta antes de fallar. Por defecto es ilimitado: el build pasa aunque haya cientos de avisos.

#### Ejemplos

```animacion
sb26-checkstyle
```

**Ejemplo 1 · Las reglas**

`reparto-api/config/checkstyle/checkstyle.xml`

```xml
<?xml version="1.0"?>
<!DOCTYPE module PUBLIC "-//Checkstyle//DTD Checkstyle Configuration 1.3//EN" "https://checkstyle.org/dtds/configuration_1_3.dtd">
<module name="Checker">
  <property name="severity" value="warning"/>
  <module name="TreeWalker">
    <module name="UnusedImports"/>
    <module name="AvoidStarImport"/>
    <module name="NeedBraces"/>
    <module name="CyclomaticComplexity">
      <property name="max" value="4"/>
    </module>
  </module>
</module>
```

**Ejemplo 2 · Activar Checkstyle en Gradle**

`reparto-api/build.gradle.kts`

```kotlin
plugins {
	java
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
	id("com.diffplug.spotless") version "8.12.0"
	checkstyle
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}

spotless {
	java {
		googleJavaFormat()
		removeUnusedImports()
		trimTrailingWhitespace()
		endWithNewline()
	}
}

checkstyle {
	toolVersion = "14.5.0"
	maxWarnings = 0
}
```

```bash
./gradlew checkstyleMain --console=plain 2>&1 | grep -E 'AvoidStarImport|NeedBraces|violations by severity' | sed 's#.*/src#src#'
```

```salida
src/main/java/co/reparto/api/CalculadoraTarifa.java:3:17: Using the '.*' form of import should be avoided - java.util.*. [AvoidStarImport]
src/main/java/co/reparto/api/CalculadoraTarifa.java:15:5: 'if' construct must use '{}'s. [NeedBraces]
     Checkstyle violations by severity: [warning:2]
```

Dos violaciones, con archivo, línea, columna y nombre de la regla. Son las que Spotless no arreglaba.

**Ejemplo 3 · Corregirlas a mano**

`reparto-api/src/main/java/co/reparto/api/CalculadoraTarifa.java`

```java
package co.reparto.api;

public class CalculadoraTarifa {

  public long calcular(String destino, int pesoKg, boolean urgente) {
    long base = 0;
    if (destino.equals("Cali")) {
      base = 4500;
    } else {
      base = 3000;
    }
    long total = base * pesoKg;
    if (urgente) {
      total = total + 2000;
    }
    return total;
  }
}
```

```bash
./gradlew -q check 2>&1 | grep -v 'Picked\|Sharing'; echo "check completo (formato, estilo y pruebas): listo"
```

```salida
check completo (formato, estilo y pruebas): listo
```

**Ejemplo 4 · Sin `maxWarnings = 0` los avisos no frenan nada**

```bash
cp build.gradle.kts ../build.guardado
cp src/main/java/co/reparto/api/CalculadoraTarifa.java ../calculadora.guardado
sed -i 's/^public class/import java.util.*;\n\npublic class/' src/main/java/co/reparto/api/CalculadoraTarifa.java
sed -i '/maxWarnings = 0/d' build.gradle.kts
./gradlew checkstyleMain --console=plain 2>&1 | grep -E 'AvoidStarImport|BUILD' | sed 's#.*/src#src#; s# in [0-9a-z ]*$##'
cp ../build.guardado build.gradle.kts
./gradlew checkstyleMain --console=plain 2>&1 | grep -E 'BUILD' | sed 's# in [0-9a-z ]*$##'
cp ../calculadora.guardado src/main/java/co/reparto/api/CalculadoraTarifa.java; echo "restaurado"
```

```salida
src/main/java/co/reparto/api/CalculadoraTarifa.java:3:17: Using the '.*' form of import should be avoided - java.util.*. [AvoidStarImport]
BUILD SUCCESSFUL
BUILD FAILED
restaurado
```

La primera ejecución (sin `maxWarnings = 0`) **muestra** la violación pero termina en `BUILD SUCCESSFUL`: nadie se entera. La segunda (con la línea restaurada) falla. Esa línea es lo que convierte los avisos en una puerta cerrada.

**Ejemplo 5 · Complejidad ciclomática**

`reparto-api/src/main/java/co/reparto/api/Recargos.java`

```java
package co.reparto.api;

public class Recargos {

  public long calcular(String zona, boolean urgente, boolean frio, int pesoKg) {
    long recargo = 0;
    if (zona.equals("norte")) {
      recargo += 500;
    }
    if (urgente) {
      recargo += 2000;
    }
    if (frio) {
      recargo += 1500;
    }
    if (pesoKg > 20) {
      recargo += 800;
    }
    return recargo;
  }
}
```

```bash
./gradlew checkstyleMain --console=plain 2>&1 | grep -E 'CyclomaticComplexity|BUILD' | sed 's#.*/src#src#; s# in [0-9a-z ]*$##'
rm src/main/java/co/reparto/api/Recargos.java; echo "Recargos borrada"
```

```salida
src/main/java/co/reparto/api/Recargos.java:5:3: Cyclomatic Complexity is 5 (max allowed is 4). [CyclomaticComplexity]
BUILD FAILED
Recargos borrada
```

Un método con cuatro `if` independientes tiene complejidad 5 (cuatro decisiones y el camino normal); el máximo permitido es 4. La solución habitual es partir el método en piezas pequeñas.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `severity = warning` | Marca cada violación como aviso | Con `error`, `maxWarnings` ya no decide nada |
| `maxWarnings = 0` | Cero avisos tolerados | El build pasa con cualquier cantidad de avisos |
| `AvoidStarImport` / `UnusedImports` | Imports claros | Nadie sabe de dónde viene cada clase |
| `NeedBraces` | `if` siempre con llaves | El segundo renglón «dentro del if» no lo está |
| `CyclomaticComplexity` (max 4) | Limita las ramas de un método | Métodos enormes y difíciles de probar |
| `toolVersion` | Fija la versión de Checkstyle | Cambia sola con el plugin y aparecen reglas nuevas |

#### Comprueba que funciona

1. Corre `./gradlew checkstyleMain` con la clase original. Debes ver: `[AvoidStarImport]` y `[NeedBraces]`.
2. Corrige y corre `./gradlew -q check`. Debes ver: `check completo ... listo`.
3. Rompe y comprueba: agrega `Recargos` y corre `checkstyleMain`. Debes ver: `Cyclomatic Complexity is 5 (max allowed is 4)` y `BUILD FAILED`. Bórrala.

**Si no ves eso:** `Checkstyle configuration file not found` → la ruta debe ser exactamente `config/checkstyle/checkstyle.xml` en la raíz del proyecto. Falla por la DTD sin red → la DTD se descarga de `checkstyle.org`; en una red cerrada se usa la versión local de tu configuración.

### Tema 4: SonarQube/SonarCloud y el flujo en GitHub Actions · Avanzado · 30 min

#### Explicación

**SonarQube** (que tú alojas) y **SonarCloud** (alojado por Sonar) analizan el código en busca de errores probables, código duplicado y falta de pruebas, y aplican una **puerta de calidad** (*Quality Gate*): un conjunto de umbrales (por ejemplo, cobertura mínima en código nuevo) que decide si un cambio es aceptable.

**Para qué sirve:** da una segunda opinión independiente y un historial de la calidad con el tiempo. A diferencia de Spotless y Checkstyle, que corren en tu máquina, Sonar es un **servicio externo**: tu build le sube el análisis y el servidor responde.

**Cómo se hace:** se agrega el plugin `org.sonarqube`, se declaran la organización y el proyecto, se genera el informe de cobertura con Jacoco, y se ejecuta todo en un flujo de **GitHub Actions** que corre `check`, el análisis y espera el veredicto de la puerta.

**Por qué funciona:** el análisis necesita un token personal que se guarda como secreto en GitHub (`SONAR_TOKEN`); nunca se escribe en el repositorio.

#### Ejemplos

```animacion
sb26-sonarqube
```

**Ejemplo 1 · Plugin, propiedades y cobertura**

`reparto-api/build.gradle.kts`

```kotlin
plugins {
	java
	jacoco
	id("org.springframework.boot") version "4.2.0"
	id("io.spring.dependency-management") version "1.1.7"
	id("com.diffplug.spotless") version "8.12.0"
	id("org.sonarqube") version "7.6.0.18749"
	checkstyle
}

group = "co.reparto"
version = "0.0.1-SNAPSHOT"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(25)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<Test> {
	useJUnitPlatform()
}

spotless {
	java {
		googleJavaFormat()
		removeUnusedImports()
		trimTrailingWhitespace()
		endWithNewline()
	}
}

checkstyle {
	toolVersion = "14.5.0"
	maxWarnings = 0
}

tasks.jacocoTestReport {
	dependsOn(tasks.test)
	reports {
		xml.required = true
	}
}

sonar {
	properties {
		property("sonar.projectKey", "mi-organizacion_reparto-api")
		property("sonar.host.url", "https://sonarcloud.io")
		property("sonar.qualitygate.wait", "true")
		property("sonar.coverage.jacoco.xmlReportPaths", "build/reports/jacoco/test/jacocoTestReport.xml")
	}
}
```

```bash
./gradlew -q test jacocoTestReport 2>&1 | grep -v 'Picked\|Sharing'
ls build/reports/jacoco/test/jacocoTestReport.xml
```

```salida
build/reports/jacoco/test/jacocoTestReport.xml
```

El informe de cobertura existe: es el archivo que Sonar leerá para saber qué parte del código cubren las pruebas.

**Ejemplo 2 · Lo que Sonar exige y todavía no está**

```bash
./gradlew sonar --console=plain 2>&1 | grep -o 'You must define the following mandatory properties: sonar.organization'
```

```salida
You must define the following mandatory properties: sonar.organization
```

SonarCloud pide la organización: es el nombre de tu cuenta, que se crea en su sitio web. Con ese dato agregado a las propiedades (`property("sonar.organization", "mi-organizacion")`) y sin token, el análisis llega hasta el servidor y este lo rechaza. Esto es lo que respondió al probarlo con una organización inexistente (resultado observado, no reproducible sin una cuenta real):

```resultado
Fail to load the list of plugins installed on the server: Not authorized or organization not found
> Task :sonar FAILED
```

**Qué se comprobó y qué no:** el plugin carga, la tarea `sonar` existe, falla con un mensaje claro si falta la organización, y el servidor de SonarCloud responde. **No** se pudo comprobar aquí una subida completa con puerta de calidad aprobada, porque exige una cuenta, una organización y un token propios.

**Ejemplo 3 · El flujo de GitHub Actions**

`reparto-api/.github/workflows/calidad.yml`

```yaml
name: Calidad
on:
  push:
    branches: [main]
  pull_request:
jobs:
  calidad:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 25
      - uses: gradle/actions/setup-gradle@v4
      - name: Formato, estilo y pruebas
        run: ./gradlew check jacocoTestReport
      - name: Análisis en SonarCloud
        if: github.event_name == 'push' || github.event.pull_request.head.repo.full_name == github.repository
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
        run: ./gradlew sonar
```

```bash
python3 -c "import yaml; d = yaml.safe_load(open('.github/workflows/calidad.yml')); print('trabajos:', list(d['jobs'])); print('pasos:', len(d['jobs']['calidad']['steps']))"
```

```salida
trabajos: ['calidad']
pasos: 5
```

La sintaxis del archivo es válida y tiene los cinco pasos, pero el flujo en sí solo se ejecuta dentro de GitHub, así que **no** se pudo correr aquí; lo que sí se probó es cada comando que llama (`check`, `jacocoTestReport`, `sonar`).

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `fetch-depth: 0` | Trae todo el historial de Git | Sonar no puede atribuir cambios y avisa de datos incompletos |
| `setup-java` con `java-version: 25` | Usa el mismo JDK que el proyecto | El build falla o usa otra versión |
| `./gradlew check jacocoTestReport` | Formato, estilo, pruebas y cobertura | Se sube un análisis sin comprobar formato ni cobertura |
| `SONAR_TOKEN` desde `secrets` | Autentica sin escribir el token en el código | Un token en el repositorio es un token comprometido |
| `if: ... head.repo.full_name == github.repository` | Los secretos no llegan a las copias (forks) de otras personas | El paso falla en pull requests de forks |
| `sonar.qualitygate.wait=true` | El build falla si la puerta de calidad no se cumple | Sonar analiza pero el build pasa igual |

#### Comprueba que funciona

1. Corre `./gradlew -q test jacocoTestReport`. Debes ver: el archivo `build/reports/jacoco/test/jacocoTestReport.xml`.
2. Corre `./gradlew sonar` sin la organización. Debes ver: `You must define the following mandatory properties: sonar.organization`.
3. Rompe y comprueba: pon un error de sangría en `calidad.yml` (por ejemplo, quita dos espacios de `steps:`) y repite el script de Python. Debes ver: un error de YAML. Restáuralo.

**Si no ves eso:** `Plugin [id: 'org.sonarqube'] was not found` → revisa la versión del plugin en el portal de Gradle. `sonar.organization` pedido aunque uses SonarQube propio → con tu servidor, `sonar.host.url` apunta a él y la organización no se usa.

### Tema 5: El flujo diario: de la máquina al repositorio · Avanzado · 25 min

#### Explicación

Los tres guardianes valen poco si se corren a veces. El flujo completo los pone en tres puntos: **antes de subir** (un gancho de Git que corre Spotless), **en cada cambio** (el workflow del tema 4) y **al aceptar el cambio** (la puerta de calidad).

**Para qué sirve:** cada fallo se detecta lo antes posible y en el sitio más barato para arreglarlo: tu máquina, no el servidor ni una revisión de código.

**Cómo se hace:** Spotless trae una tarea, `spotlessInstallGitPrePushHook`, que instala un gancho `pre-push`. Cada vez que se hace `git push`, Git corre `spotlessCheck` y rechaza el envío si hay archivos mal formateados.

**Por qué funciona:** un gancho es un script en `.git/hooks/` que Git ejecuta en momentos concretos. Si el script termina con error, Git cancela la operación.

#### Ejemplos

```animacion
sb26-calidad-vivo
```

**Ejemplo 1 · Instalar el gancho y preparar un «remoto» local**

```bash
git init -q -b main .
git init -q --bare -b main ../remoto.git
git remote add origin ../remoto.git
./gradlew -q spotlessInstallGitPrePushHook > /dev/null 2>&1; ls .git/hooks | grep -v sample
```

```salida
pre-push
```

El «remoto» es un repositorio vacío en una carpeta vecina: sirve para practicar `git push` sin GitHub.

**Ejemplo 2 · Un envío limpio pasa**

```bash
git add -A
git -c user.name=Ana -c user.email=ana@reparto.co commit -qm "base con guardianes"
git push -q origin main > /dev/null 2>&1 && echo "push limpio: aceptado"
```

```salida
push limpio: aceptado
```

**Ejemplo 3 · Un envío mal formateado se rechaza**

`reparto-api/src/main/java/co/reparto/api/Mal.java`

```java
public class Mal {  int a=1; }
```

```bash
git add -A
git -c user.name=Ana -c user.email=ana@reparto.co commit -qm "cambio descuidado"
git push origin main > ../push.log 2>&1 || echo "el gancho rechazó el push"
grep -E 'format violations|spotless found problems' ../push.log
git status --short
```

```salida
el gancho rechazó el push
> The following files had format violations:
spotless found problems, running spotlessApply; commit the result and re-push
 M src/main/java/co/reparto/api/Mal.java
```

El commit sí se hizo (el gancho solo corre al subir), pero el `push` se cancela. Además el gancho **ya corrió `spotlessApply` por ti**: `Mal.java` aparece modificado (`M`) en tu carpeta de trabajo, con el formato corregido pero sin guardar en un commit.

**Ejemplo 4 · Guardar la corrección y subir**

```bash
git add -A
git -c user.name=Ana -c user.email=ana@reparto.co commit -qm "formato arreglado"
git push -q origin main > /dev/null 2>&1 && echo "push corregido: aceptado"
```

```salida
push corregido: aceptado
```

**Ejemplo 5 · La trampa: volver a subir sin guardar la corrección**

```bash
printf 'public class Mal2 {  int b=2; }\n' > src/main/java/co/reparto/api/Mal2.java
git add -A
git -c user.name=Ana -c user.email=ana@reparto.co commit -qm "otro cambio descuidado"
git push -q origin main > /dev/null 2>&1 || echo "primer intento: rechazado"
git push -q origin main > /dev/null 2>&1 && echo "segundo intento: aceptado"
git -C ../remoto.git show main:src/main/java/co/reparto/api/Mal2.java
```

```salida
primer intento: rechazado
segundo intento: aceptado
public class Mal2 {  int b=2; }
```

El segundo intento **pasa**: el gancho revisa los archivos de tu carpeta (que el primer intento ya dejó bien formateados), no el commit que se envía. Lo que llegó al remoto sigue mal formateado. Es la razón por la que el gancho local es solo una comodidad: la comprobación que de verdad cuenta es la del workflow, que revisa el repositorio tal como queda.

Entiende cada pieza antes de seguir:

| Capa | Dónde corre | Qué detiene | Se puede saltar |
|---|---|---|---|
| Gancho `pre-push` | Tu máquina | Formato (Spotless) | Sí, con `git push --no-verify` |
| `./gradlew check` en el workflow | GitHub | Formato, estilo, pruebas | No (el workflow corre en el servidor) |
| Puerta de calidad de Sonar | SonarCloud | Cobertura, duplicación, errores probables | No (si `sonar.qualitygate.wait` está activo) |

Por eso el gancho es una comodidad y la integración continua es la garantía: un gancho local lo puede saltar cualquiera.

#### Comprueba que funciona

1. Instala el gancho. Debes ver: `pre-push` en `.git/hooks`.
2. Intenta subir `Mal.java`. Debes ver: `The following files had format violations`, `spotless found problems` y `el gancho rechazó el push`.
3. Rompe y comprueba: sube `Mal.java` con `git push --no-verify origin main`. Debes ver: el envío pasa, sin gancho. Esa es la razón de que el chequeo definitivo viva en el workflow.

**Si no ves eso:** `git: command not found` → instala Git. `src refspec main does not match any` → no hiciste ningún commit antes del `push`. Si el gancho no se ejecuta, revisa que `.git/hooks/pre-push` exista y tenga permiso de ejecución.

**Para ir más allá:** [Spotless para Gradle](https://github.com/diffplug/spotless/tree/main/plugin-gradle) · [Checkstyle: lista de reglas](https://checkstyle.org/checks.html) · [SonarCloud con Gradle](https://docs.sonarsource.com/sonarqube-cloud/advanced-setup/ci-based-analysis/sonarscanner-for-gradle/) · [GitHub Actions: setup-java](https://github.com/actions/setup-java)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sb26-spotless
pregunta: En un pipeline de CI, ¿para qué sirven herramientas como Spotless o Checkstyle?
opciones:
- Desplegar a producción
- [x] Verificar automáticamente el formato y el estilo del código, y fallar si no cumplen
- Ejecutar la base de datos
- Generar documentación
pista: Guardianes automáticos de estilo.
paso: Revisar estilo a mano en cada PR es lento e inconsistente.
paso: Spotless/Checkstyle lo verifican en CI y bloquean lo que no cumple.
```

```practica
id: sb26-sonar
pregunta: SonarQube aporta en CI...
opciones:
- Un servidor web
- [x] Análisis de calidad: bugs, vulnerabilidades, code smells y cobertura, con un umbral que puede fallar el build
- Una base de datos
- Un cliente HTTP
pista: Mide la salud del código y pone una puerta de calidad.
paso: Analiza el código buscando bugs, vulnerabilidades y smells.
paso: Si no pasa el umbral (quality gate), hace fallar el pipeline.
```
