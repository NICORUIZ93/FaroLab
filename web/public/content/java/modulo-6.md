# Módulo 6: Pruebas unitarias modernas con JUnit 5

**Objetivo:** blindar el submódulo `:dominio` de **Tienda Aurora** con pruebas automáticas rápidas y expresivas en **JUnit 5** (Jupiter), dominando Arrange-Act-Assert, ciclo de vida sin estado compartido, `assertAll`, `assertThrows`, agrupación `@Nested` y pruebas parametrizadas con `@ValueSource` y `@CsvSource`.

**Vienes de:** [Módulo 5: Construcción de proyectos con Gradle (y contraste con Maven)](/curso/java/5).

**Sigues con:** [Módulo 7: Dobles de prueba y aislamiento con Mockito](/curso/java/7).

## Aprende construyendo

### Tema 1: Anatomía de un test JUnit 5: Arrange-Act-Assert y useJUnitPlatform · Integración · 60 min

#### Explicación

Probar ejecutando `main` manualmente solo cubre el caso que miraste hoy: mañana cambias el porcentaje de descuento y puedes romper el cálculo del IVA sin darte cuenta. Una prueba unitaria con **JUnit 5** automatiza esa verificación en milisegundos cada vez que guardas cambios o subes código a CI.

Para que Gradle descubra y ejecute las anotaciones `@Test` modernas de `org.junit.jupiter.api.Test`, el archivo `dominio/build.gradle.kts` debe incluir **`tasks.test { useJUnitPlatform() }`** junto con `junit-bom` y `junit-platform-launcher`. Dentro de cada método `@Test`, el patrón **Arrange-Act-Assert** divide la lectura en tres pasos: preparas datos (*Arrange*), ejecutas una acción (*Act*) y verificas el resultado esperado (*Assert*).

#### Ejemplos

```animacion
j06-junit-aaa
```

[Laboratorio visual interactivo: Anatomía de un test JUnit 5 y ciclo de vida](/visuals/temas/java/modulo-9-testing.html)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Arr["1. Arrange (preparar pedido y precios)"] --> Act["2. Act (calcularSubtotal + cupon + IVA)"]
  Act --> Ass["3. Assert (verificar 3830 -> 3447 -> 4102)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `tasks.test { useJUnitPlatform() }` | Conecta Gradle con el motor de ejecución de JUnit 5 | Gradle 9 falla con `did not discover any tests to execute` |
| `platform("org.junit:junit-bom:5.12.1")` | Alinea versiones compatibles entre `jupiter-api`, `params` y `launcher` | Riesgo de incompatibilidades entre API y motor en classpath |
| Patrón Arrange-Act-Assert | Separa la preparación del escenario respecto a la acción verificada | Tests confusos que mezclan creación de objetos con múltiples aserciones |

**Archivo — `dominio/src/test/java/com/aurora/dominio/CalculadoraPedidoTest.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — CalculadoraPedidoTest.java</summary>

```java
package com.aurora.dominio;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@DisplayName("CalculadoraPedido: subtotales, cupones e IVA exacto")
class CalculadoraPedidoTest {

    private CalculadoraPedido calculadora;
    private Producto cafe;
    private Producto pan;

    @BeforeEach
    void prepararEscenario() {
        calculadora = new CalculadoraPedido();
        cafe = new Producto("CAF-001", "Café de Origen", 1490L);
        pan = new Producto("PAN-002", "Pan de Masa Madre", 850L);
    }

    @Test
    @DisplayName("calcula subtotal, aplica cupón AURORA10 y suma IVA 19% sin pérdida de precisión")
    void calculaSubtotalDescuentoEIva() {
        // Arrange
        List<LineaPedido> lineas = List.of(new LineaPedido(cafe, 2), new LineaPedido(pan, 1));

        // Act
        long subtotal = calculadora.calcularSubtotal(lineas);
        long conDescuento = calculadora.aplicarCupon(subtotal, "AURORA10");
        long total = calculadora.calcularTotalConIva(conDescuento);

        // Assert
        assertAll(
                "Desglose financiero del pedido",
                () -> assertEquals(3830L, subtotal),
                () -> assertEquals(3447L, conDescuento),
                () -> assertEquals(4102L, total)
        );
    }

    @Test
    @DisplayName("rechaza pedidos vacíos con IllegalArgumentException")
    void rechazaPedidoVacio() {
        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> calculadora.calcularSubtotal(List.of())
        );

        assertEquals("El pedido debe tener al menos una línea", error.getMessage());
    }
}
```

</details>

```bash
./gradlew :dominio:test --tests "*CalculadoraPedidoTest"
```

```salida
<testsuite name="CalculadoraPedido: subtotales, cupones e IVA exacto" tests="2" skipped="0" failures="0" errors="0">
  <testcase name="rechaza pedidos vacíos con IllegalArgumentException" .../>
  <testcase name="calcula subtotal, aplica cupón AURORA10 y suma IVA 19% sin pérdida de precisión" .../>
