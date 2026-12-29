# Módulo 13: SwiftUI avanzado — animación, diseño propio con `Layout` e interoperabilidad con UIKit

**Objetivo:** medir una animación con números en lugar de «verla», escribir un contenedor propio con el protocolo `Layout`, envolver una vista de UIKit dentro de SwiftUI con un coordinador, y mezclar UIKit y SwiftUI en las dos direcciones sin romper el ciclo de vida. Todo se ejecuta en el simulador de iPhone de tu Mac.

**Vienes de:** [Módulo 12: iOS en producción — secretos, red segura, registro y sincronización](/curso/ios/12).

**Sigues con:** [Módulo 14: Proyecto integrador — una app completa por capas](/curso/ios/14).

**Punto de partida:** los Módulos 0 a 12, un Mac con Xcode 16 o posterior y el simulador «iPhone 17» (se comprueba en el Tema 1).

**Para practicar:** un paquete nuevo `ruta-avanzado`, con un destino de código `Ruta` y pruebas que se ejecutan con `xcodebuild test`. Lo que ocurre **en pantalla** (fluidez, cómo se ve un resorte) no se puede juzgar desde una prueba: cada tema dice qué se midió y qué quedó sin comprobar.

## Aprende construyendo

### Tema 1: Animaciones: resortes, fotogramas clave y cómo probarlas · Integración · 45 min

#### Explicación

![SwiftUI avanzado: protocolo Layout personalizado, animaciones spring e interoperabilidad con UIKit](/content/figures/sw-editorial/ios-m13-swiftui-avanzado.svg)

Una animación bien hecha se siente natural; una mal hecha marea o llega tarde. Pero «se ve bien» no es una comprobación: dos personas no coinciden y nadie lo repite en cada versión.

**Para qué sirve:** elegir y ajustar un movimiento con números (cuánto se pasa, cuánto tarda en asentarse) y respetar a quien tiene activado «Reducir movimiento».

**Cómo se hace:** SwiftUI ofrece `Spring`, un resorte descrito por duración y rebote, del que se puede **calcular** el valor en cualquier instante. Para movimientos con varias etapas existe `KeyframeTimeline`, una línea de tiempo de fotogramas clave que también se puede consultar en cualquier instante. La decisión de animar o no se mueve a una función que lee el ajuste de accesibilidad.

**Por qué funciona:** un resorte y una línea de tiempo son funciones matemáticas del tiempo. Preguntarles el valor en 0,1 segundos no necesita pantalla, y el resultado es el mismo en cada ejecución.

**Qué se ejecutó y qué no:** se midieron valores numéricos en el simulador. No se juzgó cómo se **ve** ni se **siente** el movimiento: eso se revisa a mano, en un dispositivo.

#### Ejemplos

```animacion
ios13-animacion
```

**Ejemplo 1 · Crear el paquete y consultar un resorte**

```bash
mkdir ruta-avanzado
cd ruta-avanzado
xcrun simctl list devices available 2>&1 | grep -c "iPhone 17 (" || true
```

```salida
1
```

Sirve cualquier número mayor que 0: es la cantidad de simuladores de iPhone 17 instalados. Si sale `0`, instala uno en Xcode → Settings → Components.

`ruta-avanzado/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Ruta",
    platforms: [.iOS(.v18)],
    products: [.library(name: "Ruta", targets: ["Ruta"])],
    targets: [
        .target(name: "Ruta"),
        .testTarget(name: "RutaTests", dependencies: ["Ruta"]),
    ]
)
```

`ruta-avanzado/Sources/Ruta/Base.swift`

```swift
// Símbolo mínimo para que SwiftPM reconozca el módulo `Ruta` antes de añadir el código de las lecciones.
public let nombreDelModulo = "Ruta"
```

`ruta-avanzado/Tests/RutaTests/Registro.swift`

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

`ruta-avanzado/Tests/RutaTests/ResorteTests.swift`

```swift
import SwiftUI
import XCTest

final class ResorteTests: XCTestCase {
    func testValoresDelResorte() {
        Registro.reiniciar()
        // Muestrear `Spring` permite verificar la curva física numéricamente sin abrir una animación en pantalla.
        let resorte = Spring(duration: 0.5, bounce: 0.4)
        for t in [0.0, 0.1, 0.2, 0.3, 0.5, 1.0] {
            let valor = resorte.value(target: 1.0, time: t)
            Registro.anotar("t=\(t) s: \(String(format: "%.3f", valor))")
        }
        Registro.guardar("resorte")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ResorteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-resorte.txt
```

```salida
** TEST SUCCEEDED **
t=0.0 s: 0.000
t=0.1 s: 0.450
t=0.2 s: 0.944
t=0.3 s: 1.094
t=0.5 s: 1.009
t=1.0 s: 1.001
```

El resorte parte de 0, pasa de 1 (se «pasa» y vuelve) y se asienta. Son los mismos números en cada ejecución: eso es lo que permite compararlos entre versiones.

**Ejemplo 2 · Cuánto se pasa según el rebote**

`ruta-avanzado/Tests/RutaTests/ResorteTests.swift`

```swift
import SwiftUI
import XCTest

final class ResorteTests: XCTestCase {
    private func maximo(_ resorte: Spring) -> Double {
        stride(from: 0.0, through: 2.0, by: 0.01)
            .map { resorte.value(target: 1.0, time: $0) }
            .max() ?? 0
    }

    func testRebotes() {
        Registro.reiniciar()
        // Comparar el pico máximo frente a 1.0 cuantifica cuánto sobrepasa el objetivo cada valor de rebote.
        for rebote in [0.0, 0.2, 0.4, 0.8] {
            let resorte = Spring(duration: 0.5, bounce: rebote)
            Registro.anotar("rebote \(rebote): máximo \(String(format: "%.3f", maximo(resorte)))")
        }
        Registro.guardar("rebotes")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ResorteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-rebotes.txt
```

```salida
** TEST SUCCEEDED **
rebote 0.0: máximo 1.000
rebote 0.2: máximo 1.015
rebote 0.4: máximo 1.095
rebote 0.8: máximo 1.526
```

Con rebote 0 el valor nunca pasa de 1: llega suave. A más rebote, más se pasa. Ahora sabes cuánto, sin mirar la pantalla.

