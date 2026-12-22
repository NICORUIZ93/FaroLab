# Módulo 3: Navegación

**Objetivo:** aprender a modelar la navegación de una app como **datos** (un arreglo de destinos, una hoja opcional, una pestaña seleccionada) con `NavigationStack`, hojas, alertas, `TabView` y enlaces profundos, en la app de la ruta de una bodega. Cada pantalla anota en un registro cuándo aparece, y el registro se imprime.

**Vienes de:** [Módulo 2: Estado y flujo de datos](/curso/ios/2).

**Sigues con:** [Módulo 4: Concurrencia en Swift](/curso/ios/4).

**Punto de partida:** los Módulos 0 a 2 (Swift, vistas y estado) y un Mac con Xcode 16 o posterior. Como en los capítulos anteriores no hace falta una app: un paquete de terminal monta las vistas en una ventana oculta, cambia los datos de navegación desde el código y lee el registro.

**Para practicar:** un paquete nuevo `ruta-navegacion` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: NavigationStack con un camino tipado · Intermedio · 50 min

#### Explicación

La app de la ruta tiene una lista de envíos, un detalle por envío y un mapa por envío. Con los enlaces antiguos, cada pantalla sabía a cuál ir y nadie podía decir «lleva al usuario directo al mapa de EN-4472» ni «vuelve al inicio» desde el código.

**Para qué sirve:** guardar **dónde está el usuario** como un dato que el código puede leer, cambiar y probar.

**Cómo se hace:** se define un `enum` `Destino` con un caso por pantalla. El estado de la navegación es un arreglo `[Destino]` y se pasa a `NavigationStack(path:)`. Con `.navigationDestination(for: Destino.self)` se dice qué vista corresponde a cada destino. Agregar un elemento al arreglo **empuja** una pantalla; quitar el último **vuelve**; vaciarlo regresa al inicio.

**Por qué funciona:** el `NavigationStack` no guarda pantallas, guarda valores. Cada vez que el arreglo cambia, SwiftUI compara el camino viejo con el nuevo y construye o descarta las pantallas que corresponden.

#### Ejemplos

```animacion
ios03-stack
```

**Ejemplo 1 · Crear el paquete y el laboratorio**

```bash
mkdir ruta-navegacion
cd ruta-navegacion
swift package init --type executable --name ruta-navegacion > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-navegacion/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-navegacion",
    platforms: [.macOS(.v15)],
    targets: [
        .executableTarget(name: "ruta-navegacion", path: "Sources")
    ]
)
```

`ruta-navegacion/Sources/Laboratorio.swift`

```swift
import SwiftUI
import AppKit

/// Herramientas solo del laboratorio: montan una vista en una ventana oculta y anotan qué pasó.
@MainActor
enum Registro {
    static var lineas: [String] = []
}

@MainActor
func registrar(_ texto: String) {
    Registro.lineas.append(texto)
}

@MainActor
func montar<V: View>(_ vista: V) -> NSWindow {
    NSApplication.shared.setActivationPolicy(.accessory)
    let ventana = NSWindow(contentViewController: NSHostingController(rootView: vista))
    ventana.orderBack(nil)
    return ventana
}

@MainActor
func esperar(_ segundos: Double = 0.4) {
    RunLoop.main.run(until: Date().addingTimeInterval(segundos))
}

@MainActor
func mostrarRegistro() {
    print(Registro.lineas.joined(separator: "\n"))
    Registro.lineas.removeAll()
}
```

`ruta-navegacion/Sources/Modelo.swift`

```swift
import Observation

enum Destino: Hashable, Codable {
    case detalle(String)
    case mapa(String)
}

@Observable
@MainActor
final class Navegador {
    var camino: [Destino] = []
}
```

El modelo de navegación es una clase `@Observable` con un arreglo: es todo lo que necesita un `NavigationStack`.

**Ejemplo 2 · Empujar, volver y vaciar el camino**

`ruta-navegacion/Sources/Vistas.swift`

