# Módulo 6: Pruebas limpias con JUnit 5

**Objetivo:** crear un proyecto Gradle con JUnit 5 y AssertJ, escribir pruebas con la estructura Dado-Cuando-Entonces y nombres que explican, usar pruebas parametrizadas, construir un cálculo de tarifa con TDD (rojo, verde, refactor) y lograr que las pruebas no dependan unas de otras.

**Vienes de:** [Módulo 5: Clases y principios SOLID](/curso/clean-code/5).

**Sigues con:** [Módulo 7: Refactorizar paso a paso](/curso/clean-code/7).

**Para practicar:** crea el proyecto `reparto-pruebas` del tema 1. El código va en `src/main/java/co/reparto/` y las pruebas en `src/test/java/co/reparto/`. Copia los archivos completos de cada ejemplo (la ruta de arriba de cada bloque dice dónde va) y ejecuta `./gradlew test` en macOS y Linux, o `gradlew test` en Windows. Debe salir lo mismo que en el bloque de salida (solo cambian los segundos).

## Aprende construyendo

### Tema 1: Proyecto Gradle con JUnit 5 y AssertJ · Básico · 20 min

#### Explicación

En un taller, el jefe consigue los repuestos, arma la moto y la prueba antes de entregarla. **Gradle** hace eso con tu proyecto: descarga las librerías, compila y corre las pruebas. **JUnit 5** (JUnit Jupiter) es el marco de pruebas: `@Test` marca un método como prueba. **AssertJ** da las **aserciones** (las líneas que revisan un resultado) con `assertThat`.

En Reparto, sin pruebas automáticas, cada cambio en la tarifa se revisa a mano, con calculadora. Con Gradle, `./gradlew test` revisa todas las tarifas en segundos, y el **wrapper** (`gradlew`) hace que todo el equipo use la misma versión de Gradle sin instalarla.

Se crean las carpetas `src/main/java` (el código) y `src/test/java` (las pruebas) y los archivos `settings.gradle` y `build.gradle`; se genera el wrapper una sola vez, y desde ahí todo se hace con `./gradlew test`.

#### Ejemplos

```animacion
cc06-proyecto
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Crear el proyecto**

Las carpetas, los dos archivos de Gradle y el wrapper. Para este paso necesitas Gradle instalado una sola vez (IntelliJ IDEA lo hace por ti si eliges File → New → Project con Build system Gradle).

1. Crea la carpeta `reparto-pruebas` y entra en ella.
2. Crea `settings.gradle` y `build.gradle` con el contenido de abajo.
3. Crea las carpetas del código y de las pruebas, y genera el wrapper (los comandos del bloque de salida).

`settings.gradle`

```groovy
// Define el nombre único del proyecto raíz para que Gradle identifique el build
rootProject.name = 'reparto-pruebas'
```

`build.gradle`

```groovy
plugins {
    // Activa las tareas estándar de compilación y pruebas para Java
    id 'java'
}