**Ejemplo 3 · Fotogramas clave: una línea de tiempo consultable**

`ruta-avanzado/Tests/RutaTests/ResorteTests.swift`

```swift
import SwiftUI
import XCTest

struct Pulso {
    var escala = 1.0
    var giro = 0.0
}

final class ResorteTests: XCTestCase {
    func testLineaDeTiempo() {
        Registro.reiniciar()
        // KeyframeTimeline evalúa varias pistas independientes en el mismo instante sin necesitar un render real.
        let linea = KeyframeTimeline(initialValue: Pulso()) {
            KeyframeTrack(\.escala) {
                LinearKeyframe(1.3, duration: 0.2)
                LinearKeyframe(1.0, duration: 0.4)
            }
            KeyframeTrack(\.giro) {
                LinearKeyframe(10.0, duration: 0.3)
                LinearKeyframe(0.0, duration: 0.3)
            }
        }
        Registro.anotar("duración: \(String(format: "%.1f", linea.duration)) s")
        for t in [0.0, 0.2, 0.3, 0.6] {
            let v = linea.value(time: t)
            Registro.anotar("t=\(t) s: escala \(String(format: "%.2f", v.escala)), giro \(String(format: "%.1f", v.giro))")
        }
        Registro.guardar("lineatiempo")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ResorteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-lineatiempo.txt
```

```salida
** TEST SUCCEEDED **
duración: 0.6 s
t=0.0 s: escala 1.00, giro 0.0
t=0.2 s: escala 1.30, giro 6.7
t=0.3 s: escala 1.23, giro 10.0
t=0.6 s: escala 1.00, giro 0.0
```

Dos pistas independientes (escala y giro) avanzan a la vez, cada una con sus propios tramos. En 0,2 s la escala llega a su pico; en 0,3 s el giro llega al suyo. La duración total (0,6 s) es la de la pista más larga; aquí las dos duran lo mismo.

**Ejemplo 4 · Respetar «Reducir movimiento»**

`ruta-avanzado/Sources/Ruta/Movimiento.swift`

```swift
import SwiftUI

/// La animación que se usará, o `nil` si la persona pidió menos movimiento.
public func animacionDeEntrada(reducirMovimiento: Bool) -> Animation? {
    reducirMovimiento ? nil : .spring(duration: 0.4, bounce: 0.2)
}

/// Con un error: ignora el ajuste de accesibilidad.
public func animacionIgnorandoElAjuste(reducirMovimiento: Bool) -> Animation? {
    .spring(duration: 0.4, bounce: 0.2)
}
```

`ruta-avanzado/Tests/RutaTests/ResorteTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

final class ResorteTests: XCTestCase {
    func testElAjusteDeAccesibilidadManda() {
        Registro.reiniciar()
        // Con Reducir movimiento activo, devolver nil respeta la accesibilidad vestibular y evita mareos.
        Registro.anotar("reducir movimiento activo → \(animacionDeEntrada(reducirMovimiento: true) == nil ? "sin animación" : "anima")")
        Registro.anotar("reducir movimiento apagado → \(animacionDeEntrada(reducirMovimiento: false) == nil ? "sin animación" : "anima")")
        Registro.anotar("versión con error, ajuste activo → \(animacionIgnorandoElAjuste(reducirMovimiento: true) == nil ? "sin animación" : "anima")")
        Registro.guardar("reducir")
        XCTAssertNil(animacionIgnorandoElAjuste(reducirMovimiento: true), "con el ajuste activo no debe animar")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/ResorteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*\|XCTAssertNil failed.*" | awk '!v[$0]++'
cat salida-reducir.txt
```

```salida
XCTAssertNil failed: "FluidSpringAnimation(response: 0.4, dampingFraction: 0.8, blendDuration: 0.0, delay: 0.0)" - con el ajuste activo no debe animar
** TEST FAILED **
reducir movimiento activo → sin animación
reducir movimiento apagado → anima
versión con error, ajuste activo → anima
```

La decisión vive en una función y se prueba: la versión correcta no anima cuando la persona pidió menos movimiento, y la versión que ignora el ajuste lo hace fallar. En la vista real el valor viene de `@Environment(\.accessibilityReduceMotion)`; que el ajuste llegue de verdad a la vista no se comprobó aquí.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `** TEST FAILED **` y la línea `XCTAssertNil failed`.

**Si no ves eso:** si `xcodebuild` dice que no encuentra el destino, ejecuta `xcrun simctl list devices available` y cambia `iPhone 17` por un simulador que tengas. Si no aparece ningún archivo `salida-…txt`, la prueba falló antes de llegar a `Registro.guardar`: mira el mensaje de error completo de `xcodebuild`.

### Tema 2: Un `Layout` propio: etiquetas que pasan de fila · Integración · 45 min

#### Explicación

`HStack` pone todo en una fila, aunque no quepa. Las etiquetas de un envío («Frágil», «Urgente»…) deben pasar a la fila siguiente cuando se acaba el ancho.

**Para qué sirve:** un contenedor con una regla de colocación propia que SwiftUI no trae.

**Cómo se hace:** se crea una estructura que cumple el protocolo `Layout` y define dos funciones. `sizeThatFits` responde «¿qué tamaño necesito si me ofreces este ancho?». `placeSubviews` coloca cada hijo en una posición. Entre las dos comparten el cálculo de dónde va cada etiqueta.

**Por qué funciona:** SwiftUI negocia el tamaño de abajo arriba: ofrece un espacio, pregunta a cada hijo cuánto ocupa y el contenedor responde con su tamaño final. Si `sizeThatFits` y `placeSubviews` calculan lo mismo, lo medido es lo dibujado.

**Qué se ejecutó y qué no:** se midió la altura de la vista en el simulador con distintos anchos. No se comprobó el aspecto fino (espacios, alineación a la derecha, idiomas de derecha a izquierda).

#### Ejemplos

```animacion
ios13-layout
```

**Ejemplo 1 · El contenedor y su medición**

`ruta-avanzado/Sources/Ruta/FilasDeEtiquetas.swift`

<details>
<summary>Red de seguridad: ver código completo (64 líneas)</summary>