</testsuite>
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew :dominio:test --tests "*CalculadoraPedidoTest"`.
2. Confirma que `CalculadoraPedidoTest` pasa sus 2 casos (`3830L → 3447L → 4102L` y pedido vacío).
3. **Rompe y comprueba · 2 min:** comenta temporalmente `useJUnitPlatform()` en `dominio/build.gradle.kts`, ejecuta `./gradlew :dominio:test --rerun-tasks` y observa el mensaje exacto de Gradle:
   `There are test sources present and no filters are applied, but the test task did not discover any tests to execute.` Luego restaura `useJUnitPlatform()`.

---

### Tema 2: Ciclo de vida (@BeforeEach, @AfterEach) y aislamiento sin estado compartido · Integración · 60 min

#### Explicación

Una batería de pruebas es confiable únicamente si cada prueba es **independiente** de las demás: el resultado nunca debe cambiar porque ejecutes una sola clase o toda la suite en orden distinto. Por defecto, JUnit 5 crea una nueva instancia de la clase de test para cada método `@Test`, evitando que los campos de instancia se contaminen entre sí.

El método anotado con **`@BeforeEach`** se ejecuta justo antes de cada prueba para entregar objetos recién construidos (`new InventarioMemoria()` con stock inicial conocido). Por simetría, **`@AfterEach`** sirve para liberar recursos externos si llegaras a abrir archivos o conexiones temporales.

#### Ejemplos

```animacion
j06-junit-ciclo-vida
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@BeforeEach` | Reinicia colaboradores mutables antes de cada `@Test` | Duplicas código de inicialización en todos los métodos |
| Instancia por `@Test` (sin `static`) | Evita acoplar el orden de ejecución entre pruebas | Una prueba que gasta stock hace fallar la siguiente al azar |
| `@AfterEach` | Garantiza limpieza determinista incluso si la aserción falló | Archivos o recursos temporales quedan abiertos tras un fallo |

**Fragmento de ciclo de vida en `InventarioMemoriaTest.java`:**

```java
// Nunca `static`: cada @Test recibe su propia instancia nueva antes de ejecutarse
private InventarioMemoria inventario;

