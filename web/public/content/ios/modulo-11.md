# Módulo 11: Publicación en App Store

**Objetivo:** recorrer, con una app real que se compila en tu Mac, todo lo que se puede comprobar **antes** de subir a la tienda: versión y número de compilación, ícono, archivo (`.xcarchive`), firma y manifiesto de privacidad. Lo que exige una cuenta de pago de Apple (perfiles, TestFlight, revisión) se explica con claridad como **no ejecutado aquí**.

**Vienes de:** [Módulo 10: Rendimiento y accesibilidad](/curso/ios/10).

**Sigues con:** [Módulo 12: iOS en producción — secretos, red segura, registro y sincronización](/curso/ios/12).

**Punto de partida:** los Módulos 0 a 10 y un Mac con Xcode 16 o posterior. No hace falta una cuenta de desarrollador de pago para nada de lo que se ejecuta en este módulo.

**Para practicar:** un paquete nuevo `ruta-tienda` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`. Es una app de iPhone con un proyecto de Xcode mínimo escrito a mano, que `xcodebuild` compila sin abrir Xcode.

## Aprende construyendo

### Tema 1: Versiones, número de compilación y entornos · Intermedio · 45 min

#### Explicación

Cada subida a la tienda necesita una versión que la gente ve (`1.0`) y un número de compilación que solo importa a Apple (`1`, `2`, `3`…). Confundirlos es la causa más común de una subida rechazada.

**Para qué sirve:** identificar cada compilación sin ambigüedad y poder tener, en el mismo teléfono, la app de prueba y la real.

**Cómo se hace:** en un archivo `.xcconfig` se fijan `MARKETING_VERSION` (la versión que ve la gente, `CFBundleShortVersionString`) y `CURRENT_PROJECT_VERSION` (el número de compilación, `CFBundleVersion`). Para separar entornos se crea una **configuración** (`Staging`) que incluye la base y cambia el **identificador del paquete** (`com.farolab.rutatienda` frente a `com.farolab.rutatienda.staging`).

**Por qué funciona:** la tienda ordena las compilaciones por el número de compilación dentro de una misma versión; dos compilaciones con el mismo número se rechazan. Y el sistema distingue las apps por su identificador, así que dos identificadores distintos conviven instalados.

#### Ejemplos

```animacion
ios11-versiones
```

**Ejemplo 1 · La app mínima y sus números de versión**

```bash
mkdir ruta-tienda
cd ruta-tienda
xcodebuild -version 2>&1 | head -1 | grep -o 'Xcode [0-9]*'
```

```salida
Xcode 27
```

`ruta-tienda/RutaTienda.xcodeproj/project.pbxproj`

```text
// !$*UTF8*$!
{
	archiveVersion = 1;
	classes = {
	};
	objectVersion = 77;
	objects = {
		0A0000000000000000000001 /* RutaTienda.app */ = {isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = RutaTienda.app; sourceTree = BUILT_PRODUCTS_DIR; };
		0A0000000000000000000002 /* App */ = {isa = PBXFileSystemSynchronizedRootGroup; path = App; sourceTree = "<group>"; };
		0A0000000000000000000003 /* Frameworks */ = {isa = PBXFrameworksBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; };
		0A0000000000000000000004 = {isa = PBXGroup; children = (0A0000000000000000000002, 0A0000000000000000000012, 0A0000000000000000000005); sourceTree = "<group>"; };
		0A0000000000000000000005 /* Products */ = {isa = PBXGroup; children = (0A0000000000000000000001); name = Products; sourceTree = "<group>"; };
		0A0000000000000000000006 /* RutaTienda */ = {
			isa = PBXNativeTarget;
			buildConfigurationList = 0A000000000000000000000B;
			buildPhases = (0A0000000000000000000007, 0A0000000000000000000003, 0A0000000000000000000008);
			buildRules = ();
			dependencies = ();
			fileSystemSynchronizedGroups = (0A0000000000000000000002);
			name = RutaTienda;
			productName = RutaTienda;
			productReference = 0A0000000000000000000001;
			productType = "com.apple.product-type.application";
		};
		0A0000000000000000000007 /* Sources */ = {isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; };
		0A0000000000000000000008 /* Resources */ = {isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; };
		0A0000000000000000000009 /* Project object */ = {
			isa = PBXProject;
			attributes = {LastUpgradeCheck = 2700;};
			buildConfigurationList = 0A000000000000000000000A;
			compatibilityVersion = "Xcode 14.0";
			developmentRegion = en;
			hasScannedForEncodings = 0;
			knownRegions = (en, Base);
			mainGroup = 0A0000000000000000000004;
			productRefGroup = 0A0000000000000000000005;
			projectDirPath = "";
			projectRoot = "";
			targets = (0A0000000000000000000006);
		};
		0A0000000000000000000010 /* Base.xcconfig */ = {isa = PBXFileReference; lastKnownFileType = text.xcconfig; path = Base.xcconfig; sourceTree = "<group>"; };
		0A0000000000000000000011 /* Staging.xcconfig */ = {isa = PBXFileReference; lastKnownFileType = text.xcconfig; path = Staging.xcconfig; sourceTree = "<group>"; };
		0A0000000000000000000012 /* Config */ = {isa = PBXGroup; children = (0A0000000000000000000010, 0A0000000000000000000011); path = Config; sourceTree = "<group>"; };
		0A000000000000000000000C /* Debug */ = {isa = XCBuildConfiguration; buildSettings = {IPHONEOS_DEPLOYMENT_TARGET = 18.0; SDKROOT = iphoneos; SWIFT_VERSION = 6.0; }; name = Debug; };
		0A000000000000000000000D /* Release */ = {isa = XCBuildConfiguration; buildSettings = {IPHONEOS_DEPLOYMENT_TARGET = 18.0; SDKROOT = iphoneos; SWIFT_VERSION = 6.0; }; name = Release; };
		0A0000000000000000000013 /* Staging */ = {isa = XCBuildConfiguration; buildSettings = {IPHONEOS_DEPLOYMENT_TARGET = 18.0; SDKROOT = iphoneos; SWIFT_VERSION = 6.0; }; name = Staging; };
		0A000000000000000000000E /* Debug */ = {isa = XCBuildConfiguration; baseConfigurationReference = 0A0000000000000000000010; buildSettings = {}; name = Debug; };
		0A000000000000000000000F /* Release */ = {isa = XCBuildConfiguration; baseConfigurationReference = 0A0000000000000000000010; buildSettings = {}; name = Release; };
		0A0000000000000000000014 /* Staging */ = {isa = XCBuildConfiguration; baseConfigurationReference = 0A0000000000000000000011; buildSettings = {}; name = Staging; };
		0A000000000000000000000A /* Project configurations */ = {isa = XCConfigurationList; buildConfigurations = (0A000000000000000000000C, 0A000000000000000000000D, 0A0000000000000000000013); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; };
		0A000000000000000000000B /* Target configurations */ = {isa = XCConfigurationList; buildConfigurations = (0A000000000000000000000E, 0A000000000000000000000F, 0A0000000000000000000014); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; };
	};
	rootObject = 0A0000000000000000000009;
}
```

Es el archivo de proyecto de Xcode escrito a mano en su forma mínima: un destino de aplicación, tres configuraciones (`Debug`, `Release` y `Staging`) y una carpeta sincronizada (`App`) cuyo contenido entra solo a la compilación. La versión y el identificador **no** están aquí, sino en los archivos `.xcconfig`.

`ruta-tienda/Config/Base.xcconfig`

```text
PRODUCT_NAME = $(TARGET_NAME)
PRODUCT_BUNDLE_IDENTIFIER = com.farolab.rutatienda
MARKETING_VERSION = 1.0
CURRENT_PROJECT_VERSION = 1
GENERATE_INFOPLIST_FILE = YES
INFOPLIST_KEY_UILaunchScreen_Generation = YES
INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES
INFOPLIST_KEY_UISupportedInterfaceOrientations = UIInterfaceOrientationPortrait
TARGETED_DEVICE_FAMILY = 1
ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon
```

`ruta-tienda/Config/Staging.xcconfig`

```text
#include "Base.xcconfig"
PRODUCT_BUNDLE_IDENTIFIER = com.farolab.rutatienda.staging
```

`ruta-tienda/App/App.swift`

```swift
import SwiftUI