```swift
import SwiftUI

public struct FilasDeEtiquetas: Layout {
    public var espacio: CGFloat

    public init(espacio: CGFloat = 8) {
        self.espacio = espacio
    }

    public func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        // Reutilizar `colocar` garantiza que la medida reportada coincida exactamente con la ubicación final.
        colocar(ancho: proposal.width ?? .infinity, subviews: subviews).tamano
    }

    public func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let resultado = colocar(ancho: bounds.width, subviews: subviews)
        for (indice, punto) in resultado.posiciones.enumerated() {
            subviews[indice].place(
                at: CGPoint(x: bounds.minX + punto.x, y: bounds.minY + punto.y),
                proposal: .unspecified)
        }
    }

    private func colocar(ancho: CGFloat, subviews: Subviews) -> (tamano: CGSize, posiciones: [CGPoint]) {
        var x: CGFloat = 0
        var y: CGFloat = 0
        var altoFila: CGFloat = 0
        var maximoX: CGFloat = 0
        var posiciones: [CGPoint] = []
        for subvista in subviews {
            let tamano = subvista.sizeThatFits(.unspecified)
            // `x > 0` impide abrir una fila vacía en blanco si una sola etiqueta es más ancha que el contenedor.
            if x > 0 && x + tamano.width > ancho {
                x = 0
                y += altoFila + espacio
                altoFila = 0
            }
            posiciones.append(CGPoint(x: x, y: y))
            x += tamano.width + espacio
            altoFila = max(altoFila, tamano.height)
            maximoX = max(maximoX, x - espacio)
        }
        return (CGSize(width: maximoX, height: y + altoFila), posiciones)
    }
}

public struct Etiquetas: View {
    let textos: [String]

    public init(_ textos: [String]) {
        self.textos = textos
    }

    public var body: some View {
        FilasDeEtiquetas {
            ForEach(textos, id: \.self) { texto in
                Text(texto)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 4)
                    .background(.blue.opacity(0.15), in: Capsule())
            }
        }
    }
}
```

</details>

`ruta-avanzado/Tests/RutaTests/Medidas.swift`

```swift
import SwiftUI

@MainActor
func alto<V: View>(_ vista: V) -> Int {
    let renderizador = ImageRenderer(content: vista)
    // scale = 1 devuelve dimensiones en puntos lógicos para comparar alturas sin factor Retina.
    renderizador.scale = 1
    return Int(renderizador.uiImage?.size.height ?? 0)
}
```

`ruta-avanzado/Tests/RutaTests/EtiquetasTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class EtiquetasTests: XCTestCase {
    let textos = ["Frágil", "Urgente", "Contraentrega", "Zona norte", "Devolución"]

    func testAltoSegunElAncho() {
        Registro.reiniciar()
        // Reducir el ancho disponible debe incrementar la altura al saltar de fila las etiquetas.
        for ancho in [900.0, 260.0, 160.0] {
            let vista = Etiquetas(textos).frame(width: ancho, alignment: .leading)
            Registro.anotar("ancho \(Int(ancho)): alto \(alto(vista))")
        }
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
ancho 900: alto 29
ancho 260: alto 103
ancho 160: alto 140
```

Cuanto más estrecho es el espacio, más alta es la vista: las etiquetas pasan a filas nuevas. El alto crece en saltos (una fila más cada vez), no de forma continua.

**Ejemplo 2 · Comparado con un `HStack`**

`ruta-avanzado/Sources/Ruta/UnaFila.swift`

```swift
import SwiftUI

/// Las mismas etiquetas, en un HStack: nunca pasan de fila.
public struct EtiquetasEnUnaFila: View {
    let textos: [String]

    public init(_ textos: [String]) {
        self.textos = textos
    }

    public var body: some View {
        HStack(spacing: 8) {
            ForEach(textos, id: \.self) { texto in
                Text(texto)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 4)
                    .background(.blue.opacity(0.15), in: Capsule())
                    .fixedSize()
            }
        }
    }
}
```

`ruta-avanzado/Tests/RutaTests/EtiquetasTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class EtiquetasTests: XCTestCase {
    let textos = ["Frágil", "Urgente", "Contraentrega", "Zona norte", "Devolución"]

    func testContraUnHStack() {
        Registro.reiniciar()
        for ancho in [900.0, 160.0] {
            // El contraste con HStack evidencia que el Layout propio envuelve el contenido en vez de comprimirlo en una línea.
            let propia = alto(Etiquetas(textos).frame(width: ancho, alignment: .leading))
            let fila = alto(EtiquetasEnUnaFila(textos).frame(width: ancho, alignment: .leading))
            Registro.anotar("ancho \(Int(ancho)): Layout propio \(propia), HStack \(fila)")
        }
        Registro.guardar("contra-hstack")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/EtiquetasTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-contra-hstack.txt
```

```salida
** TEST SUCCEEDED **
ancho 900: Layout propio 29, HStack 29
ancho 160: Layout propio 140, HStack 29
```

Con espacio de sobra son iguales. Con poco ancho, el `HStack` mantiene su alto de una fila (y sus etiquetas se salen por los lados), mientras que el diseño propio crece hacia abajo para que todo quepa.

**Ejemplo 3 · Un caso límite: una etiqueta más ancha que la fila**

`ruta-avanzado/Tests/RutaTests/EtiquetasTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class EtiquetasTests: XCTestCase {
    func testUnaEtiquetaDemasiadoAncha() {
        Registro.reiniciar()
        // Se ejercitan una etiqueta más ancha que el contenedor y una lista vacía para blindar ambos bordes.
        let textos = ["Una etiqueta muy larga que no cabe", "Corta"]
        Registro.anotar("ancho 120: alto \(alto(Etiquetas(textos).frame(width: 120, alignment: .leading)))")
        Registro.anotar("sin etiquetas: alto \(alto(Etiquetas([]).frame(width: 120, alignment: .leading)))")
        Registro.guardar("limites")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/EtiquetasTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-limites.txt
```

```salida
** TEST SUCCEEDED **
ancho 120: alto 66
sin etiquetas: alto 0
```

Una etiqueta más ancha que la fila ocupa su propia fila y el diseño no se rompe; y una lista vacía mide cero. Son los casos que se olvidan y los que producen cierres o pantallas en blanco.

**Ejemplo 4 · Rompe: un diseño que ignora el ancho**

`ruta-avanzado/Sources/Ruta/FilasDeEtiquetas.swift`

