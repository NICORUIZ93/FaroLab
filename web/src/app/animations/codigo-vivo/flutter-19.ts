import { LiveCodeConfig } from './codigo-vivo-model';

export const FL19_COMPOSITION_ROOT: LiveCodeConfig = {
  title: 'Flutter M19: Composition Root limpio en AuroraBootstrapApp sin bloqueos',
  steps: [
    {
      caption: 'Error típico: esperar llamadas HTTP lentas antes de runApp congela la pantalla de splash blanca si no hay señal.',
      files: [{
        name: 'main_bloqueante.dart',
        code: '// ✘ Bloquea el primer frame esperando red antes de montar MaterialApp\nFuture<void> main() async {\n  final catalogo = await dio.get("/catalogo");\n  runApp(AuroraApp(catalogo: catalogo));\n}',
      }],
      active: 'main_bloqueante.dart',
      output: {
        cmd: 'Arranque en modo avión',
        lines: ['✘ Pantalla blanca durante 30 s hasta que vence el timeout HTTP'],
      },
    },
    {
      caption: 'Solución: ensamblar AppConfig, GoRouter, temas y ProviderScope en AuroraBootstrapApp cargando datos iniciales sin bloquear UI.',
      files: [{
        name: 'aurora_bootstrap.dart',
        code: "// Composition Root: ensambla dependencias sin bloquear runApp() con llamadas de red\n@override\nWidget build(BuildContext context) {\n  return ProviderScope(\n    child: MaterialApp.router(\n      title: 'Tienda Aurora (${widget.config.entorno})',\n      theme: auroraTemaClaro(),\n      darkTheme: auroraTemaOscuro(),\n      routerConfig: _router,\n    ),\n  );\n}",
      }],
      active: 'aurora_bootstrap.dart',
      output: {
        cmd: 'flutter test test/aurora_m19_proyecto_final_test.dart',
        lines: ['✔ 00:00 +1: All tests passed! (Catálogo, Carrito y CAF-001 montados al instante)'],
      },
    },
  ],
};

export const FL19_AUDITORIA_CALIDAD: LiveCodeConfig = {
  title: 'Flutter M19: auditoría final con analyze, suite completa 28/28 y TextScaler',
  steps: [
    {
      caption: 'Error típico: dar por terminada la app tras probar solo en pantalla estándar y en modo Debug sin correr toda la suite.',
      files: [{
        name: 'revision_incompleta.sh',
        code: '# ✘ Solo ejecutó una pantalla manual en Debug con tamaño de letra 1.0\nflutter run',
      }],
      active: 'revision_incompleta.sh',
      output: {
        cmd: 'Usuario con fuente del sistema al 150%',
        lines: ['✘ A RenderFlex overflowed by 24 pixels on the right'],
      },
    },
    {
      caption: 'Solución: validar análisis estático limpio, las 28 pruebas de M1..M19 en verde y layouts flexibles bajo escalado de texto.',
      files: [{
        name: 'auditoria_final.sh',
        code: '# Puerta de calidad completa sobre Flutter 3.50.1 y Dart 3.14.0\nflutter analyze\nflutter test --dart-define-from-file=env/dev.json',
      }],
      active: 'auditoria_final.sh',
      output: {
        cmd: 'flutter test --dart-define-from-file=env/dev.json',
        lines: ['No issues found!', '00:01 +28: All tests passed!'],
      },
    },
  ],
};

export const FL19_ADR_CICD: LiveCodeConfig = {
  title: 'Flutter M19: documentación reproducible, ADR y pipeline CI/CD automático',
  steps: [
    {
      caption: 'Error típico: entregar el proyecto sin CI ni entorno de ejemplo impide que otro desarrollador valide formato, análisis y tests.',
      files: [{
        name: 'proyecto_sin_ci.txt',
        code: '# ✘ Sin .github/workflows/flutter_ci.yml ni env/dev.json documentado\n"En mi máquina sí compila"',
      }],
      active: 'proyecto_sin_ci.txt',
      output: {
        cmd: 'Clonado limpio en otro equipo',
        lines: ['✘ Formato inconsistente y pruebas rotas detectadas tarde'],
      },
    },
    {
      caption: 'Solución: versionar env/dev.json, registrar decisiones técnicas (ADR) y automatizar format + analyze + test en GitHub Actions.',
      files: [{
        name: 'flutter_ci.yml',
        code: '# Pipeline mínimo reproducible en cada Pull Request de aurora_app\n- run: flutter pub get\n- run: dart format --output=none --set-exit-if-changed lib test\n- run: flutter analyze --fatal-infos\n- run: flutter test --dart-define-from-file=env/dev.json',
      }],
      active: 'flutter_ci.yml',
      output: {
        cmd: 'GitHub Actions · flutter_ci.yml',
        lines: ['✔ Formato, análisis estático y 28/28 pruebas verificadas automáticamente'],
      },
    },
  ],
};

export const FL19_PUENTE_FAROLOGISTICA: LiveCodeConfig = {
  title: 'Flutter M19: puente arquitectónico de aurora_app hacia FaroLogística 360',
  steps: [
    {
      caption: 'Error típico: tratar el capstone FaroLogística 360 como código desconectado que acopla Keycloak, red y cifrado en los widgets.',
      files: [{
        name: 'acoplado_capstone.dart',
        code: '// ✘ Mezcla tokens OIDC, peticiones HTTP e UI en un solo StatefulWidget\nhttp.patch(url, headers: {"Authorization": "Bearer $token"});',
      }],
      active: 'acoplado_capstone.dart',
      output: {
        cmd: 'Prueba de entrega sin señal móvil',
        lines: ['✘ Evidencia perdida y sin Idempotency-Key al reintentar'],
      },
    },
    {
      caption: 'Solución: reutilizar en projects/farologistica-360/mobile el mismo patrón de AuroraBootstrapApp: interfaces inyectadas, AppConfig y cola offline cifrada.',
      files: [{
        name: 'farologistica_main.dart',
        code: "// FaroLogisticaApp inyecta AuthRepository, PedidosRepository y OfflineStore en el Composition Root\nfactory FaroLogisticaApp({\n  AuthRepository? auth,\n  PedidosRepository? api,\n  OfflineStore? offlineStore,\n}) {\n  final authService = auth ?? AuthService();\n  return FaroLogisticaApp._(\n    auth: authService,\n    api: api ?? PedidosApiService(auth: authService),\n    offlineStore: offlineStore ?? OfflineStore(),\n  );\n}",
      }],
      active: 'farologistica_main.dart',
      output: {
        cmd: 'flutter analyze && flutter test (projects/farologistica-360/mobile)',
        lines: ['✔ PKCE + Idempotency-Key + cola AES-GCM verificados con dobles inyectables'],
      },
    },
  ],
};
