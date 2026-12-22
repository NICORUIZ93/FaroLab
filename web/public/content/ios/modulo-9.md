# Módulo 9: Pruebas automatizadas

**Objetivo:** escribir pruebas que fallen cuando hay un error real y pasen cuando no, con **Swift Testing** y **XCTest**, usando el cálculo de la tarifa de un envío: pruebas parametrizadas, rasgos, código asíncrono, dobles de prueba (stub, fake, spy, mock y una red falsa) y capturas comparadas de una vista. Cada prueba se ejecuta con `swift test`, y cada mensaje de fallo que se cita es el que el Mac imprimió.

**Vienes de:** [Módulo 8: Arquitectura MVVM y capas](/curso/ios/8).

**Sigues con:** [Módulo 10: Rendimiento y accesibilidad](/curso/ios/10).

**Punto de partida:** los Módulos 0 a 8 y un Mac con Xcode 16 o posterior. Todo corre en la terminal con `swift test`; las pruebas de interfaz que necesitan un simulador (XCUITest) quedan fuera, porque exigen un proyecto de app.

**Para practicar:** un paquete nuevo `ruta-pruebas` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: Swift Testing y XCTest: la misma regla en los dos marcos · Intermedio · 40 min

#### Explicación

Una prueba es un programa que ejecuta tu código con un caso conocido y compara el resultado con lo esperado. Si nadie la ejecuta con frecuencia, el primer cambio descuidado rompe la tarifa sin que nadie se entere.

**Para qué sirve:** detectar en segundos que un cambio rompió una regla, antes de que lo vea una persona.

**Cómo se hace:** Apple ofrece dos marcos. **Swift Testing** (`import Testing`) marca la función con `@Test` y comprueba con `#expect(condición)`. **XCTest** (`import XCTest`) hereda de `XCTestCase`, nombra los métodos `test…` y comprueba con `XCTAssertEqual`. Los dos conviven en el mismo paquete y `swift test` ejecuta ambos.

**Por qué funciona:** `#expect` es una macro que guarda la expresión completa y el valor de cada parte; por eso, cuando falla, el mensaje muestra qué valor tenía cada subexpresión. `XCTAssertEqual` solo ve los dos valores finales.

#### Ejemplos

```animacion
ios09-dos-marcos
```

**Ejemplo 1 · Crear el paquete y la regla que se va a probar**

```bash
mkdir ruta-pruebas
cd ruta-pruebas
swift package init --type library --name Ruta > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-pruebas/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-pruebas",
    platforms: [.macOS(.v15)],
    targets: [
        .target(name: "Ruta"),
        .testTarget(name: "RutaTests", dependencies: ["Ruta"]),
    ]
)
```

`ruta-pruebas/Sources/Ruta/Tarifa.swift`

```swift
/// Tarifa en pesos colombianos: 4000 hasta 500 g, 1500 más por cada 500 g adicionales, y 2000 más si es frágil.
public func costoEnvio(gramos: Int, fragil: Bool) -> Int {
    let bloquesExtra = max(0, (gramos - 1) / 500)
    return 4000 + bloquesExtra * 1500 + (fragil ? 2000 : 0)
}

/// Convierte lo que escribe la persona en gramos válidos, o nil si no sirve.
public func gramosValidos(_ texto: String) -> Int? {
    guard let gramos = Int(texto), gramos > 0 else { return nil }
    return gramos
}
```

Es una biblioteca (`Ruta`) y un destino de pruebas (`RutaTests`) que depende de ella. Todavía no hay pruebas: el paquete se compila en el siguiente ejemplo, cuando existe la primera.

**Ejemplo 2 · La regla con Swift Testing**

`ruta-pruebas/Tests/RutaTests/TarifaTests.swift`

```swift
import Testing
@testable import Ruta

@Suite("Tarifa de envíos")
struct TarifaTests {
    @Test("Un paquete ligero paga la tarifa base")
    func ligero() {
        #expect(costoEnvio(gramos: 300, fragil: false) == 4000)
    }

    @Test("El límite del primer bloque son 500 g")
    func limiteDelPrimerBloque() {
        #expect(costoEnvio(gramos: 500, fragil: false) == 4000)
        #expect(costoEnvio(gramos: 501, fragil: false) == 5500)
    }

    @Test("Un frágil suma 2000")
    func fragilSuma() {
        #expect(costoEnvio(gramos: 300, fragil: true) == 6000)
    }

    @Test("Un peso escrito se convierte antes de calcular")
    func pesoEscrito() throws {
        let gramos = try #require(gramosValidos("800"))
        #expect(costoEnvio(gramos: gramos, fragil: false) == 5500)
        #expect(gramosValidos("abc") == nil)
        #expect(gramosValidos("0") == nil)
    }
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 4 tests in 1 suite passed
```