<details>
<summary>Red de seguridad: ver código completo (63 líneas)</summary>

```swift
import SwiftUI

/// Con un error: ofrece siempre ancho infinito, así que nunca cambia de fila.
public struct FilasDeEtiquetas: Layout {
    public var espacio: CGFloat

    public init(espacio: CGFloat = 8) {
        self.espacio = espacio
    }

    public func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        colocar(ancho: .infinity, subviews: subviews).tamano
    }

    public func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let resultado = colocar(ancho: .infinity, subviews: subviews)
        for (indice, punto) in resultado.posiciones.enumerated() {
            subviews[indice].place(
                at: CGPoint(x: bounds.minX + punto.x, y: bounds.minY + punto.y),
                proposal: .unspecified)
        }
    }

    private func colocar(ancho: CGFloat, subviews: Subviews) -> (tamano: CGSize, posiciones: [CGPoint]) {
        var x: CGFloat = 0
        var y: CGFloat = 0
        var altoFila: CGFloat = 0
        var maximoX: CGFloat = 0
        var posiciones: [CGPoint] = []
        for subvista in subviews {
            let tamano = subvista.sizeThatFits(.unspecified)
            if x > 0 && x + tamano.width > ancho {
                x = 0
                y += altoFila + espacio
                altoFila = 0
            }
            posiciones.append(CGPoint(x: x, y: y))
            x += tamano.width + espacio
            altoFila = max(altoFila, tamano.height)
            maximoX = max(maximoX, x - espacio)
        }
        return (CGSize(width: maximoX, height: y + altoFila), posiciones)
    }
}

public struct Etiquetas: View {
    let textos: [String]

    public init(_ textos: [String]) {
        self.textos = textos
    }

    public var body: some View {
        FilasDeEtiquetas {
            ForEach(textos, id: \.self) { texto in
                Text(texto)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 4)
                    .background(.blue.opacity(0.15), in: Capsule())
            }
        }
    }
}
```

</details>

`ruta-avanzado/Tests/RutaTests/EtiquetasTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class EtiquetasTests: XCTestCase {
    func testDebePasarDeFila() {
        Registro.reiniciar()
        let textos = ["Frágil", "Urgente", "Contraentrega", "Zona norte", "Devolución"]
        let ancho = alto(Etiquetas(textos).frame(width: 500, alignment: .leading))
        let estrecho = alto(Etiquetas(textos).frame(width: 160, alignment: .leading))
        Registro.anotar("ancho 500: alto \(ancho)")
        Registro.anotar("ancho 160: alto \(estrecho)")
        Registro.guardar("rompe-layout")
        // Esta aserción atrapa la regresión si `colocar` olvida hacer el salto de línea cuando falta ancho.
        XCTAssertGreaterThan(estrecho, ancho, "con poco ancho debe haber más filas")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/EtiquetasTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*\|XCTAssertGreaterThan failed.*" | awk '!v[$0]++'
cat salida-rompe-layout.txt
```

```salida
XCTAssertGreaterThan failed: ("29") is not greater than ("29") - con poco ancho debe haber más filas
** TEST FAILED **
ancho 500: alto 29
ancho 160: alto 29
```

Con la regla de corte deshabilitada, la altura no cambia aunque el ancho se reduzca, y la prueba lo detecta. Restaura el archivo del Ejemplo 1.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `** TEST FAILED **` y `XCTAssertGreaterThan failed`.

**Si no ves eso:** si el compilador dice que `Layout` no cumple el protocolo, revisa la firma de `sizeThatFits` (lleva `cache: inout ()`). Si las alturas salen en 0, `ImageRenderer` no dibujó la vista: confirma que la prueba tiene `@MainActor`.

### Tema 3: `UIViewRepresentable`: un `UITextView` con coordinador · Integración · 45 min

#### Explicación

SwiftUI no trae todo. Un editor de texto con varias líneas, un mapa o una cámara pueden venir solo de UIKit, el marco anterior de Apple.

**Para qué sirve:** usar una vista de UIKit dentro de una pantalla de SwiftUI y que las dos mantengan el mismo valor.

**Cómo se hace:** se escribe una estructura que cumple `UIViewRepresentable` con tres piezas. `makeUIView` crea la vista de UIKit una vez. `updateUIView` la actualiza cuando cambia el estado de SwiftUI. Un **coordinador** (una clase pequeña, delegado de la vista de UIKit) avisa a SwiftUI cuando la persona escribe.

**Por qué funciona:** SwiftUI recrea sus estructuras todo el tiempo, pero la vista de UIKit se conserva. Por eso hacen falta las dos direcciones: de SwiftUI a UIKit con `updateUIView`, y de UIKit a SwiftUI con el coordinador y un `Binding`.

**Qué se ejecutó y qué no:** se probó que el estado llega a la vista y que el coordinador devuelve el texto. La escritura se **simuló** llamando al método del delegado; el teclado real, la selección y el desplazamiento no se probaron.

#### Ejemplos

```animacion
ios13-representable
```

**Ejemplo 1 · La vista envuelta y el coordinador**

`ruta-avanzado/Sources/Ruta/CampoNotas.swift`

```swift
import SwiftUI
import UIKit

public struct CampoNotas: UIViewRepresentable {
    @Binding var texto: String

    public init(texto: Binding<String>) {
        _texto = texto
    }

    public func makeCoordinator() -> Coordinador {
        Coordinador(texto: $texto)
    }

    public func makeUIView(context: Context) -> UITextView {
        let vista = UITextView()
        vista.delegate = context.coordinator
        vista.font = .preferredFont(forTextStyle: .body)
        vista.text = texto
        return vista
    }

    public func updateUIView(_ vista: UITextView, context: Context) {
        // Comprobar igualdad evita reasignar `vista.text` en bucle y no pierde la posición del cursor.
        if vista.text != texto {
            vista.text = texto
        }
    }

    @MainActor
    public final class Coordinador: NSObject, UITextViewDelegate {
        var texto: Binding<String>

        init(texto: Binding<String>) {
            self.texto = texto
        }

        // El coordinador traduce eventos del delegado UIKit al Binding de SwiftUI en el hilo principal.
        public func textViewDidChange(_ vista: UITextView) {
            texto.wrappedValue = vista.text
        }
    }
}
```

