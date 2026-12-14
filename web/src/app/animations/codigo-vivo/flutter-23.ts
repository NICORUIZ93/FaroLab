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