```swift
import SwiftUI

struct Pantalla: View {
    let destino: Destino

    var body: some View {
        let _ = registrar("pantalla \(destino)")
        switch destino {
        case .detalle(let guia): Text("Detalle \(guia)")
        case .mapa(let guia): Text("Mapa \(guia)")
        }
    }
}

struct Inicio: View {
    @Bindable var nav: Navegador

    var body: some View {
        NavigationStack(path: $nav.camino) {
            Text("Ruta del día")
                .navigationDestination(for: Destino.self) { Pantalla(destino: $0) }
        }
    }
}
```

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

let nav = Navegador()
let ventana = montar(Inicio(nav: nav))
esperar()
nav.camino = [.detalle("EN-4472")]
esperar()
nav.camino.append(.mapa("EN-4472"))
esperar()
registrar("profundidad \(nav.camino.count)")
nav.camino.removeLast()
esperar()
registrar("profundidad \(nav.camino.count)")
nav.camino.removeAll()
esperar()
registrar("profundidad \(nav.camino.count)")
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
pantalla detalle("EN-4472")
pantalla mapa("EN-4472")
profundidad 2
profundidad 1
profundidad 0
```

Cada vez que el arreglo creció apareció una pantalla nueva; al quitar el último elemento, el camino volvió a un nivel; al vaciarlo, quedó solo el inicio. Todo se hizo cambiando datos, sin tocar ningún botón.

**Ejemplo 3 · Saltar directo a una pantalla profunda**

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

let nav = Navegador()
let ventana = montar(Inicio(nav: nav))
esperar()
nav.camino = [.detalle("EN-4480"), .mapa("EN-4480")]
esperar()
registrar("profundidad \(nav.camino.count)")
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
pantalla detalle("EN-4480")
pantalla mapa("EN-4480")
profundidad 2
```

Un solo cambio puso al usuario dos niveles adentro. Así funcionan los enlaces profundos y la restauración: se **arma el camino** y la pantalla aparece donde corresponde.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `enum Destino` | Un caso por pantalla, con los datos que necesita | Habría que pasar pantallas ya construidas |
| `NavigationStack(path: $nav.camino)` | Conecta el arreglo con la pila visible | La pila gestiona su propio camino y el código no lo ve |
| `.navigationDestination(for:)` | Dice qué vista corresponde a cada destino | Un destino en el arreglo no tiene pantalla |
| `@Bindable var nav` | Permite escribir `$nav.camino` sobre un modelo `@Observable` | No hay `Binding` hacia el arreglo |

**Ejemplo 4 · El destino debe ser `Hashable`**

`ruta-navegacion/Sources/Modelo.swift`

```swift
import Observation

struct Parada {
    let guia: String
}

@Observable
@MainActor
final class Navegador {
    var camino: [Parada] = []
}
```

`ruta-navegacion/Sources/Vistas.swift`

```swift
import SwiftUI
```

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

struct Casilla: View {
    var body: some View {
        Text("x").navigationDestination(for: Parada.self) { Text($0.guia) }
    }
}
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "requires that 'Parada' conform to 'Hashable'" | sort -u
```

```salida
requires that 'Parada' conform to 'Hashable'
```

Los valores del camino se comparan para saber qué cambió, y eso exige `Hashable`. Si el compilador protesta, agrega `: Hashable` al tipo.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `pantalla detalle("EN-4472")`, `pantalla mapa("EN-4472")` y tres líneas `profundidad` con 2, 1 y 0.
2. Ejecuta el Ejemplo 3. Debes ver: las pantallas `detalle("EN-4480")` y `mapa("EN-4480")` y `profundidad 2`.
3. Rompe y comprueba: pon la versión del Ejemplo 4 (el tipo `Parada` sin `Hashable`) y compila. Debes ver: `requires that 'Parada' conform to 'Hashable'`. Devuelve el `enum Destino`.

**Si no ves eso:** si el registro sale vacío, aumenta el tiempo de `esperar()`: la ventana oculta necesita un instante para construirse. Si ves `no such module 'SwiftUI'`, compila en macOS con Xcode (`xcode-select -p` debe apuntar a Xcode). Si `NavigationStack` no se reconoce, revisa `platforms: [.macOS(.v15)]`.

### Tema 2: Hojas, alertas y diálogos de confirmación · Intermedio · 45 min

#### Explicación

Marcar un envío como fallido necesita una confirmación; ver la firma, una hoja que sube desde abajo; avisar que no hay red, una alerta. Estas cosas **aparecen encima** de la pantalla y se van, sin formar parte del camino de la pila.

**Para qué sirve:** presentar contenido temporal a partir del estado, y que desaparezca cuando el estado vuelve a su valor vacío.

**Cómo se hace:** `.sheet(item: $nav.hoja)` muestra una hoja cuando `hoja` tiene un valor y la cierra cuando vuelve a `nil`. `.alert` y `.confirmationDialog` usan un `Bool` (`isPresented`). Sus botones se escriben dentro de la llamada, con `role: .cancel` o `.destructive` para que el sistema los coloque y los pinte bien.

**Por qué funciona:** una presentación es solo una **vista condicional con vida propia**: SwiftUI la crea al aparecer el valor y la destruye al desaparecer. Quien manda es el dato, no la pantalla.

#### Ejemplos

```animacion
ios03-hojas
```

**Ejemplo 1 · Una hoja controlada por un dato opcional**

`ruta-navegacion/Sources/Modelo.swift`

```swift
import Observation