`ruta-avanzado/Sources/Ruta/Modelo.swift`

```swift
import Observation
import SwiftUI

@MainActor
@Observable
public final class ModeloNotas {
    public var texto: String

    public init(texto: String = "") {
        self.texto = texto
    }
}

public struct PantallaNotas: View {
    // @Bindable proyecta `$modelo.texto` hacia UIViewRepresentable manteniendo la única fuente de verdad en el modelo.
    @Bindable var modelo: ModeloNotas

    public init(modelo: ModeloNotas) {
        self.modelo = modelo
    }

    public var body: some View {
        CampoNotas(texto: $modelo.texto)
    }
}
```

`ruta-avanzado/Tests/RutaTests/Anfitrion.swift`

```swift
import SwiftUI
import UIKit

@MainActor
func buscarTextView(en vista: UIView) -> UITextView? {
    if let campo = vista as? UITextView { return campo }
    for hija in vista.subviews {
        if let campo = buscarTextView(en: hija) { return campo }
    }
    return nil
}

@MainActor
func girarElBucle() {
    RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.3))
}

/// Pone una vista de SwiftUI dentro de una ventana para que se construya de verdad.
@MainActor
func montar<V: View>(_ vista: V) -> (UIHostingController<V>, UIWindow) {
    let anfitrion = UIHostingController(rootView: vista)
    let ventana = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 480))
    ventana.rootViewController = anfitrion
    ventana.makeKeyAndVisible()
    anfitrion.view.layoutIfNeeded()
    girarElBucle()
    return (anfitrion, ventana)
}
```

`ruta-avanzado/Tests/RutaTests/CampoNotasTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class CampoNotasTests: XCTestCase {
    func testElEstadoLlegaALaVista() {
        Registro.reiniciar()
        let modelo = ModeloNotas(texto: "hola")
        let (anfitrion, ventana) = montar(PantallaNotas(modelo: modelo))
        let campo = buscarTextView(en: anfitrion.view)
        Registro.anotar("UITextView encontrado: \(campo != nil)")
        Registro.anotar("texto inicial en la vista: \(campo?.text ?? "nada")")

        // Avanzar el RunLoop deja que SwiftUI procese la invalidación de Observation y llame a updateUIView.
        modelo.texto = "adiós"
        girarElBucle()
        Registro.anotar("tras cambiar el modelo: \(campo?.text ?? "nada")")
        // Retiene la ventana viva hasta terminar el test para evitar que UIKit desmonte la jerarquía antes de tiempo.
        _ = ventana
        Registro.guardar("campo-1")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/CampoNotasTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-campo-1.txt
```

```salida
** TEST SUCCEEDED **
UITextView encontrado: true
texto inicial en la vista: hola
tras cambiar el modelo: adiós
```

SwiftUI creó un `UITextView` real de UIKit con el texto inicial, y al cambiar el modelo, `updateUIView` lo reflejó en esa misma vista sin recrearla.

**Ejemplo 2 · De UIKit hacia SwiftUI: el coordinador**

`ruta-avanzado/Tests/RutaTests/CampoNotasTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class CampoNotasTests: XCTestCase {
    func testLaEscrituraLlegaAlModelo() {
        Registro.reiniciar()
        let modelo = ModeloNotas(texto: "")
        let (anfitrion, ventana) = montar(PantallaNotas(modelo: modelo))
        guard let campo = buscarTextView(en: anfitrion.view) else {
            Registro.anotar("sin UITextView")
            Registro.guardar("campo-2")
            return
        }
        campo.text = "Entregar en portería"
        // Asignar `text` por código no dispara el delegado automáticamente; se invoca para simular la escritura del usuario.
        campo.delegate?.textViewDidChange?(campo)
        Registro.anotar("el modelo recibió: \(modelo.texto)")
        _ = ventana
        Registro.guardar("campo-2")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/CampoNotasTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-campo-2.txt
```

```salida
** TEST SUCCEEDED **
el modelo recibió: Entregar en portería
```

La prueba **simula** la escritura (cambia el texto y llama al método del delegado, como haría UIKit). El coordinador copió el texto al `Binding` y el modelo de SwiftUI lo recibió.

**Ejemplo 3 · Rompe: sin `updateUIView` el cambio de estado no llega**

`ruta-avanzado/Sources/Ruta/CampoNotas.swift`

```swift
import SwiftUI
import UIKit

/// Con un error: `updateUIView` no hace nada.
public struct CampoNotas: UIViewRepresentable {
    @Binding var texto: String

    public init(texto: Binding<String>) {
        _texto = texto
    }

    public func makeCoordinator() -> Coordinador {
        Coordinador(texto: $texto)
    }

    public func makeUIView(context: Context) -> UITextView {
        let vista = UITextView()
        vista.delegate = context.coordinator
        vista.font = .preferredFont(forTextStyle: .body)
        vista.text = texto
        return vista
    }

    public func updateUIView(_ vista: UITextView, context: Context) {
    }

    @MainActor
    public final class Coordinador: NSObject, UITextViewDelegate {
        var texto: Binding<String>

        init(texto: Binding<String>) {
            self.texto = texto
        }

        public func textViewDidChange(_ vista: UITextView) {
            texto.wrappedValue = vista.text
        }
    }
}
```

`ruta-avanzado/Tests/RutaTests/CampoNotasTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class CampoNotasTests: XCTestCase {
    func testElCambioDebeLlegar() {
        Registro.reiniciar()
        let modelo = ModeloNotas(texto: "hola")
        let (anfitrion, ventana) = montar(PantallaNotas(modelo: modelo))
        let campo = buscarTextView(en: anfitrion.view)
        modelo.texto = "adiós"
        girarElBucle()
        Registro.anotar("modelo: \(modelo.texto), vista: \(campo?.text ?? "nada")")
        Registro.guardar("campo-3")
        _ = ventana
        // La aserción detecta si updateUIView deja de propagar los cambios externos del modelo hacia UITextView.
        XCTAssertEqual(campo?.text, "adiós", "la vista debe mostrar el cambio del modelo")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/CampoNotasTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*\|XCTAssertEqual failed.*" | awk '!v[$0]++'
cat salida-campo-3.txt
```