@main
struct RutaTiendaApp: App {
    var body: some Scene {
        WindowGroup {
            Text("Ruta de hoy")
        }
    }
}
```

```bash
xcodebuild build -project RutaTienda.xcodeproj -scheme RutaTienda -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO 2>&1 | grep -o "BUILD SUCCEEDED\|BUILD FAILED"
plutil -p build/Build/Products/Debug-iphonesimulator/RutaTienda.app/Info.plist | grep -E "CFBundleIdentifier|CFBundleShortVersionString|CFBundleVersion"
```

```salida
BUILD SUCCEEDED
  "CFBundleIdentifier" => "com.farolab.rutatienda"
  "CFBundleShortVersionString" => "1.0"
  "CFBundleVersion" => "1"
```

La app se compiló y su `Info.plist` lleva lo que se declaró: versión `1.0` y compilación `1`. Es lo que Apple lee al subirla.

**Ejemplo 2 · Una compilación nueva: sube el número, no la versión**

`ruta-tienda/Config/Base.xcconfig`

```text
PRODUCT_NAME = $(TARGET_NAME)
PRODUCT_BUNDLE_IDENTIFIER = com.farolab.rutatienda
MARKETING_VERSION = 1.0
CURRENT_PROJECT_VERSION = 2
GENERATE_INFOPLIST_FILE = YES
INFOPLIST_KEY_UILaunchScreen_Generation = YES
INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES
INFOPLIST_KEY_UISupportedInterfaceOrientations = UIInterfaceOrientationPortrait
TARGETED_DEVICE_FAMILY = 1
ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon
```

```bash
xcodebuild build -project RutaTienda.xcodeproj -scheme RutaTienda -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO 2>&1 | grep -o "BUILD SUCCEEDED\|BUILD FAILED"
plutil -p build/Build/Products/Debug-iphonesimulator/RutaTienda.app/Info.plist | grep -E "CFBundleShortVersionString|CFBundleVersion"
```

```salida
BUILD SUCCEEDED
  "CFBundleShortVersionString" => "1.0"
  "CFBundleVersion" => "2"