`#require` es un `#expect` que además **detiene** la prueba si falla: aquí sirve para desenvolver el opcional y seguir con un valor real, sin `!`.

**Ejemplo 3 · La misma regla con XCTest**

`ruta-pruebas/Tests/RutaTests/TarifaXCTests.swift`

```swift
import XCTest
@testable import Ruta

final class TarifaXCTests: XCTestCase {
    func testLigero() {
        XCTAssertEqual(costoEnvio(gramos: 300, fragil: false), 4000)
    }

    func testLimiteDelPrimerBloque() {
        XCTAssertEqual(costoEnvio(gramos: 500, fragil: false), 4000)
        XCTAssertEqual(costoEnvio(gramos: 501, fragil: false), 5500)
    }

    func testFragilSuma() {
        XCTAssertEqual(costoEnvio(gramos: 300, fragil: true), 6000)
    }

    func testPesoEscrito() throws {
        let gramos = try XCTUnwrap(gramosValidos("800"))
        XCTAssertEqual(costoEnvio(gramos: gramos, fragil: false), 5500)
        XCTAssertNil(gramosValidos("abc"))
        XCTAssertNil(gramosValidos("0"))
    }
}
```

```bash
swift test 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?\|Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)" | sort -u
```

```salida
Executed 4 tests, with 0 failures
Test run with 4 tests in 1 suite passed
```

Una sola orden ejecutó los dos marcos: cuatro pruebas de XCTest y cuatro de Swift Testing, todas aprobadas. `XCTUnwrap` es el `#require` de XCTest.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Test` | Marca una función como prueba | La función no se ejecuta |
| `#expect` | Comprueba una condición y sigue | No hay comprobación |
| `#require` | Comprueba y **detiene** la prueba si falla | Habría que forzar el opcional con `!` |
| `XCTestCase` + `test…` | La forma de XCTest de declarar pruebas | XCTest no las encuentra |
| `@testable import` | Deja ver lo interno del módulo | Solo se prueba lo `public` |
| `swift test` | Compila y ejecuta ambos marcos | Habría que abrir Xcode |

**Ejemplo 4 · Un error real en la regla**

`ruta-pruebas/Sources/Ruta/Tarifa.swift`

```swift
/// Tarifa con un error: el frágil suma 1000 en vez de 2000.
public func costoEnvio(gramos: Int, fragil: Bool) -> Int {
    let bloquesExtra = max(0, (gramos - 1) / 500)
    return 4000 + bloquesExtra * 1500 + (fragil ? 1000 : 0)
}

public func gramosValidos(_ texto: String) -> Int? {
    guard let gramos = Int(texto), gramos > 0 else { return nil }
    return gramos
}
```

```bash
swift test 2>&1 | grep -o "Expectation failed: .*\|XCTAssertEqual failed: .*\|↳   costoEnvio.*" | sort -u
```

```salida
↳   costoEnvio(gramos: 300, fragil: true) → 5000
Expectation failed: costoEnvio(gramos: 300, fragil: true) == 6000
XCTAssertEqual failed: ("5000") is not equal to ("6000")
```

Los dos marcos detectaron el error. El de Swift Testing mostró además el valor de la subexpresión `costoEnvio(...)`, lo que ahorra una ejecución con `print`; el de XCTest mostró solo el valor obtenido y el esperado.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `Test run with 4 tests in 1 suite passed`.
2. Ejecuta el Ejemplo 3. Debes ver: `Executed 4 tests, with 0 failures` y `Test run with 4 tests in 1 suite passed`.
3. Rompe y comprueba: pon el Ejemplo 4 y ejecuta de nuevo. Debes ver: los fallos de las dos pruebas del frágil, con el valor 5000 obtenido en lugar de 6000. Restaura la regla correcta.

**Si no ves eso:** si `swift test` dice `no such module 'Testing'`, usa un Xcode de la versión 16 o posterior. Si el Ejemplo 4 no falla, el archivo `Tarifa.swift` no se reemplazó: revisa que sea el de `Sources/Ruta`.

### Tema 2: Pruebas parametrizadas, rasgos y código asíncrono · Intermedio · 45 min

#### Explicación

Una regla con muchos casos produce pruebas casi idénticas que se copian y se pegan. Y el código que espera (una consulta, un temporizador) necesita pruebas que también esperen.

**Para qué sirve:** probar muchos casos con una sola función, saltar pruebas con una razón escrita, y comprobar código `async`, errores y avisos.

