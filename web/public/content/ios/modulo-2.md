# Módulo 2: Estado y flujo de datos

**Objetivo:** aprender dónde vive cada dato en una app SwiftUI y **qué vistas se vuelven a evaluar** cuando cambia, usando `@State`, `@Binding`, `@Observable` y `@Environment` en la pantalla de la ruta de una bodega. Nada se supone: cada vista anota en un registro cuándo se evalúa su `body`, y el registro se imprime.

**Vienes de:** [Módulo 1: SwiftUI: vistas y modificadores](/curso/ios/1).

**Sigues con:** [Módulo 3: Navegación](/curso/ios/3).

**Punto de partida:** los Módulos 0 y 1 (Swift y vistas de SwiftUI) y un Mac con Xcode 16 o posterior. Como en el Módulo 1 no hace falta una app: un paquete de terminal monta las vistas en una ventana oculta, deja que SwiftUI trabaje unas décimas de segundo y muestra lo que pasó.

**Para practicar:** un paquete nuevo `ruta-estado` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: @State: el estado que pertenece a una vista · Básico · 45 min

#### Explicación

Una vista de SwiftUI es una `struct`: se crea y se descarta muchas veces. Si un contador de paquetes entregados viviera en una variable normal de esa `struct`, se perdería en cada recreación. Hace falta un lugar **fuera** de la `struct` donde el dato sobreviva.

**Para qué sirve:** `@State` guarda un valor que pertenece a una vista y le pide a SwiftUI que vuelva a evaluar `body` cuando cambia.

**Cómo se hace:** se declara `@State private var n = 0` dentro de la vista, con un valor inicial. Se lee y se asigna como una variable normal. Es siempre `private`: el dueño es esa vista.

**Por qué funciona:** el valor no vive en la `struct`, vive en un almacenamiento que SwiftUI mantiene mientras la vista exista en pantalla. La `struct` solo guarda una referencia a ese almacenamiento. Al cambiar el valor, SwiftUI marca la vista como vieja y evalúa `body` otra vez.

#### Ejemplos

```animacion
ios02-state
```

**Ejemplo 1 · Crear el paquete y el laboratorio**

```bash
mkdir ruta-estado
cd ruta-estado
swift package init --type executable --name ruta-estado > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-estado/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-estado",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(name: "ruta-estado", path: "Sources")
    ]
)
```

`ruta-estado/Sources/Laboratorio.swift`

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

Cada vista llamará a `registrar` desde su `body`. Una línea nueva en el registro significa «SwiftUI evaluó `body` otra vez».