```

Para corregir un error **antes** de publicar basta una compilación nueva: la versión que verá la gente sigue en `1.0` y `CURRENT_PROJECT_VERSION` sube a `2`.

**Ejemplo 3 · Un entorno de pruebas con una configuración**

```bash
xcodebuild build -project RutaTienda.xcodeproj -scheme RutaTienda -configuration Staging -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO 2>&1 | grep -o "BUILD SUCCEEDED\|BUILD FAILED"
plutil -p build/Build/Products/Staging-iphonesimulator/RutaTienda.app/Info.plist | grep -E "CFBundleIdentifier"
```

```salida
BUILD SUCCEEDED
  "CFBundleIdentifier" => "com.farolab.rutatienda.staging"
```

La configuración `Staging` produce una app con **otro identificador**: las dos conviven instaladas en el mismo teléfono.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `MARKETING_VERSION` | La versión que ve la gente | La tienda no muestra una versión legible |
| `CURRENT_PROJECT_VERSION` | El número de compilación | Dos subidas con el mismo número se rechazan |
| `PRODUCT_BUNDLE_IDENTIFIER` | La identidad de la app en el teléfono | Prueba y producción se pisan al instalar |
| Configuración `Staging` | Ajustes por entorno sin tocar el código | Cambiar a mano el identificador antes de cada compilación |
| `plutil -p` | Lee lo que realmente quedó en la app | Se asume que la declaración llegó |

**Ejemplo 4 · Una versión que la tienda no aceptaría**

`ruta-tienda/Config/Base.xcconfig`

```text
PRODUCT_NAME = $(TARGET_NAME)
PRODUCT_BUNDLE_IDENTIFIER = com.farolab.rutatienda
MARKETING_VERSION = 1.0-beta
CURRENT_PROJECT_VERSION = 3
GENERATE_INFOPLIST_FILE = YES
INFOPLIST_KEY_UILaunchScreen_Generation = YES
INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES
INFOPLIST_KEY_UISupportedInterfaceOrientations = UIInterfaceOrientationPortrait
TARGETED_DEVICE_FAMILY = 1
ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon
```

```bash
xcodebuild build -project RutaTienda.xcodeproj -scheme RutaTienda -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO 2>&1 | grep -o "BUILD SUCCEEDED\|BUILD FAILED"
v=$(plutil -extract CFBundleShortVersionString raw -o - build/Build/Products/Debug-iphonesimulator/RutaTienda.app/Info.plist); if echo "$v" | grep -Eq '^[0-9]+(\.[0-9]+){0,2}$'; then echo "versión $v: formato válido"; else echo "versión $v: formato inválido (la tienda pide enteros separados por puntos)"; fi
```

```salida
BUILD SUCCEEDED
versión 1.0-beta: formato inválido (la tienda pide enteros separados por puntos)
```

`xcodebuild` compiló sin quejarse: el error se descubriría al subir. La comprobación de formato es una regla local que se puede automatizar; la regla en sí (hasta tres enteros separados por puntos) es de Apple. Vuelve a poner `MARKETING_VERSION = 1.0` en `Base.xcconfig`.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `BUILD SUCCEEDED`, el identificador `com.farolab.rutatienda`, versión `1.0` y compilación `1`.
2. Ejecuta el Ejemplo 3. Debes ver: `BUILD SUCCEEDED` y el identificador `com.farolab.rutatienda.staging`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `versión 1.0-beta: formato inválido`.

**Si no ves eso:** si `xcodebuild` dice que no encuentra el esquema, comprueba el nombre con `xcodebuild -list`. Si `plutil` no encuentra el archivo, el compilado quedó en otra carpeta: busca `RutaTienda.app` dentro de `build`.

### Tema 2: Ícono y pantalla de inicio · Básico · 30 min

#### Explicación

El ícono es lo primero que ve la gente en la pantalla de inicio y en la tienda. Apple pide una sola imagen de 1024 × 1024 píxeles, **sin transparencia**.

**Para qué sirve:** que la app tenga un ícono válido y se vea correctamente en todos los tamaños.

**Cómo se hace:** el ícono vive en un catálogo de recursos (`Assets.xcassets/AppIcon.appiconset`) con un `Contents.json` que nombra la imagen. El ajuste `ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon` (ya presente en `Base.xcconfig`) enlaza la app con el catálogo, que entra solo porque vive dentro de la carpeta sincronizada `App`. La imagen se puede dibujar con un programa corto de Swift.

**Por qué funciona:** Xcode toma el 1024 y genera los demás tamaños al compilar el catálogo (`Assets.car`); por eso solo se entrega una imagen. La falta de transparencia es una regla de la tienda, y se comprueba con `sips`.

#### Ejemplos

```animacion
ios11-icono
```

**Ejemplo 1 · Dibujar el ícono de 1024 píxeles**

`ruta-tienda/Herramientas/icono.swift`

```swift
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

