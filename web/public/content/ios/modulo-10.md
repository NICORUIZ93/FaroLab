# Módulo 10: Rendimiento y accesibilidad

**Objetivo:** medir antes de optimizar (reloj, `measure` y comprobar que lo «optimizado» sigue dando el mismo resultado) y construir interfaces que se pueden usar con VoiceOver, con texto grande y en modo oscuro, comprobando con pruebas reales en el simulador de iPhone lo que se puede comprobar, y diciendo con claridad lo que solo se puede revisar con las herramientas de Apple a mano.

**Vienes de:** [Módulo 9: Pruebas automatizadas](/curso/ios/9).

**Sigues con:** [Módulo 11: Publicación en App Store](/curso/ios/11).

**Punto de partida:** los Módulos 0 a 9 y un Mac con Xcode 16 o posterior que tenga un simulador de iPhone instalado (`xcrun simctl list devices available`). El Tema 1 corre con `swift test` en el Mac; los Temas 2 a 4 corren con `xcodebuild test` en el simulador, porque Dynamic Type y el modo oscuro no se comportan igual en macOS.

**Para practicar:** dos paquetes nuevos dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`: `ruta-medicion` (Tema 1) y `ruta-ios` (Temas 2 a 4).

## Aprende construyendo

### Tema 1: Medir antes de optimizar: reloj y `measure` · Aplicación · 45 min

#### Explicación

![Rendimiento y accesibilidad en iOS: presupuesto de 16 ms por cuadro, Instruments, VoiceOver y Dynamic Type](/content/figures/sw-editorial/ios-m10-rendimiento-a11y.svg)

«Esto debe de ser lento» es una opinión; el reloj es un dato. Optimizar sin medir cambia código que funcionaba para arreglar algo que no era el problema, y a veces lo rompe.

**Para qué sirve:** saber **cuánto** cuesta algo, comprobar que una versión «mejorada» de verdad lo es, y asegurarse de que no cambió el resultado.

**Cómo se hace:** `ContinuousClock().measure { … }` devuelve cuánto tardó un bloque. En una prueba de XCTest, `measure { … }` repite el bloque varias veces y reporta el promedio; con `measure(metrics:)` mide también CPU y memoria. Antes de comparar tiempos, se comprueba que las dos versiones dan el **mismo resultado**.

**Por qué funciona:** un solo número puede ser ruido (otro programa, un arranque en frío); repetir y comparar contra otra versión del mismo código en la misma máquina es lo que da una conclusión fiable. Y una versión más rápida que da otro resultado no es una mejora.

#### Ejemplos

```animacion
ios10-medicion
```

**Ejemplo 1 · Dos versiones y una prueba de que dan lo mismo**

```bash
mkdir ruta-medicion
cd ruta-medicion
swift package init --type library --name Ruta > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-medicion/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-medicion",
    platforms: [.macOS(.v15)],
    targets: [
        .target(name: "Ruta"),
        .testTarget(name: "RutaTests", dependencies: ["Ruta"]),
    ]
)
```

`ruta-medicion/Sources/Ruta/Repetidas.swift`

```swift
/// Cuenta cuántas guías aparecen repetidas. Versión simple: busca en un arreglo.
public func guiasRepetidasLento(_ guias: [String]) -> Int {
    var vistas: [String] = []
    var repetidas = 0
    for guia in guias {
        if vistas.contains(guia) { repetidas += 1 } else { vistas.append(guia) }
    }
    return repetidas
}

/// La misma cuenta con un conjunto: buscar en él no recorre todo.
public func guiasRepetidasRapido(_ guias: [String]) -> Int {
    var vistas = Set<String>()
    var repetidas = 0
    for guia in guias {
        if !vistas.insert(guia).inserted { repetidas += 1 }
    }
    return repetidas
}
```

`ruta-medicion/Tests/RutaTests/RepetidasTests.swift`

```swift
import Testing
@testable import Ruta

/// 6000 guías, de las cuales 2000 se repiten.
let datos = (0..<6000).map { "EN-\($0 % 4000)" }