@BeforeEach // Reinicia existencias conocidas para impedir dependencias de orden entre pruebas
void prepararInventarioFresco() {
    inventario = new InventarioMemoria();
    inventario.registrarStock("CAF-001", 4);
}
```

```bash
./gradlew :dominio:test --tests "*InventarioMemoriaTest"
```

```salida
<testsuite name="cuando hay stock suficiente" tests="2" skipped="0" failures="0" errors="0"/>
<testsuite name="cuando falta stock" tests="1" skipped="0" failures="0" errors="0"/>
```

#### Comprueba que funciona

1. Verifica que `InventarioMemoria` no es `static` y se reinicializa en `prepararInventarioFresco()`.
2. Ejecuta `./gradlew :dominio:test --tests "*InventarioMemoriaTest"` y valida que `descuentaSaldoExacto` y `acumulaEntradas` arrancan siempre desde `4`.
3. **Rompe y comprueba · 2 min:** declara temporalmente `private static InventarioMemoria inventario = new InventarioMemoria();` moviendo el registro a `@BeforeAll`, ejecuta de nuevo la suite y observa cómo el primer test altera el saldo inicial del segundo antes de restaurar `@BeforeEach`.

---

### Tema 3: Aserciones expresivas (assertAll) y verificación exacta de excepciones (assertThrows) · Integración · 60 min

#### Explicación

Cuando una operación calcula tres campos relacionados y usas tres `assertEquals` consecutivos, si falla el primero JUnit aborta el método y te oculta si los otros dos también estaban rotos. **`assertAll(...)`** ejecuta todas las lambdas de aserción juntas y muestra en un único reporte cada propiedad que no coincidió.

Para validar caminos de error de dominio, nunca uses bloques `try/catch` mudos: **`assertThrows(SinStockException.class, () -> ...)`** exige que la lambda lance exactamente esa excepción y además te **devuelve la instancia capturada** para comprobar su mensaje, su SKU y verificar que el inventario quedó intacto.

#### Ejemplos

```animacion
j06-junit-aserciones
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `assertAll(...)` | Evalúa múltiples aserciones independientes en una misma prueba | El primer fallo oculta el estado de las demás comprobaciones |
| `assertThrows(Clase.class, lambda)` | Comprueba el tipo exacto de excepción y devuelve el objeto lanzado | Un `try/catch` genérico puede dejar pasar excepciones equivocadas |
| Aserción post-error | Verifica que el dominio no quedó corrupto tras fallar | Un método podría lanzar la excepción después de haber descontado stock igual |

**Verificación de excepción y estado en `InventarioMemoriaTest.java`:**

```java
// assertThrows exige el tipo exacto SinStockException y captura la instancia para validarla
SinStockException error = assertThrows(
        SinStockException.class,
        () -> inventario.descontarStock("CAF-001", 10)
);

// assertAll evalúa todas las comprobaciones aunque una falle, dando diagnóstico completo
assertAll(
        () -> assertEquals("CAF-001", error.getSku()),
        () -> assertEquals(10, error.getSolicitado()),
        () -> assertEquals(4, error.getDisponible()),
        () -> assertEquals("Sin stock para CAF-001: pediste 10, disponible 4", error.getMessage()),
        () -> assertEquals(4, inventario.consultarStock("CAF-001")) // Saldo intacto tras fallar
);
```

```bash
./gradlew :dominio:test --tests "*lanzaExcepcionDeDominio*"
```