**Ejemplo 2 · Un contador que cambia al aparecer**

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct ContadorEntregas: View {
    @State private var entregados = 0

    var body: some View {
        let _ = registrar("body entregados=\(entregados)")
        Text("Entregados: \(entregados)")
            .onAppear { entregados += 1 }
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ventana = montar(ContadorEntregas())
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
body entregados=0
body entregados=1
```

`body` se evaluó dos veces: una con 0 y otra con 1. El cambio ocurrió en `onAppear`, **después** de la primera pintura, y SwiftUI reaccionó solo.

**Ejemplo 3 · El estado sobrevive aunque el padre se redibuje**

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct ContadorEntregas: View {
    @State private var entregados = 0

    var body: some View {
        let _ = registrar("hijo entregados=\(entregados)")
        Text("Entregados: \(entregados)")
            .onAppear { entregados += 5 }
    }
}

struct PantallaRuta: View {
    @State private var recargas = 0

    var body: some View {
        let _ = registrar("padre recargas=\(recargas)")
        VStack {
            Text("Recargas: \(recargas)")
            ContadorEntregas()
        }
        .task {
            esperar(0.3)
            recargas += 1
        }
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ventana = montar(PantallaRuta())
esperar(1.0)
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
padre recargas=0
hijo entregados=0
hijo entregados=5
padre recargas=1
hijo entregados=5
```

El padre se evaluó otra vez (`recargas=1`) y volvió a crear la `struct` del hijo, pero el hijo **no perdió sus 5**: su `@State` vive en el almacenamiento de SwiftUI, no en la `struct`.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@State` | Guarda el valor fuera de la `struct` y avisa a SwiftUI al cambiar | La vista no se actualiza, o el valor se pierde al recrearla |
| `private` | Deja claro que el dueño es esa vista | Otra vista podría intentar escribir un estado que no le pertenece |
| `let _ = registrar(...)` | Anota cada evaluación de `body` sin dibujar nada | No habría forma de contar redibujos |
| `onAppear` | Acción que se ejecuta cuando la vista entra en pantalla | El cambio de estado de la demostración nunca ocurriría |

**Ejemplo 4 · El error de iniciar el estado con un parámetro**

Es tentador escribir `@State private var n = inicio`. No compila:

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct ContadorEntregas: View {
    let inicio: Int
    @State private var entregados = inicio

    var body: some View {
        Text("Entregados: \(entregados)")
    }
}
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "cannot use instance member 'inicio' within property initializer" | sort -u
```

```salida
cannot use instance member 'inicio' within property initializer
```

El valor inicial de un `@State` se calcula **antes** de que exista la vista, así que no puede leer sus parámetros. Si realmente se necesita, se escribe un `init` que cree el `State` a mano (`_entregados = State(initialValue: inicio)`), sabiendo que solo se usa la **primera** vez que la vista aparece.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `body entregados=0` y luego `body entregados=1`.
2. Ejecuta el Ejemplo 3. Debes ver: `hijo entregados=5` **después** de `padre recargas=1`, nunca de vuelta a 0.
3. Rompe y comprueba: pon la versión del Ejemplo 4 y compila. Debes ver: `cannot use instance member 'inicio' within property initializer`. Devuelve el `@State` con valor fijo.

**Si no ves eso:** si el registro sale vacío, aumenta el tiempo de `esperar()`: la ventana oculta necesita un instante para construirse. Si ves `no such module 'SwiftUI'`, compila en macOS con Xcode (`xcode-select -p` debe apuntar a Xcode).

### Tema 2: @Binding: editar el estado de otra vista · Básico · 40 min

#### Explicación

Una pantalla tiene un interruptor «Ruta activa», y ese interruptor vive en una vista aparte. El estado pertenece a la pantalla (el padre), pero el interruptor (el hijo) tiene que poder cambiarlo.

**Para qué sirve:** `@Binding` le da a una vista hija un **permiso de lectura y escritura** sobre el estado de otra, sin copiarlo.

**Cómo se hace:** el padre guarda `@State private var activa = false` y le pasa `$activa` (con el signo `$`) al hijo. El hijo declara `@Binding var activa: Bool` y lo usa como una variable normal.

**Por qué funciona:** `$activa` no es el valor: es un `Binding`, un par «cómo leer / cómo escribir» que apunta al almacenamiento del padre. Cuando el hijo escribe, está escribiendo en el estado del padre, y SwiftUI evalúa de nuevo las vistas que lo leen.

#### Ejemplos

```animacion
ios02-binding
```

**Ejemplo 1 · El hijo cambia el estado del padre**

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct InterruptorRuta: View {
    @Binding var activa: Bool

    var body: some View {
        let _ = registrar("hijo activa=\(activa)")
        Text("Ruta")
            .onAppear { activa = true }
    }
}

struct PanelRuta: View {
    @State private var activa = false

    var body: some View {
        let _ = registrar("padre activa=\(activa)")
        InterruptorRuta(activa: $activa)
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ventana = montar(PanelRuta())
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
padre activa=false
hijo activa=false
padre activa=true
hijo activa=true
```

El hijo escribió `true` y el **padre** se evaluó con el valor nuevo: los dos comparten un único dato.

**Ejemplo 2 · Sin `Binding`: una copia que se desincroniza**

Si el hijo recibe el valor (sin `$`) y lo guarda en su propio `@State`, tiene una **copia**:

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct InterruptorCopia: View {
    @State private var activa: Bool

    init(activa: Bool) {
        _activa = State(initialValue: activa)
    }

    var body: some View {
        let _ = registrar("hijo activa=\(activa)")
        Text("Ruta")
            .onAppear { activa = true }
    }
}

struct PanelRuta: View {
    @State private var activa = false

    var body: some View {
        let _ = registrar("padre activa=\(activa)")
        InterruptorCopia(activa: activa)
    }
}
```

```bash
swift run -q 2>&1
```

```salida
padre activa=false
hijo activa=false
hijo activa=true
```

El hijo cambió a `true` y el padre **sigue en `false`**: son dos datos distintos. Este es el error clásico: pasar el valor donde hacía falta pasar el `Binding`.

**Ejemplo 3 · Un `Binding` a mano, y uno constante**

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

final class Caja {
    var valor = 5
}

let caja = Caja()
let manual = Binding(get: { caja.valor }, set: { caja.valor = $0 })
manual.wrappedValue = 9
print("la caja ahora vale:", caja.valor)

let fijo = Binding.constant(3)
fijo.wrappedValue = 8
print("el Binding constante sigue en:", fijo.wrappedValue)
```

```bash
swift run -q 2>&1
```

```salida
la caja ahora vale: 9
el Binding constante sigue en: 3
```

Un `Binding` es solo «una forma de leer» y «una forma de escribir». `Binding.constant` es para vistas previas y pruebas: ignora lo que se le escribe.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `$activa` | Entrega el permiso de leer **y** escribir | Se entrega solo una copia del valor |
| `@Binding var activa` | Recibe ese permiso en el hijo | El hijo no puede cambiar el dato del padre |
| `Binding(get:set:)` | Crea un permiso a medida sobre cualquier dato | Habría que guardar todo en `@State` |
| `Binding.constant(_)` | Un permiso de solo lectura para pruebas | Las vistas previas necesitarían un `@State` real |

**Ejemplo 4 · Un `@Binding` sin dueño no se puede crear**

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct InterruptorRuta: View {
    @Binding var activa: Bool

    var body: some View {
        Text("Ruta")
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let sinDueno = InterruptorRuta()
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "missing argument for parameter 'activa' in call" | sort -u
```

```salida
missing argument for parameter 'activa' in call
```

Un `@Binding` **siempre** necesita alguien que sea dueño del dato: el compilador te obliga a pasarlo.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `padre activa=false`, `hijo activa=false`, y luego ambos con `true`.
2. Ejecuta el Ejemplo 3. Debes ver: `la caja ahora vale: 9` y `el Binding constante sigue en: 3`.
3. Rompe y comprueba: en el Ejemplo 2 el padre nunca llega a `true`. Debes ver: `padre activa=false` una sola vez, mientras el hijo muestra `hijo activa=true`. Cambia `InterruptorCopia(activa: activa)` por un `@Binding` y pasa `$activa`.

**Si no ves eso:** si el registro sale vacío o incompleto, aumenta el tiempo de `esperar()`. Si `Binding(get:set:)` se queja de concurrencia, confirma que `Package.swift` usa `swift-tools-version: 6.0` y que el código está en `main.swift`.

### Tema 3: @Observable y @Bindable: un modelo compartido que avisa con precisión · Intermedio · 55 min

#### Explicación

La ruta tiene un conductor, un conteo de entregados y una lista de envíos que se usan en varias pantallas. Guardarlos en `@State` de una sola vista obliga a pasar `Binding` por todas partes. Hace falta un **modelo** compartido que cualquier vista pueda leer.

**Para qué sirve:** un modelo `@Observable` es una clase que SwiftUI vigila: cada vista se actualiza **solo** si cambia una propiedad que ella leyó.

**Cómo se hace:** se escribe `@Observable final class Ruta { var entregados = 0 ... }` y se pasa a las vistas como un parámetro normal. Para editar una propiedad con un `TextField` se usa `@Bindable`, que genera los `Binding` hacia las propiedades del modelo.

**Por qué funciona:** la macro `@Observable` reescribe cada propiedad para anotar quién la lee. Cuando una vista evalúa su `body`, SwiftUI recuerda qué propiedades tocó; solo esas, al cambiar, vuelven a evaluarla.

#### Ejemplos

```animacion
ios02-observable
```

**Ejemplo 1 · Un modelo y una vista que lo lee**

`ruta-estado/Sources/Modelo.swift`

```swift
import Observation

@Observable
@MainActor
final class Ruta {
    var entregados = 0
    var conductor = "Camila"
}
```

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct VistaEntregados: View {
    let ruta: Ruta

    var body: some View {
        let _ = registrar("body entregados=\(ruta.entregados)")
        Text("\(ruta.entregados)")
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ruta = Ruta()
let ventana = montar(VistaEntregados(ruta: ruta))
esperar()
ruta.entregados = 3
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
body entregados=0
body entregados=3
```

La vista no declaró nada especial: recibió la clase como un parámetro. Al leer `entregados` en `body`, SwiftUI la registró como dependencia, y se evaluó otra vez al cambiar.

**Ejemplo 2 · Precisión: solo se redibuja quien leyó lo que cambió**

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct VistaEntregados: View {
    let ruta: Ruta

    var body: some View {
        let _ = registrar("entregados evaluó body")
        Text("\(ruta.entregados)")
    }
}

struct VistaConductor: View {
    let ruta: Ruta

    var body: some View {
        let _ = registrar("conductor evaluó body")
        Text(ruta.conductor)
    }
}

struct PantallaRuta: View {
    let ruta: Ruta

    var body: some View {
        VStack {
            VistaEntregados(ruta: ruta)
            VistaConductor(ruta: ruta)
        }
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ruta = Ruta()
let ventana = montar(PantallaRuta(ruta: ruta))
esperar()
registrar("--- cambia conductor")
ruta.conductor = "Luis"
esperar()
registrar("--- cambia entregados")
ruta.entregados = 4
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
conductor evaluó body
entregados evaluó body
--- cambia conductor
conductor evaluó body
--- cambia entregados
entregados evaluó body
```

Al cambiar el conductor solo se evaluó `VistaConductor`; al cambiar los entregados, solo `VistaEntregados`. Con `ObservableObject` y `@Published` se redibujaban **todas** las vistas que observaban el objeto.

**Ejemplo 3 · Sin `@Observable` no hay aviso**

Si el modelo es una clase normal, los cambios ocurren pero SwiftUI no se entera:

`ruta-estado/Sources/Modelo.swift`

```swift
@MainActor
final class Ruta {
    var entregados = 0
    var conductor = "Camila"
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ruta = Ruta()
let ventana = montar(VistaEntregados(ruta: ruta))
esperar()
ruta.entregados = 3
esperar()
print("el modelo vale:", ruta.entregados)
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
el modelo vale: 3
entregados evaluó body
```

El dato cambió (vale 3) pero `body` se evaluó **una sola vez**: la pantalla se queda mostrando el valor viejo. Es el error silencioso más común al empezar.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Observable` | Hace que la clase avise qué propiedades se leen y cuáles cambian | La vista no se entera de los cambios |
| `@MainActor` | Garantiza que el modelo se toca desde el hilo de la interfaz | El compilador avisa de accesos desde otros hilos |
| `final class` | Un modelo con identidad: todas las vistas ven el mismo objeto | Con `struct` cada vista tendría su copia |
| `let ruta: Ruta` | Recibe el modelo como un parámetro normal | — |

**Ejemplo 4 · `@Bindable`: editar el modelo desde un campo de texto**

`ruta-estado/Sources/Modelo.swift`

```swift
import Observation

@Observable
@MainActor
final class Ruta {
    var entregados = 0
    var conductor = "Camila"
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ruta = Ruta()
let enlace = Bindable(ruta).conductor
enlace.wrappedValue = "Pedro"
print("el modelo ahora tiene:", ruta.conductor)
```

```bash
swift run -q 2>&1
```

```salida
el modelo ahora tiene: Pedro
```

`Bindable(ruta).conductor` es un `Binding<String>` hacia esa propiedad: justo lo que pide un `TextField`. En una vista se escribe `@Bindable var ruta: Ruta` y se usa `$ruta.conductor`.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `body entregados=0` y luego `body entregados=3`.
2. Ejecuta el Ejemplo 2. Debes ver: después de `--- cambia conductor` solo `conductor evaluó body`, y después de `--- cambia entregados` solo `entregados evaluó body`.
3. Rompe y comprueba: quita `@Observable` del modelo (Ejemplo 3). Debes ver: `el modelo vale: 3` pero **una sola** línea `entregados evaluó body`. Devuelve `@Observable`.

**Si no ves eso:** si ves `Cannot find 'Observable' in scope`, falta `import Observation` (o `import SwiftUI`) en `Modelo.swift`. Si ambas vistas se redibujan siempre, confirma que cada una lee **solo** la propiedad que muestra.

### Tema 4: @Environment y cuándo se redibuja una vista · Intermedio · 45 min

#### Explicación

El nombre de la zona de entrega («Bogotá») lo necesitan diez vistas, algunas a seis niveles de profundidad. Pasarlo como parámetro por cada nivel llena el código de datos que no usan.

**Para qué sirve:** `@Environment` entrega un dato **a todo el subárbol de vistas** sin pasarlo a mano por cada nivel, y deja cambiarlo para una rama concreta.

**Cómo se hace:** se declara un valor de entorno (con `@Entry`), se fija con `.environment(\.zona, "Cali")` en un contenedor, y cualquier vista dentro lo lee con `@Environment(\.zona) private var zona`. Para un modelo `@Observable` se usa `.environment(ruta)` y `@Environment(Ruta.self)`.

**Por qué funciona:** el entorno es un diccionario que SwiftUI pasa de padre a hijo. Cada vista ve el valor más cercano hacia arriba en el árbol, y cambiarlo en una rama no afecta a las demás.

#### Ejemplos

```animacion
ios02-environment
```

**Ejemplo 1 · Un valor de entorno propio**

`ruta-estado/Sources/Modelo.swift`

```swift
import SwiftUI

extension EnvironmentValues {
    @Entry var zona = "Bogotá"
}
```

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct EtiquetaZona: View {
    @Environment(\.zona) private var zona

    var body: some View {
        let _ = registrar("zona=\(zona)")
        Text(zona)
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ventana = montar(EtiquetaZona())
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
zona=Bogotá
```

Nadie pasó la zona: la vista la recibió de su entorno, con el valor por defecto.

**Ejemplo 2 · Cambiarlo para una rama**

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let arbol = VStack {
    EtiquetaZona()
    EtiquetaZona().environment(\.zona, "Cali")
}
let ventana = montar(arbol)
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
zona=Cali
zona=Bogotá
```

La primera etiqueta usa el valor por defecto y la segunda el de su rama. El cambio solo afecta a lo que está **dentro** de esa vista.

**Ejemplo 3 · Un modelo `@Observable` por el entorno**

`ruta-estado/Sources/Modelo.swift`

```swift
import SwiftUI
import Observation

extension EnvironmentValues {
    @Entry var zona = "Bogotá"
}

@Observable
@MainActor
final class Ruta {
    var entregados = 0
}
```

`ruta-estado/Sources/Vistas.swift`

```swift
import SwiftUI

struct ResumenRuta: View {
    @Environment(Ruta.self) private var ruta

    var body: some View {
        let _ = registrar("resumen entregados=\(ruta.entregados)")
        Text("\(ruta.entregados)")
    }
}
```

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ruta = Ruta()
let ventana = montar(ResumenRuta().environment(ruta))
esperar()
ruta.entregados = 7
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
resumen entregados=0
resumen entregados=7
```

La vista pide `Ruta.self` al entorno y se actualiza al cambiar `entregados`, como con un parámetro, pero sin que nadie en medio tenga que pasarlo.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Entry var zona` | Declara un valor de entorno con su valor por defecto | Habría que escribir la clave de entorno a mano |
| `.environment(\.zona, "Cali")` | Cambia el valor para esa rama | Todas las vistas usan el valor por defecto |
| `@Environment(\.zona)` | Lee el valor más cercano hacia arriba | La vista necesita recibir la zona como parámetro |
| `.environment(ruta)` | Pone un modelo `@Observable` en el entorno | `@Environment(Ruta.self)` no encuentra nada |

**Ejemplo 4 · Olvidar poner el modelo: falla al ejecutar**

`ruta-estado/Sources/main.swift`

```swift
import SwiftUI

let ventana = montar(ResumenRuta())
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1 | grep -o "No Observable object of type Ruta found" | sort -u
```

```salida
No Observable object of type Ruta found
```

A diferencia de un parámetro faltante, esto **no falla al compilar**: el compilador no puede saber qué hay en el entorno. La app se cierra al mostrar la vista. Por eso los modelos en el entorno se ponen una vez, arriba del todo, y las vistas previas necesitan su propio `.environment(...)`.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `zona=Bogotá`.
2. Ejecuta el Ejemplo 2. Debes ver: una línea `zona=Bogotá` y otra `zona=Cali`, una por etiqueta.
3. Rompe y comprueba: ejecuta el Ejemplo 4, sin `.environment(ruta)`. Debes ver: `No Observable object of type Ruta found`. Devuelve `.environment(ruta)`.

**Si no ves eso:** si el Ejemplo 4 no muestra el mensaje, quita el `| grep` y lee la salida completa: el texto puede variar un poco entre versiones de Xcode. Si `@Entry` no se reconoce, necesitas Xcode 16 o posterior.

**Para ir más allá:** [Gestión de estado y datos en SwiftUI](https://developer.apple.com/documentation/swiftui/managing-model-data-in-your-app) · [Migrar de ObservableObject a @Observable](https://developer.apple.com/documentation/swiftui/migrating-from-the-observable-object-protocol-to-the-observable-macro)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io2-state
pregunta: ¿Qué property wrapper guarda estado local de una vista y la repinta al cambiar?
texto: @State
texto: State
pista: El estado "fuente de verdad" local.
paso: Una variable normal no repinta la vista al cambiar.
paso: @State hace que SwiftUI reconstruya la vista cuando cambia.
```

```practica
id: io2-binding
pregunta: Para que una subvista LEA y ESCRIBA un estado que vive en la vista padre, se pasa un...
texto: @Binding
texto: Binding
pista: Un "enlace" de doble vía al estado del padre.
paso: @State es dueño del valor en el padre.
paso: @Binding da a la hija una referencia para leerlo y modificarlo.
```