enum Destino: Hashable, Codable, Identifiable {
    case detalle(String)
    case mapa(String)

    var id: Destino { self }
}

@Observable
@MainActor
final class Navegador {
    var camino: [Destino] = []
    var hoja: Destino?
    var alerta = false
    var dialogo = false
}
```

`ruta-navegacion/Sources/Vistas.swift`

```swift
import SwiftUI

struct Hoja: View {
    let destino: Destino

    var body: some View {
        let _ = registrar("hoja \(destino) aparece")
        Text("Hoja")
            .frame(width: 200, height: 100)
            .onDisappear { registrar("hoja \(destino) desaparece") }
    }
}

struct PantallaConHoja: View {
    @Bindable var nav: Navegador

    var body: some View {
        Text("Ruta del día")
            .sheet(item: $nav.hoja) { Hoja(destino: $0) }
    }
}
```

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

let nav = Navegador()
let ventana = montar(PantallaConHoja(nav: nav))
esperar()
nav.hoja = .detalle("EN-4472")
esperar(0.8)
nav.hoja = nil
esperar(0.8)
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
hoja detalle("EN-4472") aparece
hoja detalle("EN-4472") desaparece
```

La hoja apareció al llenar `hoja` y desapareció al dejarla en `nil`. Nadie llamó a «cerrar»: se cerró porque el dato cambió.

**Ejemplo 2 · Alerta y diálogo a partir de un `Bool`**

`ruta-navegacion/Sources/Vistas.swift`

```swift
import SwiftUI

struct PantallaConAvisos: View {
    @Bindable var nav: Navegador

    var body: some View {
        Text("Ruta del día")
            .alert("¿Marcar como fallido?", isPresented: $nav.alerta) {
                Button("Cancelar", role: .cancel) {}
                Button("Fallido", role: .destructive) {}
            } message: {
                Text("El envío volverá a la bodega.")
            }
            .confirmationDialog("Reintentar entrega", isPresented: $nav.dialogo) {
                Button("Mañana") {}
                Button("Cancelar", role: .cancel) {}
            }
            .onChange(of: nav.alerta) { registrar("alerta visible=\(nav.alerta)") }
            .onChange(of: nav.dialogo) { registrar("diálogo visible=\(nav.dialogo)") }
    }
}
```

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

let nav = Navegador()
let ventana = montar(PantallaConAvisos(nav: nav))
esperar()
registrar("--- alerta")
nav.alerta = true
esperar(0.8)
nav.alerta = false
esperar(0.5)
registrar("--- diálogo")
nav.dialogo = true
esperar(0.8)
nav.dialogo = false
esperar(0.5)
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
--- alerta
alerta visible=true
alerta visible=false
--- diálogo
diálogo visible=true
diálogo visible=false
```

El `Bool` es la única fuente de verdad: lo pones en `true` y el aviso se presenta; lo pones en `false` y se retira. Esta prueba no toca los botones (eso necesita un toque real); con `role: .destructive` el sistema pinta el botón de rojo sin que tú lo hagas.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `.sheet(item: $nav.hoja)` | Hoja que depende de un opcional: llena = visible | La hoja no se puede abrir ni cerrar desde el código |
| `Identifiable` en `Destino` | La hoja distingue «una hoja de otra» | `sheet(item:)` no compila |
| `.alert(..., isPresented:)` | Aviso que depende de un `Bool` | No hay forma de mostrarlo |
| `role: .cancel` / `.destructive` | El sistema coloca y colorea el botón | Todos los botones se ven iguales |

**Ejemplo 3 · `sheet(item:)` exige `Identifiable`**

`ruta-navegacion/Sources/Modelo.swift`

```swift
import Observation