java {
    toolchain {
        // Fija Java 25 para que todo el equipo compile con la misma versión
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    // Alinea versiones compatibles de JUnit 5 mediante su BOM oficial
    testImplementation platform('org.junit:junit-bom:5.14.5')
    // API de JUnit Jupiter para escribir y anotar pruebas (@Test)
    testImplementation 'org.junit.jupiter:junit-jupiter'
    // Motor de ejecución requerido por Gradle 9 para lanzar JUnit Platform
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
    // Librería de aserciones fluidas (assertThat) exclusiva para pruebas
    testImplementation 'org.assertj:assertj-core:3.27.7'
}

test {
    // Indica a Gradle que descubra y ejecute pruebas con el motor JUnit 5
    useJUnitPlatform()
    testLogging {
        // Muestra el resultado de cada prueba sin saturar la consola con trazas largas
        events 'passed', 'failed'
        exceptionFormat = 'full'
        showStackTraces = false
    }
}
```

```salida
$ mkdir -p src/main/java/co/reparto src/test/java/co/reparto
$ gradle wrapper --gradle-version 9.2.1

BUILD SUCCESSFUL in 26s
$ ls
build.gradle
gradle
gradlew
gradlew.bat
settings.gradle
src
```

`testImplementation` trae JUnit y AssertJ solo para las pruebas. `testLogging` pide a Gradle escribir cada prueba con `PASSED` o `FAILED`. El wrapper creó `gradlew`, `gradlew.bat` y la carpeta `gradle`.

**Ejemplo 2 · La primera prueba**

Una prueba que solo revisa una suma, para comprobar que todo está bien conectado. `settings.gradle` y `build.gradle` quedan iguales que en el ejemplo 1.

`src/test/java/co/reparto/PrimeraPruebaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Prueba de humo inicial: verifica que Gradle, JUnit 5 y AssertJ están conectados
class PrimeraPruebaTest {
    @Test
    void sumaDePrueba() {
        assertThat(5000 + 1200).isEqualTo(6200);
    }
}
```

```salida
$ ./gradlew test
PrimeraPruebaTest > sumaDePrueba() PASSED

BUILD SUCCESSFUL in 39s
```

La primera vez, `./gradlew` descarga Gradle y las librerías: tarda más. `PASSED` quiere decir que la aserción se cumplió.

**Ejemplo 3 · Probar una clase de verdad**

Ahora se prueba código de Reparto: la clase va en `src/main`, su prueba en `src/test`, las dos en el paquete `co.reparto`. `PrimeraPruebaTest.java` sigue ahí.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

// Regla de negocio de producción: vive en src/main separada de las pruebas
public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        // Protege la invariante: no existen envíos con peso nulo o negativo
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos);
        }
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return esExpress ? tarifa + RECARGO_EXPRESS : tarifa;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Prueba unitaria en src/test: comparte paquete con la clase probada para acceder a ella sin fricción
class CalculadoraDeTarifaTest {
    @Test
    void envioNormalDe3KilosCuesta8600() {
        CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

        long tarifa = calculadora.calcular(3, false);

        // Verifica el cálculo estándar (5000 + 3 * 1200) sin recargo express
        assertThat(tarifa).isEqualTo(8600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > envioNormalDe3KilosCuesta8600() PASSED
PrimeraPruebaTest > sumaDePrueba() PASSED

BUILD SUCCESSFUL in 11s
```

Gradle corre todas las clases de prueba que encuentra en `src/test/java`: por eso salen las dos.

#### Comprueba que funciona

1. Dentro de `reparto-pruebas`, con `settings.gradle` y `build.gradle` ya creados, ejecuta los comandos del ejemplo 1 y luego `ls` (en Windows, `dir`). Debes ver: `BUILD SUCCESSFUL` y en la lista `gradlew`, `gradlew.bat`, la carpeta `gradle` y `src`.
2. Guarda `PrimeraPruebaTest.java` en `src/test/java/co/reparto/` y ejecuta `./gradlew test` (en Windows, `gradlew test`). Debes ver: `PrimeraPruebaTest > sumaDePrueba() PASSED` y `BUILD SUCCESSFUL`.
3. Agrega `CalculadoraDeTarifa.java` en `src/main/java/co/reparto/` y su prueba en `src/test/java/co/reparto/`, y ejecuta otra vez. Debes ver: `CalculadoraDeTarifaTest > envioNormalDe3KilosCuesta8600() PASSED` y también la línea de `PrimeraPruebaTest`.

**Si no ves eso:** si `gradle wrapper` no se reconoce, Gradle no está instalado → instálalo o crea el proyecto desde IntelliJ IDEA con Build system Gradle. Si `./gradlew test` termina en `BUILD SUCCESSFUL` sin ninguna línea `PASSED`, la prueba quedó fuera de `src/test/java/co/reparto/` → muévela a esa ruta exacta.


### Tema 2: Estructura Arrange-Act-Assert (Dado-Cuando-Entonces) · Básico · 15 min

#### Explicación

Una receta tiene tres partes: los ingredientes, la preparación y cómo debe quedar el plato. **Arrange-Act-Assert** (preparar, actuar, afirmar), también llamado **Dado-Cuando-Entonces**, ordena cada prueba igual: **Dado** prepara lo necesario, **Cuando** ejecuta la única acción que se prueba y **Entonces** revisa el resultado.

En Reparto, una prueba que revisa el envío normal y el express a la vez, si falla, no dice cuál de los dos se dañó. Con un caso por prueba, el nombre de la que falla ya señala la regla rota.

Se escribe una prueba por caso, con sus tres bloques: al principio con los comentarios `// Dado`, `// Cuando` y `// Entonces`, y con la costumbre, solo separados por una línea en blanco.

#### Ejemplos

```animacion
cc06-aaa
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una prueba con los tres bloques**

La tarifa de un envío normal de 3 kilos, con cada bloque marcado por un comentario.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

// Clase bajo prueba (SUT) con las constantes y reglas de cobro de Reparto
public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos);
        }
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return esExpress ? tarifa + RECARGO_EXPRESS : tarifa;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    @Test
    void envioNormal() {
        // Dado
        CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();
        // Cuando
        long tarifa = calculadora.calcular(3, false);
        // Entonces
        assertThat(tarifa).isEqualTo(8600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > envioNormal() PASSED

BUILD SUCCESSFUL in 1m 8s
```

Una sola acción en el bloque Cuando: `calcular(3, false)`.

**Ejemplo 2 · Un caso por prueba**

Se agrega el envío express como otra prueba. Los comentarios se cambian por líneas en blanco. `CalculadoraDeTarifa.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Un método independiente por caso permite aislar qué regla falló al leer el reporte
class CalculadoraDeTarifaTest {
    @Test
    void envioNormal() {
        CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

        long tarifa = calculadora.calcular(3, false);

        assertThat(tarifa).isEqualTo(8600);
    }

    @Test
    void envioExpress() {
        CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

        long tarifa = calculadora.calcular(3, true);

        // Separa visualmente Dado, Cuando y Entonces con líneas en blanco
        assertThat(tarifa).isEqualTo(12600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > envioExpress() PASSED
CalculadoraDeTarifaTest > envioNormal() PASSED

BUILD SUCCESSFUL in 10s
```

Dos pruebas, dos líneas en la salida. JUnit no promete un orden: aquí corrió primero la express.

**Ejemplo 3 · Cuando algo se daña, se sabe qué**

Alguien borró el recargo express de `CalculadoraDeTarifa`. La prueba queda igual que en el ejemplo 2.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos);
        }
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        // Regresión intencional: ignora esExpress para comprobar que la prueba lo detecta
        return tarifa;
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > envioExpress() FAILED
    org.opentest4j.AssertionFailedError: 
    expected: 12600L
     but was: 8600L
CalculadoraDeTarifaTest > envioNormal() PASSED
2 tests completed, 1 failed

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':test'.
> There were failing tests. See the report at: file:///home/tu-usuario/reparto-pruebas/build/reports/tests/test/index.html

