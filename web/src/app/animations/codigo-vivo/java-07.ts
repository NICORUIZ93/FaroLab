import { LiveCodeConfig } from './codigo-vivo-model';

export const J07_MOCKITO_SETUP: LiveCodeConfig = {
  title: 'Java 25 + Mockito: aislar fronteras externas con @ExtendWith(MockitoExtension.class)',
  steps: [
    {
      caption: 'Error típico: olvidar @ExtendWith(MockitoExtension.class) deja los campos @Mock en null y provoca NullPointerException dentro del test.',
      files: [{
        name: 'ProcesadorPedidoTestRoto.java',
        code: '// ✘ Sin @ExtendWith(MockitoExtension.class)\nclass ProcesadorPedidoTest {\n    @Mock private PasarelaPago pasarelaPago; // vale null al arrancar @Test\n}',
      }],
      active: 'ProcesadorPedidoTestRoto.java',
      output: {
        cmd: './gradlew :dominio:test',
        lines: ['✘ NullPointerException: Cannot invoke "PasarelaPago.cobrar(...)" because "this.pasarelaPago" is null'],
      },
    },
    {
      caption: 'Solución: anotar la clase con @ExtendWith(MockitoExtension.class) y mockear únicamente los puertos externos (PasarelaPago, NotificadorCliente).',
      files: [{
        name: 'ProcesadorPedidoTest.java',
        code: '@ExtendWith(MockitoExtension.class)\nclass ProcesadorPedidoTest {\n    @Mock private PasarelaPago pasarelaPago;\n    @Mock private NotificadorCliente notificador;\n\n    @BeforeEach\n    void configurarColaboradores() {\n        procesador = new ProcesadorPedido(inventarioReal, new CalculadoraPedido(), pasarelaPago, notificador);\n    }\n}',
      }],
      active: 'ProcesadorPedidoTest.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*ProcesadorPedidoTest"',
        lines: ['✔ Mocks inicializados con strictness de Mockito 5.24.0 + dominio real inyectado'],
      },
    },
  ],
};

export const J07_MOCKITO_STUBBING: LiveCodeConfig = {
  title: 'Java 25 + Mockito: stubbing estricto con when/thenReturn y fallos con thenThrow',
  steps: [
    {
      caption: 'Error típico: entrenar el mock con un monto equivocado (9999L en vez de 1071L) dispara PotentialStubbingProblem en Mockito estricto.',
      files: [{
        name: 'StubbingIncorrecto.java',
        code: '// El cálculo real con AURORA10 + IVA 19% da 1071L, pero entrenamos 9999L\nwhen(pasarelaPago.cobrar("ana@aurora.co", 9999L)).thenReturn("TX-9001");\nprocesador.confirmar("ana@aurora.co", List.of(new LineaPedido(cafe, 1)), "AURORA10");',
      }],
      active: 'StubbingIncorrecto.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*ProcesadorPedidoTest.confirmaPedidoYEnviaRecibo"',
        lines: [
          'ProcesadorPedidoTest > ... > confirmaPedidoYEnviaRecibo FAILED',
          '    org.mockito.exceptions.misusing.PotentialStubbingProblem at ProcesadorPedidoTest.java:58',
        ],
      },
    },
    {
      caption: 'Solución: usar el valor real esperado (1071L) con when/thenReturn y simular caídas reales de la pasarela con thenThrow.',
      files: [{
        name: 'ProcesadorPedidoTest.java',
        code: '// Caso aprobado\nwhen(pasarelaPago.cobrar("ana@aurora.co", 1071L)).thenReturn("TX-9001");\n\n// Caso rechazo de pago\nwhen(pasarelaPago.cobrar(anyString(), anyLong()))\n        .thenThrow(new PagoRechazadoException("Fondos insuficientes"));',
      }],
      active: 'ProcesadorPedidoTest.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*ProcesadorPedidoTest"',
        lines: [
          '✔ confirmaPedidoYEnviaRecibo PASSED (cobro 1071L -> TX-9001)',
          '✔ siFallaPagoRevierteStockYNoNotifica PASSED (rollback de stock 5 -> 5)',
        ],
      },
    },
  ],
};

