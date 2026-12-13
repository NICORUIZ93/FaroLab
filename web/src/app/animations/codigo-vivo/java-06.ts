import { LiveCodeConfig } from './codigo-vivo-model';

export const J06_JUNIT_AAA: LiveCodeConfig = {
  title: 'Java 25 + JUnit 5: Arrange-Act-Assert y useJUnitPlatform()',
  steps: [
    {
      caption: 'Error típico: olvidar tasks.test { useJUnitPlatform() } en build.gradle.kts hace que Gradle 9 no descubra ningún @Test de JUnit 5 y falle el build.',
      files: [{
        name: 'dominio/build.gradle.kts',
        code: 'dependencies {\n    testImplementation(platform("org.junit:junit-bom:5.12.1"))\n    testImplementation("org.junit.jupiter:junit-jupiter")\n}\n// ✘ Falta tasks.test { useJUnitPlatform() }',
      }],
      active: 'dominio/build.gradle.kts',
      output: {
        cmd: './gradlew :dominio:test',
        lines: [
          '> Task :dominio:test FAILED',
          'There are test sources present and no filters are applied, but the test task did not discover any tests to execute.',
        ],
      },
    },
    {
      caption: 'Solución: activar useJUnitPlatform() con junit-platform-launcher y estructurar cada prueba en tres bloques claros: Arrange, Act y Assert.',
      files: [{
        name: 'CalculadoraPedidoTest.java',
        code: '@Test\nvoid calculaSubtotalDescuentoEIva() {\n    // Arrange\n    List<LineaPedido> lineas = List.of(new LineaPedido(cafe, 2), new LineaPedido(pan, 1));\n    // Act\n    long subtotal = calculadora.calcularSubtotal(lineas);\n    long conDescuento = calculadora.aplicarCupon(subtotal, "AURORA10");\n    long total = calculadora.calcularTotalConIva(conDescuento);\n    // Assert\n    assertEquals(4102L, total);\n}',
      }],
      active: 'CalculadoraPedidoTest.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*CalculadoraPedidoTest"',
        lines: [
          '> Task :dominio:test',
          '✔ CalculadoraPedidoTest > calculaSubtotalDescuentoEIva() PASSED (3830 -> 3447 -> 4102)',
        ],
      },
    },
  ],
};

export const J06_JUNIT_CICLO_VIDA: LiveCodeConfig = {
  title: 'Java 25 + JUnit 5: ciclo de vida @BeforeEach y aislamiento entre tests',
  steps: [
    {
      caption: 'Error típico: compartir un InventarioMemoria static entre pruebas contamina el orden de ejecución: el test 2 falla porque el test 1 gastó el stock.',
      files: [{
        name: 'EstadoCompartidoRoto.java',
        code: '// ✘ static comparte el mismo objeto entre todos los @Test\nprivate static InventarioMemoria inventario = new InventarioMemoria();',
      }],
      active: 'EstadoCompartidoRoto.java',
      output: {
        cmd: 'Ejecución en distinto orden',
        lines: ['✘ SinStockException: pediste 3, disponible 1 (el test anterior consumió 3 unidades)'],
      },
    },
    {
      caption: 'Solución: inicializar un InventarioMemoria nuevo en @BeforeEach para garantizar estado limpio antes de cada método @Test.',
      files: [{
        name: 'InventarioMemoriaTest.java',
        code: 'private InventarioMemoria inventario;\n\n@BeforeEach\nvoid prepararInventarioFresco() {\n    inventario = new InventarioMemoria();\n    inventario.registrarStock("CAF-001", 4);\n}',
      }],
      active: 'InventarioMemoriaTest.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*InventarioMemoriaTest"',
        lines: [
          '✔ Antes de cada @Test: CAF-001 arranca siempre con 4 unidades',
          '✔ 3/3 pruebas de InventarioMemoriaTest en verde en cualquier orden',
        ],
      },
    },
  ],
};

export const J06_JUNIT_ASERCIONES: LiveCodeConfig = {
  title: 'Java 25 + JUnit 5: assertAll y verificación exacta con assertThrows',
  steps: [
    {
      caption: 'Error típico: envolver una llamada en try/catch vacío o usar solo assertThrows sin validar qué devolvió ni el estado tras el fallo.',
      files: [{
        name: 'TestDebil.java',
        code: '// ✘ Si no lanza excepción o lanza otra distinta por otro motivo, cuesta diagnosticar\ntry {\n    inventario.descontarStock("CAF-001", 10);\n    fail("Debió fallar");\n} catch (RuntimeException ignored) {}',
      }],
      active: 'TestDebil.java',
      output: {
        cmd: 'Riesgo de falso positivo',
        lines: ['✘ Un NullPointerException pasaría por alto dentro de catch (RuntimeException)'],
      },
    },
    {
      caption: 'Solución: capturar la excepción exacta con assertThrows(SinStockException.class, ...) y verificar todos sus atributos con assertAll.',
      files: [{
        name: 'InventarioMemoriaTest.java',
        code: 'SinStockException error = assertThrows(\n        SinStockException.class,\n        () -> inventario.descontarStock("CAF-001", 10)\n);\nassertAll(\n        () -> assertEquals("CAF-001", error.getSku()),\n        () -> assertEquals(10, error.getSolicitado()),\n        () -> assertEquals(4, error.getDisponible()),\n        () -> assertEquals(4, inventario.consultarStock("CAF-001"))\n);',
      }],
      active: 'InventarioMemoriaTest.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*lanzaExcepcionDeDominio*"',
        lines: ['✔ SinStockException validada (SKU=CAF-001, pedido=10, disponible=4) y saldo intacto=4'],
      },
    },
  ],
};

