import { LiveCodeConfig } from './codigo-vivo-model';

export const FL20_CUBIT_VS_BLOC: LiveCodeConfig = {
  title: 'Flutter M20: Cubit frente a BLoC en flujos unidireccionales',
  steps: [
    {
      caption: 'Error típico: crear una clase BLoC completa con eventos y transformadores para un filtro simple de una cadena.',
      files: [{
        name: 'filtro_sobreingenieria.dart',
        code: '// ✘ Demasiado boilerplate para un cambio de filtro instantáneo\nabstract class FiltroEvent {}\nclass FiltroCambiado extends FiltroEvent { final String txt; FiltroCambiado(this.txt); }',
      }],
      active: 'filtro_sobreingenieria.dart',
      output: {
        cmd: 'Revisión de código',
        lines: ['✘ 4 archivos para filtrar una lista local por categoría'],
      },
    },
    {
      caption: 'Solución: usar Cubit cuando basta invocar un método directo (`emit`) y reservar BLoC cuando necesites eventos trazables o concurrencia.',
      files: [{
        name: 'pedido_cubit.dart',
        code: "// Cubit ideal para estado sencillo sin necesidad de clases de evento independientes\nclass FiltroCatalogoCubit extends Cubit<String> {\n  FiltroCatalogoCubit() : super('todos');\n\n  // Emite un nuevo filtro solo cuando cambia la selección del usuario\n  void seleccionarCategoria(String categoria) => emit(categoria.trim().toLowerCase());\n}",
      }],
      active: 'pedido_cubit.dart',
      output: {
        cmd: 'flutter test test/aurora_m20_bloc_test.dart',
        lines: ["✔ FiltroCatalogoCubit emite 'café' al normalizar selección"],
      },
    },
  ],
};

export const FL20_BLOC_EVENTOS_ESTADOS: LiveCodeConfig = {
  title: 'Flutter M20: modelado de eventos y estados inmutables con Equatable y sealed class',
  steps: [
    {
      caption: 'Error típico: modelar un checkout con banderas booleanas mutables (`cargando`, `enviado`, `conError`) que pueden quedar true a la vez.',
      files: [{
        name: 'estado_ambiguo.dart',
        code: '// ✘ Estados contradictorios posibles: ¿cargando = true Y error != null?\nclass PedidoViewModel {\n  bool cargando = false;\n  String? error;\n  String? ordenId;\n}',
      }],
      active: 'estado_ambiguo.dart',
      output: {
        cmd: 'UI tras reintento de pago',
        lines: ['✘ Spinner girando junto con banner rojo de error viejo'],
      },
    },
    {
      caption: 'Solución: usar sealed class + Equatable para que cada momento del pedido sea exactamente un estado discreto e inmutable.',
      files: [{
        name: 'pedido_bloc.dart',
        code: '// Estados discretos e inmutables para evitar banderas booleanas contradictorias\nsealed class PedidoState extends Equatable {\n  const PedidoState();\n  @override\n  List<Object?> get props => [];\n}\nclass PedidoBorrador extends PedidoState { final Map<String, int> items; const PedidoBorrador([this.items = const {}]); @override List<Object?> get props => [items]; }\nclass PedidoEnviando extends PedidoState { final Map<String, int> items; const PedidoEnviando(this.items); }\nclass PedidoConfirmado extends PedidoState { final String codigoOrden; const PedidoConfirmado(this.codigoOrden); }',
      }],
      active: 'pedido_bloc.dart',
      output: {
        cmd: 'switch (state) exhaustivo',
        lines: ['✔ El compilador exige manejar Borrador, Enviando, Confirmado y Error'],
      },
    },
  ],
};

export const FL20_BLOC_TEST: LiveCodeConfig = {
  title: 'Flutter M20: pruebas deterministas con bloc_test y mocktail',
  steps: [
    {
      caption: 'Error típico: esperar tiempos fijos con Future.delayed en tests de streams para adivinar qué estados emitió el BLoC.',
      files: [{
        name: 'test_frágil.dart',
        code: '// ✘ Carrera temporal si el Future del mock tarda más que 10 ms\nbloc.add(const ConfirmarPedido());\nawait Future.delayed(const Duration(milliseconds: 10));\nexpect(bloc.state, isA<PedidoConfirmado>());',
      }],
      active: 'test_frágil.dart',
      output: {
        cmd: 'flutter test en CI lento',
        lines: ['✘ Flaky test: a veces sigue en PedidoEnviando al comprobar expect'],
      },
    },
    {
      caption: 'Solución: usar blocTest<PedidoBloc, PedidoState> verificando en orden exacto la secuencia [PedidoBorrador, PedidoEnviando, PedidoConfirmado].',
      files: [{
        name: 'aurora_m20_bloc_test.dart',
        code: "// blocTest sincroniza el stream y verifica secuencia completa + verify de mocktail\nblocTest<PedidoBloc, PedidoState>(\n  'emite Enviando y Confirmado',\n  build: () => PedidoBloc(repo),\n  act: (bloc) => bloc..add(const AgregarItemPedido('CAF-001'))..add(const ConfirmarPedido()),\n  expect: () => const [\n    PedidoBorrador({'CAF-001': 1}),\n    PedidoEnviando({'CAF-001': 1}),\n    PedidoConfirmado('ORD-2026-01'),\n  ],\n);",
      }],
      active: 'aurora_m20_bloc_test.dart',
      output: {
        cmd: 'flutter test test/aurora_m20_bloc_test.dart --reporter expanded',
        lines: ['✔ 00:00 +3: All tests passed!'],
      },
    },
  ],
};

export const FL20_RIVERPOD_VS_BLOC: LiveCodeConfig = {
  title: 'Flutter M20: criterio arquitectónico Riverpod 3 vs BLoC en equipos grandes',
  steps: [
    {
      caption: 'Error típico: reescribir toda una app de Riverpod a BLoC (o viceversa) por moda sin analizar concurrencia ni gobernanza.',
      files: [{
        name: 'decision_sin_criterio.txt',
        code: '# ✘ Reescritura costosa sin medir beneficios reales\n"Cambiemos 40 pantallas a BLoC porque lo leímos hoy"',
      }],
      active: 'decision_sin_criterio.txt',
      output: {
        cmd: 'Planificación del equipo',
        lines: ['✘ Tres sprints bloqueados sin entregar funcionalidades al negocio'],
      },
    },
    {
      caption: 'Solución: elegir Riverpod para composición reactiva concisa y BLoC cuando una corporación exige trazabilidad estricta evento->estado por equipo.',
      files: [{
        name: 'criterio_arquitectura.dart',
        code: "// Regla práctica en Tienda Aurora corporativa:\n// 1. Estado global reactivo ligero (catálogo, filtros async): Riverpod AsyncNotifier / select()\n// 2. Flujos auditables con máquina de estados (checkout, pagos): BLoC + bloc_test\nfinal decision = 'Cada gestor resuelve su dominio sin mezclarse en un mismo widget';",
      }],
      active: 'criterio_arquitectura.dart',
      output: {
        cmd: 'ADR-002 · Gestores de estado',
        lines: ['✔ Riverpod en catálogo reactivo y BLoC en flujos transaccionales'],
      },
    },
  ],
};