**Cómo se hace:** `@Test(arguments: casos)` ejecuta la función una vez por caso. Los **rasgos** (`.disabled("razón")`, `.enabled(if:)`, `.timeLimit(...)`) modifican cómo se ejecuta una prueba. Una prueba `async` usa `await`; `#expect(throws:)` comprueba que algo falla con un error concreto y `confirmation` cuenta cuántas veces ocurre un aviso.

**Por qué funciona:** cada caso es una prueba por sí misma: el informe dice cuál falló, no solo que «alguno» falló. Y los avisos se cuentan con `confirmation` porque el compilador no puede saber cuántas veces va a llamar un cierre.

#### Ejemplos

```animacion
ios09-parametrizadas
```

**Ejemplo 1 · Una función, muchos casos**

`ruta-pruebas/Sources/Ruta/Tarifa.swift`

```swift
public func costoEnvio(gramos: Int, fragil: Bool) -> Int {
    let bloquesExtra = max(0, (gramos - 1) / 500)
    return 4000 + bloquesExtra * 1500 + (fragil ? 2000 : 0)
}

public func gramosValidos(_ texto: String) -> Int? {
    guard let gramos = Int(texto), gramos > 0 else { return nil }
    return gramos
}
```

`ruta-pruebas/Tests/RutaTests/ParametrizadasTests.swift`

```swift
import Testing
@testable import Ruta

struct Caso: Sendable, CustomTestStringConvertible {
    let gramos: Int
    let fragil: Bool
    let esperado: Int
    var testDescription: String { "\(gramos) g\(fragil ? " frágil" : "")" }
}

let casos = [
    Caso(gramos: 300, fragil: false, esperado: 4000),
    Caso(gramos: 500, fragil: false, esperado: 4000),
    Caso(gramos: 501, fragil: false, esperado: 5500),
    Caso(gramos: 1001, fragil: false, esperado: 7000),
    Caso(gramos: 300, fragil: true, esperado: 6000),
]

@Test(arguments: casos)
func tarifa(_ caso: Caso) {
    #expect(costoEnvio(gramos: caso.gramos, fragil: caso.fragil) == caso.esperado)
}
```

```bash
rm Tests/RutaTests/TarifaTests.swift Tests/RutaTests/TarifaXCTests.swift
swift test 2>&1 | grep -o "Test tarifa(_:) with [0-9]* test cases \(passed\|failed\)"
```

```salida
Test tarifa(_:) with 5 test cases passed
```

Una función con cinco casos es una prueba que se ejecuta cinco veces; el informe cuenta cada caso.

**Ejemplo 2 · Un caso que falla entre los cinco**

`ruta-pruebas/Tests/RutaTests/ParametrizadasTests.swift`

```swift
import Testing
@testable import Ruta

struct Caso: Sendable, CustomTestStringConvertible {
    let gramos: Int
    let fragil: Bool
    let esperado: Int
    var testDescription: String { "\(gramos) g\(fragil ? " frágil" : "")" }
}

let casos = [
    Caso(gramos: 300, fragil: false, esperado: 4000),
    Caso(gramos: 500, fragil: false, esperado: 4000),
    Caso(gramos: 501, fragil: false, esperado: 5000),
    Caso(gramos: 1001, fragil: false, esperado: 7000),
    Caso(gramos: 300, fragil: true, esperado: 6000),
]

@Test(arguments: casos)
func tarifa(_ caso: Caso) {
    #expect(costoEnvio(gramos: caso.gramos, fragil: caso.fragil) == caso.esperado)
}
```

```bash
swift test 2>&1 | grep -o "Test tarifa(_:) .*\|Test case .* tarifa(_:)" | sed -E 's/ after [0-9.]+ seconds//' | sort -u
```

```salida
Test case passing 1 argument caso → 1001 g to tarifa(_:)
Test case passing 1 argument caso → 300 g frágil to tarifa(_:)
Test case passing 1 argument caso → 300 g to tarifa(_:)
Test case passing 1 argument caso → 500 g to tarifa(_:)
Test case passing 1 argument caso → 501 g to tarifa(_:)
Test tarifa(_:) recorded an issue with 1 argument caso → 501 g at ParametrizadasTests.swift:21:5: Expectation failed: costoEnvio(gramos: caso.gramos, fragil: caso.fragil) == caso.esperado
Test tarifa(_:) started.
Test tarifa(_:) with 5 test cases failed with 1 issue.
```

El caso de 501 g tenía un esperado equivocado (5000 en vez de 5500) y el informe señala **ese** caso; los otros cuatro siguieron aprobando.

**Ejemplo 3 · Rasgos: saltar, condicionar y limitar el tiempo**

`ruta-pruebas/Tests/RutaTests/ParametrizadasTests.swift`