```salida
XCTAssertEqual failed: ("Optional("hola")") is not equal to ("Optional("adiós")") - la vista debe mostrar el cambio del modelo
** TEST FAILED **
modelo: adiós, vista: hola
```

El modelo cambió, pero la vista de UIKit sigue con el texto viejo: dos fuentes de verdad que ya no coinciden. Es el fallo clásico de olvidar `updateUIView`. Restaura el archivo del Ejemplo 1.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `** TEST FAILED **` y `XCTAssertEqual failed`.

**Si no ves eso:** si `buscarTextView` devuelve `nil`, la vista no se construyó: comprueba que `montar` crea la ventana y que `girarElBucle` se ejecuta. Si el compilador protesta por aislamiento de actores en el coordinador, confirma que lleva `@MainActor`.

### Tema 4: UIKit y SwiftUI en las dos direcciones · Integración · 40 min

#### Explicación

Las apps reales mezclan los dos marcos: una pantalla antigua de UIKit que incorpora una vista nueva de SwiftUI, y una pantalla nueva que reutiliza un controlador de UIKit.

**Para qué sirve:** migrar poco a poco, sin reescribir la app entera, y conservar el ciclo de vida de cada pantalla.

**Cómo se hace:** para meter SwiftUI en UIKit se envuelve la vista en un `UIHostingController` y se añade como **hijo** (`addChild`, agregar su vista, `didMove(toParent:)`). Para meter UIKit en SwiftUI se usa `UIViewControllerRepresentable`. Los eventos de UIKit (un botón) se comunican a SwiftUI con una función que el controlador recibe.

**Por qué funciona:** un controlador hijo declarado correctamente recibe los avisos de ciclo de vida (aparecer, rotar, cambiar el tamaño del texto). Sin la relación padre-hijo, la vista se ve pero esos avisos no llegan.

**Qué se ejecutó y qué no:** se comprobó la relación padre-hijo, la presencia de la vista de UIKit dentro de SwiftUI y el envío de un evento de botón simulado. No se probaron rotaciones ni transiciones entre pantallas.

#### Ejemplos

```animacion
ios13-uikit
```

**Ejemplo 1 · SwiftUI dentro de UIKit, bien declarado**

`ruta-avanzado/Sources/Ruta/PuenteUIKit.swift`

```swift
import SwiftUI
import UIKit

public struct Resumen: View {
    public init() {}

    public var body: some View {
        Text("3 entregas pendientes")
    }
}

public final class PantallaClasica: UIViewController {
    public private(set) var contenido: UIHostingController<Resumen>?

    public override func viewDidLoad() {
        super.viewDidLoad()
        let hijo = UIHostingController(rootView: Resumen())
        // addChild y didMove(toParent:) mantienen intacto el ciclo de vida (aparición, rotación, entorno) del UIHostingController.
        addChild(hijo)
        hijo.view.frame = view.bounds
        hijo.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(hijo.view)
        hijo.didMove(toParent: self)
        contenido = hijo
    }
}
```

`ruta-avanzado/Tests/RutaTests/PuenteTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class PuenteTests: XCTestCase {
    func testElHijoEstaBienDeclarado() {
        Registro.reiniciar()
        let pantalla = PantallaClasica()
        let ventana = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 480))
        ventana.rootViewController = pantalla
        ventana.makeKeyAndVisible()
        pantalla.view.layoutIfNeeded()
        girarElBucle()

        let hijo = pantalla.contenido
        // Verificar `children` y `parent` asegura que no solo se pegó la vista suelta rompiendo la contención de UIKit.
        Registro.anotar("hijos de la pantalla: \(pantalla.children.count)")
        Registro.anotar("el padre del anfitrión es la pantalla: \(hijo?.parent === pantalla)")
        Registro.anotar("la vista del anfitrión está en la pantalla: \(hijo?.view.superview === pantalla.view)")
        Registro.guardar("puente-1")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/PuenteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-puente-1.txt
```

```salida
** TEST SUCCEEDED **
hijos de la pantalla: 1
el padre del anfitrión es la pantalla: true
la vista del anfitrión está en la pantalla: true
```

El anfitrión es hijo de la pantalla de UIKit, y su vista está dentro de la de ella. Es la relación que hace llegar los avisos de ciclo de vida.

**Ejemplo 2 · UIKit dentro de SwiftUI, con un botón que avisa**

`ruta-avanzado/Sources/Ruta/ControlUIKit.swift`

```swift
import SwiftUI
import UIKit

public final class ControlDeReparto: UIViewController {
    var alTocar: () -> Void = {}
    public private(set) var boton = UIButton(type: .system)

    public override func viewDidLoad() {
        super.viewDidLoad()
        boton.setTitle("Marcar entregado", for: .normal)
        // `[weak self]` rompe el posible ciclo de retención entre el botón, la acción y el controlador.
        boton.addAction(UIAction { [weak self] _ in self?.alTocar() }, for: .touchUpInside)
        boton.frame = CGRect(x: 20, y: 20, width: 200, height: 44)
        view.addSubview(boton)
    }
}

public struct ControlDeRepartoSwiftUI: UIViewControllerRepresentable {
    let alTocar: () -> Void

    public init(alTocar: @escaping () -> Void) {
        self.alTocar = alTocar
    }

    public func makeUIViewController(context: Context) -> ControlDeReparto {
        let controlador = ControlDeReparto()
        controlador.alTocar = alTocar
        return controlador
    }

    public func updateUIViewController(_ controlador: ControlDeReparto, context: Context) {
        // Actualizar el cierre en updateUIViewController evita ejecutar un handler obsoleto tras recrear la vista SwiftUI.
        controlador.alTocar = alTocar
    }
}
```

`ruta-avanzado/Tests/RutaTests/PuenteTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
func buscarBoton(en vista: UIView) -> UIButton? {
    if let boton = vista as? UIButton { return boton }
    for hija in vista.subviews {
        if let boton = buscarBoton(en: hija) { return boton }
    }
    return nil
}

@MainActor
final class PuenteTests: XCTestCase {
    func testElBotonDeUIKitAvisaASwiftUI() {
        Registro.reiniciar()
        var toques = 0
        let (anfitrion, ventana) = montar(ControlDeRepartoSwiftUI { toques += 1 })
        let boton = buscarBoton(en: anfitrion.view)
        Registro.anotar("botón de UIKit dentro de SwiftUI: \(boton != nil)")
        Registro.anotar("título: \(boton?.title(for: .normal) ?? "ninguno")")
        // Disparar `.touchUpInside` ejercita el puente real de UIAction hasta la clausura recibida desde SwiftUI.
        boton?.sendActions(for: .touchUpInside)
        boton?.sendActions(for: .touchUpInside)
        Registro.anotar("toques recibidos en SwiftUI: \(toques)")
        _ = ventana
        Registro.guardar("puente-2")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/PuenteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-puente-2.txt
```

