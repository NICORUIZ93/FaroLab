import { LiveCodeConfig } from './codigo-vivo-model';

export const FL18_DART_DEFINE_ENTORNOS: LiveCodeConfig = {
  title: 'Flutter M18: entornos con --dart-define-from-file sin secretos privados',
  steps: [
    {
      caption: 'Error típico: editar URLs a mano antes de compilar o incluir llaves privadas en el JSON pensando que quedan ocultas.',
      files: [{
        name: 'url_hardcodeada.dart',
        code: "// ✘ Riesgo doble: URL editada a mano y secreto privado expuesto en el binario\nconst apiUrl = 'https://staging-aurora.internal';\nconst stripeSecret = 'sk_live_51NUNCA_EN_CLIENTE';",
      }],
      active: 'url_hardcodeada.dart',
      output: {
        cmd: 'Inspección de cadenas del APK compilado',
        lines: ['✘ Secreto sk_live legible en texto plano y release apuntando a staging'],
      },
    },
    {
      caption: 'Solución: usar AppConfig.desdeEntorno() con const String.fromEnvironment y --dart-define-from-file=env/dev.json.',
      files: [{
        name: 'app_config.dart',
        code: "class AppConfig {\n  final String entorno;\n  final String apiBaseUrl;\n  const AppConfig({required this.entorno, required this.apiBaseUrl});\n\n  // Inyectado en compilación con --dart-define-from-file=env/dev.json (nunca secretos privados)\n  factory AppConfig.desdeEntorno() {\n    return const AppConfig(\n      entorno: String.fromEnvironment('APP_ENV', defaultValue: 'dev'),\n      apiBaseUrl: String.fromEnvironment('API_BASE_URL', defaultValue: 'http://10.0.2.2:8080'),\n    );\n  }\n}",
      }],
      active: 'app_config.dart',
      output: {
        cmd: 'flutter test --dart-define-from-file=env/dev.json test/aurora_m18_release_test.dart',
        lines: ['✔ ENTORNO=dev y API_BASE_URL=http://10.0.2.2:8080 inyectados en compilación'],
      },
    },
  ],
};

export const FL18_ERRORES_SENTRY: LiveCodeConfig = {
  title: 'Flutter M18: captura global de errores síncronos y asíncronos hacia Sentry',
  steps: [
    {
      caption: 'Error típico: capturar solo try/catch locales deja invisibles fallos de layout en build() o Futures sin await en producción.',
      files: [{
        name: 'sin_observabilidad.dart',
        code: '// ✘ Los crashes en dispositivos de clientes mueren en silencio sin trazas\nvoid main() {\n  runApp(const AuroraApp());\n}',
      }],
      active: 'sin_observabilidad.dart',
      output: {
        cmd: 'Excepción asíncrona en teléfono del usuario',
        lines: ['✘ Sin reporte en Sentry/Crashlytics; imposible reproducir el bug'],
      },
    },
    {
      caption: 'Solución: conectar FlutterError.onError y PlatformDispatcher.instance.onError antes de runApp mediante registrarCapturaGlobalErrores.',
      files: [{
        name: 'app_config.dart',
        code: "// Captura global para enviar errores de framework y plataforma a Sentry/Crashlytics\nvoid registrarCapturaGlobalErrores(void Function(Object error, StackTrace? stack) onError) {\n  FlutterError.onError = (detalles) {\n    onError(detalles.exception, detalles.stack);\n  };\n  PlatformDispatcher.instance.onError = (error, stack) {\n    onError(error, stack);\n    return true;\n  };\n}",
      }],
      active: 'app_config.dart',
      output: {
        cmd: 'flutter test --dart-define-from-file=env/dev.json test/aurora_m18_release_test.dart',
        lines: ['✔ Hooks FlutterError.onError y PlatformDispatcher.instance.onError activos'],
      },
    },
  ],
};

export const FL18_OFUSCACION_SIMBOLOS: LiveCodeConfig = {
  title: 'Flutter M18: ofuscación release y conservación de símbolos para desofuscar',
  steps: [
    {
      caption: 'Error típico: activar --obfuscate sin guardar la carpeta de símbolos deja stack traces ilegibles en Sentry.',
      files: [{
        name: 'build_sin_simbolos.sh',
        code: '# ✘ Ofusca sin conservar --split-debug-info o borra la carpeta tras compilar\nflutter build appbundle --release --obfuscate',
      }],
      active: 'build_sin_simbolos.sh',
      output: {
        cmd: 'Crash recibido en producción',
        lines: ['#00 abs 0000007b4a1c9f12 _kDartIsolateSnapshotInstructions+0x4e210'],
      },
    },
    {
      caption: 'Solución: acompañar siempre --obfuscate con --split-debug-info=build/symbols y archivar los símbolos por versión en CI.',
      files: [{
        name: 'release_simbolos.sh',
        code: '# Compila en Release ofuscado y separa el mapa de símbolos para Sentry o flutter symbolize\nflutter build appbundle --release \\\n  --obfuscate \\\n  --split-debug-info=build/symbols \\\n  --dart-define-from-file=env/prod.json',
      }],
      active: 'release_simbolos.sh',
      output: {
        cmd: 'flutter symbolize -i crash.txt -d build/symbols/app.android-arm64.symbols',
        lines: ['✔ Stack trace traducido: ServicioCompras.procesarCompra (servicio_compras.dart:34)'],
      },
    },
  ],
};

export const FL18_FIRMA_AAB_IPA: LiveCodeConfig = {
  title: 'Flutter M18: firma criptográfica fuera de Git y empaquetado .aab / .ipa',
  steps: [
    {
      caption: 'Error típico: subir upload-keystore.jks y key.properties al repositorio expone la identidad criptográfica de tu app.',
      files: [{
        name: 'repo_expuesto.txt',
        code: '# ✘ Archivo rastreado por Git con contraseñas de firma en texto claro\nandroid/key.properties\nandroid/app/upload-keystore.jks',
      }],
      active: 'repo_expuesto.txt',
      output: {
        cmd: 'Auditoría de seguridad del repositorio',
        lines: ['✘ Credenciales de firma expuestas en historial Git público/privado'],
      },
    },
    {
      caption: 'Solución: excluir key.properties y *.jks en .gitignore, incrementar el build number (+N) y firmar en CI desde secretos.',
      files: [{
        name: 'release_check.sh',
        code: '# Verifica análisis y pruebas antes de firmar AAB/IPA con secretos inyectados en CI\nflutter analyze\nflutter test --dart-define-from-file=env/dev.json\nflutter build appbundle --release --obfuscate --split-debug-info=build/symbols',
      }],
      active: 'release_check.sh',
      output: {
        cmd: 'Validación pre-publicación',
        lines: ['✔ .gitignore protege key.properties/*.jks y build/app/outputs/bundle/release/app-release.aab listo'],
      },
    },
  ],
};