```swift
import Foundation
import Testing
@testable import Ruta

@Test("Aún no existe el contrato de la ruta norte", .disabled("falta el contrato de la ruta norte"))
func rutaNorte() {
    #expect(costoEnvio(gramos: 300, fragil: false) == 3000)
}

@Test("Solo cuando se pide con PRUEBAS_LENTAS", .enabled(if: ProcessInfo.processInfo.environment["PRUEBAS_LENTAS"] != nil))
func lenta() {
    #expect(costoEnvio(gramos: 300, fragil: false) == 4000)
}

@Test("Con un límite de tiempo", .timeLimit(.minutes(1)))
func conLimite() {
    #expect(gramosValidos("800") == 800)
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)\|skipped.*" | sed -E 's/ after [0-9.]+ seconds//' | sort -u
```

```salida
skipped: "falta el contrato de la ruta norte"
skipped.
Test run with 3 tests in 0 suites passed
```

```bash
PRUEBAS_LENTAS=1 swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)\|skipped.*" | sed -E 's/ after [0-9.]+ seconds//' | sort -u
```

```salida
skipped: "falta el contrato de la ruta norte"
Test run with 3 tests in 0 suites passed
```

Una prueba saltada con una razón escrita no se pierde de vista: queda en el informe con esa razón. Sin la variable de entorno quedaron saltadas dos pruebas (la desactivada, con su razón, y la condicionada); con `PRUEBAS_LENTAS=1` solo queda saltada la desactivada. En los dos casos el informe cuenta las 3 pruebas declaradas.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Test(arguments:)` | Una función, un caso por argumento | Copiar y pegar la prueba por cada caso |
| `testDescription` | Nombre legible de cada caso | El informe muestra el valor crudo |
| `.disabled("razón")` | Salta una prueba dejando la razón | La prueba se borra o se comenta, y se olvida |
| `.enabled(if:)` | Ejecuta solo si se cumple una condición | Pruebas lentas en cada ejecución |
| `.timeLimit` | Falla una prueba que no termina | Una prueba colgada bloquea todo |

**Ejemplo 4 · Código asíncrono, errores y avisos**

`ruta-pruebas/Sources/Ruta/Estados.swift`

```swift
public enum ErrorRuta: Error, Equatable {
    case guiaDesconocida(String)
}

/// Consulta el estado de una guía (simulado con una espera corta).
public func estadoDe(_ guia: String) async throws -> String {
    try await Task.sleep(for: .milliseconds(50))
    guard guia.hasPrefix("EN-") else { throw ErrorRuta.guiaDesconocida(guia) }
    return "en ruta"
}

/// Avisa una vez por cada guía.
public func notificar(_ guias: [String], aviso: @Sendable (String) -> Void) {
    for guia in guias { aviso(guia) }
}
```

`ruta-pruebas/Tests/RutaTests/AsincronasTests.swift`

```swift
import Testing
@testable import Ruta

@Test func estadoDeUnaGuiaValida() async throws {
    let estado = try await estadoDe("EN-4472")
    #expect(estado == "en ruta")
}

@Test func unaGuiaDesconocidaLanzaElError() async {
    await #expect(throws: ErrorRuta.guiaDesconocida("XX-1")) {
        try await estadoDe("XX-1")
    }
}

@Test func avisaUnaVezPorGuia() async {
    await confirmation("avisos", expectedCount: 3) { avisó in
        notificar(["EN-4471", "EN-4472", "EN-4473"]) { _ in avisó() }
    }
}
```

```bash
rm Tests/RutaTests/ParametrizadasTests.swift
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 3 tests in 0 suites passed
```

Las tres pruebas `async` aprobaron: una espera la respuesta con `await`, otra comprueba que se lanza **ese** error y la tercera cuenta los avisos.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `Test tarifa(_:) with 5 test cases passed`.
2. Ejecuta el Ejemplo 3. Debes ver: `skipped: "falta el contrato de la ruta norte"` y una segunda línea `skipped.` sin la variable; con `PRUEBAS_LENTAS=1`, solo la primera.
3. Rompe y comprueba: cambia en el Ejemplo 4 `expectedCount: 3` por `expectedCount: 2` y ejecuta. Debes ver: un fallo en `avisaUnaVezPorGuia`; la prueba cuenta los avisos reales, no los que tú creías.

**Si no ves eso:** si `confirmation` se queja de concurrencia, el cierre de aviso debe ser `@Sendable`, como en `notificar`. Si el Ejemplo 1 no encuentra `Caso`, falta declararlo en el mismo archivo de pruebas.

### Tema 3: Dobles de prueba: stub, fake, spy, mock y una red falsa · Avanzado · 45 min

#### Explicación

Un servicio que pide datos a la red no se puede probar de verdad: la red falla, tarda y cambia. Hay que sustituir la red por algo que se controle.

**Para qué sirve:** probar el código propio sin depender de nada externo y comprobar **cómo** usó lo externo.

**Cómo se hace:** el servicio recibe un protocolo (`Red`) y no una clase concreta. Se le da un doble: un **stub** responde siempre lo mismo; un **fake** es una implementación simple y real (un diccionario en memoria); un **spy** anota cómo lo llamaron; un **mock** conoce de antemano qué llamadas espera y las verifica. Para probar el código que usa `URLSession` de verdad, se le enchufa un `URLProtocol` propio que responde sin salir a internet.

**Por qué funciona:** el servicio solo conoce el protocolo; a quién se lo dé es asunto de quien lo crea. Así la prueba controla la entrada (qué responde la red) y observa la salida (qué le pidieron).

#### Ejemplos

```animacion
ios09-dobles
```

**Ejemplo 1 · El servicio detrás de un protocolo, y un stub**

`ruta-pruebas/Sources/Ruta/Red.swift`

```swift
import Foundation