@Test func lasDosVersionesDanLoMismo() {
    // Garantiza equivalencia funcional antes de comparar rendimiento
    #expect(guiasRepetidasLento(datos) == guiasRepetidasRapido(datos))
    #expect(guiasRepetidasRapido(datos) == 2000)
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 1 test in 0 suites passed
```

Antes de medir cuál es más rápida, la prueba confirmó que **las dos** cuentan 2000 repetidas.

**Ejemplo 2 · Medir con el reloj**

`ruta-medicion/Tests/RutaTests/RepetidasTests.swift`

```swift
import Testing
@testable import Ruta

let datos = (0..<6000).map { "EN-\($0 % 4000)" }

@Test func lasDosVersionesDanLoMismo() {
    // Garantiza equivalencia funcional antes de comparar rendimiento
    #expect(guiasRepetidasLento(datos) == guiasRepetidasRapido(datos))
    #expect(guiasRepetidasRapido(datos) == 2000)
}

@Test func elConjuntoEsMuchoMasRapido() {
    let reloj = ContinuousClock()
    let lento = reloj.measure { _ = guiasRepetidasLento(datos) }
    let rapido = reloj.measure { _ = guiasRepetidasRapido(datos) }
    #expect(lento > rapido * 10, "lento: \(lento) · rápido: \(rapido)")
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 2 tests in 0 suites passed
```

La versión con conjunto fue **más de 10 veces** más rápida en esta máquina. La prueba no imprime los tiempos exactos porque cambian de una ejecución a otra; lo que se conserva es la conclusión, con un margen amplio.

**Ejemplo 3 · `measure` de XCTest y sus métricas**

`ruta-medicion/Tests/RutaTests/RendimientoTests.swift`

```swift
import XCTest
@testable import Ruta

final class RendimientoTests: XCTestCase {
    func testMedirElTiempo() {
        // measure repite el bloque y calcula línea base para detectar regresiones de rendimiento entre cambios.
        measure {
            _ = guiasRepetidasLento(datos)
        }
    }

    func testMedirTiempoCpuYMemoria() {
        // Separar reloj, CPU y memoria evita confundir una mejora de velocidad con un pico de consumo.
        measure(metrics: [XCTClockMetric(), XCTCPUMetric(), XCTMemoryMetric()]) {
            _ = guiasRepetidasLento(datos)
        }
    }
}
```

```bash
swift test --filter RendimientoTests 2>&1 | grep -o "measured \[[A-Za-z ,()]*\]" | sort -u
```

```salida
measured [Clock Monotonic Time, s]
measured [CPU Cycles, kC]
measured [CPU Instructions Retired, kI]
measured [CPU Time, s]
measured [Memory Peak Physical, kB]
measured [Memory Physical, kB]
measured [Time, seconds]
```

`measure` ejecutó el bloque varias veces y reportó cada métrica pedida. Los promedios cambian en cada máquina, por eso aquí solo se muestra **qué** se midió; en Xcode se puede fijar una línea base y que la prueba falle si el tiempo empeora.

- **`ContinuousClock().measure`:** cuánto tardó un bloque.

**Ejemplo 4 · Una «optimización» que cambió el resultado**

`ruta-medicion/Sources/Ruta/Repetidas.swift`

```swift
public func guiasRepetidasLento(_ guias: [String]) -> Int {
    var vistas: [String] = []
    var repetidas = 0
    for guia in guias {
        if vistas.contains(guia) { repetidas += 1 } else { vistas.append(guia) }
    }
    return repetidas
}

/// «Optimizada» con un error: cuenta las guías nuevas en vez de las repetidas.
public func guiasRepetidasRapido(_ guias: [String]) -> Int {
    var vistas = Set<String>()
    var repetidas = 0
    for guia in guias {
        if vistas.insert(guia).inserted { repetidas += 1 }
    }
    return repetidas
}
```

```bash
swift test --filter lasDosVersionesDanLoMismo 2>&1 | grep -o "Expectation failed: .*\|↳   guiasRepetidas[A-Za-z]*(datos) → [0-9]*" | sort -u
```

```salida
↳   guiasRepetidasLento(datos) → 2000
↳   guiasRepetidasRapido(datos) → 4000
Expectation failed: guiasRepetidasLento(datos) == guiasRepetidasRapido(datos)
Expectation failed: guiasRepetidasRapido(datos) == 2000
```

La versión «rápida» habría ganado la comparación de tiempos: devuelve más pronto porque hace otra cuenta. La prueba de igualdad la detuvo antes de que nadie celebrara. Por eso se comprueba el resultado **primero** y el tiempo después.

#### Comprueba que funciona

1. Rompe y comprueba: pon el Ejemplo 4 y ejecuta la prueba de igualdad. Debes ver: un fallo que compara 2000 con 4000, el valor de las dos cuentas. Restaura la versión correcta.

**Si no ves eso:** si el Ejemplo 2 falla con tiempos parecidos, el Mac estaba ocupado: repite la ejecución sin otros programas pesados. Si `measure` no imprime nada, filtra con `--filter RendimientoTests` como arriba.

### Tema 2: VoiceOver: etiquetas, elementos combinados y cómo comprobarlos · Aplicación · 45 min

#### Explicación

VoiceOver lee la pantalla en voz alta. Si un botón solo tiene un ícono, dice «botón»; si cada fila tiene cuatro elementos sueltos, hay que recorrer cuatro para entender un envío.

**Para qué sirve:** que una persona que no ve la pantalla entienda cada elemento y avance rápido.

**Cómo se hace:** a cada ícono decorativo se le pone `.accessibilityHidden(true)`; a una fila se le da **un solo elemento** con `.accessibilityElement(children: .ignore)` o `.combine`, una etiqueta que resume (`.accessibilityLabel`) y el rasgo que corresponde (`.accessibilityAddTraits(.isButton)`). El texto de la etiqueta se escribe en una **función**, que sí se puede probar.

**Por qué funciona:** SwiftUI construye el árbol de accesibilidad a partir de esos modificadores. Lo que decide el texto que VoiceOver leerá está en una cadena que tu código calcula; esa parte se prueba como cualquier función. Lo que **no** se puede comprobar desde una prueba unitaria es el árbol mismo: eso se revisa con VoiceOver o con el Inspector de Accesibilidad de Xcode.

#### Ejemplos

```animacion
ios10-voiceover
```

**Ejemplo 1 · Crear el paquete de iPhone y probar el texto de la etiqueta**

```bash
cd ..
mkdir ruta-ios
cd ruta-ios
xcrun simctl list devices available 2>&1 | grep -c "iPhone 17 (" || true
```

```salida
1
```

`ruta-ios/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Ruta",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "Ruta", targets: ["Ruta"])],
    targets: [
        .target(name: "Ruta"),
        .testTarget(name: "RutaTests", dependencies: ["Ruta"]),
    ]
)
```

`ruta-ios/Sources/Ruta/Accesibilidad.swift`

```swift
/// El texto que VoiceOver leerá para un envío.
public func descripcionAccesible(guia: String, destinatario: String, fragil: Bool, entregado: Bool) -> String {
    var partes = ["Envío \(guia)", "para \(destinatario)"]
    if fragil { partes.append("frágil") }
    partes.append(entregado ? "entregado" : "pendiente")
    return partes.joined(separator: ", ")
}
```

`ruta-ios/Tests/RutaTests/Registro.swift`

```swift
import Foundation

/// Las pruebas del simulador anotan lo que miden en un archivo del paquete, para poder leerlo desde la terminal.
enum Registro {
    nonisolated(unsafe) static var lineas: [String] = []

    static func reiniciar() { lineas = [] }
    static func anotar(_ linea: String) { lineas.append(linea) }

    static func guardar(_ nombre: String, archivo: String = #filePath) {
        let raiz = URL(fileURLWithPath: archivo)
            .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
        try? lineas.joined(separator: "\n")
            .write(to: raiz.appendingPathComponent("salida-\(nombre).txt"), atomically: true, encoding: .utf8)
    }
}
```

`ruta-ios/Tests/RutaTests/EtiquetasTests.swift`

```swift
import XCTest
@testable import Ruta

final class EtiquetasTests: XCTestCase {
    func testDescripciones() {
        Registro.reiniciar()
        // Se ejercitan las combinaciones de frágil y entregado porque cada bandera altera lo que lee VoiceOver.
        Registro.anotar(descripcionAccesible(guia: "EN-4471", destinatario: "Marta Rey", fragil: true, entregado: false))
        Registro.anotar(descripcionAccesible(guia: "EN-4472", destinatario: "Luis Pardo", fragil: false, entregado: false))
        Registro.anotar(descripcionAccesible(guia: "EN-4473", destinatario: "Sara Paz", fragil: false, entregado: true))
        Registro.guardar("etiquetas")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/EtiquetasTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-etiquetas.txt
```

```salida
** TEST SUCCEEDED **
Envío EN-4471, para Marta Rey, frágil, pendiente
Envío EN-4472, para Luis Pardo, pendiente
Envío EN-4473, para Sara Paz, entregado
```

**Nombres que aparecen aquí por primera vez:**

- `cat`: muestra el contenido de un archivo.

La primera línea de la salida es el resultado de `xcodebuild`; las siguientes, lo que la prueba anotó en el simulador. El texto que VoiceOver leerá se puede revisar en una prueba.

**Ejemplo 2 · La fila con un solo elemento**

`ruta-ios/Sources/Ruta/FilaEnvio.swift`

```swift
import SwiftUI

public struct FilaEnvio: View {
    let guia: String
    let destinatario: String
    let fragil: Bool
    let entregado: Bool

    public init(guia: String, destinatario: String, fragil: Bool, entregado: Bool) {
        self.guia = guia
        self.destinatario = destinatario
        self.fragil = fragil
        self.entregado = entregado
    }

    public var body: some View {
        HStack {
            Image(systemName: entregado ? "checkmark.circle.fill" : "circle")
                // Los íconos decorativos se ocultan para que VoiceOver no repita símbolos junto a la etiqueta unificada.
                .accessibilityHidden(true)
            VStack(alignment: .leading) {
                Text(guia).font(.headline)
                Text(destinatario)
            }
            Spacer()
            if fragil {
                Image(systemName: "exclamationmark.triangle")
                    .accessibilityHidden(true)
            }
        }
        // Agrupar la fila evita que el usuario deslice por cada Text por separado y anuncia una sola acción clara.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(descripcionAccesible(guia: guia, destinatario: destinatario, fragil: fragil, entregado: entregado))
        .accessibilityAddTraits(.isButton)
    }
}
```

`ruta-ios/Tests/RutaTests/ArbolTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class ArbolTests: XCTestCase {
    func testElArbolNoSeVeDesdeUnaPruebaUnitaria() {
        Registro.reiniciar()
        let anfitrion = UIHostingController(rootView: FilaEnvio(guia: "EN-4471", destinatario: "Marta Rey", fragil: true, entregado: false))
        let ventana = UIWindow(frame: CGRect(x: 0, y: 0, width: 400, height: 200))
        ventana.rootViewController = anfitrion
        // Montar en UIWindow y avanzar el RunLoop fuerza el render real; aun así el árbol de accesibilidad queda fuera en unit tests.
        ventana.makeKeyAndVisible()
        anfitrion.view.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(0.5))

        Registro.anotar("la fila se dibuja: \(anfitrion.view.bounds.height > 0)")
        Registro.anotar("elementos de accesibilidad que ve la prueba: \(anfitrion.view.accessibilityElementCount())")
        Registro.guardar("arbol")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ArbolTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-arbol.txt
```

```salida
** TEST SUCCEEDED **
la fila se dibuja: true
elementos de accesibilidad que ve la prueba: 0
```

La fila compila y se dibuja, pero **la prueba no ve ningún elemento de accesibilidad**: el árbol de SwiftUI solo se construye cuando hay algo que lo consulta (VoiceOver o el Inspector). Es un límite real de las pruebas unitarias, no un fallo de la fila.

Para revisarla de verdad, en Xcode se abre el **Inspector de Accesibilidad** (menú Xcode ▸ Open Developer Tool ▸ Accessibility Inspector), se apunta al simulador y se comprueba que la fila aparece como **un** elemento con la etiqueta de arriba. Esa revisión es manual: esta lección no la ejecutó.

**Ejemplo 3 · Un cambio que borra una palabra importante**

`ruta-ios/Sources/Ruta/Accesibilidad.swift`

```swift
/// Con un error: olvida decir que es frágil.
public func descripcionAccesible(guia: String, destinatario: String, fragil: Bool, entregado: Bool) -> String {
    var partes = ["Envío \(guia)", "para \(destinatario)"]
    partes.append(entregado ? "entregado" : "pendiente")
    return partes.joined(separator: ", ")
}
```

`ruta-ios/Tests/RutaTests/EtiquetasTests.swift`

```swift
import XCTest
@testable import Ruta

final class EtiquetasTests: XCTestCase {
    func testUnFragilLoDice() {
        // Probar la función pura protege la redacción de VoiceOver sin depender de pruebas de interfaz lentas.
        XCTAssertEqual(
            descripcionAccesible(guia: "EN-4471", destinatario: "Marta Rey", fragil: true, entregado: false),
            "Envío EN-4471, para Marta Rey, frágil, pendiente"
        )
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/EtiquetasTests 2>&1 | grep -o "XCTAssertEqual failed: .*\|\*\* TEST [A-Z]* \*\*" | sort -u
```

```salida
** TEST FAILED **
XCTAssertEqual failed: ("Envío EN-4471, para Marta Rey, pendiente") is not equal to ("Envío EN-4471, para Marta Rey, frágil, pendiente")
```

Para una persona que ve, el cambio es invisible; para quien usa VoiceOver, un paquete frágil dejó de decir que lo es. Una prueba sobre el texto lo detecta sin simulador y sin voz. Restaura la función correcta del Ejemplo 1.

#### Comprueba que funciona

1. Rompe y comprueba: pon el Ejemplo 3. Debes ver: `** TEST FAILED **` y un `XCTAssertEqual failed` con las dos descripciones, sin la palabra «frágil» en la obtenida.

**Si no ves eso:** si `xcodebuild` no encuentra el destino, lista los simuladores con `xcrun simctl list devices available` y cambia `iPhone 17` por uno que exista. La primera ejecución tarda más porque arranca el simulador.

### Tema 3: Dynamic Type: un diseño que crece con el texto · Aplicación · 40 min

#### Explicación

Mucha gente aumenta el tamaño del texto del sistema. Una pantalla con alturas fijas deja de leerse: el texto se corta o se sale.

**Para qué sirve:** que el diseño siga siendo legible desde el texto más pequeño hasta los tamaños de accesibilidad.

**Cómo se hace:** el texto con fuentes del sistema (`.font(.body)`) ya crece solo. Lo que hay que cuidar es lo que no crece: **alturas fijas** (que recortan), íconos de tamaño fijo (que se quedan chicos junto a texto grande) y filas que no caben de lado. Para eso se usan `@ScaledMetric`, `dynamicTypeSize(...)` para poner un tope y `@Environment(\.dynamicTypeSize)` para cambiar la disposición.

**Por qué funciona:** el tamaño elegido llega a la vista por el entorno (`dynamicTypeSize`) y el texto y `@ScaledMetric` lo leen de ahí. Si probamos con `ImageRenderer` en el simulador y cambiamos ese valor del entorno, se mide qué ocurre en cada tamaño sin tocar los ajustes del teléfono.

#### Ejemplos

```animacion
ios10-dynamic-type
```

**Ejemplo 1 · El texto crece solo**

`ruta-ios/Sources/Ruta/Direccion.swift`

```swift
import SwiftUI

public struct Direccion: View {
    public init() {}

    public var body: some View {
        Text("EN-4472 · Luis Pardo · Calle 45 # 12-30")
            .frame(width: 200)
    }
}
```

`ruta-ios/Tests/RutaTests/Medidas.swift`

```swift
import SwiftUI

@MainActor
func alto<V: View>(_ vista: V) -> Int {
    let renderizador = ImageRenderer(content: vista)
    // scale = 1 devuelve píxeles equivalentes a puntos lógicos, independiente de la densidad de la pantalla.
    renderizador.scale = 1
    return Int(renderizador.uiImage?.size.height ?? 0)
}
```

`ruta-ios/Tests/RutaTests/DinamicoTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class DinamicoTests: XCTestCase {
    func testElTextoCrece() {
        Registro.reiniciar()
        // Se recorren extremos de Dynamic Type para confirmar que la vista realmente responde al ajuste de accesibilidad.
        for tamano in [DynamicTypeSize.xSmall, .large, .xxxLarge, .accessibility3] {
            Registro.anotar("\(tamano): alto \(alto(Direccion().environment(\.dynamicTypeSize, tamano)))")
        }
        Registro.guardar("texto-crece")
    }
}
```

```bash
rm Tests/RutaTests/EtiquetasTests.swift Tests/RutaTests/ArbolTests.swift
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/DinamicoTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-texto-crece.txt
```

```salida
** TEST SUCCEEDED **
xSmall: alto 36
large: alto 43
xxxLarge: alto 86
accessibility3: alto 192
```

La misma vista, sin cambiar una línea, pasó de ocupar unas pocas decenas de puntos de alto a más de cinco veces eso en el tamaño más grande de accesibilidad. Si algo alrededor tiene altura fija, algo se va a cortar.

**Ejemplo 2 · Una altura fija recorta el texto**

`ruta-ios/Sources/Ruta/Direccion.swift`

```swift
import SwiftUI

public struct Direccion: View {
    public init() {}

    public var body: some View {
        Text("EN-4472 · Luis Pardo · Calle 45 # 12-30")
            .frame(width: 200)
    }
}

/// Con un error: una altura fija de 40 puntos.
public struct DireccionRecortada: View {
    public init() {}

    public var body: some View {
        Text("EN-4472 · Luis Pardo · Calle 45 # 12-30")
            .frame(width: 200, height: 40)
    }
}
```

`ruta-ios/Tests/RutaTests/DinamicoTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class DinamicoTests: XCTestCase {
    func testLaAlturaFijaRecorta() {
        Registro.reiniciar()
        let grande = DynamicTypeSize.accessibility3
        // Comparar contra la versión sin altura fija evidencia el recorte que ocurre en tamaños de accesibilidad.
        let necesario = alto(Direccion().environment(\.dynamicTypeSize, grande))
        let fija = alto(DireccionRecortada().environment(\.dynamicTypeSize, grande))
        Registro.anotar("alto que necesita el texto en \(grande): \(necesario)")
        Registro.anotar("alto de la vista con frame(height: 40): \(fija)")
        Registro.anotar("el texto cabe: \(fija >= necesario)")
        Registro.guardar("altura-fija")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/DinamicoTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-altura-fija.txt
```

```salida
** TEST SUCCEEDED **
alto que necesita el texto en accessibility3: 192
alto de la vista con frame(height: 40): 40
el texto cabe: false
```

La vista con `frame(height: 40)` se queda en 40 puntos mientras el texto necesita mucho más: el resto se corta. La prueba pasa aunque el diseño esté roto, así que lo que se mira es la última línea de la salida.

**Ejemplo 3 · Poner un tope y escalar los íconos**

`ruta-ios/Sources/Ruta/Direccion.swift`

```swift
import SwiftUI

public struct Direccion: View {
    public init() {}

    public var body: some View {
        Text("EN-4472 · Luis Pardo · Calle 45 # 12-30")
            .frame(width: 200)
    }
}

/// Con tope: el texto crece hasta xxxLarge y ahí se queda.
public struct DireccionConTope: View {
    public init() {}

    public var body: some View {
        Text("EN-4472 · Luis Pardo · Calle 45 # 12-30")
            .frame(width: 200)
            .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
    }
}

/// Un cuadro que crece con el texto en vez de quedarse fijo.
public struct Insignia: View {
    @ScaledMetric(relativeTo: .body) private var lado = 20.0

    public init() {}

    public var body: some View {
        Color.red.frame(width: lado, height: lado)
    }
}
```

`ruta-ios/Tests/RutaTests/DinamicoTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class DinamicoTests: XCTestCase {
    func testTopeYEscala() {
        Registro.reiniciar()
        // Verificar xxxLarge frente a accessibility3 comprueba que el tope frene el desbordamiento sin congelar tamaños normales.
        let tope = alto(DireccionConTope().environment(\.dynamicTypeSize, .xxxLarge))
        let masGrande = alto(DireccionConTope().environment(\.dynamicTypeSize, .accessibility3))
        Registro.anotar("con tope, en xxxLarge y en accessibility3 el alto es el mismo: \(tope == masGrande)")
        for tamano in [DynamicTypeSize.large, .accessibility3] {
            Registro.anotar("insignia en \(tamano): \(alto(Insignia().environment(\.dynamicTypeSize, tamano))) puntos")
        }
        Registro.guardar("tope-escala")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/DinamicoTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-tope-escala.txt
```

```salida
** TEST SUCCEEDED **
con tope, en xxxLarge y en accessibility3 el alto es el mismo: true
insignia en large: 20 puntos
insignia en accessibility3: 44 puntos
```

El tope funciona: pasado `xxxLarge` el texto ya no crece. Pero un tope también le quita ayuda a quien la necesita: se usa solo donde un tamaño mayor rompería la pantalla. `@ScaledMetric` hizo crecer el cuadro junto con el texto.

**Ejemplo 4 · Medir antes de cambiar la disposición**

`ruta-ios/Sources/Ruta/FilaAdaptable.swift`

```swift
import SwiftUI

public struct FilaAdaptable: View {
    @Environment(\.dynamicTypeSize) private var tamano
    let apilarEnTamanosGrandes: Bool

    public init(apilarEnTamanosGrandes: Bool) {
        self.apilarEnTamanosGrandes = apilarEnTamanosGrandes
    }

    public var body: some View {
        let icono = Image(systemName: "shippingbox")
        let texto = Text("EN-4472 · Luis Pardo · Calle 45 # 12-30")
        Group {
            if apilarEnTamanosGrandes && tamano.isAccessibilitySize {
                VStack(alignment: .leading) { icono; texto }
            } else {
                HStack { icono; texto }
            }
        }
        .frame(width: 260, alignment: .leading)
    }
}
```

`ruta-ios/Tests/RutaTests/DinamicoTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class DinamicoTests: XCTestCase {
    func testLaDisposicionSeAdapta() {
        Registro.reiniciar()
        let grande = DynamicTypeSize.accessibility3
        // En tamaños grandes, apilar verticalmente evita columnas estrechas que multiplican los saltos de línea.
        let lado = alto(FilaAdaptable(apilarEnTamanosGrandes: false).environment(\.dynamicTypeSize, grande))
        let apilada = alto(FilaAdaptable(apilarEnTamanosGrandes: true).environment(\.dynamicTypeSize, grande))
        Registro.anotar("en \(grande), icono y texto lado a lado: \(lado) puntos de alto")
        Registro.anotar("en \(grande), apilados: \(apilada) puntos de alto")
        Registro.anotar("apilar ahorra altura: \(apilada < lado)")
        Registro.guardar("disposicion")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/DinamicoTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-disposicion.txt
```

```salida
** TEST SUCCEEDED **
en accessibility3, icono y texto lado a lado: 192 puntos de alto
en accessibility3, apilados: 194 puntos de alto
apilar ahorra altura: false
```

Aquí la medición **desmintió** la intuición: en 260 puntos de ancho, apilar el ícono sobre el texto no ahorró altura (194 contra 192). Antes de complicar una pantalla con dos disposiciones, se mide; esta fila no lo necesita. La técnica (`isAccessibilitySize`) sirve cuando el ancho sí falta, por ejemplo con dos columnas de texto o botones lado a lado, y se justifica solo después de medir.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 2. Debes ver: `el texto cabe: false`, con la vista de altura fija en 40 puntos.

**Si no ves eso:** si las alturas son todas iguales, estás corriendo la prueba en macOS en vez del simulador: en macOS el tamaño dinámico no escala el texto, por eso estos ejemplos usan `xcodebuild` con un iPhone. Si `uiImage` es nulo, la prueba no corre en el hilo principal: marca la clase `@MainActor`.

### Tema 4: Contraste, modo oscuro y las guías de interfaz de Apple · Aplicación · 40 min

#### Explicación

Un gris claro sobre blanco se ve elegante y casi no se lee. Un color fijo que se veía bien en modo claro puede desaparecer en el oscuro.

**Para qué sirve:** que el texto se pueda leer con luz fuerte, con poca vista y en los dos modos, y que lo que se toca sea fácil de tocar.

**Cómo se hace:** el contraste se mide con la fórmula de las Pautas de Accesibilidad para el Contenido Web (WCAG): una razón de luminancias entre el texto y el fondo; el mínimo recomendado para texto normal es **4,5 a 1**. Se usan colores **semánticos** (`.primary`, `.secondary`, `Color(.systemBackground)`) que cambian con el modo, y se comprueba con una captura en cada modo. Las guías de interfaz de Apple recomiendan áreas táctiles de al menos **44 × 44 puntos**.

**Por qué funciona:** la razón de contraste es un número que se calcula de los colores reales; si se leen del dibujo, se mide lo que la persona verá y no lo que el código dice. Y una prueba que renderiza en los dos modos detecta el color fijo que solo funciona en uno.

#### Ejemplos

```animacion
ios10-contraste
```

**Ejemplo 1 · La fórmula del contraste**

`ruta-ios/Sources/Ruta/Contraste.swift`

```swift
import Foundation

public struct RGB: Equatable, Sendable {
    public let r: Double
    public let g: Double
    public let b: Double

    public init(_ r: Double, _ g: Double, _ b: Double) {
        self.r = r
        self.g = g
        self.b = b
    }
}

/// Luminancia relativa según WCAG.
public func luminancia(_ color: RGB) -> Double {
    func lineal(_ v: Double) -> Double {
        v <= 0.03928 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * lineal(color.r) + 0.7152 * lineal(color.g) + 0.0722 * lineal(color.b)
}

/// Razón de contraste entre dos colores: de 1 (iguales) a 21 (negro sobre blanco).
public func contraste(_ a: RGB, _ b: RGB) -> Double {
    let la = luminancia(a)
    let lb = luminancia(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
}
```

`ruta-ios/Tests/RutaTests/ContrasteTests.swift`

```swift
import XCTest
@testable import Ruta

final class ContrasteTests: XCTestCase {
    func testLaFormula() {
        Registro.reiniciar()
        let blanco = RGB(1, 1, 1)
        let casos: [(String, RGB)] = [
            ("negro", RGB(0, 0, 0)),
            // #767676 y #777777 flanquean el umbral WCAG 4,5:1 sobre blanco para validar que la fórmula no tenga errores de redondeo.
            ("gris #767676", RGB(118 / 255, 118 / 255, 118 / 255)),
            ("gris #777777", RGB(119 / 255, 119 / 255, 119 / 255)),
            ("gris #AAAAAA", RGB(170 / 255, 170 / 255, 170 / 255)),
        ]
        for (nombre, color) in casos {
            let razon = contraste(color, blanco)
            Registro.anotar("\(nombre) sobre blanco: \(String(format: "%.2f", razon)) a 1 · cumple 4,5: \(razon >= 4.5)")
        }
        Registro.guardar("formula")
    }
}
```

```bash
rm Tests/RutaTests/DinamicoTests.swift
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ContrasteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-formula.txt
```

```salida
** TEST SUCCEEDED **
negro sobre blanco: 21.00 a 1 · cumple 4,5: true
gris #767676 sobre blanco: 4.54 a 1 · cumple 4,5: true
gris #777777 sobre blanco: 4.48 a 1 · cumple 4,5: false
gris #AAAAAA sobre blanco: 2.32 a 1 · cumple 4,5: false
```

Un gris solo un escalón más claro (`#777777` en vez de `#767676`) ya no llega a 4,5. A simple vista no se nota: la fórmula sí.

**Ejemplo 2 · Medir el contraste real en cada modo**

`ruta-ios/Tests/RutaTests/Medidas.swift`

```swift
import SwiftUI
@testable import Ruta

@MainActor
func alto<V: View>(_ vista: V) -> Int {
    let renderizador = ImageRenderer(content: vista)
    renderizador.scale = 1
    return Int(renderizador.uiImage?.size.height ?? 0)
}

/// Dibuja la vista y devuelve el color de fondo (esquina) y el del texto (el píxel más distinto del fondo).
@MainActor
func coloresDe<V: View>(_ vista: V) -> (fondo: RGB, texto: RGB)? {
    let renderizador = ImageRenderer(content: vista)
    renderizador.scale = 1
    guard let imagen = renderizador.uiImage?.cgImage else { return nil }
    let ancho = imagen.width
    let alto = imagen.height
    var bytes = [UInt8](repeating: 0, count: ancho * alto * 4)
    guard let contexto = CGContext(
        data: &bytes, width: ancho, height: alto, bitsPerComponent: 8, bytesPerRow: ancho * 4,
        space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return nil }
    contexto.draw(imagen, in: CGRect(x: 0, y: 0, width: ancho, height: alto))

    func color(_ i: Int) -> RGB { RGB(Double(bytes[i]) / 255, Double(bytes[i + 1]) / 255, Double(bytes[i + 2]) / 255) }
    let fondo = color(0)
    var mejor = fondo
    var mayor = 0.0
    for i in stride(from: 0, to: bytes.count, by: 4) {
        let c = color(i)
        let distancia = abs(c.r - fondo.r) + abs(c.g - fondo.g) + abs(c.b - fondo.b)
        if distancia > mayor { mayor = distancia; mejor = c }
    }
    return (fondo, mejor)
}
```

`ruta-ios/Tests/RutaTests/ContrasteTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class ContrasteTests: XCTestCase {
    func vista(_ color: some ShapeStyle) -> some View {
        Text("FRÁGIL")
            .font(.title)
            .fontWeight(.bold)
            .foregroundStyle(color)
            .padding()
            .background(Color(.systemBackground))
    }

    func testSemanticoEnLosDosModos() {
        Registro.reiniciar()
        for modo in [ColorScheme.light, .dark] {
            // Un color semántico cambia entre claro y oscuro; se miden ambos modos porque puede pasar en uno y fallar en otro.
            let v = vista(.secondary).environment(\.colorScheme, modo)
            guard let (fondo, texto) = coloresDe(v) else { continue }
            let razon = contraste(texto, fondo)
            Registro.anotar("\(modo) · fondo \(Int(fondo.r * 255)) · texto \(Int(texto.r * 255)) · contraste \(String(format: "%.1f", razon)) · cumple 4,5: \(razon >= 4.5)")
        }
        Registro.guardar("semantico")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ContrasteTests/testSemanticoEnLosDosModos 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-semantico.txt
```

```salida
** TEST SUCCEEDED **
light · fondo 255 · texto 138 · contraste 3.4 · cumple 4,5: false
dark · fondo 0 · texto 141 · contraste 6.4 · cumple 4,5: true
```

Se dibujó la misma vista en modo claro y en modo oscuro: el fondo y el texto **cambiaron solos** porque son colores semánticos, y se midió el contraste de lo que realmente salió en pantalla.

El resultado no es el que se esperaría: `.secondary` en modo claro dio 3,4 a 1, **por debajo** de 4,5 (y por encima de 3 a 1, el mínimo que WCAG pide para texto grande o en negrita), mientras que en modo oscuro dio 6,4. Un color semántico se adapta al modo, pero no garantiza el contraste: hay que medirlo.

**Ejemplo 3 · Un color fijo que solo sirve en un modo**

`ruta-ios/Tests/RutaTests/ContrasteTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class ContrasteTests: XCTestCase {
    func vista(_ color: some ShapeStyle) -> some View {
        Text("FRÁGIL")
            .font(.title)
            .fontWeight(.bold)
            .foregroundStyle(color)
            .padding()
            .background(Color(.systemBackground))
    }

    func testColorFijo() {
        Registro.reiniciar()
        // Un RGB fijo no se invierte en modo oscuro, por eso la prueba detecta la pérdida de legibilidad al cambiar de tema.
        let gris = Color(red: 0.35, green: 0.35, blue: 0.35)
        for modo in [ColorScheme.light, .dark] {
            let v = vista(gris).environment(\.colorScheme, modo)
            guard let (fondo, texto) = coloresDe(v) else { continue }
            let razon = contraste(texto, fondo)
            Registro.anotar("\(modo) · contraste \(String(format: "%.1f", razon)) · cumple 4,5: \(razon >= 4.5)")
        }
        Registro.guardar("fijo")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ContrasteTests/testColorFijo 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-fijo.txt
```

```salida
** TEST SUCCEEDED **
light · contraste 7.0 · cumple 4,5: true
dark · contraste 3.0 · cumple 4,5: false
```

El mismo gris pasa en modo claro y falla en el oscuro: sobre fondo casi negro, un gris oscuro desaparece. La prueba en los dos modos es lo que lo encuentra; mirar solo el modo claro, no.

**Ejemplo 4 · El área táctil de 44 puntos**

`ruta-ios/Tests/RutaTests/ContrasteTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class ContrasteTests: XCTestCase {
    func medida<V: View>(_ vista: V) -> String {
        let renderizador = ImageRenderer(content: vista)
        renderizador.scale = 1
        let tamano = renderizador.uiImage?.size ?? .zero
        return "\(Int(tamano.width)) × \(Int(tamano.height)) puntos"
    }

    func testAreaTactil() {
        Registro.reiniciar()
        let boton = Button { } label: { Image(systemName: "shippingbox") }
        Registro.anotar("botón con solo el ícono: \(medida(boton))")
        // Apple HIG exige al menos 44×44 pt de área táctil para evitar pulsaciones fallidas en íconos pequeños.
        Registro.anotar("con frame mínimo de 44: \(medida(boton.frame(minWidth: 44, minHeight: 44)))")
        Registro.guardar("area-tactil")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ContrasteTests/testAreaTactil 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-area-tactil.txt
```

```salida
** TEST SUCCEEDED **
botón con solo el ícono: 21 × 21 puntos
con frame mínimo de 44: 44 × 44 puntos
```

Un botón que solo envuelve un ícono mide lo que el ícono mide, menos de 44 puntos por lado; con `frame(minWidth: 44, minHeight: 44)` el área llega al mínimo recomendado por Apple. El valor 44 es una recomendación de las guías de Apple, no algo que esta prueba demuestre: lo que la prueba muestra es **cuánto mide tu botón**.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `cumple 4,5: true` en `light` y `cumple 4,5: false` en `dark`.

**Si no ves eso:** si las dos líneas del Ejemplo 2 son iguales, el modo no llegó a la vista: usa `.environment(\.colorScheme, modo)` sobre la vista completa. Si `coloresDe` devuelve nil, la imagen no se generó: la clase debe ser `@MainActor`.

**Para ir más allá:** [Accesibilidad en SwiftUI](https://developer.apple.com/documentation/swiftui/accessibility) · [Guías de interfaz: Accesibilidad](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [WCAG: razón de contraste](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)

### Tema 5: Localización e internacionalización con String Catalogs y Locale · Integración · 35 min

#### Explicación

Publicar una app en varios países no consiste solo en traducir textos: también cambian el separador decimal, el símbolo de moneda, el formato de fecha y las reglas de plurales. En Xcode moderno, los **String Catalogs** (`.xcstrings`) extraen automáticamente las cadenas de SwiftUI y gestionan plurales y variaciones por dispositivo.

Para números, fechas y monedas nunca concatenes símbolos a mano; usa `FormatStyle` con un `Locale` explícito, porque se adapta a cada región y se puede probar directamente con `swift test`.

#### Ejemplos

```animacion
ios10-localizacion
```

**Antes de empezar (una sola vez).** Este tema usa un paquete de práctica llamado `ruta-extra`. Créalo así y guarda dentro los archivos de abajo:

```bash
mkdir -p ruta-extra/Sources/RutaExtra ruta-extra/Tests/RutaExtraTests
cd ruta-extra
```

`Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "RutaExtra",
    platforms: [.macOS(.v14)],
    targets: [
        .target(name: "RutaExtra"),
        .testTarget(name: "RutaExtraTests", dependencies: ["RutaExtra"]),
    ]
)
```

`Sources/RutaExtra/Localizacion.swift`

```swift
import Foundation

public func formatearPrecio(_ monto: Decimal, moneda: String, localeId: String) -> String {
    monto.formatted(.currency(code: moneda).locale(Locale(identifier: localeId)))
}
```

`Tests/RutaExtraTests/LocalizacionTests.swift`

```swift
import Testing
import Foundation
@testable import RutaExtra

@Test func localizacionFormateaMonedaPorLocale() {
    let es = formatearPrecio(12500, moneda: "COP", localeId: "es_CO")
    let en = formatearPrecio(12500, moneda: "USD", localeId: "en_US")
    #expect(es.contains("12.500") || es.contains("12,500"))
    #expect(en.contains("$12,500.00"))
}
```

```bash
swift test --filter localizacionFormateaMonedaPorLocale
```

```salida
✔ Test localizacionFormateaMonedaPorLocale() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter localizacionFormateaMonedaPorLocale` y verifica que pasa.
2. **Rompe y comprueba · 2 min:** cambia `moneda: "USD"` por `moneda: "EUR"` en la prueba sin cambiar el `#expect(en.contains("$12,500.00"))` y repite `swift test`. Debe fallar al recibir `€12,500.00`.

**Si no ves eso:** el editor visual de `.xcstrings` solo está en Xcode; el formateo con `Locale` funciona en cualquier paquete Swift en macOS.

### Tema 6: Perfilado de CPU y memoria con Instruments (Time Profiler y Leaks) · Integración · 40 min

#### Explicación

Optimizar a ciegas suele empeorar el código sin arreglar la lentitud real. **Instruments** (incluido en Xcode y accesible por terminal con `xctrace`) ofrece dos plantillas esenciales: **Time Profiler** para encontrar qué función consume más CPU y **Leaks / Allocations** para cazar ciclos de retención en memoria.

Desde tu código Swift puedes marcar intervalos exactos con **`OSSignposter`** (`import os`) para que aparezcan etiquetados en la línea de tiempo de Instruments y medir cuánto baja el trabajo al cambiar un algoritmo cuadrático por un `Set`.

#### Ejemplos

```animacion
ios10-instruments
```

La interfaz gráfica de Instruments requiere abrir el proyecto en Xcode (`Product > Profile`); en terminal puedes probar la instrumentación con `OSSignposter` directamente con `swift test`.

Sigue en el paquete `ruta-extra` que creaste en el tema «Localización e internacionalización con String Catalogs y Locale», dentro de este módulo.

`Sources/RutaExtra/Rendimiento.swift`

```swift
import os

public func contarDuplicadosRapido(_ ids: [String]) -> Int {
    let signposter = OSSignposter(subsystem: "com.aurora.ruta", category: "rendimiento")
    let estado = signposter.beginInterval("contarDuplicados")
    defer { signposter.endInterval("contarDuplicados", estado) }
    var vistos = Set<String>()
    var duplicados = 0
    for id in ids {
        if !vistos.insert(id).inserted { duplicados += 1 }
    }
    return duplicados
}
```

`Tests/RutaExtraTests/RendimientoTests.swift`

```swift
import Testing
@testable import RutaExtra

@Test func instrumentsCuentaDuplicadosConSignposter() {
    #expect(contarDuplicadosRapido(["G1", "G2", "G1", "G3", "G2"]) == 2)
}
```

```bash
swift test --filter instrumentsCuentaDuplicadosConSignposter
```

```salida
✔ Test instrumentsCuentaDuplicadosConSignposter() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter instrumentsCuentaDuplicadosConSignposter` y confirma que pasa.
2. **Rompe y comprueba · 2 min:** pasa una lista sin repetidos `["G1", "G2", "G3"]` esperando `2` y ejecuta `swift test`. La aserción debe fallar indicando `0 == 2`.

**Si no ves eso:** para grabar trazas reales en macOS usa `xcrun xctrace record --template 'Time Profiler' --launch -- <binario>`; exige Xcode instalado.

## Autoevaluación del capítulo

```practica
id: io10-voiceover
pregunta: ¿Cuál es el lector de pantalla de iOS que tu app debe soportar?
texto: VoiceOver
pista: La "voz" que lee la pantalla.
paso: Personas con baja visión navegan por audio.
paso: VoiceOver lee los elementos; la app debe etiquetarlos bien.
```

```practica
id: io10-label
pregunta: Para que VoiceOver describa bien un botón de solo ícono, se usa...
opciones:
- Un color distinto
- [x] Una etiqueta de accesibilidad (accessibilityLabel)
- Una animación
- Nada
pista: El ícono solo no dice nada al lector.
paso: Un botón con solo un ícono no tiene texto que leer.
paso: accessibilityLabel le da una descripción para VoiceOver.
```