```salida
** TEST SUCCEEDED **
botón de UIKit dentro de SwiftUI: true
título: Marcar entregado
toques recibidos en SwiftUI: 2
```

La vista de UIKit está dentro de SwiftUI. Dos toques simulados del botón (con `sendActions`, que dispara el mismo evento que un toque) llegaron a la función de SwiftUI.

**Ejemplo 3 · Rompe: añadir la vista sin declarar al hijo**

`ruta-avanzado/Sources/Ruta/PuenteUIKit.swift`

```swift
import SwiftUI
import UIKit

public struct Resumen: View {
    public init() {}

    public var body: some View {
        Text("3 entregas pendientes")
    }
}

/// Con un error: se añade la vista pero no se declara al controlador como hijo.
public final class PantallaClasica: UIViewController {
    public private(set) var contenido: UIHostingController<Resumen>?

    public override func viewDidLoad() {
        super.viewDidLoad()
        let hijo = UIHostingController(rootView: Resumen())
        hijo.view.frame = view.bounds
        view.addSubview(hijo.view)
        contenido = hijo
    }
}
```

`ruta-avanzado/Tests/RutaTests/PuenteTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Ruta

@MainActor
final class PuenteTests: XCTestCase {
    func testElHijoDebeEstarDeclarado() {
        Registro.reiniciar()
        let pantalla = PantallaClasica()
        let ventana = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 480))
        ventana.rootViewController = pantalla
        ventana.makeKeyAndVisible()
        pantalla.view.layoutIfNeeded()
        girarElBucle()

        Registro.anotar("hijos de la pantalla: \(pantalla.children.count)")
        Registro.anotar("la vista está dentro: \(pantalla.contenido?.view.superview === pantalla.view)")
        Registro.guardar("puente-3")
        // Falla si se omite addChild/didMove, aunque la subvista siga siendo visible en pantalla.
        XCTAssertEqual(pantalla.children.count, 1, "el anfitrión debe ser hijo de la pantalla")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/PuenteTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*\|XCTAssertEqual failed.*" | awk '!v[$0]++'
cat salida-puente-3.txt
```

```salida
XCTAssertEqual failed: ("0") is not equal to ("1") - el anfitrión debe ser hijo de la pantalla
** TEST FAILED **
hijos de la pantalla: 0
la vista está dentro: true
```

La vista **aparece** en la pantalla, pero el controlador no figura como hijo: a ojo todo parece bien, y es justo por eso un error difícil de notar. Los avisos de rotación o de cambio de tamaño de texto no le llegarían. Restaura el archivo del Ejemplo 1.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `** TEST FAILED **` y `hijos de la pantalla: 0`.

**Si no ves eso:** si el botón no se encuentra, la vista del controlador aún no se cargó: revisa que `montar` haga `layoutIfNeeded` y que se gire el bucle. Si `children.count` da 0 en el Ejemplo 1, falta `addChild(hijo)` antes de agregar la vista.