public protocol Red: Sendable {
    func descargar(_ url: URL) async throws -> Data
}

public struct ServicioEstados: Sendable {
    let red: any Red

    public init(red: any Red) {
        self.red = red
    }

    public func estado(de guia: String) async throws -> String {
        let url = URL(string: "https://api.ruta.test/envios/\(guia)")!
        let datos = try await red.descargar(url)
        return String(decoding: datos, as: UTF8.self)
    }
}

/// La implementación real, sobre una sesión de URLSession.
public struct RedURLSession: Red {
    let sesion: URLSession

    public init(sesion: URLSession = .shared) {
        self.sesion = sesion
    }

    public func descargar(_ url: URL) async throws -> Data {
        try await sesion.data(from: url).0
    }
}
```

`ruta-pruebas/Tests/RutaTests/DoblesTests.swift`

```swift
import Foundation
import Testing
@testable import Ruta

struct RedStub: Red {
    let respuesta: String
    func descargar(_ url: URL) async throws -> Data { Data(respuesta.utf8) }
}

@Test func stubResponde() async throws {
    let servicio = ServicioEstados(red: RedStub(respuesta: "en ruta"))
    let estado = try await servicio.estado(de: "EN-4472")
    #expect(estado == "en ruta")
}
```

```bash
rm Tests/RutaTests/AsincronasTests.swift
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 1 test in 0 suites passed
```

El stub responde siempre lo mismo: sirve para probar cómo reacciona el servicio a una respuesta concreta, sin red.

**Ejemplo 2 · Un fake y un spy**

`ruta-pruebas/Tests/RutaTests/DoblesTests.swift`

```swift
import Foundation
import Testing
@testable import Ruta

/// Fake: una red en memoria, con respuestas por dirección.
actor RedFalsa: Red {
    private let respuestas: [URL: String]
    init(_ respuestas: [String: String]) {
        self.respuestas = Dictionary(uniqueKeysWithValues: respuestas.map { (URL(string: $0.key)!, $0.value) })
    }
    func descargar(_ url: URL) async throws -> Data {
        guard let texto = respuestas[url] else { throw URLError(.fileDoesNotExist) }
        return Data(texto.utf8)
    }
}

/// Spy: responde y anota qué le pidieron.
actor RedEspia: Red {
    private(set) var llamadas: [URL] = []
    func descargar(_ url: URL) async throws -> Data {
        llamadas.append(url)
        return Data("en ruta".utf8)
    }
}

@Test func elFakeDistingueGuias() async throws {
    let servicio = ServicioEstados(red: RedFalsa([
        "https://api.ruta.test/envios/EN-4472": "en ruta",
        "https://api.ruta.test/envios/EN-4473": "entregado",
    ]))
    let a = try await servicio.estado(de: "EN-4472")
    let b = try await servicio.estado(de: "EN-4473")
    #expect([a, b] == ["en ruta", "entregado"])
    await #expect(throws: URLError.self) { try await servicio.estado(de: "EN-0000") }
}