BUILD FAILED in 16s
```

Solo falla `envioExpress`, y dice qué esperaba (`12600`) y qué recibió (`8600`): el problema está en el recargo, no en la tarifa base.

#### Comprueba que funciona

1. Copia los dos archivos del ejemplo 1 y ejecuta `./gradlew test`. Debes ver: `CalculadoraDeTarifaTest > envioNormal() PASSED`.
2. Cambia la prueba por la del ejemplo 2 y ejecuta. Debes ver: dos líneas, `envioExpress() PASSED` y `envioNormal() PASSED`, en cualquier orden.
3. Borra el recargo express de `CalculadoraDeTarifa.java`, como en el ejemplo 3, y ejecuta. Debes ver: `envioExpress() FAILED`, `expected: 12600L`, `but was: 8600L` y `envioNormal() PASSED`. Vuelve a poner el recargo y ejecuta: las dos deben quedar en `PASSED`.

**Si no ves eso:** si en el paso 3 todo sigue en `PASSED`, el archivo no quedó guardado o borraste el recargo en otra copia de la clase → revisa que editas el de `src/main`. Si el orden de las líneas cambia, no pasa nada: JUnit no promete un orden.


### Tema 3: Nombres de pruebas y @DisplayName · Básico · 10 min

#### Explicación

En una bodega, una caja marcada «caja 2» no dice nada; una marcada «repuestos de frenos» se entiende sin abrirla. El nombre de una prueba es esa etiqueta: dice el caso y el resultado esperado, como `envioExpressSumaRecargoDe4000`. **@DisplayName** permite escribir la etiqueta como una frase, con espacios y tildes.

En Reparto, cuando una prueba llamada `test2` falla, hay que abrir el código para saber qué regla se rompió. Con un buen nombre, la salida de Gradle ya lo dice.

Se piensa la frase «cuando pasa X, resulta Y» y se escribe en camelCase como nombre del método o, tal cual, dentro de `@DisplayName("...")` encima del método.

#### Ejemplos

```animacion
cc06-nombres
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Nombres que no dicen nada**

Dos pruebas llamadas `test1` y `test2`.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

