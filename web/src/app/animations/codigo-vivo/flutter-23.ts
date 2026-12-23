import { LiveCodeConfig } from './codigo-vivo-model';

export const FL23_FLAVORS_ENTORNOS: LiveCodeConfig = {
  title: 'Flutter M23: Flavors reales (dev, staging, prod) aislados en un mismo dispositivo',
  steps: [
    {
      caption: 'Error típico: cambiar a mano un `const apiUrl` cada vez que compilas para pruebas o producción y sobrescribir la app instalada.',
      files: [{
        name: 'url_hardcoded.dart',
        code: "// ✘ Riesgo altísimo: compilar prod apuntando por olvido a localhost o staging\nconst apiBaseUrl = 'http://10.0.2.2:8080';",
      }],
      active: 'url_hardcoded.dart',
      output: {
        cmd: 'Subida manual a tienda',
        lines: ['✘ Build de tienda apuntando al servidor local de desarrollo'],
      },
    },
    {
      caption: 'Solución: separar flavors dev/staging/prod con appSuffix distinto en Android/Xcode y configuración tipada en FlavorConfig.',
      files: [{
        name: 'service_locator.dart',
        code: "// Cada flavor define su endpoint y applicationIdSuffix (.dev, .staging o vacío)\n'staging' => const FlavorConfig(\n  flavor: FlavorEntorno.staging,\n  apiBaseUrl: 'https://staging.api.tienda-aurora.app',\n  appSuffix: '.staging',\n),",
      }],
      active: 'service_locator.dart',
      output: {
        cmd: 'flutter build apk --flavor staging',
        lines: ['✔ Aurora Dev, Aurora Staging y Aurora Prod conviven en el mismo teléfono'],
      },
    },
  ],
};

export const FL23_GET_IT_REGISTRO: LiveCodeConfig = {
  title: 'Flutter M23: inyección corporativa con GetIt (Singleton vs LazySingleton)',
  steps: [
    {
      caption: 'Error típico: crear variables globales `late` regadas por archivos sueltos imposibles de reiniciar o reemplazar en pruebas.',
      files: [{
        name: 'globales_acopladas.dart',
        code: '// ✘ Estado global compartido filtra datos de un test al siguiente\nfinal servicioGlobal = RelojPedidoService("https://prod");',
      }],
      active: 'globales_acopladas.dart',
      output: {
        cmd: 'Ejecutar dos tests seguidos',
        lines: ['✘ El segundo test hereda caché y URL del primero'],
      },
    },
    {
      caption: 'Solución: registrar dependencias en `GetIt.instance` (`registerSingleton` y `registerLazySingleton`) resolviendo por tipo.',
      files: [{
        name: 'service_locator.dart',
        code: "// Localizador centralizado que equivale al grafo generado por injectable\nfinal GetIt sl = GetIt.instance;\nsl.registerSingleton<FlavorConfig>(FlavorConfig.desdeNombre(flavor));\n// LazySingleton: se instancia solo la primera vez que una pantalla lo solicita\nsl.registerLazySingleton<RelojPedidoService>(\n  () => RelojPedidoService(sl<FlavorConfig>().apiBaseUrl),\n);",
      }],
      active: 'service_locator.dart',
      output: {
        cmd: 'flutter test test/aurora_m23_flavors_di_test.dart',
        lines: ['✔ identical(servicioA, servicioB) == true y URL staging inyectada'],
      },
    },
  ],
};

export const FL23_INJECTABLE_RESET: LiveCodeConfig = {
  title: 'Flutter M23: injectable y aislamiento determinista con sl.reset() en tests',
  steps: [
    {
      caption: 'Error típico: llamar a `configurarDependenciasAurora` en dos tests sin limpiar el contenedor provocando `Bad state: Already registered`.',
      files: [{
        name: 'sin_reset_test.dart',
        code: '// ✘ Falla en el segundo test al volver a registrar FlavorConfig en GetIt\nconfigurarSinLimpiar();',
      }],
      active: 'sin_reset_test.dart',
      output: {
        cmd: 'flutter test',
        lines: ['✘ ArgumentError: Object/factory with type FlavorConfig is already registered'],
      },
    },
    {
      caption: 'Solución: ejecutar `await sl.reset()` antes de reconfigurar y en `tearDown()` de cada suite para garantizar pruebas herméticas.',
      files: [{
        name: 'aurora_m23_flavors_di_test.dart',
        code: "// Garantiza aislamiento total entre tests evitando estado compartido en GetIt\ntearDown(() async {\n  await sl.reset();\n});\ntest('M23: GetIt registra FlavorConfig por entorno', () async {\n  await configurarDependenciasAurora(flavor: 'staging');\n  expect(sl<FlavorConfig>().appSuffix, '.staging');\n});",
      }],
      active: 'aurora_m23_flavors_di_test.dart',
      output: {
        cmd: 'flutter test test/aurora_m23_flavors_di_test.dart --reporter expanded',
        lines: ['✔ 00:00 +1: All tests passed!'],
      },
    },
  ],
};

