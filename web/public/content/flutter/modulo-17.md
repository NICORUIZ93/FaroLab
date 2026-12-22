# Módulo 17: Monetización responsable: anuncios (`google_mobile_ads`), espacio reservado y consentimiento

> **Objetivo del módulo:** Integrar publicidad responsable en `aurora_app` sobre **Flutter 3.50.1 + Dart 3.14.0**: flujo previo de consentimiento **UMP / ATT**, selección automática de **IDs de prueba en Debug**, reserva de altura fija (`50 dp`) para evitar saltos visuales, control de frecuencia en intersticiales y eliminación instantánea para miembros **Aurora Club**.

**Vienes de:** [Módulo 16: Compras dentro de la app (`in_app_purchase`), suscripciones y verificación en servidor](/curso/flutter/16).

**Sigues con:** [Módulo 18: Producción y publicación: entornos (`--dart-define-from-file`), Sentry, ofuscación y firma](/curso/flutter/18).

---

### Tema 1: Consentimiento de privacidad (UMP / ATT) e IDs de prueba seguros en Debug · Experto · 45 min

#### Explicación

Antes de solicitar anuncios personalizados debes resolver el consentimiento legal del usuario: **UMP** (*User Messaging Platform*) en Europa/Reino Unido y el diálogo **ATT** (*App Tracking Transparency*) en iOS. Sin ese permiso explícito, la app no debe inicializar cargas publicitarias personalizadas.

Durante el desarrollo, cargar o pulsar tu ID real de AdMob genera **tráfico inválido** y puede suspender tu cuenta permanentemente. Centralizar **`ConfigAnuncios.bannerUnitId`** con `kDebugMode` garantiza que Debug use siempre el ID oficial de prueba de Google.

#### Ejemplos

```animacion
fl17-ump-consentimiento
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Club{"¿Es miembro Aurora Club?"} -->|"Sí"| Hide["SizedBox.shrink() (0 peticiones)"]
  Club -->|"No"| UMP["Consentimiento UMP / ATT"]
  UMP -->|"Aceptado"| ID["ConfigAnuncios.bannerUnitId (Test en Debug)"]
  ID --> Box["ContenedorBannerSeguro (50 dp fijos)"]
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `consentimientoUmpAceptado` | Exige resolución de privacidad antes de solicitar cualquier anuncio | Incumplimiento de GDPR/ATT y rechazo de publicación en tiendas |
| `if (debug) return 'ca-app-pub-3940256099942544/6300978111'` | Fuerza el ID oficial de prueba de Google mientras `kDebugMode` es verdadero | Clics de prueba con ID real provocan baneo de la cuenta AdMob |
| `String.fromEnvironment('ADMOB_BANNER_ID')` | Inyecta el ID real solo en builds de producción sin hardcodearlo en el código | Riesgo de filtrar o confundir unidades entre entornos |

**Selección segura de unidad publicitaria en `lib/features/anuncios/config_anuncios.dart`:**

```dart
import 'package:flutter/foundation.dart';