export const J07_MOCKITO_VERIFY: LiveCodeConfig = {
  title: 'Java 25 + Mockito: verificar interacciones con verify, never y ArgumentCaptor',
  steps: [
    {
      caption: 'Error típico: afirmar solo lo que devuelve confirmar() ignora efectos secundarios graves, como haber enviado correo tras un pago fallido.',
      files: [{
        name: 'VerificacionIncompleta.java',
        code: '// ✘ Solo comprueba la excepción, pero no valida que el notificador jamás se llamó\nassertThrows(PagoRechazadoException.class,\n    () -> procesador.confirmar("ana@aurora.co", List.of(new LineaPedido(cafe, 2)), null));',
      }],
      active: 'VerificacionIncompleta.java',
      output: {
        cmd: 'Riesgo de regresión silenciosa',
        lines: ['✘ Si alguien mueve enviarRecibo() antes del catch, este test seguiría pasando'],
      },
    },
    {
      caption: 'Solución: usar ArgumentCaptor<Recibo> para inspeccionar el objeto enviado en éxito y verify(..., never()) / verifyNoInteractions(...) en fallos.',
      files: [{
        name: 'ProcesadorPedidoTest.java',
        code: 'ArgumentCaptor<Recibo> captor = ArgumentCaptor.forClass(Recibo.class);\nverify(notificador, times(1)).enviarRecibo(captor.capture());\nassertEquals(1071L, captor.getValue().totalCentavos());\n\n// En fallo de pago y falta de stock:\nverify(notificador, never()).enviarRecibo(any());\nverifyNoInteractions(pasarelaPago, notificador);',
      }],
      active: 'ProcesadorPedidoTest.java',
      output: {
        cmd: './gradlew :dominio:test --tests "*ProcesadorPedidoTest"',
        lines: ['✔ 3/3 pruebas de contrato e interacciones PASSED'],
      },
    },
  ],
};

export const J07_MOCKITO_LIMITES: LiveCodeConfig = {
  title: 'Java 25 + Mockito: cuándo NO usar mocks para evitar tests frágiles',
  steps: [
    {
      caption: 'Error típico: mockear CalculadoraPedido o InventarioMemoria convierte la prueba en un guion acoplado a llamadas internas sin probar la lógica real.',
      files: [{
        name: 'SobreMockeadoRoto.java',
        code: '// ✘ Mockear tu propio dominio oculta errores de cálculo y rollback\n@Mock CalculadoraPedido calculadoraMock;\nwhen(calculadoraMock.calcularTotalConIva(900L)).thenReturn(999999L);',
      }],
      active: 'SobreMockeadoRoto.java',
      output: {
        cmd: 'Prueba acoplada a mocks internos',
        lines: ['✘ El test pasa con total=999999L aunque tu IVA real esté mal calculado'],
      },
    },
    {
      caption: 'Solución: conservar en memoria y reales todas las clases puras del dominio (InventarioMemoria, CalculadoraPedido) y mockear solo puertos externos.',
      files: [{
        name: 'ProcesadorPedidoTest.java',
        code: '// ✔ Regla de oro en Tienda Aurora:\n// - Reales: Producto, LineaPedido, CalculadoraPedido, InventarioMemoria\n// - Mocks (@Mock): PasarelaPago (red/banco) y NotificadorCliente (SMTP)',
      }],
      active: 'ProcesadorPedidoTest.java',
      output: {
        cmd: './gradlew :dominio:test',
        lines: [
          '✔ Si falla el pago, el inventarioReal real revierte de verdad el stock a 5',
          '✔ Si refactorizas un método privado de CalculadoraPedido, ningún test se rompe',
        ],
      },
    },
  ],
};
