# Módulo 22: Flavors (`dev`/`staging`/`prod`), DI con `get_it`/`injectable` y CI/CD móvil

> **Objetivo del módulo:** Profesionalizar `aurora_app` para equipos de ingeniería reales configurando **Flavors (`dev`, `staging`, `prod`)** aislados en Android/iOS, gestionando dependencias con **`get_it 9.3.0`** y **`injectable`** con limpieza hermética (`sl.reset()`) y automatizando entregas beta/tiendas con **GitHub Actions + Fastlane**.

**Vienes de:** [Módulo 21: Notificaciones Push (FCM + Local Notifications) y Deep Linking nativo](/curso/flutter/21).

**Sigues con:** [Módulo 23: Proyecto final integrador: `aurora_app` completa y puente hacia FaroLogística 360](/curso/flutter/23).

---

### Tema 1: Flavors reales (`dev`, `staging`, `prod`) en Android `productFlavors` y Xcode Schemes · Experto · 45 min

#### Explicación

Compilar pruebas y producción modificando un `const String url` a mano termina tarde o temprano en desastre: un binario de tienda apuntando al servidor local, o la app de desarrollo sobrescribiendo datos reales del usuario porque comparten el mismo identificador de paquete.

Configurando **Flavors** (`dev`, `staging`, `prod`), cada compilación recibe su propio **`applicationIdSuffix`** (`.dev`, `.staging`) en Android y *Scheme/Bundle ID* en Xcode, permitiendo tener los tres sabores instalados simultáneamente en el mismo teléfono sin mezclarse.

#### Ejemplos