@Test func elSpyAnotaLasLlamadas() async throws {
    let espia = RedEspia()
    let servicio = ServicioEstados(red: espia)
    _ = try await servicio.estado(de: "EN-4472")
    _ = try await servicio.estado(de: "EN-4473")
    let llamadas = await espia.llamadas.map(\.lastPathComponent)
    #expect(llamadas == ["EN-4472", "EN-4473"])
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 2 tests in 0 suites passed
```

El fake se comporta como una red pequeña: responde distinto según la guía y falla con un error real para una guía que no conoce. El spy no decide nada: solo deja comprobar **qué** pidió el servicio y en qué orden.

**Ejemplo 3 · Una red falsa debajo de `URLSession`**

`ruta-pruebas/Tests/RutaTests/DoblesTests.swift`

```swift
import Foundation
import Testing
@testable import Ruta

/// Intercepta las peticiones de una sesión de prueba y responde sin salir a internet.
final class RedDeMentira: URLProtocol, @unchecked Sendable {
    nonisolated(unsafe) static var peticiones: [String] = []

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        Self.peticiones.append(request.url?.absoluteString ?? "")
        let respuesta = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
        client?.urlProtocol(self, didReceive: respuesta, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data("entregado".utf8))
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}
}

@Suite(.serialized)
struct SesionFalsaTests {
    @Test func laSesionRealNoSaleAInternet() async throws {
        RedDeMentira.peticiones = []
        let configuracion = URLSessionConfiguration.ephemeral
        configuracion.protocolClasses = [RedDeMentira.self]
        let servicio = ServicioEstados(red: RedURLSession(sesion: URLSession(configuration: configuracion)))

        let estado = try await servicio.estado(de: "EN-4472")
        #expect(estado == "entregado")
        #expect(RedDeMentira.peticiones == ["https://api.ruta.test/envios/EN-4472"])
    }
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 1 test in 1 suite passed
```

Esta vez el código que usa `URLSession` de verdad se ejecutó completo, y la dirección `api.ruta.test` ni siquiera existe: la petición nunca salió del programa.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Protocolo `Red` | El servicio no conoce a quién le habla | Solo se prueba con internet |
| Stub | Una respuesta fija | No se controla la entrada |
| Fake | Una red pequeña con comportamiento real | Habría que repetir respuestas en cada prueba |
| Spy | Anota cómo lo usaron | No se puede comprobar qué se pidió |
| Mock | Conoce qué llamadas espera y las verifica | Nadie falla si faltó una llamada |
| `URLProtocol` | Intercepta una `URLSession` real | El código de red real queda sin probar |

**Ejemplo 4 · Un mock que verifica lo que esperaba**

`ruta-pruebas/Tests/RutaTests/MockTests.swift`

```swift
import Foundation
import Testing
@testable import Ruta

/// Mock: sabe de antemano qué direcciones espera, en orden.
actor RedMock: Red {
    private var esperadas: [String]
    init(esperadas: [String]) { self.esperadas = esperadas }

    func descargar(_ url: URL) async throws -> Data {
        guard esperadas.first == url.lastPathComponent else { throw URLError(.badURL) }
        esperadas.removeFirst()
        return Data("en ruta".utf8)
    }

    var faltantes: [String] { esperadas }
}

@Test func elMockVerificaQueSeHicieronTodasLasLlamadas() async throws {
    let mock = RedMock(esperadas: ["EN-4472", "EN-4473"])
    let servicio = ServicioEstados(red: mock)
    _ = try await servicio.estado(de: "EN-4472")
    // Falta pedir EN-4473: el servicio olvidó una consulta.
    let faltantes = await mock.faltantes
    #expect(faltantes.isEmpty, "faltaron llamadas: \(faltantes)")
}
```

```bash
swift test 2>&1 | grep -o "Expectation failed: .*\|faltaron llamadas.*" | sort -u
```

```salida
Expectation failed: faltantes.isEmpty
faltaron llamadas: ["EN-4473"]
```

El mock falló porque el servicio **no hizo** una llamada que debía hacer. Un stub o un fake no lo habrían notado: por eso existen los mocks, y por eso conviene usarlos solo cuando lo importante es la **conversación** con la dependencia.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `Test run with 2 tests in 0 suites passed` (el fake y el spy).
2. Ejecuta el Ejemplo 3. Debes ver: `Test run with 1 test in 1 suite passed`, sin ninguna conexión a internet.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `faltaron llamadas: ["EN-4473"]`. Añade la segunda consulta al servicio de la prueba y vuelve a ejecutar para que apruebe.

**Si no ves eso:** si el compilador protesta por la variable estática de `RedDeMentira`, copia el `nonisolated(unsafe)` tal como está: los datos compartidos entre pruebas deben estar marcados así en Swift 6. Si dos pruebas se pisan, la suite del Ejemplo 3 debe llevar `.serialized`.

### Tema 4: Pruebas de vistas: capturas comparadas · Avanzado · 50 min

#### Explicación

Una vista puede romperse sin que ningún valor cambie: un color, un margen, una fuente. Las pruebas de valores no lo ven.

**Para qué sirve:** detectar que una vista **se dibuja distinto** de como se aprobó.

**Cómo se hace:** `ImageRenderer` dibuja la vista en memoria. La prueba la convierte en una imagen PNG, la compara byte a byte con una **referencia** guardada en el repositorio y, si no existe, la crea. Si cambia, la prueba falla, escribe la captura nueva junto a la referencia y deja a la persona decidir si el cambio es intencionado.

**Por qué funciona:** el mismo dibujo, en la misma máquina, produce los mismos bytes; si los bytes cambian es que el dibujo cambió. Las capturas dependen de la fuente y del sistema, por eso se graban en el equipo donde se van a comparar.

Las pruebas de interfaz que tocan la app (XCUITest) necesitan un proyecto de Xcode con un destino de app y un simulador; no se ejecutan desde un paquete de terminal, así que quedan fuera de este módulo.

#### Ejemplos

```animacion
ios09-capturas
```

**Ejemplo 1 · La vista que se va a comparar**

`ruta-pruebas/Sources/Ruta/TarjetaEnvio.swift`

```swift
import SwiftUI

public struct TarjetaEnvio: View {
    let guia: String
    let destinatario: String
    let fragil: Bool