// Dibuja un fondo azul con un cuadro blanco, sin transparencia, y lo guarda como PNG.
let lado = 1024
let contexto = CGContext(
    data: nil, width: lado, height: lado, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
contexto.setFillColor(CGColor(red: 0.04, green: 0.52, blue: 1.0, alpha: 1))
contexto.fill(CGRect(x: 0, y: 0, width: lado, height: lado))
contexto.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
contexto.fill(CGRect(x: 312, y: 312, width: 400, height: 400))
let destino = CGImageDestinationCreateWithURL(URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(destino, contexto.makeImage()!, nil)
CGImageDestinationFinalize(destino)
```

```bash
mkdir -p App/Assets.xcassets/AppIcon.appiconset
swift Herramientas/icono.swift App/Assets.xcassets/AppIcon.appiconset/icono.png
sips -g pixelWidth -g pixelHeight -g hasAlpha App/Assets.xcassets/AppIcon.appiconset/icono.png | tail -3
```

```salida
  pixelWidth: 1024
  pixelHeight: 1024
  hasAlpha: no
```

La imagen tiene 1024 × 1024 y `hasAlpha: no`: cumple la regla de la tienda.

**Ejemplo 2 · El catálogo y la declaración**

`ruta-tienda/App/Assets.xcassets/Contents.json`

```json
{"info": {"author": "xcode", "version": 1}}
```

`ruta-tienda/App/Assets.xcassets/AppIcon.appiconset/Contents.json`

```json
{
  "images": [
    {"filename": "icono.png", "idiom": "universal", "platform": "ios", "size": "1024x1024"}
  ],
  "info": {"author": "xcode", "version": 1}
}
```

`ruta-tienda/Config/Base.xcconfig`

```text
PRODUCT_NAME = $(TARGET_NAME)
PRODUCT_BUNDLE_IDENTIFIER = com.farolab.rutatienda
MARKETING_VERSION = 1.0
CURRENT_PROJECT_VERSION = 3
GENERATE_INFOPLIST_FILE = YES
INFOPLIST_KEY_UILaunchScreen_Generation = YES
INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES
INFOPLIST_KEY_UISupportedInterfaceOrientations = UIInterfaceOrientationPortrait
TARGETED_DEVICE_FAMILY = 1
ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon
```

```bash
xcodebuild build -project RutaTienda.xcodeproj -scheme RutaTienda -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO 2>&1 | grep -o "BUILD SUCCEEDED\|BUILD FAILED"
ls build/Build/Products/Debug-iphonesimulator/RutaTienda.app | grep -c "Assets.car"
plutil -p build/Build/Products/Debug-iphonesimulator/RutaTienda.app/Info.plist | grep -c "CFBundleIconName"
```

```salida
BUILD SUCCEEDED
1
1
```

El catálogo compiló a `Assets.car` (el ícono con todos sus tamaños) y el `Info.plist` ahora nombra el ícono.

**Ejemplo 3 · La pantalla de inicio**

```bash
plutil -p build/Build/Products/Debug-iphonesimulator/RutaTienda.app/Info.plist | grep -A2 "UILaunchScreen"
```

```salida
  "UILaunchScreen" => {
  }
  "UISupportedInterfaceOrientations" => [
```

La pantalla de inicio de una app de SwiftUI se declara con la clave `UILaunchScreen` del `Info.plist`: sin imagen ni guion gráfico, el sistema muestra una pantalla vacía del color de fondo hasta que tu primera vista está lista.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Imagen de 1024 × 1024 | Origen de todos los tamaños | Xcode no puede generar el ícono |
| `Contents.json` | Dice qué imagen es el ícono | El catálogo queda sin ícono |
| `ASSETCATALOG_COMPILER_APPICON_NAME` | Enlaza la app con el catálogo | La app sale con el ícono genérico |
| `Assets.car` | El catálogo ya compilado | No hay recursos en el paquete |
| `hasAlpha: no` | Cumple la regla de transparencia | La tienda rechaza el ícono |
| `UILaunchScreen` | La pantalla de inicio | Pantalla negra o vacía en el arranque |

**Ejemplo 4 · Un ícono con transparencia**

`ruta-tienda/Herramientas/icono.swift`

```swift
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

// Con un error: el contexto se crea con canal alfa.
let lado = 1024
let contexto = CGContext(
    data: nil, width: lado, height: lado, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
contexto.setFillColor(CGColor(red: 0.04, green: 0.52, blue: 1.0, alpha: 1))
contexto.fill(CGRect(x: 0, y: 0, width: lado, height: lado))
contexto.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
contexto.fill(CGRect(x: 312, y: 312, width: 400, height: 400))
let destino = CGImageDestinationCreateWithURL(URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(destino, contexto.makeImage()!, nil)
CGImageDestinationFinalize(destino)
```

```bash
swift Herramientas/icono.swift /tmp/icono-con-alfa.png
sips -g hasAlpha /tmp/icono-con-alfa.png | tail -1
```

```salida
  hasAlpha: yes
```

La imagen se ve igual de azul, pero lleva canal alfa: es el tipo de detalle que la tienda rechaza y que a simple vista no se nota. Por eso se comprueba con `sips` antes de subir.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `pixelWidth: 1024`, `pixelHeight: 1024` y `hasAlpha: no`.
2. Ejecuta el Ejemplo 2. Debes ver: `BUILD SUCCEEDED`, `1` y `1`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `hasAlpha: yes`.

**Si no ves eso:** si no aparece `Assets.car`, revisa que el catálogo esté dentro de la carpeta `App` y que `ASSETCATALOG_COMPILER_APPICON_NAME` valga `AppIcon`. Si `sips` no está, estás fuera de macOS.

### Tema 3: Firma, perfiles y archivo · Intermedio · 45 min

#### Explicación

Un iPhone solo ejecuta apps firmadas por alguien en quien Apple confía. La firma liga tu app a un certificado y a un **perfil de aprovisionamiento** (qué apps, qué dispositivos, qué permisos).

**Para qué sirve:** distribuir la app a otras personas y a la tienda, y que el sistema pueda comprobar quién la hizo y que no cambió.

**Cómo se hace:** se **archiva** la app (`xcodebuild archive`), lo que produce un `.xcarchive` con la app dentro; luego se **exporta** firmada con un certificado y un perfil de tu cuenta de desarrollador. Sin cuenta, el archivo se puede crear pero no firmar para distribución.

**Por qué funciona:** el archivo es un paquete de carpetas con la app compilada para dispositivos reales (no simulador) y sus símbolos de depuración. La firma es una capa que se añade al exportar.

Todo lo que sigue se ejecutó **sin** cuenta de pago: se verá hasta dónde se llega y qué mensaje aparece donde la cuenta es necesaria. Crear certificados y perfiles se hace en el portal de desarrolladores de Apple y no se ejecutó aquí.

#### Ejemplos

```animacion
ios11-firma
```

**Ejemplo 1 · Archivar sin firmar**

```bash
xcodebuild archive -project RutaTienda.xcodeproj -scheme RutaTienda -destination 'generic/platform=iOS' -archivePath build/RutaTienda.xcarchive CODE_SIGNING_ALLOWED=NO 2>&1 | grep -o "ARCHIVE SUCCEEDED\|ARCHIVE FAILED"
ls build/RutaTienda.xcarchive
ls build/RutaTienda.xcarchive/Products/Applications
```

```salida
ARCHIVE SUCCEEDED
dSYMs
Info.plist
Products
RutaTienda.app
```

El archivo contiene la app (`Products/Applications`) y la información del archivo (`Info.plist`), lista para exportar.

**Ejemplo 2 · Qué dice la firma**

```bash
codesign -dv build/RutaTienda.xcarchive/Products/Applications/RutaTienda.app 2>&1 | grep -o "code object is not signed at all"
```

```salida
code object is not signed at all
```

La app archivada no tiene firma: así no se puede instalar en un iPhone ni subir a la tienda.

```bash
cp -R build/RutaTienda.xcarchive/Products/Applications/RutaTienda.app build/Copia.app
codesign --force --sign - build/Copia.app 2>&1 | tail -1
codesign -dv build/Copia.app 2>&1 | grep -o "Signature=adhoc"
```

```salida
Signature=adhoc
```

Una firma **ad hoc** (con `-`) demuestra el mecanismo, pero no identifica a nadie y la tienda no la acepta: se hizo sobre una copia para no tocar el archivo.

**Ejemplo 3 · Qué identidades de firma hay en este Mac**

```bash
security find-identity -v -p codesigning | tail -1
```

```salida
     1 valid identities found
```

Muestra solo el recuento de identidades de firma válidas que hay en el llavero de este Mac (la lista con los nombres no se imprime). En este Mac hay una y no se usó en ningún ejemplo (no se comprobó de qué tipo es). Una cifra de cero significaría que no hay ninguna.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `.xcarchive` | La app compilada para dispositivos, lista para exportar | Nada que subir a la tienda |
| Certificado | Dice quién firma | La firma no identifica a nadie |
| Perfil de aprovisionamiento | Liga app, certificado y permisos | El sistema rechaza instalar |
| Firma ad hoc | Prueba el mecanismo sin cuenta | — (no sirve para publicar) |
| `codesign -dv` | Muestra el estado de la firma | No se sabe si la app está firmada |

**Ejemplo 4 · Exportar sin cuenta**

`ruta-tienda/ExportOptions.plist`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>method</key>
    <string>app-store-connect</string>
</dict>
</plist>
```

```bash
xcodebuild -exportArchive -archivePath build/RutaTienda.xcarchive -exportOptionsPlist ExportOptions.plist -exportPath build/exportado 2>&1 | grep -o "error: .*\|EXPORT [A-Z]*" | head -3
```

```salida
error: exportArchive No Team Found in Archive
EXPORT FAILED
```

La exportación para la tienda se detiene con `No Team Found in Archive`: el archivo se hizo sin equipo de desarrollo, así que no hay con qué firmar. Ese mensaje es el punto exacto donde empieza lo que requiere la cuenta de pago de Apple.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `ARCHIVE SUCCEEDED` y dentro de `Products/Applications` la `RutaTienda.app`.
2. Ejecuta el Ejemplo 2. Debes ver: `code object is not signed at all` para el archivo y `Signature=adhoc` para la copia.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `error: exportArchive No Team Found in Archive` y `EXPORT FAILED`, no un `.ipa`.

**Si no ves eso:** si el archivo falla por falta de equipo de desarrollo, mantén `CODE_SIGNING_ALLOWED=NO`. Si `find-identity` imprime una cifra distinta, es la de tu llavero: es normal.

### Tema 4: Manifiesto de privacidad, TestFlight y revisión · Intermedio · 45 min

#### Explicación

Desde 2024 Apple pide que cada app declare en un **manifiesto de privacidad** qué datos recoge y para qué usa ciertas APIs del sistema. Sin él, la subida puede rechazarse.

**Para qué sirve:** cumplir lo que la tienda exige antes de la revisión y que quien usa la app sepa qué se recoge.

**Cómo se hace:** un archivo `PrivacyInfo.xcprivacy` (una lista de propiedades) dentro de la app declara si se rastrea al usuario, qué datos se recogen y qué **APIs de motivo requerido** se usan (por ejemplo `UserDefaults`), con un código de motivo.

**Por qué funciona:** el archivo es un `plist` estándar que la tienda lee al subir; por eso se puede validar con `plutil` y buscar dentro de la app compilada.

**Lo que este módulo no ejecutó:**

- **TestFlight y la revisión de la tienda** requieren una cuenta de pago del Programa de Desarrolladores de Apple y una compilación firmada y subida a App Store Connect. No se hicieron aquí. El recorrido está en la documentación de Apple: subir la compilación, completar la ficha de la app, añadir probadores internos y externos en TestFlight, y enviar a revisión.
- **Crear certificados y perfiles de aprovisionamiento** se hace en el portal de desarrolladores de Apple (o dejando que Xcode los gestione con tu cuenta). Tampoco se ejecutó.

#### Ejemplos

```animacion
ios11-privacidad
```

**Ejemplo 1 · El manifiesto y su validación**

`ruta-tienda/App/PrivacyInfo.xcprivacy`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyTrackingDomains</key>
    <array/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array/>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array>
                <string>CA92.1</string>
            </array>
        </dict>
    </array>
</dict>
</plist>
```

```bash
plutil -lint App/PrivacyInfo.xcprivacy
plutil -extract NSPrivacyTracking raw -o - App/PrivacyInfo.xcprivacy
```

```salida
App/PrivacyInfo.xcprivacy: OK
false
```

El archivo es una lista de propiedades válida y declara que la app **no** rastrea. El código `CA92.1` es el motivo que Apple documenta para guardar preferencias propias de la app con `UserDefaults`.

**Ejemplo 2 · El manifiesto llega a la app compilada**


```bash
xcodebuild build -project RutaTienda.xcodeproj -scheme RutaTienda -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO 2>&1 | grep -o "BUILD SUCCEEDED\|BUILD FAILED"
find build/Build/Products/Debug-iphonesimulator/RutaTienda.app -name "PrivacyInfo.xcprivacy" | sed "s|.*/||"
```

```salida
BUILD SUCCEEDED
PrivacyInfo.xcprivacy
```

El manifiesto se copió dentro del paquete de la app sin declararlo en ninguna parte: la carpeta sincronizada lo incluyó sola. Es lo que revisará la tienda.

**Ejemplo 3 · Una regla local: declarar lo que se usa**

`ruta-tienda/App/Ajustes.swift`

```swift
import Foundation

enum Ajustes {
    static func guardarRuta(_ ruta: String) {
        UserDefaults.standard.set(ruta, forKey: "ruta")
    }
}
```

```bash
if grep -rq "UserDefaults" App/*.swift && grep -q "NSPrivacyAccessedAPICategoryUserDefaults" App/PrivacyInfo.xcprivacy; then echo "UserDefaults: usada y declarada"; else echo "UserDefaults: falta declararla"; fi
```

```salida
UserDefaults: usada y declarada
```

La app usa `UserDefaults` y el manifiesto lo declara. La comprobación es una regla local sencilla; no sustituye la validación que hace la tienda, pero detecta el olvido más común.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `NSPrivacyTracking` | Declara si se rastrea al usuario | La tienda no sabe qué responder |
| `NSPrivacyCollectedDataTypes` | Qué datos se recogen | Información incompleta para la ficha |
| `NSPrivacyAccessedAPITypes` | APIs de motivo requerido y su código | Rechazo de la subida |
| `plutil -lint` | Valida que el archivo es un `plist` | Un error de sintaxis se descubre al subir |
| Regla de búsqueda local | Detecta una API usada y no declarada | El olvido llega hasta la revisión |

**Ejemplo 4 · Un manifiesto roto**

`ruta-tienda/App/PrivacyInfo.xcprivacy`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false>
</dict>
</plist>
```

```bash
plutil -lint App/PrivacyInfo.xcprivacy 2>&1 | tail -1
```

```salida
App/PrivacyInfo.xcprivacy: (Encountered non-empty <false> on line 5)
```

Una etiqueta sin cerrar bastó para que el archivo deje de ser válido. Sin `plutil`, ese error se habría descubierto al subir la compilación. Restaura el manifiesto del Ejemplo 1.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `App/PrivacyInfo.xcprivacy: OK` y `false`.
2. Ejecuta el Ejemplo 3. Debes ver: `UserDefaults: usada y declarada`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: un mensaje de `plutil` con `Encountered non-empty <false>`, es decir, que el archivo no se pudo leer como lista de propiedades.

**Si no ves eso:** si `find` no encuentra el manifiesto dentro de la app, revisa que esté dentro de la carpeta `App`. Si el Ejemplo 3 dice «falta declararla», el manifiesto no menciona la categoría de `UserDefaults`.

**Para ir más allá:** [Manifiestos de privacidad](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files) · [Subir compilaciones a App Store Connect](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds) · [TestFlight](https://developer.apple.com/testflight/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io11-appstoreconnect
pregunta: ¿Desde qué plataforma se gestiona la publicación de una app en la App Store?
texto: App Store Connect
pista: "Connect" de Apple.
paso: Subir y publicar requiere el portal de Apple.
paso: App Store Connect gestiona builds, metadatos y revisión.
```

```practica
id: io11-testflight
pregunta: Antes de publicar, para repartir versiones de prueba a testers se usa...
texto: TestFlight
pista: "Vuelo de prueba".
paso: Conviene probar con usuarios reales antes del lanzamiento.
paso: TestFlight distribuye builds beta a los testers.
```
