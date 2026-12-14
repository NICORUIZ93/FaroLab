import { LiveCodeConfig } from './codigo-vivo-model';

export const FL05_PROVIDER_SCOPE: LiveCodeConfig = {
  title: 'Flutter M5: ProviderScope, ref.watch (build) vs ref.read (eventos)',
  steps: [
    {
      caption: 'Error típico: llamar ref.watch dentro de onPressed o olvidar ProviderScope en la raíz lanza ProviderScopeException.',
      files: [{
        name: 'ref_watch_en_tap.dart',
        code: "// ✘ ref.watch en callbacks suscribe fuera de ciclo de build o rompe sin ProviderScope\nonPressed: () => ref.watch(carritoProvider.notifier).agregar('CAF-001')",
      }],
      active: 'ref_watch_en_tap.dart',
      output: {
        cmd: 'flutter test',
        lines: ['Bad state: Tried to use a Provider without ProviderScope'],
      },
    },
    {
      caption: 'Solución: envolver la raíz con ProviderScope, usar ref.watch en build() para dibujar y ref.read en onPressed para mutar.',
      files: [{
        name: 'consumo_riverpod.dart',
        code: "// En build(): reconstruye cuando cambia el mapa\nfinal carrito = ref.watch(carritoProvider);\n// En botón onPressed: lee el notifier una sola vez para ejecutar acción\nElevatedButton(onPressed: () => ref.read(carritoProvider.notifier).agregar('CAF-001'))",
      }],
      active: 'consumo_riverpod.dart',
      output: {
        cmd: 'flutter test test/aurora_m5_riverpod_test.dart',
        lines: ['✔ Suscripción limpia y mutaciones aisladas en callbacks'],
      },
    },
  ],
};

export const FL05_NOTIFIER_INMUTABLE: LiveCodeConfig = {
  title: 'Flutter M5: estado inmutable con Notifier<Map<String, int>> (Riverpod 3)',
  steps: [
    {
      caption: 'Error típico: mutar el mismo mapa en sitio (state[sku] = 1) mantiene la referencia idéntica y Riverpod ignora el cambio.',
      files: [{
        name: 'mutacion_en_sitio.dart',
        code: "// ✘ identical(anterior, state) sigue siendo true: la UI jamás se entera\nvoid agregar(String sku) {\n  state[sku] = (state[sku] ?? 0) + 1;\n}",
      }],
      active: 'mutacion_en_sitio.dart',
      output: {
        cmd: 'expect(identical(inicial, despues), isFalse)',
        lines: ['✘ Fallo: identical(inicial, despues) == true (UI congelada)'],
      },
    },
    {
      caption: 'Solución: asignar un mapa nuevo con spread operator state = {...state, sku: actual + 1} en Notifier (Riverpod 3.5).',
      files: [{
        name: 'carrito_notifier.dart',
        code: "class CarritoNotifier extends Notifier<Map<String, int>> {\n  @override\n  Map<String, int> build() => const {};\n\n  void agregar(String sku) {\n    final actual = state[sku] ?? 0;\n    // Nuevo mapa inmutable dispara comparación exacta de referencias\n    state = {...state, sku: actual + 1};\n  }\n}",
      }],
      active: 'carrito_notifier.dart',
      output: {
        cmd: 'flutter test test/aurora_m5_riverpod_test.dart',
        lines: ['✔ M5: CarritoNotifier actualiza el estado de forma inmutable'],
      },
    },
  ],
};

export const FL05_ASYNC_NOTIFIER: LiveCodeConfig = {
  title: 'Flutter M5: AsyncNotifier, AsyncValue.guard y AsyncValue.when',
  steps: [
    {
      caption: 'Error típico: gestionar try/catch, isLoading y error manualmente llena cada servicio de código repetido y fugas.',
      files: [{
        name: 'estado_manual.dart',
        code: '// ✘ Booleanos dispersos al cargar catálogo desde HTTP\nbool cargando = true;\nString? error;\nList<Producto>? datos;',
      }],
      active: 'estado_manual.dart',
      output: {
        cmd: 'Manejo de recarga manual',
        lines: ['✘ Posible olvidar apagar cargando=false en una excepción'],
      },
    },
    {
      caption: 'Solución: heredar de AsyncNotifier<List<Producto>> usando AsyncValue.guard(...) y renderizar exhaustivamente con .when(...).',
      files: [{
        name: 'catalogo_async_notifier.dart',
        code: "class CatalogoAsyncNotifier extends AsyncNotifier<List<Producto>> {\n  @override\n  FutureOr<List<Producto>> build() => ref.watch(cargadorCatalogoProvider)();\n\n  Future<void> recargar() async {\n    state = const AsyncLoading();\n    state = await AsyncValue.guard(() => ref.read(cargadorCatalogoProvider)());\n  }\n}",
      }],
      active: 'catalogo_async_notifier.dart',
      output: {
        cmd: 'flutter test test/aurora_m5_riverpod_test.dart',
        lines: ['✔ M5: AsyncNotifier transiciona de AsyncLoading a AsyncData con override'],
      },
    },
  ],
};

export const FL05_SELECT_REBUILDS: LiveCodeConfig = {
  title: 'Flutter M5: minimizar reconstrucciones con ref.watch(...select(...))',
  steps: [
    {
      caption: 'Error típico: observar todo carritoProvider en la tarjeta de CAF-001 la reconstruye también cuando agregas PAN-002.',
      files: [{
        name: 'watch_completo.dart',
        code: "// ✘ Se reconstruye aunque solo haya cambiado la cantidad de PAN-002\nfinal cantCafe = ref.watch(carritoProvider)['CAF-001'] ?? 0;",
      }],
      active: 'watch_completo.dart',
      output: {
        cmd: 'Tap en Sumar PAN',
        lines: ['rebuildsCafe = 2  (reconstrucción innecesaria)'],
      },
    },
    {
      caption: 'Solución: filtrar con .select((m) => m["CAF-001"] ?? 0) para repintar solo cuando cambia esa cantidad concreta.',
      files: [{
        name: 'aurora_m5_riverpod_test.dart',
        code: "// Solo notifica al widget cuando cambia el int específico de CAF-001\nfinal cantCafe = ref.watch(carritoProvider.select((m) => m['CAF-001'] ?? 0));",
      }],
      active: 'aurora_m5_riverpod_test.dart',
      output: {
        cmd: 'flutter test test/aurora_m5_riverpod_test.dart',
        lines: ['✔ M5: select() evita reconstruir widgets cuando cambia otro SKU distinto'],
      },
    },
  ],
};
