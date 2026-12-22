# Módulo 23: Proyecto final integrador: `aurora_app` completa y puente hacia FaroLogística 360

> **Objetivo del módulo:** Consolidar `aurora_app` sobre **Flutter 3.50.1 + Dart 3.14.0** ensamblando **`AuroraBootstrapApp`** como *Composition Root* tras completar tanto los fundamentos (`M0–M18`) como el bloque corporativo (`M19–M22`: BLoC, PKCE/Biometría, Push/Deep Links y Flavors), pasando la auditoría completa (`flutter analyze` y **`39/39` pruebas en verde**) y conectando con **FaroLogística 360**.

**Vienes de:** [Módulo 22: Flavors (`dev`/`staging`/`prod`), DI con `get_it`/`injectable` y CI/CD móvil](/curso/flutter/22).

---

### Tema 1: Ensamblaje en el Composition Root (`AuroraBootstrapApp`) sin bloquear el arranque · Experto · 50 min

#### Explicación

El *Composition Root* es el único punto de entrada donde conectas **`AppConfig`**, **`GoRouter`**, los temas claro y oscuro de Material 3 y **`ProviderScope`** de Riverpod. Mantener ese ensamblaje en `lib/app/aurora_bootstrap.dart` evita lógica de negocio regada por widgets sueltos.

Nunca ejecutes peticiones HTTP bloqueantes con `await dio.get(...)` antes de montar la interfaz: **`AuroraBootstrapApp`** recibe el catálogo inicial o lo carga de caché SQLite para pintar el primer frame al instante incluso sin red.

#### Ejemplos

```animacion
fl19-composition-root
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart TD
  Boot["AuroraBootstrapApp (Composition Root)"] --> Scope["ProviderScope (Riverpod)"]
  Scope --> App["MaterialApp.router (Material 3 + GoRouter)"]
  App --> Tabs["Catálogo / Carrito / Seguimiento"]
  Boot -.->|"Misma arquitectura"| FL["FaroLogística 360 (Auth + OfflineStore + API)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `AuroraBootstrapApp` parametrizable | Recibe `AppConfig` y `catalogoInicial` facilitando pruebas de extremo a extremo | Dependencias rígidas obligan a levantar servidores reales en widget tests |
| `late final GoRouter _router` en `initState` | Conserva la instancia de rutas entre reconstrucciones del widget raíz | Recrear `GoRouter` dentro de `build()` reinicia la navegación del usuario |
| `ProviderScope` envolviendo `MaterialApp.router` | Habilita Riverpod en toda la jerarquía de pantallas | `ProviderScope not found` al leer cualquier provider o notifier |

**Composition Root en `lib/app/aurora_bootstrap.dart`:**

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import '../core/app_config.dart';
import '../models/producto.dart';
import '../router/app_router.dart';
import '../theme/aurora_theme.dart';

// Composition Root: ensambla dependencias sin bloquear runApp() con llamadas de red
class AuroraBootstrapApp extends StatefulWidget {
  final AppConfig config;
  final List<Producto> catalogoInicial;

  const AuroraBootstrapApp({
    super.key,
    required this.config,
    required this.catalogoInicial,
  });

  @override
  State<AuroraBootstrapApp> createState() => _AuroraBootstrapAppState();
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m19_proyecto_final_test.dart --reporter expanded
```

```salida
00:00 +0: M19: AuroraBootstrapApp ensambla ProviderScope, GoRouter y Material 3 sin bloqueos
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m19_proyecto_final_test.dart --reporter expanded` y verifica `00:00 +1: All tests passed!`.
2. **Rompe y comprueba · 2 min:** mueve la llamada a `crearAuroraRouter(...)` desde `initState` hacia adentro de `build()` y analiza cómo se perdería el historial de navegación cuando se reconstruya `AuroraBootstrapApp`.

---

### Tema 2: Auditoría integral de calidad: análisis estático, suite `39/39`, Profile y accesibilidad · Experto · 50 min

#### Explicación

Antes de liberar cualquier versión de `aurora_app` aplicamos cuatro filtros objetivos: cero advertencias en **`flutter analyze`**, ejecución completa de los **39 tests** (`M1`–`M23` + Golden Test) con `--dart-define-from-file=env/dev.json`, revisión de cuadros en **`--profile`** y validación de accesibilidad.

Subir el tamaño de fuente del sistema al 150 % o 200 % suele provocar errores `RenderFlex overflow` en tarjetas rígidas; combinar **`TextScaler`** en pruebas y contenedores flexibles detecta esos fallos antes de publicar.

#### Ejemplos