enum Destino: Hashable, Codable {
    case detalle(String)
    case mapa(String)
}

@Observable
@MainActor
final class Navegador {
    var camino: [Destino] = []
    var hoja: Destino?
    var alerta = false
    var dialogo = false
}
```

`ruta-navegacion/Sources/Vistas.swift`

```swift
import SwiftUI

struct Hoja: View {
    let destino: Destino

    var body: some View {
        Text("Hoja")
    }
}

struct PantallaConHoja: View {
    @Bindable var nav: Navegador

    var body: some View {
        Text("Ruta del día")
            .sheet(item: $nav.hoja) { Hoja(destino: $0) }
    }
}
```

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "conform to 'Identifiable'" | sort -u
```

```salida
conform to 'Identifiable'
```

Sin una identidad, SwiftUI no sabría si la hoja que ve es la misma de antes o una nueva. Es una exigencia del compilador, no una opción.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `hoja detalle("EN-4472") aparece` y después `hoja detalle("EN-4472") desaparece`.
2. Ejecuta el Ejemplo 2. Debes ver: bajo `--- alerta` las líneas `alerta visible=true` y `alerta visible=false`, y bajo `--- diálogo` las de `diálogo visible=true` y `diálogo visible=false`.
3. Rompe y comprueba: quita `Identifiable` de `Destino` (Ejemplo 3) y compila. Debes ver: `conform to 'Identifiable'`. Devuelve `Identifiable` y `var id`.

**Si no ves eso:** si una hoja no aparece en el registro, sube el tiempo de `esperar()` a 1.2 s: las presentaciones animan antes de existir. La alerta y el diálogo del Mac se dibujan distinto a los del iPhone, pero el dato que los activa es el mismo.

### Tema 3: TabView: una pila por pestaña · Básico · 35 min

#### Explicación

La app tiene secciones paralelas: **Ruta**, **Mapa** y **Ajustes**. El usuario salta entre ellas todo el tiempo y espera que cada una conserve donde estaba.

**Para qué sirve:** dividir la app en secciones que se cambian con un toque, cada una con su propio camino.

**Cómo se hace:** un `TabView(selection: $nav.pestana)` con una `Tab` por sección. El valor de `selection` es un dato: cambiarlo desde el código cambia la pestaña visible. Dentro de cada `Tab` va su propio `NavigationStack`.

**Por qué funciona:** SwiftUI mantiene la selección en el dato que le diste. Cada pestaña tiene su propia pila, de modo que empujar pantallas en una no cambia las demás.

#### Ejemplos

```animacion
ios03-tabview
```

**Ejemplo 1 · Dos pestañas controladas por un dato**

`ruta-navegacion/Sources/Modelo.swift`

```swift
import Observation

enum Destino: Hashable, Codable {
    case detalle(String)
    case mapa(String)
}

@Observable
@MainActor
final class Navegador {
    var pestana = "ruta"
    var caminoRuta: [Destino] = []
    var caminoMapa: [Destino] = []
}
```

`ruta-navegacion/Sources/Vistas.swift`

```swift
import SwiftUI

struct Pantalla: View {
    let destino: Destino

    var body: some View {
        let _ = registrar("pantalla \(destino)")
        Text("\(String(describing: destino))")
    }
}

struct Raiz: View {
    @Bindable var nav: Navegador

    var body: some View {
        TabView(selection: $nav.pestana) {
            Tab("Ruta", systemImage: "list.bullet", value: "ruta") {
                let _ = registrar("contenido de Ruta")
                NavigationStack(path: $nav.caminoRuta) {
                    Text("Ruta del día")
                        .navigationDestination(for: Destino.self) { Pantalla(destino: $0) }
                }
            }
            Tab("Mapa", systemImage: "map", value: "mapa") {
                let _ = registrar("contenido de Mapa")
                NavigationStack(path: $nav.caminoMapa) {
                    Text("Mapa")
                        .navigationDestination(for: Destino.self) { Pantalla(destino: $0) }
                }
            }
        }
        .frame(width: 400, height: 300)
    }
}
```

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

