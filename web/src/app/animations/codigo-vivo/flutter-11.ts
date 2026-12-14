import { LiveCodeConfig } from './codigo-vivo-model';

export const FL11_METHOD_CHANNEL: LiveCodeConfig = {
  title: 'Flutter M11: llamadas petición-respuesta a Kotlin/Swift con MethodChannel',
  steps: [
    {
      caption: 'Error típico: usar nombres de canal distintos en Dart y Kotlin ("aurora/bateria" vs "co.aurora/dispositivo") falla silenciosamente.',
      files: [{
        name: 'canal_desalineado.dart',
        code: "// ✘ El código nativo escucha 'co.aurora/dispositivo', no 'aurora/bateria'\nconst canal = MethodChannel('aurora/bateria');\nfinal nivel = await canal.invokeMethod<int>('obtenerBateria');",
      }],
      active: 'canal_desalineado.dart',
      output: {
        cmd: 'Llamada sin implementar en lado nativo',
        lines: ['MissingPluginException(No implementation found for method obtenerBateria)'],
      },
    },
    {
      caption: 'Solución: encapsular un único nombre constante de canal en DispositivoChannel y probarlo con TestDefaultBinaryMessengerBinding.',
      files: [{
        name: 'dispositivo_channel.dart',
        code: "static const MethodChannel _metodo = MethodChannel('co.aurora/dispositivo');\nFuture<int?> leerNivelBateria() async {\n  try {\n    return await metodo.invokeMethod<int>('obtenerBateria');\n  } on MissingPluginException {\n    return null;\n  }\n}",
      }],
      active: 'dispositivo_channel.dart',
      output: {
        cmd: 'flutter test test/aurora_m11_canales_test.dart',
        lines: ['✔ Canal co.aurora/dispositivo respondió 87% mediante BinaryMessenger'],
      },
    },
  ],
};

export const FL11_PLATFORM_EXCEPTION: LiveCodeConfig = {
  title: 'Flutter M11: atrapar PlatformException y MissingPluginException sin romper UI',
  steps: [
    {
      caption: 'Error típico: invocar invokeMethod sin try/catch propaga PlatformException cruda en Flutter Web o emuladores sin sensor.',
      files: [{
        name: 'canal_sin_try.dart',
        code: "// ✘ En pruebas unitarias o web sin plugin nativo revienta toda la pantalla\nfinal bateria = await canal.invokeMethod<int>('obtenerBateria');",
      }],
      active: 'canal_sin_try.dart',
      output: {
        cmd: 'Sensor denegado por usuario (Android/iOS)',
        lines: ['PlatformException(SIN_PERMISO, Sensor no disponible, null)'],
      },
    },
    {
      caption: 'Solución: capturar PlatformException y MissingPluginException dentro del wrapper devolviendo null controlado.',
      files: [{
        name: 'dispositivo_channel.dart',
        code: "Future<int?> leerNivelBateria() async {\n  try {\n    return await metodo.invokeMethod<int>('obtenerBateria');\n  } on PlatformException {\n    return null;\n  } on MissingPluginException {\n    return null;\n  }\n}",
      }],
      active: 'dispositivo_channel.dart',
      output: {
        cmd: 'flutter test test/aurora_m11_canales_test.dart',
        lines: ['✔ M11: DispositivoChannel maneja éxito y PlatformException sobre BinaryMessenger real'],
      },
    },
  ],
};

export const FL11_EVENT_CHANNEL: LiveCodeConfig = {
  title: 'Flutter M11: flujos continuos desde código nativo con EventChannel',
  steps: [
    {
      caption: 'Error típico: crear un Timer cada 500 ms llamando MethodChannel para vigilar red o batería desperdicia batería en móvil.',
      files: [{
        name: 'polling_nativo.dart',
        code: '// ✘ Sondeo constante despierta el CPU nativo innecesariamente\nTimer.periodic(const Duration(milliseconds: 500), (_) => canal.leerConectividad());',
      }],
      active: 'polling_nativo.dart',
      output: {
        cmd: 'Perfil de energía en dispositivo',
        lines: ['✘ Alto consumo innecesario en segundo plano'],
      },
    },
    {
      caption: 'Solución: suscribirse a EventChannel.receiveBroadcastStream() para que Android/iOS empujen eventos solo al cambiar estado.',
      files: [{
        name: 'dispositivo_channel.dart',
        code: "Stream<String> streamConectividad() {\n  // EventChannel expone flujo continuo desde Android/iOS sin hacer polling repetido\n  return eventos.receiveBroadcastStream().map((evento) => evento.toString());\n}",
      }],
      active: 'dispositivo_channel.dart',
      output: {
        cmd: 'flutter test test/aurora_m11_canales_test.dart',
        lines: ['✔ Evento nativo "WIFI" recibido vía StandardMethodCodec'],
      },
    },
  ],
};

export const FL11_PIGEON_CONTRATO: LiveCodeConfig = {
  title: 'Flutter M11: contratos tipados con Pigeon frente a Map<String, dynamic> manual',
  steps: [
    {
      caption: 'Error típico: intercambiar Map crudos entre Kotlin, Swift y Dart provoca fallos por typos de claves ("bateria" vs "nivelBateria").',
      files: [{
        name: 'mapa_fragil.dart',
        code: "// ✘ Si Swift manda 'batteryLevel' en lugar de 'nivelBateria', devuelve null en silencio\nfinal map = await canal.invokeMapMethod<String, dynamic>('info');\nfinal nivel = map?['nivelBateria'] as int;",
      }],
      active: 'mapa_fragil.dart',
      output: {
        cmd: 'Desajuste de clave entre Dart y Swift',
        lines: ["TypeError: type 'Null' is not a subtype of type 'int' in type cast"],
      },
    },
    {
      caption: 'Solución: generar interfaces Dart + Kotlin + Swift tipadas con Pigeon (@HostApi) codificando listas posicionales seguras.',
      files: [{
        name: 'dispositivo_pigeon_contrato.dart',
        code: "class InfoDispositivo {\n  final String modelo;\n  final int nivelBateria;\n  final bool modoAhorro;\n  const InfoDispositivo({required this.modelo, required this.nivelBateria, required this.modoAhorro});\n  List<Object?> encode() => <Object?>[modelo, nivelBateria, modoAhorro];\n}",
      }],
      active: 'dispositivo_pigeon_contrato.dart',
      output: {
        cmd: 'flutter test test/aurora_m11_canales_test.dart',
        lines: ['✔ Encode/decode Pigeon tipado verificado: Pixel 9 · 92%'],
      },
    },
  ],
};