```animacion
fl23-flavors-entornos
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Build["flutter build --flavor staging"] --> Flavor["FlavorConfig (staging)"]
  Flavor --> Pkg["co.aurora.aurora_app.staging"]
  Flavor --> Url["https://staging.api.tienda-aurora.app"]
  Flavor --> DI["GetIt.instance (Service Locator)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `applicationIdSuffix '.staging'` | Identificador único en sistema operativo por ambiente | Android/iOS niega instalar pruebas encima de producción (o borra datos locales) |
| `resValue "string", "app_name"` | Cambia el título visible bajo el icono (`Aurora Dev` vs `Aurora`) | El tester no distingue qué compilación está probando en su móvil |
| `FlavorConfig.desdeNombre(...)` | Resuelve URLs y banderas según `--flavor` / `--dart-define` | Compilar staging podría apuntar accidentalmente a la API real de cobros |

**Configuración Gradle en `android/app/build.gradle.kts` y modelo `FlavorConfig`:**

```kotlin
// Bloque flavorDimensions en android/app/build.gradle.kts para convivir dev, staging y prod
flavorDimensions += "entorno"
productFlavors {
    create("dev") {
        dimension = "entorno"
        applicationIdSuffix = ".dev"
        resValue("string", "app_name", "Aurora Dev")
    }
    create("staging") {
        dimension = "entorno"
        applicationIdSuffix = ".staging"
        resValue("string", "app_name", "Aurora Staging")
    }
    create("prod") {
        dimension = "entorno"
        resValue("string", "app_name", "Tienda Aurora")
    }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter pub add get_it
```

```salida
  get_it 9.3.0
Changed 1 dependency!
```

#### Comprueba que funciona

1. Añade `get_it 9.3.0` en `aurora_app` y valida cómo `FlavorConfig.desdeNombre('staging')` asigna `.staging` y la URL intermedia.
2. **Rompe y comprueba · 2 min:** quita `applicationIdSuffix = ".dev"` y analiza por qué Android impediría instalar `Aurora Dev` mientras ya tengas instalada `Tienda Aurora` desde Play Store.

---

### Tema 2: Inyección de dependencias corporativa con `get_it` (singletons, factories y ámbitos) · Experto · 45 min

#### Explicación

Muchos proyectos Flutter grandes usan **`get_it`** como *Service Locator* central para resolver repositorios, clientes HTTP y BLoCs fuera de `BuildContext` sin arrastrar `WidgetRef` hasta la capa `data/`.

Elegir el ciclo de vida correcto marca la diferencia: **`registerSingleton`** para objetos listos al instante (`FlavorConfig`), **`registerLazySingleton`** para servicios costosos creados bajo demanda (`RelojPedidoService`) y **`registerFactory`** cuando cada pantalla o BLoC requiere instancia nueva limpia.

#### Ejemplos

```animacion
fl23-get-it-registro
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `registerSingleton` | Registra valores ya creados disponibles desde el primer milisegundo | Instanciar configuración tarde dejaría dependencias sin endpoint |
| `registerLazySingleton` | Crea la única instancia solo la primera vez que `sl<T>()` la pide | Reservar decenas de servicios al arrancar ralentiza el tiempo hasta el primer frame |
| `registerFactory` | Entrega una instancia nueva en cada llamada (ideal para `PedidoBloc`) | Reutilizar un BLoC cerrado como singleton provoca `Cannot add new events after calling close` |

**`lib/core/di/service_locator.dart` dentro de `aurora_app`:**

```dart
import 'package:get_it/get_it.dart';

enum FlavorEntorno { dev, staging, prod }

class FlavorConfig {
  final FlavorEntorno flavor;
  final String apiBaseUrl;
  final String appSuffix;

  const FlavorConfig({
    required this.flavor,
    required this.apiBaseUrl,
    required this.appSuffix,
  });

  factory FlavorConfig.desdeNombre(String nombre) {
    return switch (nombre.trim().toLowerCase()) {
      'prod' => const FlavorConfig(
          flavor: FlavorEntorno.prod,
          apiBaseUrl: 'https://api.tienda-aurora.app',
          appSuffix: '',
        ),
      'staging' => const FlavorConfig(
          flavor: FlavorEntorno.staging,
          apiBaseUrl: 'https://staging.api.tienda-aurora.app',
          appSuffix: '.staging',
        ),
      _ => const FlavorConfig(
          flavor: FlavorEntorno.dev,
          apiBaseUrl: 'http://10.0.2.2:8080',
          appSuffix: '.dev',
        ),
    };
  }
}

class RelojPedidoService {
  final String endpointBase;
  RelojPedidoService(this.endpointBase);
}

// Localizador centralizado que equivale al grafo generado por injectable
final GetIt sl = GetIt.instance;

Future<void> configurarDependenciasAurora({String flavor = 'dev'}) async {
  await sl.reset();

  // Singleton inmediato: configuración de entorno inmutable durante toda la sesión
  sl.registerSingleton<FlavorConfig>(FlavorConfig.desdeNombre(flavor));

  // LazySingleton: se instancia solo la primera vez que una pantalla lo solicita
  sl.registerLazySingleton<RelojPedidoService>(
    () => RelojPedidoService(sl<FlavorConfig>().apiBaseUrl),
  );
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze lib/core/di/service_locator.dart
```

```salida
Analyzing service_locator.dart...
No issues found! (ran in 1.3s)
```

#### Comprueba que funciona

1. Implementa `service_locator.dart` observando que `RelojPedidoService` lee automáticamente el `apiBaseUrl` registrado previamente en `FlavorConfig`.
2. **Rompe y comprueba · 2 min:** invierte el orden en un entorno de prueba resolviendo `sl<FlavorConfig>()` antes de registrarlo para observar el mensaje explícito `Object/factory with type FlavorConfig is not registered inside GetIt`.

---

### Tema 3: Generación automática con `injectable` y pruebas con `GetIt.reset()` · Experto · 45 min

#### Explicación

Cuando el grafo crece a 60 repositorios y casos de uso, registrar cada constructor manualmente en `service_locator.dart` es tedioso. El paquete **`injectable`** junto con **`build_runner`** lee anotaciones (`@lazySingleton`, `@injectable`, `@Environment('staging')`) y genera todo el grafo tipado en compilación.

En cualquier proyecto con `get_it`, la regla de oro de testing es invocar **`await sl.reset()`** tanto antes de configurar el entorno como en **`tearDown()`**; de lo contrario, el estado de un test contamina al siguiente.

#### Ejemplos

```animacion
fl23-injectable-reset
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `@lazySingleton` / `@Environment('prod')` | Genera registros `GetIt` por entorno vía `build_runner` | Decenas de líneas manuales olvidadas cuando alguien cambia un constructor |
| `await sl.reset()` en `tearDown()` | Vacía por completo el contenedor entre ejecuciones de tests | Lanza `already registered` en el segundo test de la suite |
| `identical(servicioA, servicioB)` | Confirma en prueba que el singleton realmente comparte instancia | Un cambio accidental a `registerFactory` duplicaría conexiones HTTP/SQLite |

**Equivalencia declarativa `injectable` y suite verificada `test/aurora_m23_flavors_di_test.dart`:**

```dart
// Anotaciones equivalentes al generar el mismo grafo con package:injectable:
// @Environment('staging') @singleton -> FlavorConfig
// @lazySingleton -> RelojPedidoService(this.config.apiBaseUrl)

import 'package:aurora_app/core/di/service_locator.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  tearDown(() async {
    // Garantiza aislamiento total entre tests evitando estado compartido en GetIt
    await sl.reset();
  });

  test('M23: GetIt registra FlavorConfig por entorno y resuelve dependencias aisladas', () async {
    await configurarDependenciasAurora(flavor: 'staging');

    final cfg = sl<FlavorConfig>();
    final servicioA = sl<RelojPedidoService>();
    final servicioB = sl<RelojPedidoService>();

    expect(cfg.flavor, FlavorEntorno.staging);
    expect(cfg.appSuffix, '.staging');
    expect(servicioA.endpointBase, 'https://staging.api.tienda-aurora.app');
    // registerLazySingleton devuelve exactamente la misma instancia en memoria
    expect(identical(servicioA, servicioB), isTrue);
  });
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m23_flavors_di_test.dart --reporter expanded
```

```salida
00:00 +0: M23: GetIt registra FlavorConfig por entorno y resuelve dependencias aisladas
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m23_flavors_di_test.dart --reporter expanded` confirmando `00:00 +1: All tests passed!`.
2. **Rompe y comprueba · 2 min:** duplica la línea `sl.registerSingleton<FlavorConfig>(...)` sin llamar a `await sl.reset()` y comprueba cómo `GetIt` protege el registro duplicado con `ArgumentError`.

---

### Tema 4: Entrega continua móvil con GitHub Actions y Fastlane (beta y tiendas) · Experto · 50 min

#### Explicación

Compilar y subir `.aab` o `.ipa` desde el portátil de una persona frena al equipo entero si falta un certificado o se olvida correr `flutter test`. La entrega continua móvil separa dos carriles automáticos: **beta** (Firebase App Distribution / TestFlight) en ramas principales y **producción** bajo etiqueta aprobada.

Combinar **GitHub Actions** con **Fastlane** (leyendo secretos cifrados desde `secrets` del repositorio y jamás dentro de Git) produce lanzamientos auditables, firmados de forma idéntica y con notas de versión automáticas.

#### Ejemplos

```animacion
fl23-cicd-fastlane
```

**`Fastfile` de Fastlane y verificación final de toda la suite `aurora_app` (`39/39`):**

```ruby
# android/fastlane/Fastfile: automatiza pruebas, compilación con flavor prod y subida segura
default_platform(:android)