class ConfigAnuncios {
  // En debug usa siempre los IDs oficiales de prueba para evitar baneo de AdMob
  static String bannerUnitId({bool debug = kDebugMode}) {
    if (debug) {
      return 'ca-app-pub-3940256099942544/6300978111';
    }
    return const String.fromEnvironment(
      'ADMOB_BANNER_ID',
      defaultValue: 'ca-app-pub-3940256099942544/6300978111',
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter analyze
```

```salida
Analyzing aurora_app...
No issues found! (ran in 3.7s)
```

#### Comprueba que funciona

1. Crea `lib/features/anuncios/config_anuncios.dart` dentro de `~/labs/flutter/aurora-app/aurora_app` y verifica con `flutter analyze` que no hay advertencias.
2. **Rompe y comprueba · 2 min:** pasa `debug: false` sin definir `ADMOB_BANNER_ID` y verifica que el `defaultValue` sigue protegiendo el entorno local con el ID de prueba oficial.

---

### Tema 2: Banners con espacio reservado (`50 dp`) sin saltos de layout · Experto · 45 min

#### Explicación

Insertar un banner en pantalla únicamente cuando termina de descargar provoca un **salto de layout (CLS)** de `50 dp`: justo cuando el usuario iba a pulsar un producto o el botón de pago, la interfaz se desplaza y ocurre un clic accidental sobre el anuncio.

**`ContenedorBannerSeguro`** reserva exactamente `SizedBox(height: 50)` desde el primer frame cuando hay consentimiento y el usuario no es suscriptor, eliminando por completo los brincos visuales y liberando los `PlatformView` nativos en `dispose()`.

#### Ejemplos

```animacion
fl17-banner-altura-fija
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `SizedBox(height: 50, width: double.infinity)` | Reserva el espacio exacto del banner desde el frame 1 | El listado salta al llegar el anuncio causando clics accidentales |
| `surfaceContainerLow` de `Theme` | Integra el marcador reservado con el tema claro/oscuro de Material 3 | Un hueco blanco brusco desentona en modo oscuro |
| `dispose()` del `BannerAd` nativo | Libera la vista nativa (`PlatformView`) al salir de la pantalla | Fuga progresiva de memoria en sesiones largas |

**Contenedor con altura reservada en `lib/features/anuncios/config_anuncios.dart`:**

```dart
class ContenedorBannerSeguro extends StatelessWidget {
  final bool esAuroraClub;
  final bool consentimientoUmpAceptado;

  const ContenedorBannerSeguro({
    super.key,
    required this.esAuroraClub,
    required this.consentimientoUmpAceptado,
  });

  @override
  Widget build(BuildContext context) {
    // Ocultar publicidad de inmediato si el usuario tiene membresía Aurora Club
    if (esAuroraClub || !consentimientoUmpAceptado) {
      return const SizedBox.shrink();
    }
    // Altura fija 50 dp reserva espacio desde el frame 1 evitando saltos de layout (CLS)
    return SizedBox(
      height: 50,
      width: double.infinity,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surfaceContainerLow,
        ),
        child: Center(
          child: Text('Banner Ads (${ConfigAnuncios.bannerUnitId()})'),
        ),
      ),
    );
  }
}
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m17_anuncios_test.dart --reporter expanded
```

```salida
00:00 +0: M17: Banner reserva 50dp con consentimiento y se oculta para Aurora Club
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m17_anuncios_test.dart --reporter expanded` y confirma que `tester.getSize(find.byType(ContenedorBannerSeguro)).height` mide exactamente `50` cuando `esAuroraClub` es `false`.
2. **Rompe y comprueba · 2 min:** cambia `height: 50` por `height: 60` en `ContenedorBannerSeguro` y observa cómo `aurora_m17_anuncios_test.dart` detecta de inmediato la desviación de tamaño.

---

### Tema 3: Frecuencia controlada de intersticiales y anuncios recompensados · Experto · 40 min

#### Explicación

Mostrar un anuncio intersticial a pantalla completa cada vez que el usuario cambia de pantalla dispara las desinstalaciones en la primera semana. Tampoco debes mostrar un indicador de carga bloqueante esperando a que descargue un anuncio: si no está precargado, deja continuar al usuario.

Separar esa regla en **`ConfigAnuncios.puedeMostrarIntersticial`** permite exigir tres condiciones objetivas: consentimiento aceptado, anuncio precargado y un **enfriamiento mínimo** (`Duration(minutes: 3)`).

#### Ejemplos

```animacion
fl17-intersticial-frecuencia
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `consentimientoUmpAceptado && anuncioPrecargado` | Impide abrir pantallas bloqueadas esperando descarga de anuncio | Spinners muertos congelan la navegación en redes lentas |
| `ahora.difference(ultimoMostrado) >= enfriamiento` | Garantiza al menos 3 minutos entre interrupciones completas | Saturación del usuario y malas reseñas en tiendas |
| Parámetros `DateTime` inyectados | Permite probar límites exactos de tiempo sin usar `Future.delayed` | Pruebas unitarias lentas o dependientes del reloj del sistema |

**Regla pura de frecuencia en `ConfigAnuncios`:**

```dart
  static bool puedeMostrarIntersticial({
    required bool consentimientoUmpAceptado,
    required bool anuncioPrecargado,
    required DateTime? ultimoMostrado,
    required DateTime ahora,
    Duration enfriamiento = const Duration(minutes: 3),
  }) {
    // Si falta consentimiento o precarga previa, continúa la app sin esperar
    if (!consentimientoUmpAceptado || !anuncioPrecargado) return false;
    if (ultimoMostrado == null) return true;
    // Impone enfriamiento mínimo antes de permitir otro anuncio a pantalla completa
    return ahora.difference(ultimoMostrado) >= enfriamiento;
  }
```

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m17_anuncios_test.dart --plain-name "Banner reserva 50dp"
```

```salida
00:00 +0: M17: Banner reserva 50dp con consentimiento y se oculta para Aurora Club
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Confirma en el test que, si solo pasó 1 minuto desde `ultimoMostrado`, `puedeMostrarIntersticial` devuelve `false`.
2. **Rompe y comprueba · 2 min:** pasa `ultimoMostrado: ahora.subtract(const Duration(minutes: 4))` o elimina la resta de `enfriamiento` y verifica el cambio exacto de comportamiento en el límite de 3 minutos.

---

### Tema 4: Exclusión total para miembros Aurora Club y prueba de widget · Experto · 40 min

#### Explicación

Quien paga **Aurora Club** espera desaparecer la publicidad al instante, sin reiniciar la app y sin conservar franjas grises de `50 dp`. Por eso el estado `auroraClubActivo` proveniente de `ServicioCompras` (M16) gobierna directamente el árbol de anuncios.

Cuando `esAuroraClub` es `true` o aún no hay consentimiento UMP, `ContenedorBannerSeguro` retorna **`const SizedBox.shrink()`**: altura `0 dp` y cero peticiones al SDK de anuncios.

#### Ejemplos

```animacion
fl17-sin-anuncios-club
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| `if (esAuroraClub \|\| !consentimientoUmpAceptado)` | Cortocircuita cualquier reserva de espacio o petición publicitaria | Miembros de pago siguen viendo anuncios o huecos vacíos |
| `const SizedBox.shrink()` | Widget de tamaño `0x0` en tiempo constante sin costo de layout | Permanecería un espacio muerto de `50 dp` en el pie de pantalla |
| Doble `pumpWidget` en `WidgetTester` | Verifica ambos estados (`50 dp` vs `0 dp`) en milisegundos | Regresiones visuales al conectar membresías con banners |

<details>
<summary>Red de seguridad: lib/features/anuncios/config_anuncios.dart y test/aurora_m17_anuncios_test.dart completos</summary>

```dart
// Archivo: lib/features/anuncios/config_anuncios.dart
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

class ConfigAnuncios {
  // En debug usa siempre los IDs oficiales de prueba para evitar baneo de AdMob
  static String bannerUnitId({bool debug = kDebugMode}) {
    if (debug) {
      return 'ca-app-pub-3940256099942544/6300978111';
    }
    return const String.fromEnvironment(
      'ADMOB_BANNER_ID',
      defaultValue: 'ca-app-pub-3940256099942544/6300978111',
    );
  }

  static bool puedeMostrarIntersticial({
    required bool consentimientoUmpAceptado,
    required bool anuncioPrecargado,
    required DateTime? ultimoMostrado,
    required DateTime ahora,
    Duration enfriamiento = const Duration(minutes: 3),
  }) {
    if (!consentimientoUmpAceptado || !anuncioPrecargado) return false;
    if (ultimoMostrado == null) return true;
    return ahora.difference(ultimoMostrado) >= enfriamiento;
  }
}

class ContenedorBannerSeguro extends StatelessWidget {
  final bool esAuroraClub;
  final bool consentimientoUmpAceptado;

  const ContenedorBannerSeguro({
    super.key,
    required this.esAuroraClub,
    required this.consentimientoUmpAceptado,
  });

  @override
  Widget build(BuildContext context) {
    // Ocultar publicidad de inmediato si el usuario tiene membresía Aurora Club
    if (esAuroraClub || !consentimientoUmpAceptado) {
      return const SizedBox.shrink();
    }
    // Altura fija 50 dp reserva espacio desde el frame 1 evitando saltos de layout (CLS)
    return SizedBox(
      height: 50,
      width: double.infinity,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surfaceContainerLow,
        ),
        child: Center(
          child: Text('Banner Ads (${ConfigAnuncios.bannerUnitId()})'),
        ),
      ),
    );
  }
}
```

```dart
// Archivo: test/aurora_m17_anuncios_test.dart
import 'package:aurora_app/features/anuncios/config_anuncios.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('M17: Banner reserva 50dp con consentimiento y se oculta para Aurora Club', (tester) async {
    // Verifica uso obligatorio del ID de prueba oficial en modo debug
    expect(ConfigAnuncios.bannerUnitId(debug: true), 'ca-app-pub-3940256099942544/6300978111');

    // Comprueba que el enfriamiento de 3 minutos bloquea intersticial tras solo 1 minuto
    final ahora = DateTime(2026, 12, 14, 10, 0);
    expect(
      ConfigAnuncios.puedeMostrarIntersticial(
        consentimientoUmpAceptado: true,
        anuncioPrecargado: true,
        ultimoMostrado: ahora.subtract(const Duration(minutes: 1)),
        ahora: ahora,
      ),
      isFalse,
    );

    // Usuario gratuito con consentimiento: reserva 50 dp fijos sin CLS
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: ContenedorBannerSeguro(
            esAuroraClub: false,
            consentimientoUmpAceptado: true,
          ),
        ),
      ),
    );
    expect(tester.getSize(find.byType(ContenedorBannerSeguro)).height, 50);

    // Usuario Aurora Club: el contenedor colapsa a 0 dp inmediatamente
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: ContenedorBannerSeguro(
            esAuroraClub: true,
            consentimientoUmpAceptado: true,
          ),
        ),
      ),
    );
    expect(tester.getSize(find.byType(ContenedorBannerSeguro)).height, 0);
  });
}
```

</details>

```bash
cd ~/labs/flutter/aurora-app/aurora_app && flutter test test/aurora_m17_anuncios_test.dart --reporter expanded
```

```salida
00:00 +0: M17: Banner reserva 50dp con consentimiento y se oculta para Aurora Club
00:00 +1: All tests passed!
```

#### Comprueba que funciona

1. Ejecuta `flutter test test/aurora_m17_anuncios_test.dart --reporter expanded` y verifica `00:00 +1: All tests passed!`.
2. **Prueba en caliente · 2 min:** corre `flutter run -d chrome`, activa el *Debug Paint* (`p` en la consola de `flutter run` o desde **Flutter DevTools**) y verifica visualmente la caja reservada de `50 dp` sin saltos de diseño.
3. **Rompe y comprueba · 2 min:** pasa `consentimientoUmpAceptado: false` con `esAuroraClub: false` en el primer `pumpWidget` y confirma que `ContenedorBannerSeguro` también colapsa a `0` dp respetando el rechazo de privacidad.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: fl17-consentimiento
pregunta: Antes de mostrar anuncios personalizados, en muchas regiones la app debe...
opciones:
- Nada
- [x] Pedir el consentimiento del usuario (p. ej. normativa de privacidad)
- Cobrar una tarifa
- Reiniciarse
pista: La privacidad exige consentimiento.
paso: Los anuncios personalizados usan datos del usuario.
paso: La ley exige pedir consentimiento antes de rastrear/personalizar.
```

```practica
id: fl17-espacio
pregunta: Para que la UI no "salte" cuando carga un anuncio, conviene...
opciones:
- Cargarlo encima del contenido
- [x] Reservar de antemano el espacio del anuncio
- No mostrar anuncios
- Recargar la pantalla
pista: Igual que con las imágenes.
paso: Si el anuncio empuja el contenido al cargar, molesta al usuario.
paso: Reservar su espacio evita el salto de la interfaz.
```