    public init(guia: String, destinatario: String, fragil: Bool) {
        self.guia = guia
        self.destinatario = destinatario
        self.fragil = fragil
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(guia).font(.headline)
            Text(destinatario)
            if fragil {
                Text("FRÁGIL").font(.caption).foregroundStyle(.red)
            }
        }
        .padding()
        .frame(width: 220, alignment: .leading)
        .background(Color.gray.opacity(0.15))
    }
}
```

```bash
rm Tests/RutaTests/DoblesTests.swift Tests/RutaTests/MockTests.swift Tests/RutaTests/AsincronasTests.swift
swift build 2>&1 | grep -c "error:" || true
```

```salida
rm: Tests/RutaTests/AsincronasTests.swift: No such file or directory
0
```

**Ejemplo 2 · La primera ejecución graba la referencia**

`ruta-pruebas/Tests/RutaTests/CapturasTests.swift`

```swift
import SwiftUI
import Testing
@testable import Ruta

enum Resultado { case grabada, igual, distinta }

@MainActor
func png<V: View>(_ vista: V) -> Data? {
    let renderizador = ImageRenderer(content: vista)
    renderizador.scale = 1
    guard let tiff = renderizador.nsImage?.tiffRepresentation,
          let imagen = NSBitmapImageRep(data: tiff) else { return nil }
    return imagen.representation(using: .png, properties: [:])
}

/// Compara con Referencias/<nombre>.png; si no existe, la crea.
@MainActor
func compararCaptura<V: View>(_ nombre: String, _ vista: V, archivo: String = #filePath) -> Resultado {
    let carpeta = URL(fileURLWithPath: archivo).deletingLastPathComponent().appendingPathComponent("Referencias")
    try? FileManager.default.createDirectory(at: carpeta, withIntermediateDirectories: true)
    let referencia = carpeta.appendingPathComponent("\(nombre).png")
    guard let nueva = png(vista) else { return .distinta }
    guard let guardada = try? Data(contentsOf: referencia) else {
        try? nueva.write(to: referencia)
        return .grabada
    }
    if guardada == nueva { return .igual }
    try? nueva.write(to: carpeta.appendingPathComponent("\(nombre).nuevo.png"))
    return .distinta
}

@MainActor
@Test func tarjetaFragil() {
    let resultado = compararCaptura("tarjeta-fragil", TarjetaEnvio(guia: "EN-4471", destinatario: "Marta Rey", fragil: true))
    print("captura:", resultado)
    #expect(resultado != .distinta, "la captura cambió: revisa tarjeta-fragil.nuevo.png")
}
```

```bash
swift test 2>&1 | grep -o "captura: [a-z]*\|Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
ls Tests/RutaTests/Referencias
```

```salida
captura: grabada
Test run with 1 test in 0 suites passed
tarjeta-fragil.png
```

La primera vez no hay con qué comparar: la prueba graba la referencia y pasa. Esa referencia **es** lo que se acaba de aprobar mirando la imagen; hay que abrirla antes de confiar en ella.

```bash
swift test 2>&1 | grep -o "captura: [a-z]*\|Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
captura: igual
Test run with 1 test in 0 suites passed
```

La segunda ejecución encontró la referencia y los bytes coincidieron.

**Ejemplo 3 · Un cambio de diseño que la prueba detecta**

`ruta-pruebas/Sources/Ruta/TarjetaEnvio.swift`

```swift
import SwiftUI