export const FL23_CICD_FASTLANE: LiveCodeConfig = {
  title: 'Flutter M23: entrega continua móvil con GitHub Actions y Fastlane',
  steps: [
    {
      caption: 'Error típico: firmar y subir el `.aab` / `.ipa` desde el portátil personal sin reproducibilidad ni pista de auditoría.',
      files: [{
        name: 'subida_manual.txt',
        code: '# ✘ Depende del certificado local de una sola persona\n"¿Quién tiene la clave de Play Console para sacar el hotfix?"',
      }],
      active: 'subida_manual.txt',
      output: {
        cmd: 'Release de emergencia el viernes',
        lines: ['✘ Sin build reproducible ni changelog automático'],
      },
    },
    {
      caption: 'Solución: validar `format + analyze + test` en GitHub Actions y delegar a Fastlane (`supply` / `pilot`) la subida a Firebase/tiendas.',
      files: [{
        name: 'Fastfile',
        code: '# Automatiza pruebas, compilación con flavor prod y subida a pista interna\nlane :beta do\n  sh("flutter build appbundle --release --flavor prod --dart-define-from-file=env/prod.json")\n  upload_to_play_store(track: "internal", aab: "../build/app/outputs/bundle/prodRelease/app-prod-release.aab")\nend',
      }],
      active: 'Fastfile',
      output: {
        cmd: 'GitHub Actions -> fastlane android beta',
        lines: ['✔ Build firmado y publicado automáticamente en pista interna'],
      },
    },
  ],
};

export const FL23_IMAGE_PICKER: LiveCodeConfig = {
  title: 'Flutter M23: elegir imagen de cámara o galería con image_picker',
  steps: [
    {
      caption: 'Error típico: asumir que pickImage siempre devuelve un archivo. Si el usuario cancela, es null y la app revienta al usar el resultado.',
      files: [{
        name: 'sin_null_check.dart',
        code: "// \u2718 Si el usuario cierra el selector, xfile es null y esto lanza excepción\nfinal xfile = await _picker.pickImage(source: ImageSource.gallery);\nsubir(xfile.path); // NoSuchMethodError sobre null",
      }],
      active: 'sin_null_check.dart',
      output: {
        cmd: 'Usuario abre la galería y cancela',
        lines: ['\u2718 Unhandled Exception: NoSuchMethodError: null.path'],
      },
    },
    {
      caption: 'Solución: un servicio que devuelve XFile? y limita el tamaño desde el propio selector; quien llama contempla el null.',
      files: [{
        name: 'image_picker_service.dart',
        code: "Future<XFile?> elegir(OrigenImagen origen) {\n  return _picker.pickImage(\n    source: origen == OrigenImagen.camara\n        ? ImageSource.camera\n        : ImageSource.gallery,\n    maxWidth: 1280,\n    imageQuality: 85,\n  );\n}",
      }],
      active: 'image_picker_service.dart',
      output: {
        cmd: 'flutter test test/aurora_m23_imagenes_test.dart --plain-name "cancela"',
        lines: ['\u2714 Cancelar devuelve null sin romper la app (00:01 +1: All tests passed!)'],
      },
    },
  ],
};

export const FL23_COMPRIMIR: LiveCodeConfig = {
  title: 'Flutter M23: comprimir la imagen antes de subirla',
  steps: [
    {
      caption: 'Error típico: subir el archivo original de 8 MB tal cual. Gasta datos del usuario, tarda y llena el servidor.',
      files: [{
        name: 'sube_original.dart',
        code: "// \u2718 8 MB por una foto de perfil\nfinal bytes = await File(xfile.path).readAsBytes();\nawait uploader.subir(bytes, nombre: 'perfil.jpg');",
      }],
      active: 'sube_original.dart',
      output: {
        cmd: 'Tamaño enviado',
        lines: ['\u2718 8192 KB subidos por un avatar de 160x160 px'],
      },
    },
    {
      caption: 'Solución: comprimir a JPEG ~85% y 1024 px de lado con flutter_image_compress; corre en nativo, no congela la UI.',
      files: [{
        name: 'comprimir.dart',
        code: "Future<Uint8List> comprimir(XFile archivo) async {\n  final bytes = await FlutterImageCompress.compressWithFile(\n    archivo.path,\n    minWidth: 1024,\n    minHeight: 1024,\n    quality: 85,\n    format: CompressFormat.jpeg,\n  );\n  if (bytes == null) throw StateError('No se pudo comprimir');\n  return bytes;\n}",
      }],
      active: 'comprimir.dart',
      output: {
        cmd: 'flutter test test/aurora_m23_imagenes_test.dart --plain-name "comprime"',
        lines: ['\u2714 8192 KB -> 312 KB manteniendo calidad (00:01 +1: All tests passed!)'],
      },
    },
  ],
};

export const FL23_SUBIR_MULTIPART: LiveCodeConfig = {
  title: 'Flutter M23: subir la imagen con MultipartFile y barra de progreso',
  steps: [
    {
      caption: 'Error típico: intentar mandar los bytes como JSON. Una imagen no es texto; el backend la rechaza.',
      files: [{
        name: 'como_json.dart',
        code: "// \u2718 Un binario no viaja en JSON\nawait dio.post('/imagenes', data: {'archivo': bytes});",
      }],
      active: 'como_json.dart',
      output: {
        cmd: 'POST /imagenes',
        lines: ['\u2718 HTTP 415 Unsupported Media Type'],
      },
    },
    {
      caption: 'Solución: FormData con un MultipartFile (bytes + nombre + contentType) y onSendProgress para la barra.',
      files: [{
        name: 'image_uploader.dart',
        code: "final form = FormData.fromMap({\n  'archivo': MultipartFile.fromBytes(\n    bytes,\n    filename: nombre,\n    contentType: DioMediaType('image', 'jpeg'),\n  ),\n});\nfinal res = await _dio.post('/imagenes', data: form,\n  onSendProgress: (enviados, total) {\n    if (total > 0) onProgreso?.call(enviados / total);\n  });",
      }],
      active: 'image_uploader.dart',
      output: {
        cmd: 'flutter test test/aurora_m23_imagenes_test.dart --reporter expanded',
        lines: ['\u2714 progreso 0.0 -> 1.0 y respuesta {"url": ".../imagenes/xxxx.jpg"} (00:02 +3: All tests passed!)'],
      },
    },
  ],
};
