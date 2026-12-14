import { LiveCodeConfig } from './codigo-vivo-model';

export const FL10_UNIT_MOCKTAIL: LiveCodeConfig = {
  title: 'Flutter M10: pruebas unitarias de dominio y dobles tipados con mocktail',
  steps: [
    {
      caption: 'Error típico: probar CalculadoraDescuento contra una API real hace que los tests fallen si cae internet o tarda el servidor.',
      files: [{
        name: 'test_acoplado.dart',
        code: '// ✘ Depende de servidor externo y credenciales en una prueba unitaria\nfinal calc = CalculadoraDescuento(ServicioCuponesHttpReal());',
      }],
      active: 'test_acoplado.dart',
      output: {
        cmd: 'flutter test sin red',
        lines: ['SocketException: Connection refused'],
      },
    },
    {
      caption: 'Solución: declarar MockServicioCupones extends Mock con mocktail 1.0.5, definir when(...) y auditar verify(...).',
      files: [{
        name: 'aurora_m10_testing_test.dart',
        code: "class MockServicioCupones extends Mock implements ServicioCupones {}\n\nwhen(() => mockCupones.obtenerPorcentaje('MEGA90')).thenAnswer((_) async => 90);\n// La regla de negocio acota el descuento máximo al 50%\nexpect(await calc.calcularTotalCentavos(subtotalCentavos: 2000, codigoCupon: 'mega90'), 1000);\nverify(() => mockCupones.obtenerPorcentaje('MEGA90')).called(1);",
      }],
      active: 'aurora_m10_testing_test.dart',
      output: {
        cmd: 'flutter test test/aurora_m10_testing_test.dart',
        lines: ['✔ M10: CalculadoraDescuento valida tope 50% y verifica llamada exacta con mocktail'],
      },
    },
  ],
};

export const FL10_RIVERPOD_TEST: LiveCodeConfig = {
  title: 'Flutter M10: aislar cada prueba Riverpod con ProviderContainer y addTearDown',
  steps: [
    {
      caption: 'Error típico: reutilizar un mismo ProviderContainer entre tests filtra carrito de la prueba anterior hacia la siguiente.',
      files: [{
        name: 'container_compartido.dart',
        code: '// ✘ Estado global compartido provoca tests que fallan según el orden\nfinal containerGlobal = ProviderContainer();',
      }],
      active: 'container_compartido.dart',
      output: {
        cmd: 'Segunda prueba leyendo carrito vacío',
        lines: ["Expected: empty | Actual: {'CAF-001': 1}"],
      },
    },
    {
      caption: 'Solución: instanciar un ProviderContainer limpio por test con overrides y registrarlo en addTearDown(container.dispose).',
      files: [{
        name: 'aurora_m5_riverpod_test.dart',
        code: "final container = ProviderContainer(\n  overrides: [cargadorCatalogoProvider.overrideWithValue(() async => const [])],\n);\n// Garantiza limpieza aunque falle una aserción antes de terminar\naddTearDown(container.dispose);",
      }],
      active: 'aurora_m5_riverpod_test.dart',
      output: {
        cmd: 'flutter test test/aurora_m5_riverpod_test.dart',
        lines: ['✔ Aislamiento total entre casos con zero fugas de providers'],
      },
    },
  ],
};

export const FL10_WIDGET_TESTER_PUMP: LiveCodeConfig = {
  title: 'Flutter M10: WidgetTester, Finder, pump() vs pumpAndSettle()',
  steps: [
    {
      caption: 'Error típico: llamar pumpAndSettle() sobre un AnimationController.repeat() infinito cuelga la prueba por timeout.',
      files: [{
        name: 'pump_and_settle_infinito.dart',
        code: '// ✘ Animación infinita nunca "se asienta": pumpAndSettle espera para siempre\nawait tester.pumpWidget(PulsoOferta(child: Text("Oferta")));\nawait tester.pumpAndSettle();',
      }],
      active: 'pump_and_settle_infinito.dart',
      output: {
        cmd: 'flutter test',
        lines: ['pumpAndSettle timed out'],
      },
    },
    {
      caption: 'Solución: usar pump(Duration) para animaciones infinitas y pumpAndSettle() solo tras transiciones finitas como rutas.',
      files: [{
        name: 'aurora_m9_animaciones_test.dart',
        code: "await tester.pumpWidget(/* ... */);\n// Avanza exactamente 100 ms sin esperar a que termine un .repeat() infinito\nawait tester.pump(const Duration(milliseconds: 100));\nexpect(find.byKey(const ValueKey<int>(2)), findsOneWidget);",
      }],
      active: 'aurora_m9_animaciones_test.dart',
      output: {
        cmd: 'flutter test test/aurora_m9_animaciones_test.dart',
        lines: ['✔ Frame exacto verificado sin timeout'],
      },
    },
  ],
};

export const FL10_COVERAGE_LCOV: LiveCodeConfig = {
  title: 'Flutter M10: medir cobertura real con flutter test --coverage (lcov.info)',
  steps: [
    {
      caption: 'Error típico: creer que 100 % de tests en verde implica haber probado las ramas críticas de negocio y errores.',
      files: [{
        name: 'sin_cobertura.sh',
        code: '# ✘ Pasa los tests actuales, pero quizá nunca ejecutó la rama catch o validadores\nflutter test',
      }],
      active: 'sin_cobertura.sh',
      output: {
        cmd: 'Revisión de líneas cubiertas',
        lines: ['✘ Sin datos en coverage/lcov.info'],
      },
    },
    {
      caption: 'Solución: ejecutar flutter test --coverage y revisar coverage/lcov.info para detectar archivos críticos sin cubrir.',
      files: [{
        name: 'cobertura_real.sh',
        code: '# Genera coverage/lcov.info tras ejecutar toda la suite unitaria y de widgets\nflutter test --coverage\ngrep -E "^(SF|LF|LH):" coverage/lcov.info',
      }],
      active: 'cobertura_real.sh',
      output: {
        cmd: 'flutter test --coverage',
        lines: ['SF:lib/domain/calculadora_descuento.dart', 'LF:8 / LH:7'],
      },
    },
  ],
};