export const J06_JUNIT_NESTED: LiveCodeConfig = {
  title: 'Java 25 + JUnit 5: especificaciones vivas con @Nested y @DisplayName',
  steps: [
    {
      caption: 'Error típico: amontonar 15 métodos en una clase plana con nombres crípticos como test1, test2, testError1 convierte el reporte HTML en un listado ilegible.',
      files: [{
        name: 'TestsPlanos.java',
        code: 'void test1() { ... }\nvoid test2() { ... }\nvoid testErr() { ... } // ✘ Imposible leer el contrato de negocio en el reporte',
      }],
      active: 'TestsPlanos.java',
      output: {
        cmd: 'Reporte HTML generado',
        lines: ['✘ InventarioMemoriaTest > test1 / test2 / testErr (sin contexto de precondición)'],
      },
    },
    {
      caption: 'Solución: agrupar escenarios por precondición con @Nested (CuandoHayStock / CuandoFaltaStock) y @DisplayName en lenguaje del negocio.',
      files: [{
        name: 'InventarioMemoriaTest.java',
        code: '@DisplayName("InventarioMemoria: control de existencias por SKU")\nclass InventarioMemoriaTest {\n    @Nested @DisplayName("cuando hay stock suficiente")\n    class CuandoHayStock { ... }\n\n    @Nested @DisplayName("cuando falta stock")\n    class CuandoFaltaStock { ... }\n}',
      }],
      active: 'InventarioMemoriaTest.java',
      output: {
        cmd: './gradlew :dominio:test',
        lines: [
          '✔ InventarioMemoriaTest$CuandoHayStock (2 pruebas PASSED)',
          '✔ InventarioMemoriaTest$CuandoFaltaStock (1 prueba PASSED)',
        ],
      },
    },
  ],
};

export const J06_JUNIT_PARAMETRIZADO: LiveCodeConfig = {
  title: 'Java 25 + JUnit 5: pruebas parametrizadas con @ValueSource y @CsvSource',
  steps: [
    {
      caption: 'Error típico: copiar y pegar el mismo @Test ocho veces para probar distintos SKUs inválidos o cupones multiplica el mantenimiento por ocho.',
      files: [{
        name: 'TestsDuplicados.java',
        code: '@Test void rechazaMinuscula() { assertFalse(ValidadorSku.esValido("caf-001")); }\n@Test void rechazaSinGuion() { assertFalse(ValidadorSku.esValido("CAF001")); }\n@Test void rechazaCorto() { assertFalse(ValidadorSku.esValido("CAF-12")); }',
      }],
      active: 'TestsDuplicados.java',
      output: {
        cmd: 'Mantenimiento al añadir null o ""',
        lines: ['✘ Hay que seguir clonando métodos @Test para cada nuevo caso borde'],
      },
    },
    {
      caption: 'Solución: un solo @ParameterizedTest alimentado por @NullAndEmptySource + @ValueSource para SKUs y @CsvSource para pares entrada/resultado.',
      files: [{
        name: 'ValidadorSkuTest.java',
        code: '@ParameterizedTest(name = "SKU inválido rechazado: [{0}]")\n@NullAndEmptySource\n@ValueSource(strings = {"caf-001", "CAF001", "CAFE-001", "CAF-12"})\nvoid rechazaSkusMalFormados(String sku) {\n    assertFalse(ValidadorSku.esValido(sku));\n}\n\n@ParameterizedTest(name = "subtotal {0} con cupón {1} => {2}")\n@CsvSource({"1000, AURORA10, 900", "1000, VIP20, 800", "3830, AURORA10, 3447"})\nvoid aplicaCuponesDeDescuento(long subtotal, String cupon, long esperado) { ... }',
      }],
      active: 'ValidadorSkuTest.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*ValidadorSkuTest"',
        lines: ['✔ ValidadorSkuTest: 13 ejecuciones parametrizadas PASSED (0 failed, 0 skipped)'],
      },
    },
  ],
};