```salida
<testsuite name="cuando falta stock" tests="1" skipped="0" failures="0" errors="0">
  <testcase name="lanza SinStockException con SKU, pedido y disponible sin alterar el saldo" time="0.004"/>
</testsuite>
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Observa que se valida tanto el mensaje exacto como el saldo restante (`4`).
2. Ejecuta `./gradlew :dominio:test --tests "*lanzaExcepcionDeDominio*"` y confirma el pase en verde.
3. **Rompe y comprueba · 2 min:** cambia temporalmente la cantidad esperada `4` en `error.getDisponible()` por `99`, ejecuta la prueba y revisa cómo `assertAll` informa claramente la diferencia esperada vs real en el reporte antes de restaurar `4`.

---

### Tema 4: Organizar especificaciones vivas con @Nested y @DisplayName · Integración · 60 min

#### Explicación

Un archivo de pruebas bien diseñado funciona como documentación ejecutable del negocio. Si nombras tus métodos como `test1()` o `testError2()`, el reporte HTML tras compilar no comunica qué comportamiento falló ni bajo qué precondición.

Con **`@DisplayName`** escribes frases claras en español sobre la regla verificada, y con **`@Nested`** agrupas clases internas por contexto (*cuando hay stock suficiente* vs *cuando falta stock*). Al ejecutarse, Gradle y el reporte HTML de JUnit muestran un árbol jerárquico legible directamente por producto y desarrollo.

#### Ejemplos

```animacion
j06-junit-nested
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
  Root["InventarioMemoria: control de existencias por SKU"] --> Hay["@Nested: cuando hay stock suficiente (2 tests)"]
  Root --> Falta["@Nested: cuando falta stock (1 test)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@DisplayName("...")` | Sustituye el nombre Java en el reporte de Gradle por lenguaje de negocio | Reportes técnicos difíciles de interpretar en fallos de CI |
| `@Nested` | Crea subgrupos de escenario con posible `@BeforeEach` específico | Decenas de `@Test` planos sin estructura por precondición |
| Reporte HTML de Gradle | Resume tests ejecutados, omitidos, tiempos y trazas exactas | Solo ves texto disperso en consola |

**Archivo — `dominio/src/test/java/com/aurora/dominio/InventarioMemoriaTest.java`:**

<details>
<summary>Red de seguridad: comparar con el archivo completo — InventarioMemoriaTest.java</summary>

```java
package com.aurora.dominio;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@DisplayName("InventarioMemoria: control de existencias por SKU")
class InventarioMemoriaTest {

    private InventarioMemoria inventario;

    @BeforeEach
    void prepararInventarioFresco() {
        inventario = new InventarioMemoria();
        inventario.registrarStock("CAF-001", 4);
    }

    // @Nested agrupa casos según precondición para producir un árbol legible en reportes
    @Nested
    @DisplayName("cuando hay stock suficiente")
    class CuandoHayStock {

        @Test
        @DisplayName("descuenta la cantidad solicitada y deja el saldo exacto")
        void descuentaSaldoExacto() {
            inventario.descontarStock("CAF-001", 3);

            assertEquals(1, inventario.consultarStock("CAF-001"));
        }

        @Test
        @DisplayName("acumula nuevas entradas sobre el mismo SKU")
        void acumulaEntradas() {
            inventario.registrarStock("CAF-001", 6);

            assertEquals(10, inventario.consultarStock("CAF-001"));
        }
    }

    @Nested
    @DisplayName("cuando falta stock")
    class CuandoFaltaStock {

        @Test
        @DisplayName("lanza SinStockException con SKU, pedido y disponible sin alterar el saldo")
        void lanzaExcepcionDeDominioYNoAlteraSaldo() {
            SinStockException error = assertThrows(
                    SinStockException.class,
                    () -> inventario.descontarStock("CAF-001", 10)
            );

            // Verificamos los atributos de negocio y que el saldo permaneció en 4
            assertAll(
                    () -> assertEquals("CAF-001", error.getSku()),
                    () -> assertEquals(10, error.getSolicitado()),
                    () -> assertEquals(4, error.getDisponible()),
                    () -> assertEquals("Sin stock para CAF-001: pediste 10, disponible 4", error.getMessage()),
                    () -> assertEquals(4, inventario.consultarStock("CAF-001"))
            );
        }
    }
}
```

</details>

```bash
head -n 5 dominio/build/test-results/test/TEST-com.aurora.dominio.InventarioMemoriaTest*.xml
```

```salida
==> dominio/build/test-results/test/TEST-com.aurora.dominio.InventarioMemoriaTest$CuandoFaltaStock.xml <==
<testsuite name="cuando falta stock" tests="1" skipped="0" failures="0" errors="0" ...>
  <testcase name="lanza SinStockException con SKU, pedido y disponible sin alterar el saldo" .../>

==> dominio/build/test-results/test/TEST-com.aurora.dominio.InventarioMemoriaTest$CuandoHayStock.xml <==
<testsuite name="cuando hay stock suficiente" tests="2" skipped="0" failures="0" errors="0" ...>
  <testcase name="descuenta la cantidad solicitada y deja el saldo exacto" .../>
  <testcase name="acumula nuevas entradas sobre el mismo SKU" .../>
```

#### Comprueba que funciona

1. Ejecuta `./gradlew :dominio:test --tests "*InventarioMemoriaTest"` y revisa los archivos XML generados en `dominio/build/test-results/test/` (`$CuandoHayStock` y `$CuandoFaltaStock`).
2. Abre `dominio/build/reports/tests/test/index.html` en tu navegador para inspeccionar el árbol de `@DisplayName`.
3. **Rompe y comprueba · 2 min:** quita temporalmente `@Nested` en `CuandoHayStock`, vuelve a ejecutar `:dominio:test` y comprueba cómo JUnit ya no ejecuta los métodos de esa clase interna porque no reconoce clases anidadas no estáticas sin `@Nested`; luego restáuralo.

---

### Tema 5: Pruebas parametrizadas (@ParameterizedTest) con @ValueSource y @CsvSource · Integración · 60 min

#### Explicación

Validar un formato de texto o una tabla de descuentos exige cubrir casos límite (`null`, cadena vacía `""`, minúsculas, cupones desconocidos y valores extremos). Duplicar el mismo método `@Test` cinco o diez veces ensucia el código y desanima a añadir nuevos casos borde.

Con **`@ParameterizedTest`** de `junit-jupiter-params` (ya incluida dentro de `org.junit.jupiter:junit-jupiter`) escribes un solo método de prueba y lo alimentas con listas simples (**`@ValueSource`**, combinable con **`@NullAndEmptySource`**) o tablas de entradas y salidas esperadas (**`@CsvSource`**).

#### Ejemplos

```animacion
j06-junit-parametrizado
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `@ParameterizedTest(name = "...")` | Ejecuta el método una vez por cada dato de entrada reportando el valor | JUnit no inyecta parámetros en un `@Test` normal (`ParameterResolutionException`) |
| `@NullAndEmptySource` + `@ValueSource` | Cubre `null`, `""` y cadenas inválidas sin repetir código | Casos nulos o vacíos suelen quedar sin probar |
| `@CsvSource` | Convierte columnas separadas por coma al tipo de cada parámetro (`long`, `String`) | Requiere escribir tablas de aserción manuales dentro del cuerpo del test |

**Archivo — `dominio/src/test/java/com/aurora/dominio/ValidadorSkuTest.java`:**

```java
package com.aurora.dominio;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Pruebas parametrizadas de SKU y cupones")
class ValidadorSkuTest {

    // Un único método prueba múltiples valores sin duplicar @Test
    @ParameterizedTest(name = "SKU válido: {0}")
    @ValueSource(strings = {"CAF-001", "PAN-120", "TES-999"})
    void aceptaSkusConFormatoOficial(String sku) {
        assertTrue(ValidadorSku.esValido(sku));
    }

    @ParameterizedTest(name = "SKU inválido rechazado: [{0}]")
    @NullAndEmptySource // Añade automáticamente null y "" antes de los casos de @ValueSource
    @ValueSource(strings = {"caf-001", "CAF001", "CAFE-001", "CAF-12"})
    void rechazaSkusMalFormados(String sku) {
        assertFalse(ValidadorSku.esValido(sku));
    }

    // @CsvSource mapea cada fila separada por comas a los parámetros (long, String, long)
    @ParameterizedTest(name = "subtotal {0} con cupón {1} => {2}")
    @CsvSource({
            "1000, AURORA10, 900",
            "1000, VIP20,    800",
            "1000, NINGUNO,  1000",
            "3830, AURORA10, 3447"
    })
    void aplicaCuponesDeDescuento(long subtotal, String cupon, long esperado) {
        CalculadoraPedido calculadora = new CalculadoraPedido();
        assertEquals(esperado, calculadora.aplicarCupon(subtotal, cupon));
    }
}
```

```bash
./gradlew :dominio:test --tests "*ValidadorSkuTest"
```

```salida
<testsuite name="Pruebas parametrizadas de SKU y cupones" tests="13" skipped="0" failures="0" errors="0">
  <testcase name="subtotal 1000 con cupón AURORA10 => 900" time="0.007"/>
  <testcase name="subtotal 1000 con cupón VIP20 => 800" time="0.0"/>
  ... (13/13 en verde)
</testsuite>
```

#### Comprueba que funciona

1. Ejecuta `./gradlew :dominio:test --tests "*ValidadorSkuTest" --info` y comprueba en `dominio/build/test-results/test/TEST-com.aurora.dominio.ValidadorSkuTest.xml` los **`13` casos** ejecutados (`3` válidos + `6` inválidos incluyendo `null` y `""` + `4` cupones).
2. Verifica `failures="0"` y `skipped="0"`.
3. **Rompe y comprueba · 2 min:** cambia `@ParameterizedTest` por `@Test` en `aceptaSkusConFormatoOficial`, ejecuta `:dominio:test` y observa `ParameterResolutionException: No ParameterResolver registered for parameter [java.lang.String arg0]`; luego restaura `@ParameterizedTest`.

---

## Taller 6: Batería JUnit 5 de Tienda Aurora con reporte HTML real

**Objetivo:** ejecutar y verificar las 18 pruebas puras de JUnit 5 (`CalculadoraPedidoTest`, `InventarioMemoriaTest` y `ValidadorSkuTest`) sobre el proyecto multi-módulo `tienda-aurora` e inspeccionar el reporte HTML real generado por Gradle.

1. Verifica que `dominio/build.gradle.kts` contiene `junit-bom:5.12.1`, `junit-jupiter`, `junit-platform-launcher` y `tasks.test { useJUnitPlatform() }`.
2. Ejecuta toda la suite de `:dominio` desde cero:

```bash
./gradlew :dominio:test --rerun-tasks --info
```

3. Salida verificada en laboratorio (OpenJDK 25.0.5.1 + Gradle 9.9.4):

```salida
Generating HTML test report...
Finished generating test html results (0.02 secs) into: .../dominio/build/reports/tests/test
Finished generating test XML results (0.003 secs) into: .../dominio/build/test-results/test

BUILD SUCCESSFUL in 8s
```

4. Confirma el conteo real en los XML generados:
   - `CalculadoraPedidoTest`: `tests="2" skipped="0" failures="0" errors="0"`
   - `InventarioMemoriaTest$CuandoHayStock`: `tests="2" skipped="0" failures="0" errors="0"`
   - `InventarioMemoriaTest$CuandoFaltaStock`: `tests="1" skipped="0" failures="0" errors="0"`
   - `ValidadorSkuTest`: `tests="13" skipped="0" failures="0" errors="0"`

**Para ir más allá:** consulta la documentación oficial de [JUnit 5 User Guide](https://junit.org/junit5/docs/current/user-guide/).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: jv6-assertthrows
pregunta: En JUnit 5, ¿qué aserción verifica que un bloque lanza una excepción esperada?
texto: assertThrows
texto: assertThrows()
pista: "assert throws": afirma que lanza.
paso: assertEquals compara valores, no excepciones.
paso: assertThrows(Tipo.class, () -> ...) verifica que se lanza esa excepción.
```

```practica
id: jv6-beforeeach
pregunta: ¿Para qué sirve un método anotado con @BeforeEach?
opciones:
- Corre una vez para toda la clase
- [x] Corre antes de CADA prueba, para dejar un estado limpio e aislado
- Corre solo si una prueba falla
- Reemplaza a assert
pista: "Before each" = antes de cada test.
paso: Compartir estado entre pruebas las vuelve frágiles.
paso: @BeforeEach reinicia el estado antes de cada prueba, aislándolas.
```