let nav = Navegador()
let ventana = montar(Raiz(nav: nav))
esperar()
registrar("--- a Mapa")
nav.pestana = "mapa"
esperar()
registrar("--- a Ruta")
nav.pestana = "ruta"
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
contenido de Ruta
contenido de Mapa
--- a Mapa
contenido de Ruta
contenido de Mapa
--- a Ruta
contenido de Ruta
contenido de Mapa
```

Cambiar un `String` cambió la pestaña visible. Fíjate en que el `body` de **las dos** pestañas se evalúa desde el principio: evaluar el contenido no significa que la pestaña se vea.

**Ejemplo 2 · Cada pestaña recuerda su propio camino**

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

let nav = Navegador()
let ventana = montar(Raiz(nav: nav))
esperar()
nav.caminoRuta = [.detalle("EN-4472")]
esperar()
nav.pestana = "mapa"
esperar()
nav.caminoMapa = [.mapa("EN-4473")]
esperar()
nav.pestana = "ruta"
esperar()
registrar("camino de Ruta: \(nav.caminoRuta)")
registrar("camino de Mapa: \(nav.caminoMapa)")
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
contenido de Ruta
contenido de Mapa
contenido de Ruta
contenido de Mapa
pantalla detalle("EN-4472")
contenido de Ruta
contenido de Mapa
contenido de Ruta
contenido de Mapa
pantalla mapa("EN-4473")
contenido de Ruta
contenido de Mapa
camino de Ruta: [ruta_navegacion.Destino.detalle("EN-4472")]
camino de Mapa: [ruta_navegacion.Destino.mapa("EN-4473")]
```

Al volver a **Ruta**, su camino sigue con `detalle("EN-4472")` y el de **Mapa** conserva el suyo: son dos arreglos independientes.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `TabView(selection:)` | Conecta la pestaña visible con un dato | La pestaña solo cambia con toques |
| `Tab(..., value:)` | Declara una sección con título, icono y valor | Una sección sin valor no se puede seleccionar desde el código |
| Un `NavigationStack` por pestaña | Cada sección tiene su propio camino | Las pantallas empujadas se mezclarían entre secciones |
| `caminoRuta` y `caminoMapa` | Dos datos separados | Un solo camino sería compartido por todas |

**Ejemplo 3 · Un `enum` en vez de un `String` para la pestaña**

Con un `String`, escribir `"ajustes"` donde no existe esa pestaña compila y no muestra nada. Con un `enum` el compilador lo impide:

`ruta-navegacion/Sources/Modelo.swift`

```swift
import Observation

enum Destino: Hashable, Codable {
    case detalle(String)
    case mapa(String)
}

enum Pestana: Hashable {
    case ruta
    case mapa
}

@Observable
@MainActor
final class Navegador {
    var pestana: Pestana = .ruta
    var caminoRuta: [Destino] = []
    var caminoMapa: [Destino] = []
}
```

`ruta-navegacion/Sources/main.swift`

```swift
let nav = Navegador()
nav.pestana = .ajustes
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "type 'Pestana' has no member 'ajustes'" | sort -u
```

```salida
type 'Pestana' has no member 'ajustes'
```

Los valores posibles de la selección quedan **listados** en el tipo. Para una app real, `Pestana` sustituye al `String` de la selección y de cada `Tab(..., value:)`.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: las líneas `contenido de Ruta` y `contenido de Mapa` desde el arranque, y de nuevo después de `--- a Mapa` y de `--- a Ruta`.
2. Ejecuta el Ejemplo 2. Debes ver: `camino de Ruta: [ruta_navegacion.Destino.detalle("EN-4472")]` y `camino de Mapa: [ruta_navegacion.Destino.mapa("EN-4473")]`, además de `pantalla detalle("EN-4472")` y `pantalla mapa("EN-4473")`.
3. Rompe y comprueba: en el Ejemplo 3 asigna `nav.pestana = .ajustes`. Debes ver: `type 'Pestana' has no member 'ajustes'`. Quita esa línea.