**Para ir más allá:** [Animaciones en SwiftUI](https://developer.apple.com/documentation/swiftui/animations) · [Protocolo Layout](https://developer.apple.com/documentation/swiftui/layout) · [UIViewRepresentable](https://developer.apple.com/documentation/swiftui/uiviewrepresentable) · [Controladores hijos en UIKit](https://developer.apple.com/documentation/uikit/uiviewcontroller/addchild(_:))

### Tema 5: Widgets de pantalla de inicio con WidgetKit y TimelineProvider · Experto · 45 min

#### Explicación

Un widget de **WidgetKit** no es una mini-app ejecutándose en segundo plano: el sistema lo renderiza como una instantánea estática basada en una **línea de tiempo (`Timeline`)** de entradas (`TimelineEntry`) precalculadas para las próximas horas y lo despierta con presupuesto limitado.

Tu app principal y la extensión del widget comparten datos mediante **App Groups** (`UserDefaults(suiteName:)` o archivo compartido) y solicitan refresco cuando cambia un pedido llamando a `WidgetCenter.shared.reloadAllTimelines()`.

#### Ejemplos

```animacion
ios13-widgets
```

La extensión de widget exige un target `Widget Extension` en Xcode; la generación de entradas horarias de la línea de tiempo se prueba en Swift puro con `swift test`.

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

`Sources/RutaExtra/WidgetTimeline.swift`

```swift
import Foundation

public struct EntradaWidget: Equatable, Sendable {
    public let fecha: Date
    public let pendientes: Int
}

public func generarEntradasWidget(inicio: Date, pendientes: Int, horas: Int) -> [EntradaWidget] {
    (0..<max(1, horas)).map { h in
        EntradaWidget(fecha: inicio.addingTimeInterval(Double(h) * 3600), pendientes: pendientes)
    }
}
```

`Tests/RutaExtraTests/WidgetTests.swift`

```swift
import Testing
import Foundation
@testable import RutaExtra

@Test func widgetGeneraLineaDeTiempoHoraria() {
    let inicio = Date(timeIntervalSince1970: 1_700_000_000)
    let entradas = generarEntradasWidget(inicio: inicio, pendientes: 4, horas: 3)
    #expect(entradas.count == 3)
    #expect(entradas[2].fecha.timeIntervalSince(inicio) == 7200)
}
```

```bash
swift test --filter widgetGeneraLineaDeTiempoHoraria
```

```salida
✔ Test widgetGeneraLineaDeTiempoHoraria() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter widgetGeneraLineaDeTiempoHoraria` y verifica las 3 entradas separadas exactamente por 3600 segundos.
2. **Rompe y comprueba · 2 min:** pasa `horas: 0` en una nueva aserción `#expect(generarEntradasWidget(inicio: inicio, pendientes: 4, horas: 0).count == 1)`: gracias a `max(1, horas)`, el widget nunca entrega una línea de tiempo vacía.

**Si no ves eso:** evita hacer llamadas de red lentas dentro de `placeholder(in:)`; ese método debe devolver datos instantáneos para la galería de widgets.

### Tema 6: Mapas con MapKit y ubicación responsable con CoreLocation · Experto · 40 min

#### Explicación

En SwiftUI moderno, **MapKit** (`Map`, `Marker`, `UserAnnotation`) dibuja mapas nativos con aceleración gráfica, mientras **CoreLocation** (`CLLocationManager`, `CLLocation`) entrega coordenadas y calcula distancias geodésicas exactas sobre el elipsoide terrestre.

Pide siempre el mínimo permiso necesario (`NSLocationWhenInUseUsageDescription` en `Info.plist`) y explica al usuario para qué sirve antes de disparar el diálogo del sistema.

#### Ejemplos

```animacion
ios13-mapas
```

El GPS físico y el diálogo de permiso del sistema requieren simulador o iPhone; `CLLocation.distance(from:)` de `CoreLocation` sí corre de verdad en macOS con `swift test`.

Sigue en el paquete `ruta-extra` que creaste en el tema «Widgets de pantalla de inicio con WidgetKit y TimelineProvider», dentro de este módulo.

`Sources/RutaExtra/MapasUbicacion.swift`

```swift
import CoreLocation

public func distanciaEnMetros(desde: CLLocationCoordinate2D, hasta: CLLocationCoordinate2D) -> Int {
    let a = CLLocation(latitude: desde.latitude, longitude: desde.longitude)
    let b = CLLocation(latitude: hasta.latitude, longitude: hasta.longitude)
    return Int(a.distance(from: b).rounded())
}
```

`Tests/RutaExtraTests/MapasTests.swift`

```swift
import Testing
import CoreLocation
@testable import RutaExtra

@Test func coreLocationCalculaDistanciaReal() {
    let plaza = CLLocationCoordinate2D(latitude: 4.5981, longitude: -74.0758)
    let parque = CLLocationCoordinate2D(latitude: 4.6584, longitude: -74.0935)
    let metros = distanciaEnMetros(desde: plaza, hasta: parque)
    #expect(metros > 6500 && metros < 7500)
}
```

```bash
swift test --filter coreLocationCalculaDistanciaReal
```

```salida
✔ Test coreLocationCalculaDistanciaReal() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter coreLocationCalculaDistanciaReal` y confirma que la distancia geodésica entre ambos puntos de Bogotá cae entre 6,5 km y 7,5 km.
2. **Rompe y comprueba · 2 min:** invierte latitud y longitud en `parque` (`latitude: -74.0935, longitude: 4.6584`) y repite la prueba. La distancia saltará a miles de kilómetros y la prueba fallará.

**Si no ves eso:** en una app iOS real, si olvidas `NSLocationWhenInUseUsageDescription` en `Info.plist`, iOS ignora silenciosamente la solicitud de permiso.

### Tema 7: Captura de fotos y cámara con PhotosUI y AVFoundation · Experto · 40 min

#### Explicación

Para elegir fotos de la galería usa **`PhotosPicker`** (`PhotosUI`): corre fuera de tu proceso y no pide permiso a toda la fototeca. Para tomar una foto en vivo con control total (enfoque, escaneo de códigos) usa **`AVFoundation`** (`AVCaptureSession`) declarando `NSCameraUsageDescription` en `Info.plist`.

Antes de abrir la sesión de captura comprueba `AVCaptureDevice.authorizationStatus(for: .video)` y modela los tres estados posibles: autorizado (abrir cámara), sin determinar (pedir permiso) y denegado (mostrar botón a Ajustes).

#### Ejemplos

```animacion
ios13-camara
```

El sensor físico de cámara no existe en el simulador de iPhone; la máquina de estados de permisos se verifica con `swift test`.

Sigue en el paquete `ruta-extra` que creaste en el tema «Mapas con MapKit y ubicación responsable con CoreLocation», dentro de este módulo.

`Sources/RutaExtra/CamaraPermiso.swift`

```swift
public enum AccionCamara: Equatable, Sendable {
    case abrirCamara, pedirPermiso, abrirAjustes
}

public func decidirAccionCamara(autorizado: Bool, denegado: Bool) -> AccionCamara {
    if autorizado { return .abrirCamara }
    if denegado { return .abrirAjustes }
    return .pedirPermiso
}
```

`Tests/RutaExtraTests/CamaraTests.swift`

```swift
import Testing
@testable import RutaExtra

@Test func camaraDecideAccionSegunPermiso() {
    #expect(decidirAccionCamara(autorizado: true, denegado: false) == .abrirCamara)
    #expect(decidirAccionCamara(autorizado: false, denegado: true) == .abrirAjustes)
    #expect(decidirAccionCamara(autorizado: false, denegado: false) == .pedirPermiso)
}
```

```bash
swift test --filter camaraDecideAccionSegunPermiso
```

```salida
✔ Test camaraDecideAccionSegunPermiso() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter camaraDecideAccionSegunPermiso` y verifica los tres caminos.
2. **Rompe y comprueba · 2 min:** elimina la rama `if denegado { return .abrirAjustes }` y repite la prueba. Fallará al intentar volver a pedir un permiso que iOS ya no volverá a mostrar automáticamente.

**Si no ves eso:** en un dispositivo real, si falta `NSCameraUsageDescription` en `Info.plist`, la app se cierra de inmediato (`SIGABRT`) al abrir la cámara.

## Autoevaluación del capítulo

```practica
id: io13-animation
pregunta: En SwiftUI, para animar un cambio de estado de forma implícita, se usa el modificador...
texto: .animation
texto: animation
pista: Anima la transición del valor.
paso: Al cambiar un estado, por defecto el cambio es brusco.
paso: .animation(...) hace que SwiftUI interpole la transición.
```

```practica
id: io13-uikit
pregunta: Para usar una vista de UIKit dentro de SwiftUI, ¿qué protocolo implementas?
texto: UIViewRepresentable
pista: "Representa" una UIView en SwiftUI.
paso: Algunas vistas solo existen en UIKit.
paso: UIViewRepresentable las envuelve para usarlas dentro de SwiftUI.
```
