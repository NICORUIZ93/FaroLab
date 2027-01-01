# Módulo 6: Pruebas unitarias modernas con JUnit 5

**Al terminar podrás** escribir pruebas automáticas que avisan cuando un cambio rompe algo.

**Vienes de:** [Módulo 5: Construcción de proyectos con Gradle (y contraste con Maven)](/curso/java/5).

**Sigues con:** [Módulo 7: Dobles de prueba y aislamiento con Mockito](/curso/java/7).

## Aprende construyendo

### Tema 1: Anatomía de un test JUnit 5: Arrange-Act-Assert y useJUnitPlatform · Integración · 60 min

#### Explicación

Una **prueba** es código que llama a tu código y comprueba el resultado. Se ejecuta sola cada vez que quieras, así que un cambio que rompe algo se nota enseguida. La librería es **JUnit 5**.

Cada prueba es un método marcado con `@Test` y se lee en tres pasos:

1. **Preparar** los datos (*Arrange*).
2. **Actuar**: llamar al método (*Act*).
3. **Comprobar** el resultado (*Assert*).

Para que Gradle las encuentre, `build.gradle.kts` necesita `tasks.test { useJUnitPlatform() }` y las dependencias de JUnit.

#### Ejemplos

```animacion
j06-junit-aaa
```

[Laboratorio visual interactivo: Anatomía de un test JUnit 5 y ciclo de vida](/visuals/temas/java/modulo-9-testing.html)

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

1. Confirma que `CalculadoraPedidoTest` pasa sus 2 casos (`3830L → 3447L → 4102L` y pedido vacío).
2. **Rompe y comprueba · 2 min:** comenta temporalmente `useJUnitPlatform()` en `dominio/build.gradle.kts`, ejecuta `./gradlew :dominio:test --rerun-tasks` y observa el mensaje exacto de Gradle:
   `There are test sources present and no filters are applied, but the test task did not discover any tests to execute.` Luego restaura `useJUnitPlatform()`.

---

### Tema 2: Ciclo de vida (@BeforeEach, @AfterEach) y aislamiento sin estado compartido · Integración · 60 min

#### Explicación

Cada prueba debe funcionar sola, sin depender de las demás ni del orden. JUnit ayuda: crea un objeto nuevo de la clase de prueba para cada método.

- **`@BeforeEach`**: se ejecuta antes de cada prueba; aquí preparas datos recién creados.
- **`@AfterEach`**: se ejecuta después; aquí cierras lo que hayas abierto.

#### Ejemplos

```animacion
j06-junit-ciclo-vida
```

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

1. Ejecuta `./gradlew :dominio:test --tests "*InventarioMemoriaTest"` y valida que `descuentaSaldoExacto` y `acumulaEntradas` arrancan siempre desde `4`.
2. **Rompe y comprueba · 2 min:** declara temporalmente `private static InventarioMemoria inventario = new InventarioMemoria();` moviendo el registro a `@BeforeAll`, ejecuta de nuevo la suite y observa cómo el primer test altera el saldo inicial del segundo antes de restaurar `@BeforeEach`.

---

### Tema 3: Aserciones expresivas (assertAll) y verificación exacta de excepciones (assertThrows) · Integración · 60 min

#### Explicación

Una **aserción** es la comprobación, como `assertEquals(esperado, obtenido)`.

Si pones tres seguidas y falla la primera, las otras dos no se ejecutan. **`assertAll(...)`** ejecuta todas y muestra juntas las que fallaron.

Para comprobar que algo **debe** fallar usa **`assertThrows(SinStockException.class, () -> ...)`**. La prueba pasa solo si se lanza esa excepción, y te la devuelve para revisar su mensaje.

#### Ejemplos

```animacion
j06-junit-aserciones
```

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
2. **Rompe y comprueba · 2 min:** cambia temporalmente la cantidad esperada `4` en `error.getDisponible()` por `99`, ejecuta la prueba y revisa cómo `assertAll` informa claramente la diferencia esperada vs real en el reporte antes de restaurar `4`.

---

### Tema 4: Organizar especificaciones vivas con @Nested y @DisplayName · Integración · 60 min

#### Explicación

Un nombre como `test1()` no dice qué se rompió. Dos anotaciones ayudan:

- **`@DisplayName("...")`**: una frase que describe la regla que se prueba.
- **`@Nested`**: una clase dentro de la clase de prueba para agrupar casos, como «cuando hay stock» y «cuando no hay».

El reporte sale ordenado así y se lee como una lista de reglas.

#### Ejemplos

```animacion
j06-junit-nested
```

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

**Nombres que aparecen aquí por primera vez:**

- `head`: muestra las primeras líneas.

#### Comprueba que funciona

1. Ejecuta `./gradlew :dominio:test --tests "*InventarioMemoriaTest"` y revisa los archivos XML generados en `dominio/build/test-results/test/` (`$CuandoHayStock` y `$CuandoFaltaStock`).
2. Abre `dominio/build/reports/tests/test/index.html` en tu navegador para inspeccionar el árbol de `@DisplayName`.
3. **Rompe y comprueba · 2 min:** quita temporalmente `@Nested` en `CuandoHayStock`, vuelve a ejecutar `:dominio:test` y comprueba cómo JUnit ya no ejecuta los métodos de esa clase interna porque no reconoce clases anidadas no estáticas sin `@Nested`; luego restáuralo.

---

### Tema 5: Pruebas parametrizadas (@ParameterizedTest) con @ValueSource y @CsvSource · Integración · 60 min

#### Explicación

Para probar la misma regla con muchos datos no copies el método. Con **`@ParameterizedTest`** se escribe una vez y se repite:

- **`@ValueSource`**: una lista de valores.
- **`@NullAndEmptySource`**: agrega `null` y el texto vacío.
- **`@CsvSource`**: filas con varios datos, normalmente la entrada y el resultado esperado.

Prueba los casos límite: vacío, cero, el máximo y lo que no debería aceptarse.

#### Ejemplos

```animacion
j06-junit-parametrizado
```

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
2. **Rompe y comprueba · 2 min:** cambia `@ParameterizedTest` por `@Test` en `aceptaSkusConFormatoOficial`, ejecuta `:dominio:test` y observa `ParameterResolutionException: No ParameterResolver registered for parameter [java.lang.String arg0]`; luego restaura `@ParameterizedTest`.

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
