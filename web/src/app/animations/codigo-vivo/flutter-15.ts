import { LiveCodeConfig } from './codigo-vivo-model';

export const FL15_ISOLATE_RUN: LiveCodeConfig = {
  title: 'Flutter M15: mover decodificación JSON pesada a otro núcleo con Isolate.run',
  steps: [
    {
      caption: 'Error típico: creer que marcar una función como async libera la UI mientras jsonDecode procesa 2000+ productos.',
      files: [{
        name: 'parseo_en_ui.dart',
        code: '// ✘ async NO crea otro hilo: jsonDecode bloquea el isolate de UI (>16 ms)\nFuture<List<ProductoModelo>> cargarCatalogo(String jsonCrudo) async {\n  final lista = jsonDecode(jsonCrudo) as List<dynamic>;\n  return lista.map((e) => ProductoModelo.fromJson(e)).toList();\n}',
      }],
      active: 'parseo_en_ui.dart',
      output: {
        cmd: 'Frame rendering con 2000 productos',
        lines: ['✘ Frame skipped! UI congelada durante decodificación síncrona'],
      },
    },
    {
      caption: 'Solución: envolver la decodificación en Isolate.run(() => ...) para ejecutarla en otro núcleo y devolver la lista lista.',
      files: [{
        name: 'parser_catalogo_isolate.dart',
        code: '// Isolate.run mueve decodificación JSON pesada a otro núcleo sin congelar el hilo UI\nFuture<List<ProductoModelo>> parsearCatalogoEnSegundoPlano(String jsonCrudo) {\n  return Isolate.run(() {\n    final lista = jsonDecode(jsonCrudo) as List<dynamic>;\n    return lista\n        .map((e) => ProductoModelo.fromJson(Map<String, dynamic>.from(e as Map)))\n        .toList();\n  });\n}',
      }],
      active: 'parser_catalogo_isolate.dart',
      output: {
        cmd: 'flutter test test/aurora_m15_isolates_ffi_test.dart',
        lines: ['✔ 2000 productos parseados en isolate secundario sin jank'],
      },
    },
  ],
};

export const FL15_ISOLATE_SPAWN: LiveCodeConfig = {
  title: 'Flutter M15: canal bidireccional con Isolate.spawn y cierre en finally',
  steps: [
    {
      caption: 'Error típico: olvidar cerrar el ReceivePort o matar el isolate hace que el worker siga vivo consumiendo RAM y bloqueando el proceso.',
      files: [{
        name: 'worker_sin_cierre.dart',
        code: '// ✘ ReceivePort abierto impide cerrar limpiamente y acumula isolates vivos\nfinal puerto = ReceivePort();\nawait Isolate.spawn(_puntoEntradaWorker, puerto.sendPort);',
      }],
      active: 'worker_sin_cierre.dart',
      output: {
        cmd: 'Cierre de prueba o pantalla',
        lines: ['✘ Isolate huérfano activo en memoria'],
      },
    },
    {
      caption: 'Solución: intercambiar SendPort en el handshake y cerrar puertoRespuesta e isolate.kill en el bloque finally.',
      files: [{
        name: 'parser_catalogo_isolate.dart',
        code: 'Future<int> ejecutarWorkerSuma(List<int> valores) async {\n  final puertoRespuesta = ReceivePort();\n  final isolate = await Isolate.spawn(_puntoEntradaWorker, puertoRespuesta.sendPort);\n  try {\n    final canalEnvio = await puertoRespuesta.first as SendPort;\n    final receptorResultado = ReceivePort();\n    canalEnvio.send([valores, receptorResultado.sendPort]);\n    return await receptorResultado.first as int;\n  } finally {\n    puertoRespuesta.close();\n    isolate.kill(priority: Isolate.immediate);\n  }\n}',
      }],
      active: 'parser_catalogo_isolate.dart',
      output: {
        cmd: 'flutter test test/aurora_m15_isolates_ffi_test.dart',
        lines: ['✔ ejecutarWorkerSuma([100, 250, 350]) → 700 · isolate liberado'],
      },
    },
  ],
};

export const FL15_DART_FFI_CALLOC: LiveCodeConfig = {
  title: 'Flutter M15: reservar memoria C con dart:ffi (calloc) y liberar en finally',
  steps: [
    {
      caption: 'Error típico: reservar punteros nativos con calloc sin calloc.free(puntero) filtra memoria del heap C en cada llamada.',
      files: [{
        name: 'ffi_con_fuga.dart',
        code: '// ✘ El Garbage Collector de Dart NO libera punteros de C\nint sumarConFuga(int a, int b) {\n  final puntero = calloc<ffi.Int32>(2);\n  puntero[0] = a; puntero[1] = b;\n  return puntero[0] + puntero[1];\n}',
      }],
      active: 'ffi_con_fuga.dart',
      output: {
        cmd: '10 000 invocaciones nativas',
        lines: ['✘ Fuga acumulada en heap nativo C (sin liberar)'],
      },
    },
    {
      caption: 'Solución: envolver siempre calloc<ffi.Int32> en try / finally garantizando calloc.free(puntero) antes de retornar.',
      files: [{
        name: 'parser_catalogo_isolate.dart',
        code: 'int sumarEnMemoriaNativaFfi(int a, int b) {\n  final puntero = calloc<ffi.Int32>(2);\n  try {\n    puntero[0] = a;\n    puntero[1] = b;\n    return puntero[0] + puntero[1];\n  } finally {\n    // Obligatorio: la memoria nativa NO la recoge el Garbage Collector de Dart\n    calloc.free(puntero);\n  }\n}',
      }],
      active: 'parser_catalogo_isolate.dart',
      output: {
        cmd: 'flutter test test/aurora_m15_isolates_ffi_test.dart',
        lines: ['✔ sumarEnMemoriaNativaFfi(1490, 510) → 2000 · cero fugas'],
      },
    },
  ],
};

export const FL15_FPS_CPU: LiveCodeConfig = {
  title: 'Flutter M15: medir 60/120 FPS en modo --profile con DevTools CPU Profiler',
  steps: [
    {
      caption: 'Error típico: medir tiempos de renderizado en modo Debug (JIT con aserciones) o lanzar Isolate.run para sumar 5 números.',
      files: [{
        name: 'medicion_debug.sh',
        code: '# ✘ Debug corre sin compilación AOT ni optimizaciones reales de frame\nflutter run --debug',
      }],
      active: 'medicion_debug.sh',
      output: {
        cmd: 'Lectura de frames en Debug',
        lines: ['✘ Picos falsos de >30 ms que no reflejan el binario AOT real'],
      },
    },
    {
      caption: 'Solución: perfilar con flutter run --profile en dispositivo real y mover solo cargas >16 ms fuera del isolate principal.',
      files: [{
        name: 'perfilado_real.sh',
        code: '# Compila en AOT con observabilidad activa para CPU Profiler y Frame Chart\nflutter run --profile\n# Verifica la suite completa de isolates y FFI antes de publicar\nflutter test test/aurora_m15_isolates_ffi_test.dart --reporter expanded',
      }],
      active: 'perfilado_real.sh',
      output: {
        cmd: 'flutter test test/aurora_m15_isolates_ffi_test.dart --reporter expanded',
        lines: ['✔ 00:00 +1: All tests passed!'],
      },
    },
  ],
};