platform :android do
  desc "Compila release ofuscado con flavor prod y sube a pista interna de Play Console"
  lane :beta do
    sh("flutter analyze")
    sh("flutter test --dart-define-from-file=env/dev.json")
    sh("flutter build appbundle --release --flavor prod --obfuscate --split-debug-info=build/symbols --dart-define-from-file=env/prod.json")
    upload_to_play_store(
      track: "internal",
      aab: "../build/app/outputs/bundle/prodRelease/app-prod-release.aab"
    )
  end
end
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app
flutter analyze
flutter test
```

```salida
Analyzing aurora_app...
No issues found! (ran in 1.7s)
00:03 +39: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter analyze && flutter test` dentro de `aurora_app` confirmando `No issues found!` y las **`39/39` pruebas reales** (`M1–M23` + Golden Test) al 100 % en verde.
2. **Prueba en caliente · 2 min:** arranca `flutter run -d chrome --dart-define=APP_ENV=staging` abriendo `?modo=bootstrap` para comprobar en caliente cómo cambia `MaterialApp.router` entre entornos sin tocar el código fuente.
3. **Rompe y comprueba · 2 min:** pasa un `--dart-define` con URL inválida en `test/aurora_m18_release_test.dart` y verifica cómo la puerta de CI detiene la publicación antes de llegar a Fastlane.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl22-flavors
pregunta: ¿Para qué sirven los "flavors" (dev/staging/prod) en Flutter?
opciones:
- Para cambiar colores
- [x] Para construir variantes de la app por entorno (distinto backend, icono, nombre) desde un mismo código
- Para traducir
- Para animar
pista: Variantes de build por entorno.
paso: Dev, staging y prod apuntan a backends y config distintos.
paso: Los flavors generan cada variante desde el mismo código base.
```

```practica
id: fl22-getit
pregunta: get_it/injectable se usan para...
opciones:
- Hacer peticiones
- [x] Inyección de dependencias: registrar y resolver servicios sin crearlos a mano por todos lados
- Animar
- Navegar
pista: Un contenedor de dependencias.
paso: Crear servicios con constructores por toda la app los acopla.
paso: get_it los registra una vez y los entrega donde se necesiten.
```