```animacion
fl19-auditoria-calidad
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `flutter analyze` | Detecta imports sin usar, tipos inseguros y reglas de `flutter_lints` | Deuda técnica silenciosa acumulada en cada módulo |
| `flutter test --dart-define-from-file=env/dev.json` | Corre las 28 pruebas unitarias y de widgets con configuración real | Regresiones cruzadas entre estado, red, compras y anuncios |
| `flutter run --profile` | Compila AOT midiendo tiempos reales por frame (< 16,6 ms a 60 FPS) | Medir en Debug engaña por la sobrecarga del JIT y asserts |

**Comandos de auditoría completa en `~/labs/flutter/aurora-app/aurora_app`:**

```bash
# 1. Verifica análisis estático sin advertencias en todo lib/ y test/
flutter analyze
# 2. Ejecuta la suite completa de 39 pruebas integrando entornos dev.json
flutter test --dart-define-from-file=env/dev.json
```

```salida
Analyzing aurora_app...
No issues found!
00:03 +39: All tests passed!
```

#### Comprueba que funciona

1. Corre `flutter analyze` y `flutter test --dart-define-from-file=env/dev.json` dentro de `~/labs/flutter/aurora-app/aurora_app` y confirma `No issues found!` junto con `00:03 +39: All tests passed!`.
2. **Rompe y comprueba · 2 min:** envuelve un texto largo de prueba dentro de un `Row` sin `Expanded` aplicando `MediaQueryData(textScaler: TextScaler.linear(2.0))` y verifica cómo `WidgetTester` atrapa el `RenderFlex overflowed`.

---

### Tema 3: Documentación reproducible, ADR y pipeline CI/CD automático · Experto · 45 min

#### Explicación

Un repositorio profesional debe poder compilarse y validarse por otra persona en tres comandos: `flutter pub get`, `flutter analyze` y `flutter test --dart-define-from-file=env/dev.json`. Versionar `env/dev.json` (sin secretos reales) y un `README.md` claro elimina fricción al incorporar desarrolladores.

Registrar las decisiones arquitectónicas clave en un **ADR** (*Architecture Decision Record*, explicando por qué elegiste Riverpod, `go_router` y separación por capas) y automatizar formato, análisis y pruebas en **GitHub Actions** impide que código roto entre a `main`.

#### Ejemplos

```animacion
fl19-adr-cicd
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `dart format --output=none --set-exit-if-changed` | Garantiza estilo uniforme sin discusiones en revisiones de PR | Diffs ruidosos mezclando lógica real con cambios de indentación |
| `flutter analyze --fatal-infos` | Falla el pipeline incluso ante avisos informativos menores | Advertencias ignoradas degradan la calidad del código |
| ADR (`docs/adr/001-arquitectura.md`) | Documenta el porqué de Riverpod, GoRouter y estrategia offline-first | Nuevos integrantes cambian patrones sin entender las restricciones |

**Workflow mínimo de CI en `.github/workflows/flutter_ci.yml`:**

```yaml
name: Aurora App CI
on: [push, pull_request]

jobs:
  verificar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
      # Instala dependencias antes de verificar formato, análisis y suite completa
      - run: flutter pub get
      - run: dart format --output=none --set-exit-if-changed lib test
      - run: flutter analyze --fatal-infos
      - run: flutter test --dart-define-from-file=env/dev.json
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && dart format --output=none --set-exit-if-changed lib test
```

```salida
Formatted 0 files (checked all Dart sources in lib and test)
```

#### Comprueba que funciona

1. Ejecuta `dart format --output=none --set-exit-if-changed lib test` en `~/labs/flutter/aurora-app/aurora_app` y confirma que todas las fuentes cumplen el formato estándar.
2. **Rompe y comprueba · 2 min:** añade dos espacios extra antes de un `return` en cualquier archivo `.dart` de prueba y comprueba cómo `--set-exit-if-changed` devuelve código de error distinto de cero antes de revertirlo.

---

### Tema 4: Extensión práctica hacia el capstone FaroLogística 360 · Experto · 55 min

#### Explicación

Todo lo que construiste en `aurora_app` —entornos con `String.fromEnvironment`, *Composition Root* inyectable, contratos por interfaz y pruebas rápidas sin red— es exactamente la base arquitectónica del proyecto integrador **`FaroLogística 360`** documentado en `docs/PROJECT_FAROLOGISTICA_360.md`.

En `projects/farologistica-360/mobile/lib/main.dart`, **`FaroLogisticaApp`** replica este patrón inyectando **`AuthRepository`** (`AuthService` con OIDC/PKCE contra Keycloak), **`PedidosRepository`** (`PedidosApiService` con cabecera `Idempotency-Key`) y **`OfflineStore`** (cola persistente cifrada con AES-GCM) sin acoplar ninguno a la UI.

#### Ejemplos