// Implementación intacta mientras mejoramos la legibilidad de sus pruebas
public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos);
        }
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return esExpress ? tarifa + RECARGO_EXPRESS : tarifa;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    // Antipatrón: nombres genéricos que ocultan qué regla de negocio validan
    @Test
    void test1() {
        assertThat(calculadora.calcular(3, false)).isEqualTo(8600);
    }

    @Test
    void test2() {
        assertThat(calculadora.calcular(3, true)).isEqualTo(12600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > test1() PASSED
CalculadoraDeTarifaTest > test2() PASSED

BUILD SUCCESSFUL in 14s
```

Pasan, pero la salida no dice qué se probó.

**Ejemplo 2 · El nombre dice el caso y el resultado**

Solo cambian los nombres de los métodos. `CalculadoraDeTarifa.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    // El nombre describe escenario y resultado esperado para diagnosticar fallos sin abrir el archivo
    @Test
    void envioNormalDe3KilosCuesta8600() {
        assertThat(calculadora.calcular(3, false)).isEqualTo(8600);
    }

    @Test
    void envioExpressSumaRecargoDe4000() {
        assertThat(calculadora.calcular(3, true)).isEqualTo(12600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > envioNormalDe3KilosCuesta8600() PASSED
CalculadoraDeTarifaTest > envioExpressSumaRecargoDe4000() PASSED

BUILD SUCCESSFUL in 16s
```

La salida ya se lee como una lista de reglas del negocio.

**Ejemplo 3 · Una frase con @DisplayName**

Cada prueba lleva encima su frase. `CalculadoraDeTarifa.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    // @DisplayName presenta la especificación en lenguaje natural dentro del reporte de Gradle
    @Test
    @DisplayName("Un envío normal de 3 kg cuesta 8600")
    void envioNormal() {
        assertThat(calculadora.calcular(3, false)).isEqualTo(8600);
    }

    @Test
    @DisplayName("Un envío express suma 4000 de recargo")
    void envioExpress() {
        assertThat(calculadora.calcular(3, true)).isEqualTo(12600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > Un envío express suma 4000 de recargo PASSED
CalculadoraDeTarifaTest > Un envío normal de 3 kg cuesta 8600 PASSED

BUILD SUCCESSFUL in 15s
```

Gradle muestra la frase en lugar del nombre del método.

#### Comprueba que funciona

1. Copia los archivos del ejemplo 1 y ejecuta `./gradlew test`. Debes ver: `test1() PASSED` y `test2() PASSED`, que no dicen qué se probó.
2. Cambia la prueba por la del ejemplo 2 y ejecuta. Debes ver: `envioNormalDe3KilosCuesta8600() PASSED` y `envioExpressSumaRecargoDe4000() PASSED`.
3. Cambia por el ejemplo 3, con `@DisplayName`, y ejecuta. Debes ver: `Un envío express suma 4000 de recargo PASSED` y `Un envío normal de 3 kg cuesta 8600 PASSED`.

**Si no ves eso:** si en el paso 3 siguen saliendo los nombres de los métodos, falta `import org.junit.jupiter.api.DisplayName;` o la anotación quedó debajo del método → ponla encima, junto a `@Test`. Si salen los nombres viejos `test1`, Gradle no recompiló porque no guardaste el archivo.


### Tema 4: Aserciones con AssertJ · Básico · 15 min

#### Explicación

Un inspector de calidad no dice solo «está bien»: revisa que la caja pese más de cero, que quepa en el camión y que tenga la etiqueta correcta. Una **aserción** es esa revisión dentro de una prueba. Con **AssertJ**, `assertThat(valor)` empieza una aserción que se lee como frase y se completa con métodos como `isEqualTo`, `isBetween` o `contains`.

En Reparto se revisan números (tarifas), errores (un peso de cero kilos que se debe rechazar) y listas (los pedidos de una bodega). AssertJ tiene métodos para cada caso y, si algo falla, dice qué esperaba y qué recibió.

Se importa `assertThat` con `import static org.assertj.core.api.Assertions.assertThat;` y se encadenan los métodos que hagan falta. Para excepciones se usa `assertThatThrownBy(() -> ...)` con el código que debe fallar.

#### Ejemplos

```animacion
cc06-assertj
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Varias aserciones encadenadas**

La tarifa express es positiva, está entre 10000 y 20000 y es exactamente 12600.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

// Lógica de cálculo usada para demostrar aserciones encadenadas y de excepción en AssertJ
public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos);
        }
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return esExpress ? tarifa + RECARGO_EXPRESS : tarifa;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    @Test
    void envioExpressDe3Kilos() {
        // Aserciones fluidas encadenadas: validan signo, rango (literales long) y valor exacto
        assertThat(calculadora.calcular(3, true))
                .isPositive()
                .isBetween(10000L, 20000L)
                .isEqualTo(12600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > envioExpressDe3Kilos() PASSED

BUILD SUCCESSFUL in 13s
```

`isBetween` recibe `10000L` y `20000L` (con `L`) porque la tarifa es `long`.

**Ejemplo 2 · Revisar una excepción**

Se agrega una prueba: un peso de cero kilos se rechaza. `CalculadoraDeTarifa.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    @Test
    void envioExpressDe3Kilos() {
        assertThat(calculadora.calcular(3, true))
                .isPositive()
                .isBetween(10000L, 20000L)
                .isEqualTo(12600);
    }

    @Test
    void pesoCeroSeRechaza() {
        // assertThatThrownBy captura la lambda y verifica tanto la clase como el mensaje exacto
        assertThatThrownBy(() -> calculadora.calcular(0, false))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("El peso debe ser mayor que cero: 0");
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > pesoCeroSeRechaza() PASSED
CalculadoraDeTarifaTest > envioExpressDe3Kilos() PASSED

BUILD SUCCESSFUL in 15s
```

`() -> calculadora.calcular(0, false)` es el código que debe lanzar la excepción. AssertJ lo ejecuta y revisa su tipo y su mensaje.

**Ejemplo 3 · Aserciones sobre listas**

Una clase nueva, `Bodega`, guarda los códigos de los pedidos que recibe. Su prueba revisa la lista.

`src/main/java/co/reparto/Bodega.java`

```java
package co.reparto;

import java.util.ArrayList;
import java.util.List;

public class Bodega {
    private final List<String> pedidos = new ArrayList<>();

    public void recibir(String pedido) {
        pedidos.add(pedido);
    }

    // Devuelve una copia inmutable para proteger el encapsulamiento de la lista interna
    public List<String> pedidos() {
        return List.copyOf(pedidos);
    }
}
```

`src/test/java/co/reparto/BodegaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BodegaTest {
    @Test
    void guardaLosPedidosEnElOrdenEnQueLlegan() {
        Bodega bodega = new Bodega();

        bodega.recibir("P-104");
        bodega.recibir("P-105");

        // Aserciones sobre colecciones: valida tamaño, pertenencia y orden exacto de llegada
        assertThat(bodega.pedidos())
                .hasSize(2)
                .contains("P-105")
                .containsExactly("P-104", "P-105");
    }
}
```

```salida
$ ./gradlew test
BodegaTest > guardaLosPedidosEnElOrdenEnQueLlegan() PASSED
CalculadoraDeTarifaTest > pesoCeroSeRechaza() PASSED
CalculadoraDeTarifaTest > envioExpressDe3Kilos() PASSED

BUILD SUCCESSFUL in 1m 49s
```

`contains` revisa que esté, sin importar dónde; `containsExactly` revisa todos los elementos y también el orden.

#### Comprueba que funciona

1. Copia los archivos del ejemplo 1 y ejecuta `./gradlew test`. Debes ver: `envioExpressDe3Kilos() PASSED`.
2. Cambia la prueba por la del ejemplo 2 y ejecuta. Debes ver: `pesoCeroSeRechaza() PASSED` junto a la anterior.
3. Agrega `Bodega.java` y `BodegaTest.java` del ejemplo 3 y ejecuta. Debes ver: `BodegaTest > guardaLosPedidosEnElOrdenEnQueLlegan() PASSED` y las dos pruebas de la calculadora.

**Si no ves eso:** si sale `cannot find symbol: method assertThatThrownBy`, falta su `import static` arriba de la prueba. Si `isBetween` no compila, escribiste `10000` y `20000` sin la `L` → la tarifa es `long`, usa `10000L` y `20000L`.


### Tema 5: Pruebas parametrizadas con @ParameterizedTest · Intermedio · 15 min

#### Explicación

Un cajero que revisa diez billetes usa la misma máquina para todos: solo cambia el billete. Una **prueba parametrizada** es un solo método de prueba que JUnit ejecuta varias veces con datos distintos. Se marca con **@ParameterizedTest** y recibe los datos de **@CsvSource** (cada fila es un caso) o de **@ValueSource** (un valor por caso).

En Reparto, la tarifa tiene muchos casos: 1 kilo, 3 kilos, normal, express. Un método por caso llena la clase de pruebas copiadas y pegadas; con una tabla, agregar un caso es agregar una fila.

Se cambia `@Test` por `@ParameterizedTest`, se escribe la tabla en `@CsvSource` y el método recibe un parámetro por columna. Con `name`, cada caso se muestra con sus datos.

#### Ejemplos

```animacion
cc06-parametrizadas
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Una tabla de casos**

Tres casos de tarifa en un solo método. Cada fila trae los kilos, si es express y la tarifa esperada.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

// Clase bajo prueba con múltiples combinaciones de peso y modalidad
public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos);
        }
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return esExpress ? tarifa + RECARGO_EXPRESS : tarifa;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    // @ParameterizedTest evita duplicar métodos cuando solo cambian los datos de entrada y salida
    @ParameterizedTest
    @CsvSource({
            "1, false, 6200",
            "3, false, 8600",
            "3, true, 12600"
    })
    void calculaLaTarifa(long kilos, boolean esExpress, long esperada) {
        assertThat(calculadora.calcular(kilos, esExpress)).isEqualTo(esperada);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > calculaLaTarifa(long, boolean, long) > [1] 1, false, 6200 PASSED
CalculadoraDeTarifaTest > calculaLaTarifa(long, boolean, long) > [2] 3, false, 8600 PASSED
CalculadoraDeTarifaTest > calculaLaTarifa(long, boolean, long) > [3] 3, true, 12600 PASSED

BUILD SUCCESSFUL in 1m 1s
```

Un método, tres casos: `[1]`, `[2]` y `[3]` son las filas de la tabla, en orden.

**Ejemplo 2 · Cada caso con su nombre**

`name` arma el texto de cada caso: `{0}`, `{1}` y `{2}` son el primer, segundo y tercer valor de la fila. Se agrega también una fila de 10 kilos. `CalculadoraDeTarifa.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    // name personaliza cada ejecución en el reporte usando los índices de columna {0}, {1}, {2}
    @ParameterizedTest(name = "{0} kg, express: {1} -> {2}")
    @CsvSource({
            "1, false, 6200",
            "3, false, 8600",
            "3, true, 12600",
            "10, true, 21000"
    })
    void calculaLaTarifa(long kilos, boolean esExpress, long esperada) {
        assertThat(calculadora.calcular(kilos, esExpress)).isEqualTo(esperada);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > calculaLaTarifa(long, boolean, long) > 1 kg, express: false -> 6200 PASSED
CalculadoraDeTarifaTest > calculaLaTarifa(long, boolean, long) > 3 kg, express: false -> 8600 PASSED
CalculadoraDeTarifaTest > calculaLaTarifa(long, boolean, long) > 3 kg, express: true -> 12600 PASSED
CalculadoraDeTarifaTest > calculaLaTarifa(long, boolean, long) > 10 kg, express: true -> 21000 PASSED

BUILD SUCCESSFUL in 44s
```

El caso nuevo fue solo una fila: no hubo que escribir otro método.

**Ejemplo 3 · Un valor por caso con @ValueSource**

Tres pesos que se deben rechazar. Cada caso es un solo valor, así que basta `@ValueSource`. `CalculadoraDeTarifa.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CalculadoraDeTarifaTest {
    CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

    // @ValueSource inyecta un único parámetro por caso cuando no se necesita columna esperada
    @ParameterizedTest(name = "{0} kg se rechaza")
    @ValueSource(longs = {0, -1, -50})
    void rechazaPesosQueNoSonPositivos(long kilos) {
        assertThatThrownBy(() -> calculadora.calcular(kilos, false))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > rechazaPesosQueNoSonPositivos(long) > 0 kg se rechaza PASSED
CalculadoraDeTarifaTest > rechazaPesosQueNoSonPositivos(long) > -1 kg se rechaza PASSED
CalculadoraDeTarifaTest > rechazaPesosQueNoSonPositivos(long) > -50 kg se rechaza PASSED

BUILD SUCCESSFUL in 1m 49s
```

`longs = {...}` porque el parámetro es `long`; para texto sería `strings = {...}`.

#### Comprueba que funciona

1. Copia los archivos del ejemplo 1 y ejecuta `./gradlew test`. Debes ver: tres líneas, de `[1] 1, false, 6200 PASSED` a `[3] 3, true, 12600 PASSED`.
2. Cambia la prueba por la del ejemplo 2 y ejecuta. Debes ver: cuatro líneas con nombre, la última `10 kg, express: true -> 21000 PASSED`. El caso nuevo fue solo una fila.
3. Cambia por el ejemplo 3, con `@ValueSource`, y ejecuta. Debes ver: `0 kg se rechaza PASSED`, `-1 kg se rechaza PASSED` y `-50 kg se rechaza PASSED`.

**Si no ves eso:** si sale `cannot find symbol: class ParameterizedTest`, falta la dependencia `junit-jupiter` del tema 1 o su `import` → revisa los dos. Si en el paso 3 Gradle dice que no puede convertir el valor, usaste `ints = {...}` con un parámetro `long` → cámbialo a `longs = {...}`.


### Tema 6: TDD: rojo, verde, refactor · Intermedio · 25 min

#### Explicación

Un sastre toma las medidas antes de cortar la tela. **TDD** (Test-Driven Development, desarrollo guiado por pruebas) es escribir primero la prueba y después el código, en ciclos cortos de tres pasos: **rojo** (una prueba nueva que falla), **verde** (el código más simple que la hace pasar) y **refactor** (limpiar el código con todas las pruebas en verde).

En Reparto llega una regla nueva: el envío express suma 4000. Escribir primero la prueba obliga a decidir cómo se va a usar (`calcular(3, true)`), y verla fallar demuestra que la prueba sí revisa algo.

Se escribe la prueba y se ve en rojo; se cambia el código hasta verla en verde; se limpia (un número suelto pasa a constante) y se ejecuta otra vez para confirmar que sigue en verde.

#### Ejemplos

```animacion
cc06-tdd
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Rojo: la prueba del recargo express**

Se parte del final de la animación: `calcular` solo recibe los kilos. Se escribe primero la prueba del express, que usa `calcular(3, true)`.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

// Estado inicial antes del cambio: calcular todavía no soporta envíos express
public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;

    public long calcular(long kilos) {
        return TARIFA_BASE + kilos * PRECIO_POR_KILO;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraDeTarifaTest {
    @Test
    void unKiloCuesta6200() {
        assertThat(new CalculadoraDeTarifa().calcular(1)).isEqualTo(6200);
    }

    @Test
    void tresKilosCuestan8600() {
        assertThat(new CalculadoraDeTarifa().calcular(3)).isEqualTo(8600);
    }

    @Test // Paso Rojo (TDD): define la nueva firma deseada antes de implementarla; falla al compilar
    void expressSuma4000() {
        assertThat(new CalculadoraDeTarifa().calcular(3, true)).isEqualTo(12600);
    }
}
```

```salida
$ ./gradlew test
~/reparto-pruebas/src/test/java/co/reparto/CalculadoraDeTarifaTest.java:20: error: method calcular in class CalculadoraDeTarifa cannot be applied to given types;
        assertThat(new CalculadoraDeTarifa().calcular(3, true)).isEqualTo(12600);
                                            ^
  required: long
  found:    int,boolean
  reason: actual and formal argument lists differ in length
1 error
[Incubating] Problems report is available at: file:///home/tu-usuario/reparto-pruebas/build/reports/problems/problems-report.html

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':compileTestJava'.
> Compilation failed; see the compiler output below.
  ~/reparto-pruebas/src/test/java/co/reparto/CalculadoraDeTarifaTest.java:20: error: method calcular in class CalculadoraDeTarifa cannot be applied to given types;
          assertThat(new CalculadoraDeTarifa().calcular(3, true)).isEqualTo(12600);
                                              ^
    required: long
    found:    int,boolean
    reason: actual and formal argument lists differ in length
  1 error

BUILD FAILED in 14s
```

Rojo: ni siquiera compila, porque `calcular` todavía no recibe el segundo dato. Un error de compilación también cuenta como rojo.

**Ejemplo 2 · Verde: el código más simple que pasa**

Se agrega el parámetro `esExpress` y se suma 4000 cuando es `true`. Las dos pruebas viejas reciben `false`.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;

    // Paso Verde (TDD): implementación mínima que hace pasar las pruebas; el literal 4000 se refactoriza después
    public long calcular(long kilos, boolean esExpress) {
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        if (esExpress) {
            tarifa = tarifa + 4000;
        }
        return tarifa;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Todas las pruebas se adaptan al nuevo contrato con el parámetro booleano esExpress
class CalculadoraDeTarifaTest {
    @Test
    void unKiloCuesta6200() {
        assertThat(new CalculadoraDeTarifa().calcular(1, false)).isEqualTo(6200);
    }

    @Test
    void tresKilosCuestan8600() {
        assertThat(new CalculadoraDeTarifa().calcular(3, false)).isEqualTo(8600);
    }

    @Test
    void expressSuma4000() {
        assertThat(new CalculadoraDeTarifa().calcular(3, true)).isEqualTo(12600);
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > unKiloCuesta6200() PASSED
CalculadoraDeTarifaTest > expressSuma4000() PASSED
CalculadoraDeTarifaTest > tresKilosCuestan8600() PASSED

BUILD SUCCESSFUL in 22s
```

Verde: las tres pasan. El `4000` suelto se deja así por ahora; se limpia en el paso siguiente.

**Ejemplo 3 · Refactor: nombrar el número**

Con todo en verde, el `4000` pasa a la constante `RECARGO_EXPRESS`. La prueba queda igual que en el ejemplo 2.

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    // Paso Refactor (TDD): extrae el número mágico a una constante con respaldo de la suite en verde
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        if (esExpress) {
            tarifa = tarifa + RECARGO_EXPRESS;
        }
        return tarifa;
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > unKiloCuesta6200() PASSED
CalculadoraDeTarifaTest > expressSuma4000() PASSED
CalculadoraDeTarifaTest > tresKilosCuestan8600() PASSED

BUILD SUCCESSFUL in 21s
```

La misma salida: el refactor cambió cómo se lee el código, no lo que hace. Ese es el ciclo completo.

#### Comprueba que funciona

1. Copia los archivos del ejemplo 1 (la prueba usa `calcular(3, true)` y la clase aún no lo acepta) y ejecuta `./gradlew test`. Debes ver: `error: method calcular in class CalculadoraDeTarifa cannot be applied to given types;` y `BUILD FAILED`. Eso es el rojo.
2. Cambia los archivos por los del ejemplo 2 y ejecuta. Debes ver: `unKiloCuesta6200() PASSED`, `expressSuma4000() PASSED` y `tresKilosCuestan8600() PASSED`. Eso es el verde.
3. Cambia solo `CalculadoraDeTarifa.java` por el del ejemplo 3, con `RECARGO_EXPRESS`, y ejecuta. Debes ver: las mismas tres líneas en `PASSED`. El refactor no cambió el resultado.

**Si no ves eso:** si en el paso 2 sale el mismo error del paso 1, la prueba se actualizó pero la clase no → guarda `CalculadoraDeTarifa.java` con el parámetro `esExpress`. Si en el paso 2 fallan `unKiloCuesta6200` o `tresKilosCuestan8600`, a sus llamadas les falta el `false`.


### Tema 7: Pruebas que no se pisan · Intermedio · 15 min

#### Explicación

Si dos cocineros usan la misma olla sin lavarla, el segundo encuentra restos del primero. Las pruebas deben ser **independientes**: cada una prepara lo suyo y no depende de lo que dejaron las otras. **@BeforeEach** marca un método que JUnit ejecuta antes de cada prueba, para que todas empiecen desde cero.

En Reparto, si dos pruebas comparten una `Bodega` en un campo `static`, la segunda encuentra el pedido de la primera y falla, aunque el código esté bien. Y pasa o falla según el orden en que corran, que JUnit no promete.

Se crea el objeto dentro de cada prueba o en un método con `@BeforeEach`, nunca en un campo `static`. Para comprobarlo, se corre una prueba sola con `--tests`.

#### Ejemplos

```animacion
cc06-independientes
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Cada prueba con su propia bodega**

Cada prueba crea su `Bodega` adentro. No comparten nada.

`src/main/java/co/reparto/Bodega.java`

```java
package co.reparto;

import java.util.ArrayList;
import java.util.List;

// Objeto con estado mutable que exige aislamiento entre pruebas
public class Bodega {
    private final List<String> pedidos = new ArrayList<>();

    public void recibir(String pedido) {
        pedidos.add(pedido);
    }

    public int cantidad() {
        return pedidos.size();
    }
}
```

`src/test/java/co/reparto/BodegaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Cada prueba instancia su propio estado para ser independiente del orden de ejecución
class BodegaTest {
    @Test
    void recibeUnPedido() {
        Bodega bodega = new Bodega();
        bodega.recibir("P-104");
        assertThat(bodega.cantidad()).isEqualTo(1);
    }

    @Test
    void recibeOtroPedido() {
        Bodega bodega = new Bodega();
        bodega.recibir("P-105");
        assertThat(bodega.cantidad()).isEqualTo(1);
    }
}
```

```salida
$ ./gradlew test
BodegaTest > recibeUnPedido() PASSED
BodegaTest > recibeOtroPedido() PASSED

BUILD SUCCESSFUL in 16s
```

Las dos pasan en cualquier orden: cada una empieza con una bodega vacía.

**Ejemplo 2 · La trampa: una bodega static compartida**

Para no repetir `new Bodega()`, alguien la movió a un campo `static`. `Bodega.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/BodegaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BodegaTest {
    // Antipatrón: un campo static comparte estado entre pruebas y provoca fallos dependientes del orden
    static Bodega bodega = new Bodega();

    @Test
    void recibeUnPedido() {
        bodega.recibir("P-104");
        assertThat(bodega.cantidad()).isEqualTo(1);
    }

    @Test
    void recibeOtroPedido() {
        bodega.recibir("P-105");
        assertThat(bodega.cantidad()).isEqualTo(1);
    }
}
```

```salida
$ ./gradlew test
BodegaTest > recibeUnPedido() PASSED
BodegaTest > recibeOtroPedido() FAILED
    org.opentest4j.AssertionFailedError: 
    expected: 1
     but was: 2
2 tests completed, 1 failed

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':test'.
> There were failing tests. See the report at: file:///home/tu-usuario/reparto-pruebas/build/reports/tests/test/index.html

BUILD FAILED in 16s
$ ./gradlew test --tests BodegaTest.recibeOtroPedido
BodegaTest > recibeOtroPedido() PASSED

BUILD SUCCESSFUL in 12s
```

Con las dos, la segunda encuentra 2 pedidos y falla. Sola, la misma prueba pasa: esa es la señal de que depende de otra.

**Ejemplo 3 · El arreglo: @BeforeEach**

Un campo normal (no `static`) y un método con `@BeforeEach` que crea una bodega nueva antes de cada prueba. `Bodega.java` queda igual que en el ejemplo 1.

`src/test/java/co/reparto/BodegaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BodegaTest {
    private Bodega bodega;

    // @BeforeEach reinicia el fixture antes de cada @Test para evitar estado compartido
    @BeforeEach
    void prepararBodegaVacia() {
        bodega = new Bodega();
    }

    @Test
    void recibeUnPedido() {
        bodega.recibir("P-104");
        assertThat(bodega.cantidad()).isEqualTo(1);
    }

    @Test
    void recibeOtroPedido() {
        bodega.recibir("P-105");
        assertThat(bodega.cantidad()).isEqualTo(1);
    }
}
```

```salida
$ ./gradlew test
BodegaTest > recibeUnPedido() PASSED
BodegaTest > recibeOtroPedido() PASSED

BUILD SUCCESSFUL in 14s
```

No se repite `new Bodega()` en cada prueba, y aun así ninguna ve lo que dejó la otra.

#### Comprueba que funciona

1. Copia los archivos del ejemplo 1 y ejecuta `./gradlew test`. Debes ver: `recibeUnPedido() PASSED` y `recibeOtroPedido() PASSED`.
2. Cambia la prueba por la del ejemplo 2 (bodega `static` compartida) y ejecuta. Debes ver: una de las dos en `FAILED` con `expected: 1` y `but was: 2`.
3. Ejecuta solo esa prueba con `./gradlew test --tests BodegaTest.recibeOtroPedido`. Debes ver: `BodegaTest > recibeOtroPedido() PASSED`. Sola pasa: depende de la otra.
4. Cambia por el ejemplo 3, con `@BeforeEach`, y ejecuta `./gradlew test`. Debes ver: las dos en `PASSED`.

**Si no ves eso:** si en el paso 2 falla `recibeUnPedido` en vez de `recibeOtroPedido`, JUnit las corrió en otro orden; es el mismo problema → en el paso 3 ejecuta sola la que falló. Si en el paso 4 sigue fallando, el campo todavía dice `static` → quítalo.


### Tema 8: El error más común: build.gradle incompleto · Básico · 10 min

#### Explicación

Un carro sin llave no arranca, aunque el motor esté perfecto. Al configurar JUnit con Gradle hay dos «llaves»: el **JUnit Platform launcher** (la librería que arranca JUnit, en `dependencies`) y **useJUnitPlatform()** (la orden que le dice a Gradle que las pruebas son de JUnit 5, dentro de `test { }`).

En Reparto, si falta cualquiera de las dos, `./gradlew test` falla antes de correr una sola prueba. Desde Gradle 9 el launcher ya no viene incluido, y sin `useJUnitPlatform()` Gradle no encuentra pruebas y se detiene.

Se lee la línea `* What went wrong:` de la salida: `Failed to load JUnit Platform` pide el launcher; `did not discover any tests` pide `useJUnitPlatform()`. Se agrega la línea que falta y se ejecuta otra vez.

#### Ejemplos

```animacion
cc06-error-launcher
```

Más ejemplos, de a un escalón:

**Ejemplo 1 · Falta el launcher**

En `dependencies` no está la línea `testRuntimeOnly 'org.junit.platform:junit-platform-launcher'`.

`build.gradle`

```groovy
plugins {
    id 'java'
}

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    testImplementation platform('org.junit:junit-bom:5.14.5')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    // Error intencional: falta testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
    testImplementation 'org.assertj:assertj-core:3.27.7'
}

test {
    useJUnitPlatform()
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
        showStackTraces = false
    }
}
```

`src/main/java/co/reparto/CalculadoraDeTarifa.java`

```java
package co.reparto;

// El código de producción es correcto; el fallo ocurre en la configuración de Gradle
public class CalculadoraDeTarifa {
    static final long TARIFA_BASE = 5000;
    static final long PRECIO_POR_KILO = 1200;
    static final long RECARGO_EXPRESS = 4000;

    public long calcular(long kilos, boolean esExpress) {
        if (kilos <= 0) {
            throw new IllegalArgumentException("El peso debe ser mayor que cero: " + kilos);
        }
        long tarifa = TARIFA_BASE + kilos * PRECIO_POR_KILO;
        return esExpress ? tarifa + RECARGO_EXPRESS : tarifa;
    }
}
```

`src/test/java/co/reparto/CalculadoraDeTarifaTest.java`

```java
package co.reparto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// La prueba también es válida, pero no llega a ejecutarse sin el launcher de JUnit Platform
class CalculadoraDeTarifaTest {
    @Test
    void envioNormalDe3KilosCuesta8600() {
        CalculadoraDeTarifa calculadora = new CalculadoraDeTarifa();

        long tarifa = calculadora.calcular(3, false);

        assertThat(tarifa).isEqualTo(8600);
    }
}
```

```salida
$ ./gradlew test

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':test'.
> Test process encountered an unexpected problem.
   > Could not start Gradle Test Executor 6: Failed to load JUnit Platform.  Please ensure that all JUnit Platform dependencies are available on the test's runtime classpath, including the JUnit Platform launcher.

BUILD FAILED in 25s
```

No corrió ninguna prueba: Gradle no pudo arrancar JUnit. El mensaje lo dice al final: `including the JUnit Platform launcher`.

**Ejemplo 2 · Falta useJUnitPlatform()**

El launcher ya está, pero ahora falta `useJUnitPlatform()` dentro de `test { }`. Los dos archivos `.java` quedan iguales que en el ejemplo 1.

`build.gradle`

```groovy
plugins {
    id 'java'
}

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    testImplementation platform('org.junit:junit-bom:5.14.5')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
    testImplementation 'org.assertj:assertj-core:3.27.7'
}

test {
    // Error intencional: falta useJUnitPlatform() y Gradle 9 falla al no descubrir pruebas
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
        showStackTraces = false
    }
}
```

```salida
$ ./gradlew test
FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':test'.
> There are test sources present and no filters are applied, but the test task did not discover any tests to execute. This is likely due to a misconfiguration. Please check your test configuration. If this is not a misconfiguration, this error can be disabled by setting the 'failOnNoDiscoveredTests' property to false.

BUILD FAILED in 11s
```

Sin esa línea, Gradle busca pruebas de otro tipo, no encuentra ninguna y, desde Gradle 9, falla en vez de quedarse callado.

**Ejemplo 3 · Las dos líneas en su lugar**

`build.gradle` vuelve a estar completo, como en el tema 1. Los dos archivos `.java` quedan iguales que en el ejemplo 1.

`build.gradle`

```groovy
plugins {
    id 'java'
}

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    testImplementation platform('org.junit:junit-bom:5.14.5')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    // Pieza 1: proveedor en tiempo de ejecución para arrancar JUnit Platform
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
    testImplementation 'org.assertj:assertj-core:3.27.7'
}

test {
    // Pieza 2: habilita el descubrimiento de pruebas JUnit 5 en la tarea test
    useJUnitPlatform()
    testLogging {
        events 'passed', 'failed'
        exceptionFormat = 'full'
        showStackTraces = false
    }
}
```

```salida
$ ./gradlew test
CalculadoraDeTarifaTest > envioNormalDe3KilosCuesta8600() PASSED

BUILD SUCCESSFUL in 13s
```

La prueba corre y pasa. Si alguna vez `./gradlew test` falla sin mostrar ninguna prueba, revisa primero estas dos líneas.

#### Comprueba que funciona

1. Quita de `build.gradle` la línea `testRuntimeOnly 'org.junit.platform:junit-platform-launcher'` y ejecuta `./gradlew test`. Debes ver: `Failed to load JUnit Platform` y al final del mensaje `including the JUnit Platform launcher`.
2. Vuelve a poner esa línea, quita `useJUnitPlatform()` de `test { }` y ejecuta. Debes ver: `the test task did not discover any tests to execute`.
3. Deja `build.gradle` completo, como en el tema 1, y ejecuta. Debes ver: `CalculadoraDeTarifaTest > envioNormalDe3KilosCuesta8600() PASSED` y `BUILD SUCCESSFUL`.

**Si no ves eso:** si en el paso 1 o 2 la prueba pasa igual, Gradle usó un resultado guardado → ejecuta `./gradlew test --rerun-tasks`. Si en el paso 3 sigue el error, la línea del launcher quedó fuera del bloque `dependencies { }` o `useJUnitPlatform()` quedó fuera de `test { }`.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cc6-tdd
pregunta: ¿Cuál es el ciclo de TDD (desarrollo guiado por pruebas)?
opciones:
- Escribir, probar, documentar
- [x] Rojo (prueba que falla), verde (código que la pasa), refactor
- Diseñar, codificar, desplegar
- Refactor, verde, rojo
pista: Primero la prueba falla, luego pasa, luego se limpia.
paso: Se escribe primero una prueba que falla (rojo).
paso: Se escribe el mínimo código para pasarla (verde) y luego se refactoriza.
```

```practica
id: cc6-aaa
pregunta: ¿Qué significa la estructura AAA de una prueba?
opciones:
- Autor, Año, Archivo
- [x] Arrange (preparar), Act (actuar), Assert (verificar)
- Assert, Assert, Assert
- Antes, Ahora, Después
pista: Tres fases claras en cada prueba.
paso: Arrange prepara los datos; Act ejecuta lo que se prueba.
paso: Assert verifica el resultado esperado.
```