**Si no ves eso:** si `Tab` no se reconoce, revisa `platforms: [.macOS(.v15)]` (la sintaxis `Tab(...)` es de iOS 18 y macOS 15). Si el registro sale vacío, sube `esperar()`: el `TabView` necesita un instante para construir la primera pestaña.

### Tema 4: Enlaces profundos con URL y restauración de la pila · Intermedio · 50 min

#### Explicación

Una notificación dice «Tu envío EN-4472 salió a reparto» y, al tocarla, la app debe abrir el mapa de ese envío, no la pantalla de inicio. Al reabrir la app después de cerrarla, el usuario espera estar donde estaba.

**Para qué sirve:** convertir **una URL** en un camino de navegación, y **un camino** en algo que se pueda guardar y volver a leer.

**Cómo se hace:** una función pura `destinos(desde: URL) -> [Destino]?` valida la URL y devuelve el camino, o `nil` si no sirve. La vista la usa con `.onOpenURL`. Como `Destino` es `Codable`, el camino se convierte a JSON con `JSONEncoder` y se guarda donde se quiera.

**Por qué funciona:** como el camino es un arreglo de datos, abrir un enlace es **asignar** `nav.camino = ...` y restaurar es asignar el arreglo que se leyó. Al ser funciones puras, se prueban sin pantalla.

#### Ejemplos

```animacion
ios03-enlaces
```

**Ejemplo 1 · De URL a camino**

`ruta-navegacion/Sources/Modelo.swift`

```swift
import Foundation
import Observation

enum Destino: Hashable, Codable {
    case detalle(String)
    case mapa(String)
}

@Observable
@MainActor
final class Navegador {
    var camino: [Destino] = []
}

func destinos(desde url: URL) -> [Destino]? {
    guard url.scheme == "ruta", url.host == "envio" else { return nil }
    let partes = url.pathComponents.dropFirst()
    guard let guia = partes.first, guia.hasPrefix("EN-") else { return nil }
    var camino: [Destino] = [.detalle(guia)]
    if partes.dropFirst().first == "mapa" { camino.append(.mapa(guia)) }
    return camino
}
```

`ruta-navegacion/Sources/Vistas.swift`

```swift
import SwiftUI

struct Pantalla: View {
    let destino: Destino

    var body: some View {
        let _ = registrar("pantalla \(destino)")
        Text("\(String(describing: destino))")
    }
}

struct Inicio: View {
    @Bindable var nav: Navegador

    var body: some View {
        NavigationStack(path: $nav.camino) {
            Text("Ruta del día")
                .navigationDestination(for: Destino.self) { Pantalla(destino: $0) }
        }
        .onOpenURL { url in
            guard let nuevo = destinos(desde: url) else { return }
            nav.camino = nuevo
        }
    }
}
```

`ruta-navegacion/Sources/main.swift`

```swift
import Foundation

let enlaces = [
    "ruta://envio/EN-4472",
    "ruta://envio/EN-4472/mapa",
    "ruta://envio/XX-1",
    "https://ejemplo.com/EN-4472",
]
for texto in enlaces {
    let url = URL(string: texto)!
    print(texto, "→", destinos(desde: url).map { "\($0)" } ?? "ignorado")
}
```

```bash
swift run -q 2>&1
```

```salida
ruta://envio/EN-4472 → [ruta_navegacion.Destino.detalle("EN-4472")]
ruta://envio/EN-4472/mapa → [ruta_navegacion.Destino.detalle("EN-4472"), ruta_navegacion.Destino.mapa("EN-4472")]
ruta://envio/XX-1 → ignorado
https://ejemplo.com/EN-4472 → ignorado
```

Los enlaces que no cumplen (guía mal escrita, otro esquema) devuelven `nil` y la app **los ignora** en vez de abrir una pantalla vacía.

**Ejemplo 2 · Guardar y restaurar el camino**

`ruta-navegacion/Sources/main.swift`

```swift
import Foundation

let camino: [Destino] = [.detalle("EN-4472"), .mapa("EN-4472")]
let codificador = JSONEncoder()
codificador.outputFormatting = [.sortedKeys]
let datos = try codificador.encode(camino)
print(String(decoding: datos, as: UTF8.self))
let leido = try JSONDecoder().decode([Destino].self, from: datos)
print("restaurado igual:", leido == camino)
```