```animacion
fl19-puente-farologistica
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `FaroLogisticaApp({auth, api, offlineStore})` | Mismo *Composition Root* inyectable que `AuroraBootstrapApp` | Imposible probar `SessionGate` sin levantar Keycloak y Docker |
| `AppConfig` en `projects/farologistica-360/mobile` | Lee `KEYCLOAK_ISSUER` y `API_BASE_URL` vía `String.fromEnvironment` | URLs locales fijas rompen emuladores Android o dispositivos reales |
| `OfflineStore` + `Idempotency-Key` | Protege evidencias y cambios de estado sin señal móvil mediante AES-GCM | Evidencias perdidas en campo o transiciones duplicadas al reintentar |

<details>
<summary>Red de seguridad: lib/app/aurora_bootstrap.dart y test/aurora_m19_proyecto_final_test.dart completos</summary>

```dart
// Archivo: lib/app/aurora_bootstrap.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import '../core/app_config.dart';
import '../models/producto.dart';
import '../router/app_router.dart';
import '../theme/aurora_theme.dart';

// Composition Root: ensambla dependencias sin bloquear runApp() con llamadas de red
class AuroraBootstrapApp extends StatefulWidget {
  final AppConfig config;
  final List<Producto> catalogoInicial;

  const AuroraBootstrapApp({
    super.key,
    required this.config,
    required this.catalogoInicial,
  });

  @override
  State<AuroraBootstrapApp> createState() => _AuroraBootstrapAppState();
}

class _AuroraBootstrapAppState extends State<AuroraBootstrapApp> {
  late final GoRouter _router;

  @override
  void initState() {
    super.initState();
    // Inicializa el enrutador una sola vez conservando el catálogo inicial offline
    _router = crearAuroraRouter(
      productos: widget.catalogoInicial,
      estaAutenticado: () => true,
    );
  }

  @override
  Widget build(BuildContext context) {
    return ProviderScope(
      child: MaterialApp.router(
        title: 'Tienda Aurora (${widget.config.entorno})',
        theme: auroraTemaClaro(),
        darkTheme: auroraTemaOscuro(),
        routerConfig: _router,
      ),
    );
  }
}
```

```dart
// Archivo: test/aurora_m19_proyecto_final_test.dart
import 'package:aurora_app/app/aurora_bootstrap.dart';
import 'package:aurora_app/core/app_config.dart';
import 'package:aurora_app/models/producto.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('M19: AuroraBootstrapApp ensambla ProviderScope, GoRouter y Material 3 sin bloqueos', (tester) async {
    // Monta el árbol completo con dependencias inyectadas sin peticiones HTTP bloqueantes
    await tester.pumpWidget(
      const AuroraBootstrapApp(
        config: AppConfig(entorno: 'dev', apiBaseUrl: 'http://127.0.0.1:8080'),
        catalogoInicial: [
          Producto(sku: 'CAF-001', nombre: 'Café de Origen', precioCentavos: 1490),
        ],
      ),
    );
    await tester.pumpAndSettle();

    // Verifica catálogo inicial y navegación principal renderizados al instante
    expect(find.text('CAF-001'), findsOneWidget);
    expect(find.text('Catálogo'), findsOneWidget);
    expect(find.text('Carrito'), findsOneWidget);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test --dart-define-from-file=env/dev.json
```

```salida
00:03 +39: All tests passed!
```

#### Comprueba que funciona

1. Revisa `docs/PROJECT_FAROLOGISTICA_360.md` y compara `AuroraBootstrapApp` (`aurora_app`) con `FaroLogisticaApp` (`projects/farologistica-360/mobile/lib/main.dart`) identificando cómo ambas inyectan configuración y repositorios por interfaz tras integrar las capacidades corporativas (`BLoC`, `PKCE`, `Push` y `Flavors`).
2. **Prueba en caliente · 2 min:** ejecuta `flutter run -d chrome` abriendo `?modo=bootstrap` y comprueba en vivo la grilla responsiva combinada con `StatefulShellRoute`.
3. **Rompe y comprueba · 2 min:** en `test/aurora_m19_proyecto_final_test.dart`, pasa `catalogoInicial: const []` y ejecuta `flutter test test/aurora_m19_proyecto_final_test.dart` para confirmar cómo `find.text('CAF-001')` detecta la ausencia del producto inicial sin falsos positivos.

![Captura real de AuroraBootstrapApp completa ensamblando grilla tablet, selector y barra de navegación](./figures/06-aurora-bootstrap-completo.png)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl23-capas
pregunta: En aurora_app por capas, ¿qué capa NO debe depender de Flutter ni del backend?
opciones:
- La de presentación
- [x] El dominio (entidades y casos de uso)
- La de datos
- La de red
pista: El núcleo independiente del framework.
paso: Presentación usa Flutter; datos usan red/BD.
paso: El dominio queda limpio, para probarse y no atarse a Flutter.
```

```practica
id: fl23-offline
pregunta: Para que aurora_app funcione sin señal, aplica lo del módulo 7:
opciones:
- No guardar nada
- [x] Offline-first: leer/escribir en local (SQLite) y sincronizar al reconectar
- Depender siempre de la red
- Borrar datos al cerrar
pista: Local primero, red después.
paso: Depender de la red deja la app inútil sin cobertura.
paso: Offline-first mantiene la app usable y sincroniza cuando vuelve la conexión.
```