public struct TarjetaEnvio: View {
    let guia: String
    let destinatario: String
    let fragil: Bool

    public init(guia: String, destinatario: String, fragil: Bool) {
        self.guia = guia
        self.destinatario = destinatario
        self.fragil = fragil
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(guia).font(.headline)
            Text(destinatario)
            if fragil {
                Text("FRÁGIL").font(.caption).foregroundStyle(.orange)
            }
        }
        .padding()
        .frame(width: 220, alignment: .leading)
        .background(Color.gray.opacity(0.15))
    }
}
```

```bash
swift test 2>&1 | grep -o "captura: [a-z]*\|la captura cambió.*\|Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)" | sort -u
ls Tests/RutaTests/Referencias
```

```salida
captura: distinta
la captura cambió: revisa tarjeta-fragil.nuevo.png
Test run with 1 test in 0 suites failed
tarjeta-fragil.nuevo.png
tarjeta-fragil.png
```

Cambiar el rojo por naranja no altera ningún valor del código, pero sí el dibujo: la prueba falló y dejó la captura nueva al lado de la referencia (`tarjeta-fragil.nuevo.png`). Si el cambio es intencionado, se aprueba reemplazando la referencia:

```bash
mv Tests/RutaTests/Referencias/tarjeta-fragil.nuevo.png Tests/RutaTests/Referencias/tarjeta-fragil.png
swift test 2>&1 | grep -o "captura: [a-z]*\|Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
captura: igual
Test run with 1 test in 0 suites passed
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `ImageRenderer` | Dibuja la vista en memoria | Habría que abrir un simulador |
| `png(_:)` | Convierte el dibujo en bytes comparables | No hay nada que comparar |
| Referencia en `Referencias/` | Lo que se aprobó mirando la imagen | No hay contra qué comparar |
| `.nuevo.png` | Deja ver el cambio para aprobarlo o rechazarlo | Un fallo sin imagen no dice qué cambió |
| `@MainActor` | `ImageRenderer` solo se usa en el hilo principal | No compila |

**Ejemplo 4 · Olvidar `@MainActor`**

`ruta-pruebas/Tests/RutaTests/CapturasTests.swift`

```swift
import SwiftUI
import Testing
@testable import Ruta

func tamano<V: View>(_ vista: V) -> CGFloat {
    let renderizador = ImageRenderer(content: vista)
    return renderizador.nsImage?.size.height ?? 0
}

@Test func sinElActorPrincipal() {
    #expect(tamano(TarjetaEnvio(guia: "EN-4471", destinatario: "Marta Rey", fragil: true)) > 0)
}
```

```bash
swift build --build-tests 2>&1 | grep -o "call to main actor-isolated initializer 'init(content:)' in a synchronous nonisolated context" | sort -u
```

```salida
call to main actor-isolated initializer 'init(content:)' in a synchronous nonisolated context
```

El compilador no deja dibujar una vista desde un contexto que no es el del hilo principal: el error aparece al compilar, no a medianoche en una ejecución.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2 dos veces. Debes ver: `captura: grabada` la primera vez y `captura: igual` la segunda, con `tarjeta-fragil.png` en `Referencias`.
2. Ejecuta el Ejemplo 3. Debes ver: `captura: distinta`, el mensaje `la captura cambió`, y el archivo `tarjeta-fragil.nuevo.png`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `call to main actor-isolated initializer 'init(content:)' in a synchronous nonisolated context`.

**Si no ves eso:** si la segunda ejecución dice `distinta`, la vista dibuja algo distinto cada vez (una fecha, un número al azar): fija esos valores en la prueba. Si cambias de Mac, borra `Referencias` y vuelve a grabarlas.

**Para ir más allá:** [Swift Testing](https://developer.apple.com/documentation/testing) · [XCTest](https://developer.apple.com/documentation/xctest) · [Pruebas de interfaz con XCUITest](https://developer.apple.com/documentation/xctest/user_interface_tests)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io9-xctest
pregunta: ¿Cuál es el framework de pruebas de Apple?
texto: XCTest
pista: "XC" de Xcode.
paso: Las pruebas necesitan un framework que las ejecute y afirme.
paso: XCTest provee las aserciones y el runner en Xcode.
```

```practica
id: io9-que-probar
pregunta: ¿Qué capa es la MÁS fácil y valiosa de cubrir con pruebas unitarias?
opciones:
- La vista (SwiftUI)
- [x] El ViewModel y el dominio (lógica sin UI)
- Los colores
- Las animaciones
pista: La lógica sin UI se prueba sin simulador.
paso: Probar la UI es más lento y frágil.
paso: La lógica del ViewModel/dominio se prueba rápido y aporta más valor.
```