```bash
swift run -q 2>&1
```

```salida
[{"detalle":{"_0":"EN-4472"}},{"mapa":{"_0":"EN-4472"}}]
restaurado igual: true
```

El texto JSON es lo que se guardaría (en `UserDefaults`, en un archivo o con `@SceneStorage`), y al leerlo se obtiene el mismo camino.

**Ejemplo 3 · Aplicar el enlace a la navegación**

`ruta-navegacion/Sources/main.swift`

```swift
import SwiftUI

let nav = Navegador()
let ventana = montar(Inicio(nav: nav))
esperar()
for texto in ["ruta://envio/EN-4472/mapa", "ruta://envio/XX-1"] {
    if let nuevo = destinos(desde: URL(string: texto)!) { nav.camino = nuevo }
    esperar()
    registrar("tras \(texto): profundidad \(nav.camino.count)")
}
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
pantalla mapa("EN-4472")
pantalla detalle("EN-4472")
tras ruta://envio/EN-4472/mapa: profundidad 2
tras ruta://envio/XX-1: profundidad 2
```

El primer enlace puso al usuario dos pantallas adentro; el segundo, inválido, no cambió nada. En la app real es `.onOpenURL` quien recibe la URL y ejecuta esas mismas dos líneas.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `destinos(desde:)` | Valida y traduce la URL a un camino | Cualquier URL abriría cualquier cosa |
| `-> [Destino]?` | Distingue «enlace válido» de «ignorar» | No hay forma de rechazar un enlace malo |
| `Codable` en `Destino` | Permite guardar el camino como JSON | El camino se pierde al cerrar la app |
| `.onOpenURL` | Recibe las URL que abren la app | La app ignora los enlaces externos |

**Ejemplo 4 · Un enlace malformado no debe romper nada**

`ruta-navegacion/Sources/main.swift`

```swift
import Foundation

for texto in ["ruta://envio/", "ruta://envio", "ruta://otro/EN-1"] {
    print(texto, "→", destinos(desde: URL(string: texto)!).map { "\($0)" } ?? "ignorado")
}
```

```bash
swift run -q 2>&1
```

```salida
ruta://envio/ → ignorado
ruta://envio → ignorado
ruta://otro/EN-1 → ignorado
```

Los tres se ignoran: la validación cubre el caso en que falta la guía y el caso de otro destino. Una función que devuelve opcional obliga a quien llama a decidir qué hacer con el «no».

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `ruta://envio/EN-4472 → [ruta_navegacion.Destino.detalle("EN-4472")]`, el de `/mapa` con dos destinos, y `ignorado` para `XX-1` y para el enlace `https`.
2. Ejecuta el Ejemplo 2. Debes ver: una línea JSON y `restaurado igual: true`.
3. Rompe y comprueba: ejecuta el Ejemplo 4 con las tres URL incompletas o ajenas. Debes ver: `ignorado` en las tres.

**Si no ves eso:** si `destinos` devuelve `nil` para un enlace que crees válido, revisa el esquema (`ruta`) y el anfitrión (`envio`): `URL.host` solo existe si la URL tiene `//`. Para registrar el esquema en una app de Xcode se agrega un *URL Type* en la configuración del proyecto.

**Para ir más allá:** [NavigationStack](https://developer.apple.com/documentation/swiftui/navigationstack) · [Enlaces universales](https://developer.apple.com/documentation/xcode/allowing-apps-and-websites-to-link-to-your-content)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io3-navstack
pregunta: ¿Qué contenedor moderno de SwiftUI maneja una pila de navegación?
texto: NavigationStack
pista: "Stack" de navegación.
paso: La navegación es una pila de pantallas.
paso: NavigationStack la gestiona de forma declarativa con destinos.
```

```practica
id: io3-path
pregunta: Para navegar por CÓDIGO (no solo con NavigationLink), NavigationStack usa...
opciones:
- Un timer
- [x] Un path (una colección enlazada al estado) que puedes modificar para apilar/desapilar
- Un Optional
- Un modificador de color
pista: El estado del path controla la pila.
paso: NavigationLink navega por toque.
paso: Un path enlazado al estado permite empujar/volver desde el código.
```
