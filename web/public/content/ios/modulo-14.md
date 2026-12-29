# Módulo 14: Proyecto integrador — una app completa por capas

**Objetivo:** unir lo aprendido en una sola app, «Ruta de hoy», construida por capas que se prueban por separado y juntas: un dominio puro, una capa de datos con red y copia local, un modelo de pantalla con estados y una interfaz de SwiftUI. Cada capa se verifica con pruebas que se ejecutan de verdad en tu Mac.

**Vienes de:** [Módulo 13: SwiftUI avanzado — animación, diseño propio con `Layout` e interoperabilidad con UIKit](/curso/ios/13).

**Punto de partida:** los Módulos 0 a 13, un Mac con Xcode 16 o posterior y el simulador «iPhone 17».

**Para practicar:** un paquete nuevo `ruta-final` con cuatro destinos (`Dominio`, `Datos`, `Presentacion`, `Interfaz`) y una carpeta de pruebas. No hay servidor real: la red se sustituye por una falsa que decide qué responder, para poder probar también los casos de error. Eso significa que **no se probó** contra un servidor de verdad ni se revisó el aspecto visual con ojos humanos.

## Aprende construyendo
### Tema 1: Arquitectura por capas: el dominio en un paquete Swift · Integración · 45 min

#### Explicación

![Arquitectura por capas de una app iOS completa: Vistas SwiftUI, ViewModels, Dominio y Repositorios](/content/figures/sw-editorial/ios-m14-arquitectura-capas.svg)

Una app crece. Si las reglas del negocio (qué envío va primero) están mezcladas con la pantalla y la red, cada cambio rompe tres cosas y nada se puede probar sin abrir el simulador.

**Para qué sirve:** que lo más importante de la app, sus reglas, viva en un lugar pequeño, sin dependencias, que se prueba en segundos.

**Cómo se hace:** se crea un destino `Dominio` que solo usa la biblioteca estándar de Swift: tipos de datos (`Envio`) y funciones puras (`ordenarRuta`, `resumen`). Los demás destinos dependen de él; él no depende de ninguno. SwiftPM lo hace cumplir.

**Por qué funciona:** una función pura da siempre la misma salida para la misma entrada. Se prueba con datos de muestra, sin red, sin disco y sin pantalla; y como ninguna otra capa se importa desde él, cambiar la interfaz no puede romper una regla.

**Qué se ejecutó y qué no:** las pruebas del dominio corren en macOS. Las reglas no cambian entre macOS y iOS porque no usan nada propio de ninguno.

#### Ejemplos

```animacion
ios14-dominio
```

**Ejemplo 1 · El paquete, el dominio y la regla de orden**

```bash
mkdir ruta-final
cd ruta-final
mkdir -p Sources/Dominio Tests/RutaTests
```
`ruta-final/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Ruta",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "Ruta", targets: ["Dominio"])],
    targets: [
        .target(name: "Dominio"),
        .testTarget(name: "RutaTests", dependencies: ["Dominio"]),
    ]
)
```

`ruta-final/Sources/Dominio/Envio.swift`

```swift
// Codable, Sendable y Equatable en el dominio permiten decodificar, cruzar actores y probar estados sin envoltorios.
public enum EstadoEnvio: String, Codable, Sendable, Equatable {
    case pendiente
    case enRuta
    case entregado
}

public struct Envio: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let destinatario: String
    public let barrio: String
    public var estado: EstadoEnvio
    public let fragil: Bool

    public init(id: String, destinatario: String, barrio: String, estado: EstadoEnvio, fragil: Bool) {
        self.id = id
        self.destinatario = destinatario
        self.barrio = barrio
        self.estado = estado
        self.fragil = fragil
    }
}
```

`ruta-final/Sources/Dominio/Ruta.swift`

```swift
/// Orden de la ruta: lo entregado al final, lo frágil primero, luego por barrio y por guía.
public func ordenarRuta(_ envios: [Envio]) -> [Envio] {
    envios.sorted { a, b in
        if (a.estado == .entregado) != (b.estado == .entregado) { return b.estado == .entregado }
        if a.fragil != b.fragil { return a.fragil }
        if a.barrio != b.barrio { return a.barrio < b.barrio }
        return a.id < b.id
    }
}

public struct ResumenDelDia: Equatable, Sendable {
    public let porEntregar: Int
    public let entregados: Int
    public let fragilesPorEntregar: Int
}

public func resumen(_ envios: [Envio]) -> ResumenDelDia {
    let pendientes = envios.filter { $0.estado != .entregado }
    return ResumenDelDia(
        porEntregar: pendientes.count,
        entregados: envios.count - pendientes.count,
        fragilesPorEntregar: pendientes.filter(\.fragil).count)
}
```

`ruta-final/Tests/RutaTests/Registro.swift`

```swift
import Foundation

/// Las pruebas anotan lo que miden en un archivo del paquete, para poder leerlo desde la terminal.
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

`ruta-final/Tests/RutaTests/Muestra.swift`

```swift
@testable import Dominio

// Datos desordenados adrede (entregado primero, frágil después) para que las pruebas detecten si falla el ordenamiento.
let muestra = [
    Envio(id: "EN-4473", destinatario: "Sara Paz", barrio: "Chapinero", estado: .entregado, fragil: false),
    Envio(id: "EN-4472", destinatario: "Luis Pardo", barrio: "Usaquén", estado: .enRuta, fragil: false),
    Envio(id: "EN-4471", destinatario: "Marta Rey", barrio: "Chapinero", estado: .pendiente, fragil: true),
    Envio(id: "EN-4474", destinatario: "Ana Gil", barrio: "Chapinero", estado: .pendiente, fragil: false),
]
```

`ruta-final/Tests/RutaTests/OrdenTests.swift`

```swift
import XCTest
@testable import Dominio

final class OrdenTests: XCTestCase {
    func testOrdenDeLaRuta() {
        Registro.reiniciar()
        // Se registra el orden completo para verificar visualmente la prioridad de frágiles, barrio y estado.
        for envio in ordenarRuta(muestra) {
            Registro.anotar("\(envio.id) \(envio.barrio) \(envio.fragil ? "frágil" : "normal") \(envio.estado.rawValue)")
        }
        Registro.guardar("orden")
    }
}
```

```bash
swift test --filter OrdenTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-orden.txt
```

```salida
Executed 1 test, with 0 failures
EN-4471 Chapinero frágil pendiente
EN-4474 Chapinero normal pendiente
EN-4472 Usaquén normal enRuta
EN-4473 Chapinero normal entregado
```

Lo frágil va primero, después lo demás por barrio, y lo ya entregado queda al final. La regla vive en una función de cuatro líneas que se leyó y se probó sin abrir nada más.

**Ejemplo 2 · El resumen del día y el caso vacío**

`ruta-final/Tests/RutaTests/ResumenTests.swift`

```swift
import XCTest
@testable import Dominio

final class ResumenTests: XCTestCase {
    func testResumenes() {
        Registro.reiniciar()
        let hoy = resumen(muestra)
        Registro.anotar("por entregar \(hoy.porEntregar), entregados \(hoy.entregados), frágiles por entregar \(hoy.fragilesPorEntregar)")
        // Probar la lista vacía asegura que los contadores arranquen en cero y no fallen por índice.
        let vacio = resumen([])
        Registro.anotar("lista vacía: \(vacio.porEntregar), \(vacio.entregados), \(vacio.fragilesPorEntregar)")
        Registro.guardar("resumen")
    }
}
```

```bash
swift test --filter ResumenTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-resumen.txt
```

```salida
Executed 1 test, with 0 failures
por entregar 3, entregados 1, frágiles por entregar 1
lista vacía: 0, 0, 0
```

Con la muestra hay tres por entregar, uno entregado y uno frágil por entregar. Con la lista vacía todo es cero: el caso que más se olvida es el que más pantallas en blanco produce.

**Ejemplo 3 · El formato de los datos: leer, rechazar y escribir**

`ruta-final/Tests/RutaTests/CodificacionTests.swift`

```swift
import XCTest
@testable import Dominio

final class CodificacionTests: XCTestCase {
    func testElJSONSeLeeYSeEscribe() throws {
        Registro.reiniciar()
        let bueno = Data(#"{"id":"EN-1","destinatario":"Ana","barrio":"Suba","estado":"enRuta","fragil":false}"#.utf8)
        let envio = try JSONDecoder().decode(Envio.self, from: bueno)
        Registro.anotar("leído: \(envio.id) en estado \(envio.estado.rawValue)")

        // Un estado desconocido debe fallar al decodificar en vez de inventar un caso y corromper silenciosamente la ruta.
        let raro = Data(#"{"id":"EN-2","destinatario":"Ana","barrio":"Suba","estado":"perdido","fragil":false}"#.utf8)
        do {
            _ = try JSONDecoder().decode(Envio.self, from: raro)
            Registro.anotar("estado desconocido: aceptado")
        } catch {
            Registro.anotar("estado desconocido: rechazado")
        }

        let escrito = String(decoding: try JSONEncoder().encode(envio.estado), as: UTF8.self)
        Registro.anotar("estado escrito: \(escrito)")
        Registro.guardar("codificacion")
    }
}
```

```bash
swift test --filter CodificacionTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-codificacion.txt
```

```salida
Executed 1 test, with 0 failures
leído: EN-1 en estado enRuta
estado desconocido: rechazado
estado escrito: "enRuta"
```

El tipo lee un envío correcto, **rechaza** un estado que no conoce y escribe el estado con el mismo nombre que lee. Rechazar es mejor que adivinar: un dato raro llega a la pantalla como error y no como un envío mal pintado.

**Ejemplo 4 · Rompe: una regla de orden incompleta**

`ruta-final/Sources/Dominio/Ruta.swift`

```swift
/// Con un error: ya no deja lo entregado al final.
/// Orden de la ruta: lo entregado al final, lo frágil primero, luego por barrio y por guía.
public func ordenarRuta(_ envios: [Envio]) -> [Envio] {
    envios.sorted { a, b in
        if a.fragil != b.fragil { return a.fragil }
        if a.barrio != b.barrio { return a.barrio < b.barrio }
        return a.id < b.id
    }
}

public struct ResumenDelDia: Equatable, Sendable {
    public let porEntregar: Int
    public let entregados: Int
    public let fragilesPorEntregar: Int
}

public func resumen(_ envios: [Envio]) -> ResumenDelDia {
    let pendientes = envios.filter { $0.estado != .entregado }
    return ResumenDelDia(
        porEntregar: pendientes.count,
        entregados: envios.count - pendientes.count,
        fragilesPorEntregar: pendientes.filter(\.fragil).count)
}
```

`ruta-final/Tests/RutaTests/RompeOrdenTests.swift`

```swift
import XCTest
@testable import Dominio

final class RompeOrdenTests: XCTestCase {
    func testLoEntregadoVaAlFinal() {
        Registro.reiniciar()
        let ordenados = ordenarRuta(muestra)
        Registro.anotar("orden: \(ordenados.map(\.id).joined(separator: ", "))")
        Registro.guardar("rompe-orden")
        // Si una regresión ignora el estado al ordenar, el envío ya entregado dejará de quedar al final.
        XCTAssertEqual(ordenados.last?.id, "EN-4473", "lo entregado debe quedar al final")
    }
}
```

```bash
swift test --filter RompeOrdenTests 2>&1 | grep -o "XCTAssert[A-Za-z]* failed.*\|Executed [0-9]* tests\?, with [0-9]* failures\?" | awk '!v[$0]++'
cat salida-rompe-orden.txt
```

```salida
XCTAssertEqual failed: ("Optional("EN-4472")") is not equal to ("Optional("EN-4473")") - lo entregado debe quedar al final
Executed 1 test, with 1 failure
orden: EN-4471, EN-4473, EN-4474, EN-4472
```

Sin la primera regla, el envío ya entregado se cuela entre los pendientes y la prueba lo detecta. Se restaura el archivo del Ejemplo 1:

`ruta-final/Sources/Dominio/Ruta.swift`

```swift
/// Orden de la ruta: lo entregado al final, lo frágil primero, luego por barrio y por guía.
public func ordenarRuta(_ envios: [Envio]) -> [Envio] {
    envios.sorted { a, b in
        if (a.estado == .entregado) != (b.estado == .entregado) { return b.estado == .entregado }
        if a.fragil != b.fragil { return a.fragil }
        if a.barrio != b.barrio { return a.barrio < b.barrio }
        return a.id < b.id
    }
}

public struct ResumenDelDia: Equatable, Sendable {
    public let porEntregar: Int
    public let entregados: Int
    public let fragilesPorEntregar: Int
}

public func resumen(_ envios: [Envio]) -> ResumenDelDia {
    let pendientes = envios.filter { $0.estado != .entregado }
    return ResumenDelDia(
        porEntregar: pendientes.count,
        entregados: envios.count - pendientes.count,
        fragilesPorEntregar: pendientes.filter(\.fragil).count)
}
```

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `XCTAssertEqual failed` y `with 1 failure`.

**Si no ves eso:** si `swift test` dice que no encuentra el destino, revisa que `Package.swift` esté en la raíz de `ruta-final`. Si el filtro no ejecuta nada, comprueba el nombre exacto de la clase de pruebas.

### Tema 2: Datos: cliente HTTP, copia local y repositorio · Integración · 50 min

#### Explicación

La red falla, tarda o responde cosas raras. Una app que solo funciona con una conexión perfecta es una app que se ve rota en el metro.

**Para qué sirve:** traer los envíos del servidor, guardarlos en el teléfono y seguir mostrando algo útil cuando no hay conexión.

**Cómo se hace:** tres piezas. Un **cliente HTTP** que pide los datos y traduce cada fallo a un error tipado (`sinConexion`, `servidor(código)`, `datosInvalidos`). Una **copia local**, un archivo con los últimos datos buenos. Un **repositorio** que primero intenta la red y, si falla, usa la copia. La capa de arriba solo conoce al repositorio.

**Por qué funciona:** al ocultar de dónde vienen los datos tras un repositorio, la pantalla no cambia aunque cambie la fuente. Y como cada fallo tiene su propio error, la pantalla puede decir algo preciso.

**Qué se ejecutó y qué no:** la red se **sustituyó** con una falsa (un `URLProtocol` que responde lo que cada prueba pide). La conexión real, el tiempo de espera y la caché del sistema no se probaron.

#### Ejemplos

```animacion
ios14-datos
```

**Ejemplo 1 · El cliente HTTP con una red falsa**

`ruta-final/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Ruta",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "Ruta", targets: ["Dominio", "Datos"])],
    targets: [
        .target(name: "Dominio"),
        .target(name: "Datos", dependencies: ["Dominio"]),
        .testTarget(name: "RutaTests", dependencies: ["Dominio", "Datos"]),
    ]
)
```

```bash
mkdir -p Sources/Datos
```

`ruta-final/Sources/Datos/ClienteHTTP.swift`

```swift
import Dominio
import Foundation

public enum ErrorDeRed: Error, Equatable, Sendable {
    case sinConexion
    case servidor(Int)
    case datosInvalidos
}

public protocol ClienteEnvios: Sendable {
    func cargar() async throws -> [Envio]
}

public struct ClienteHTTP: ClienteEnvios {
    let sesion: URLSession
    let url: URL

    public init(sesion: URLSession = .shared, url: URL) {
        self.sesion = sesion
        self.url = url
    }

    public func cargar() async throws -> [Envio] {
        let datos: Data
        let respuesta: URLResponse
        do {
            (datos, respuesta) = try await sesion.data(from: url)
        } catch {
            throw ErrorDeRed.sinConexion
        }
        // URLSession no lanza error para respuestas 4xx/5xx; se valida el código HTTP para no intentar decodificar un error.
        if let http = respuesta as? HTTPURLResponse, !(200..<300).contains(http.statusCode) {
            throw ErrorDeRed.servidor(http.statusCode)
        }
        // Separar fallo de red y fallo de JSON permite mostrar mensajes distintos y decidir cuándo reintentar.
        do {
            return try JSONDecoder().decode([Envio].self, from: datos)
        } catch {
            throw ErrorDeRed.datosInvalidos
        }
    }
}
```

`ruta-final/Sources/Datos/CopiaLocal.swift`

```swift
import Dominio
import Foundation

public struct CopiaLocal: Sendable {
    let archivo: URL

    public init(archivo: URL) {
        self.archivo = archivo
    }

    public func guardar(_ envios: [Envio]) throws {
        // .atomic escribe primero a un archivo temporal y lo reemplaza al final para evitar caché corrupta a mitad de escritura.
        try JSONEncoder().encode(envios).write(to: archivo, options: .atomic)
    }

    public func leer() -> [Envio]? {
        // Un archivo ausente o ilegible se trata como caché fría (nil) para no ocultar el error real de red.
        guard let datos = try? Data(contentsOf: archivo) else { return nil }
        return try? JSONDecoder().decode([Envio].self, from: datos)
    }
}
```

`ruta-final/Sources/Datos/Repositorio.swift`

```swift
import Dominio

public struct Resultado: Equatable, Sendable {
    public let envios: [Envio]
    public let desdeCopia: Bool

    public init(envios: [Envio], desdeCopia: Bool) {
        self.envios = envios
        self.desdeCopia = desdeCopia
    }
}

public protocol RepositorioDeEnvios: Sendable {
    func cargar() async throws -> Resultado
}

public struct Repositorio: RepositorioDeEnvios {
    let cliente: any ClienteEnvios
    let copia: CopiaLocal

    public init(cliente: any ClienteEnvios, copia: CopiaLocal) {
        self.cliente = cliente
        self.copia = copia
    }

    public func cargar() async throws -> Resultado {
        do {
            let envios = try await cliente.cargar()
            // Si falla guardar la copia no se descarta la respuesta válida que ya se obtuvo del servidor.
            try? copia.guardar(envios)
            return Resultado(envios: envios, desdeCopia: false)
        } catch {
            // Solo se devuelve caché si existe; de lo contrario se propaga el error original para avisar al usuario.
            if let guardados = copia.leer() {
                return Resultado(envios: guardados, desdeCopia: true)
            }
            throw error
        }
    }
}
```

`ruta-final/Tests/RutaTests/Falso.swift`

```swift
import Foundation

/// Sustituye a la red: cada prueba decide qué responde.
final class Falso: URLProtocol, @unchecked Sendable {
    nonisolated(unsafe) static var respuesta: (@Sendable () throws -> (Int, Data))?

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        do {
            guard let respuesta = Falso.respuesta else { throw URLError(.badServerResponse) }
            let (codigo, datos) = try respuesta()
            let http = HTTPURLResponse(url: request.url!, statusCode: codigo, httpVersion: nil, headerFields: nil)!
            client?.urlProtocol(self, didReceive: http, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: datos)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }

    override func stopLoading() {}
}

func sesionFalsa() -> URLSession {
    let configuracion = URLSessionConfiguration.ephemeral
    configuracion.protocolClasses = [Falso.self]
    return URLSession(configuration: configuracion)
}

let jsonDeEnvios = Data(#"[{"id":"EN-4471","destinatario":"Marta Rey","barrio":"Chapinero","estado":"pendiente","fragil":true},{"id":"EN-4472","destinatario":"Luis Pardo","barrio":"Usaquén","estado":"enRuta","fragil":false},{"id":"EN-4473","destinatario":"Sara Paz","barrio":"Chapinero","estado":"entregado","fragil":false}]"#.utf8)

func archivoTemporal() -> URL {
    FileManager.default.temporaryDirectory.appendingPathComponent("copia-\(UUID().uuidString).json")
}
```

`ruta-final/Tests/RutaTests/ClienteTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio

final class ClienteTests: XCTestCase {
    let url = URL(string: "https://ejemplo.invalid/envios")!

    func testCargaCorrecta() async throws {
        Registro.reiniciar()
        // La sesión interceptada con URLProtocol permite probar el cliente real sin depender de red externa ni latencia.
        Falso.respuesta = { (200, jsonDeEnvios) }
        let envios = try await ClienteHTTP(sesion: sesionFalsa(), url: url).cargar()
        Registro.anotar("recibidos: \(envios.count)")
        Registro.anotar("primero: \(envios[0].id), \(envios[0].destinatario), \(envios[0].estado.rawValue)")
        Registro.guardar("cliente-ok")
    }
}
```

```bash
swift test --filter ClienteTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-cliente-ok.txt
```

```salida
Executed 1 test, with 0 failures
recibidos: 3
primero: EN-4471, Marta Rey, pendiente
```

La respuesta fingida se leyó como tres envíos del tipo del dominio. La red falsa permite probar sin internet y, sobre todo, provocar los fallos que no se pueden pedir a un servidor real.

**Ejemplo 2 · Los tres fallos, cada uno con su error**

`ruta-final/Tests/RutaTests/ClienteTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio

final class ClienteTests: XCTestCase {
    let url = URL(string: "https://ejemplo.invalid/envios")!

    private func resultado() async -> String {
        do {
            _ = try await ClienteHTTP(sesion: sesionFalsa(), url: url).cargar()
            return "sin error"
        } catch {
            return "\(error)"
        }
    }

    func testLosTresFallos() async {
        Registro.reiniciar()
        // Se cubren los tres modos de fallo (HTTP 500, sin red y JSON inválido) para garantizar errores de dominio distintos.
        Falso.respuesta = { (500, Data()) }
        Registro.anotar("servidor responde 500 → \(await resultado())")
        Falso.respuesta = { throw URLError(.notConnectedToInternet) }
        Registro.anotar("sin internet → \(await resultado())")
        Falso.respuesta = { (200, Data("no es json".utf8)) }
        Registro.anotar("respuesta dañada → \(await resultado())")
        Registro.guardar("cliente-fallos")
    }
}
```

```bash
swift test --filter ClienteTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-cliente-fallos.txt
```

```salida
Executed 1 test, with 0 failures
servidor responde 500 → servidor(500)
sin internet → sinConexion
respuesta dañada → datosInvalidos
```

Un código 500, una conexión caída y un cuerpo que no es JSON producen tres errores distintos. Esa diferencia es lo que permite, más arriba, decir «sin conexión» en un caso y «el servidor falló» en otro.

**Ejemplo 3 · El repositorio: red, copia y el caso sin nada**

`ruta-final/Tests/RutaTests/RepositorioTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio

final class RepositorioTests: XCTestCase {
    let url = URL(string: "https://ejemplo.invalid/envios")!

    func testSinRedUsaLaCopia() async throws {
        Registro.reiniciar()
        let repositorio = Repositorio(
            cliente: ClienteHTTP(sesion: sesionFalsa(), url: url),
            copia: CopiaLocal(archivo: archivoTemporal()))

        Falso.respuesta = { (200, jsonDeEnvios) }
        let enLinea = try await repositorio.cargar()
        Registro.anotar("con red: \(enLinea.envios.count) envíos, desde copia: \(enLinea.desdeCopia)")

        // Tras una carga exitosa, simular pérdida de red verifica el respaldo automático y la bandera `desdeCopia`.
        Falso.respuesta = { throw URLError(.notConnectedToInternet) }
        let sinRed = try await repositorio.cargar()
        Registro.anotar("sin red: \(sinRed.envios.count) envíos, desde copia: \(sinRed.desdeCopia)")

        // Usar un archivo temporal nuevo confirma que sin caché previa el error sí llega al llamador.
        let vacio = Repositorio(
            cliente: ClienteHTTP(sesion: sesionFalsa(), url: url),
            copia: CopiaLocal(archivo: archivoTemporal()))
        do {
            _ = try await vacio.cargar()
        } catch {
            Registro.anotar("sin red y sin copia: \(error)")
        }
        Registro.guardar("repositorio")
    }
}
```

```bash
swift test --filter RepositorioTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-repositorio.txt
```

```salida
Executed 1 test, with 0 failures
con red: 3 envíos, desde copia: false
sin red: 3 envíos, desde copia: true
sin red y sin copia: sinConexion
```

Con red, los datos vienen del servidor y se guardan. Sin red, los mismos tres envíos llegan de la copia y el resultado lo dice (`desde copia: true`). Sin red **y** sin copia no hay nada que mostrar, y el error se propaga en lugar de inventar datos.

**Ejemplo 4 · Rompe: un repositorio que no guarda la copia**

`ruta-final/Sources/Datos/Repositorio.swift`

```swift
import Dominio

public struct Resultado: Equatable, Sendable {
    public let envios: [Envio]
    public let desdeCopia: Bool

    public init(envios: [Envio], desdeCopia: Bool) {
        self.envios = envios
        self.desdeCopia = desdeCopia
    }
}

public protocol RepositorioDeEnvios: Sendable {
    func cargar() async throws -> Resultado
}

/// Con un error: no guarda la copia local.
public struct Repositorio: RepositorioDeEnvios {
    let cliente: any ClienteEnvios
    let copia: CopiaLocal

    public init(cliente: any ClienteEnvios, copia: CopiaLocal) {
        self.cliente = cliente
        self.copia = copia
    }

    public func cargar() async throws -> Resultado {
        do {
            let envios = try await cliente.cargar()
            return Resultado(envios: envios, desdeCopia: false)
        } catch {
            if let guardados = copia.leer() {
                return Resultado(envios: guardados, desdeCopia: true)
            }
            throw error
        }
    }
}
```

`ruta-final/Tests/RutaTests/RepositorioTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio

final class RepositorioTests: XCTestCase {
    let url = URL(string: "https://ejemplo.invalid/envios")!

    func testSinRedDebeUsarLaCopia() async {
        Registro.reiniciar()
        let repositorio = Repositorio(
            cliente: ClienteHTTP(sesion: sesionFalsa(), url: url),
            copia: CopiaLocal(archivo: archivoTemporal()))
        Falso.respuesta = { (200, jsonDeEnvios) }
        _ = try? await repositorio.cargar()
        // Hacer caer la red tras la primera carga atrapa el error silencioso de olvidar persistir la copia local.
        Falso.respuesta = { throw URLError(.notConnectedToInternet) }
        do {
            let resultado = try await repositorio.cargar()
            Registro.anotar("sin red: \(resultado.envios.count) envíos")
        } catch {
            Registro.anotar("sin red: falló con \(error)")
            XCTFail("debía responder con la copia local")
        }
        Registro.guardar("repositorio-rompe")
    }
}
```

```bash
swift test --filter RepositorioTests 2>&1 | grep -o "XCTAssert[A-Za-z]* failed.*\|Executed [0-9]* tests\?, with [0-9]* failures\?" | awk '!v[$0]++'
cat salida-repositorio-rompe.txt
```

```salida
Executed 1 test, with 1 failure
sin red: falló con sinConexion
```

Sin guardar, la segunda carga no tiene copia a la que recurrir y falla. Es un error que nadie ve mientras haya red, y por eso la prueba hace caer la red a propósito. Se restaura el archivo del Ejemplo 1:

`ruta-final/Sources/Datos/Repositorio.swift`

```swift
import Dominio

public struct Resultado: Equatable, Sendable {
    public let envios: [Envio]
    public let desdeCopia: Bool

    public init(envios: [Envio], desdeCopia: Bool) {
        self.envios = envios
        self.desdeCopia = desdeCopia
    }
}

public protocol RepositorioDeEnvios: Sendable {
    func cargar() async throws -> Resultado
}

public struct Repositorio: RepositorioDeEnvios {
    let cliente: any ClienteEnvios
    let copia: CopiaLocal

    public init(cliente: any ClienteEnvios, copia: CopiaLocal) {
        self.cliente = cliente
        self.copia = copia
    }

    public func cargar() async throws -> Resultado {
        do {
            let envios = try await cliente.cargar()
            // Versión restaurada: persistir tras cada carga correcta habilita el modo sin conexión en llamadas posteriores.
            try? copia.guardar(envios)
            return Resultado(envios: envios, desdeCopia: false)
        } catch {
            // La copia solo actúa como respaldo; sin datos locales se relanza el error para no mostrar una lista vacía falsa.
            if let guardados = copia.leer() {
                return Resultado(envios: guardados, desdeCopia: true)
            }
            throw error
        }
    }
}
```

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `Executed 1 test, with 1 failure` y `sin red: falló con sinConexion`.

**Si no ves eso:** si `Falso` no se encuentra, revisa que `Falso.swift` esté en `Tests/RutaTests`. Si una prueba se queda esperando, la red falsa no tenía respuesta configurada: asigna `Falso.respuesta` antes de cada llamada.

### Tema 3: Presentación: el modelo de la pantalla con `@Observable` y `@MainActor` · Integración · 40 min

#### Explicación

La pantalla no debería saber de redes ni de archivos. Debería saber en qué **estado** está: cargando, con datos, vacía o con un error.

**Para qué sirve:** un solo lugar que decide qué debe mostrar la pantalla, fácil de probar sin dibujar nada.

**Cómo se hace:** una clase marcada `@Observable` (para que SwiftUI se entere de los cambios) y `@MainActor` (para que se use desde el hilo de la interfaz). Tiene una propiedad `estado`, un tipo enumerado con un caso por situación, y una función `cargar()` que pide al repositorio y traduce el resultado o el error al estado que toca.

**Por qué funciona:** un enumerado obliga a manejar cada caso: el compilador avisa si falta uno. Y como el modelo recibe un repositorio por su protocolo, las pruebas le dan uno falso y comprueban cada estado.

**Qué se ejecutó y qué no:** los estados y las transiciones se probaron con repositorios falsos. Cómo se redibuja SwiftUI al cambiar el estado se ve en el Tema 4.

#### Ejemplos

```animacion
ios14-presentacion
```

**Ejemplo 1 · El modelo y una carga correcta**

`ruta-final/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Ruta",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "Ruta", targets: ["Dominio", "Datos", "Presentacion"])],
    targets: [
        .target(name: "Dominio"),
        .target(name: "Datos", dependencies: ["Dominio"]),
        .target(name: "Presentacion", dependencies: ["Dominio", "Datos"]),
        .testTarget(name: "RutaTests", dependencies: ["Dominio", "Datos", "Presentacion"]),
    ]
)
```

```bash
mkdir -p Sources/Presentacion
```

`ruta-final/Sources/Datos/Repositorio.swift` no cambia: déjalo como está.

`ruta-final/Sources/Presentacion/PantallaRutaModelo.swift`

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```swift
import Datos
import Dominio
import Observation

// @MainActor garantiza que `estado` solo mute en el hilo principal y @Observable limita el redibujo a lo leído.
@MainActor
@Observable
public final class PantallaRutaModelo {
    public enum Estado: Equatable {
        case cargando
        case vacio
        case lista([Envio], desdeCopia: Bool)
        case error(String)
    }

    public private(set) var estado: Estado = .cargando
    private let repositorio: any RepositorioDeEnvios

    public init(repositorio: any RepositorioDeEnvios) {
        self.repositorio = repositorio
    }

    public func cargar() async {
        estado = .cargando
        do {
            let resultado = try await repositorio.cargar()
            if resultado.envios.isEmpty {
                estado = .vacio
            } else {
                estado = .lista(ordenarRuta(resultado.envios), desdeCopia: resultado.desdeCopia)
            }
        } catch let error as ErrorDeRed {
            estado = .error(Self.mensaje(error))
        // Capturar errores ajenos a ErrorDeRed evita exponer detalles técnicos crudos en la interfaz.
        } catch {
            estado = .error("Algo salió mal. Inténtalo de nuevo.")
        }
    }

    static func mensaje(_ error: ErrorDeRed) -> String {
        switch error {
        case .sinConexion: "Sin conexión y sin datos guardados."
        case .servidor(let codigo): "El servidor respondió con el código \(codigo)."
        case .datosInvalidos: "Los datos recibidos no se pueden leer."
        }
    }
}
```

</details>

`ruta-final/Tests/RutaTests/Dobles.swift`

```swift
import Datos
import Dominio
import Presentacion

struct RepoFalso: RepositorioDeEnvios {
    let resultado: Result<Resultado, any Error>

    func cargar() async throws -> Resultado {
        try resultado.get()
    }
}

// Actor para poder mutar la cola de respuestas de forma segura bajo concurrencia al simular reintentos.
actor RepoEnSecuencia: RepositorioDeEnvios {
    private var respuestas: [Result<Resultado, any Error>]

    init(_ respuestas: [Result<Resultado, any Error>]) {
        self.respuestas = respuestas
    }

    func cargar() async throws -> Resultado {
        try respuestas.removeFirst().get()
    }
}

@MainActor
func describir(_ estado: PantallaRutaModelo.Estado) -> String {
    switch estado {
    case .cargando: "cargando"
    case .vacio: "vacío"
    case .lista(let envios, let desdeCopia): "lista de \(envios.count) (\(envios.map(\.id).joined(separator: ", "))), desde copia: \(desdeCopia)"
    case .error(let mensaje): "error: \(mensaje)"
    }
}
```

`ruta-final/Tests/RutaTests/ModeloTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio
@testable import Presentacion

@MainActor
final class ModeloTests: XCTestCase {
    func testCargaCorrecta() async {
        Registro.reiniciar()
        // Inyectar RepoFalso aísla la transición inicial .cargando -> .lista de la red y del disco.
        let modelo = PantallaRutaModelo(repositorio: RepoFalso(resultado: .success(Resultado(envios: muestra, desdeCopia: false))))
        Registro.anotar("al crear: \(describir(modelo.estado))")
        await modelo.cargar()
        Registro.anotar("tras cargar: \(describir(modelo.estado))")
        Registro.guardar("modelo-1")
    }
}
```

```bash
swift test --filter ModeloTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-modelo-1.txt
```

```salida
Executed 1 test, with 0 failures
al crear: cargando
tras cargar: lista de 4 (EN-4471, EN-4474, EN-4472, EN-4473), desde copia: false
```

Al crearse, el modelo está en `cargando`. Tras `cargar()`, la lista llega **ordenada** por la regla del dominio: lo frágil primero y lo entregado al final.

**Ejemplo 2 · Un estado por cada situación**

`ruta-final/Tests/RutaTests/ModeloTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio
@testable import Presentacion

@MainActor
final class ModeloTests: XCTestCase {
    private func estado(para resultado: Result<Resultado, any Error>) async -> String {
        let modelo = PantallaRutaModelo(repositorio: RepoFalso(resultado: resultado))
        await modelo.cargar()
        return describir(modelo.estado)
    }

    // Se ejercitan vacío, copia local, errores conocidos y error ajeno para cubrir todas las ramas del switch.
    func testLosCincoEstados() async {
        Registro.reiniciar()
        Registro.anotar("sin envíos → \(await estado(para: .success(Resultado(envios: [], desdeCopia: false))))")
        Registro.anotar("copia local → \(await estado(para: .success(Resultado(envios: muestra, desdeCopia: true))))")
        Registro.anotar("sin conexión → \(await estado(para: .failure(ErrorDeRed.sinConexion)))")
        Registro.anotar("servidor 503 → \(await estado(para: .failure(ErrorDeRed.servidor(503))))")
        Registro.anotar("error ajeno → \(await estado(para: .failure(URLError(.cancelled))))")
        Registro.guardar("modelo-2")
    }
}
```

```bash
swift test --filter ModeloTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-modelo-2.txt
```

```salida
Executed 1 test, with 0 failures
sin envíos → vacío
copia local → lista de 4 (EN-4471, EN-4474, EN-4472, EN-4473), desde copia: true
sin conexión → error: Sin conexión y sin datos guardados.
servidor 503 → error: El servidor respondió con el código 503.
error ajeno → error: Algo salió mal. Inténtalo de nuevo.
```

Cada situación tiene su propio estado y su propio mensaje: sin envíos, datos de la copia (con la marca), sin conexión, error del servidor y un error que no es de red. Ningún caso queda sin texto.

**Ejemplo 3 · Reintentar después de un error**

`ruta-final/Tests/RutaTests/ModeloTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio
@testable import Presentacion

@MainActor
final class ModeloTests: XCTestCase {
    func testReintentarDespuesDeUnError() async {
        Registro.reiniciar()
        // RepoEnSecuencia comprueba que el modelo se recupera limpiamente al reintentar tras un fallo transitorio.
        let repositorio = RepoEnSecuencia([
            .failure(ErrorDeRed.sinConexion),
            .success(Resultado(envios: muestra, desdeCopia: false)),
        ])
        let modelo = PantallaRutaModelo(repositorio: repositorio)
        await modelo.cargar()
        Registro.anotar("primer intento: \(describir(modelo.estado))")
        await modelo.cargar()
        Registro.anotar("segundo intento: \(describir(modelo.estado))")
        Registro.guardar("modelo-3")
    }
}
```

```bash
swift test --filter ModeloTests 2>&1 | grep -o "Executed [0-9]* tests\?, with [0-9]* failures\?" | tail -1
cat salida-modelo-3.txt
```

```salida
Executed 1 test, with 0 failures
primer intento: error: Sin conexión y sin datos guardados.
segundo intento: lista de 4 (EN-4471, EN-4474, EN-4472, EN-4473), desde copia: false
```

El primer intento falla y deja el estado en error; el segundo lo reemplaza por la lista. El modelo no se queda atascado en el error: `cargar()` siempre empieza volviendo a `cargando`.

**Ejemplo 4 · Rompe: un modelo que no ordena**

`ruta-final/Sources/Presentacion/PantallaRutaModelo.swift`

<details>
<summary>Red de seguridad: ver código completo (46 líneas)</summary>

```swift
import Datos
import Dominio
import Observation

/// Con un error: no ordena la ruta.
@MainActor
@Observable
public final class PantallaRutaModelo {
    public enum Estado: Equatable {
        case cargando
        case vacio
        case lista([Envio], desdeCopia: Bool)
        case error(String)
    }

    public private(set) var estado: Estado = .cargando
    private let repositorio: any RepositorioDeEnvios

    public init(repositorio: any RepositorioDeEnvios) {
        self.repositorio = repositorio
    }

    public func cargar() async {
        estado = .cargando
        do {
            let resultado = try await repositorio.cargar()
            if resultado.envios.isEmpty {
                estado = .vacio
            } else {
                estado = .lista(resultado.envios, desdeCopia: resultado.desdeCopia)
            }
        } catch let error as ErrorDeRed {
            estado = .error(Self.mensaje(error))
        } catch {
            estado = .error("Algo salió mal. Inténtalo de nuevo.")
        }
    }

    static func mensaje(_ error: ErrorDeRed) -> String {
        switch error {
        case .sinConexion: "Sin conexión y sin datos guardados."
        case .servidor(let codigo): "El servidor respondió con el código \(codigo)."
        case .datosInvalidos: "Los datos recibidos no se pueden leer."
        }
    }
}
```

</details>

`ruta-final/Tests/RutaTests/RompeModeloTests.swift`

```swift
import XCTest
@testable import Datos
@testable import Dominio
@testable import Presentacion

@MainActor
final class RompeModeloTests: XCTestCase {
    func testLaListaLlegaOrdenada() async {
        Registro.reiniciar()
        let modelo = PantallaRutaModelo(repositorio: RepoFalso(resultado: .success(Resultado(envios: muestra, desdeCopia: false))))
        await modelo.cargar()
        Registro.anotar(describir(modelo.estado))
        Registro.guardar("rompe-modelo")
        guard case .lista(let envios, _) = modelo.estado else { return XCTFail("debía haber una lista") }
        // Garantiza que el modelo aplique `ordenarRuta` y no entregue el arreglo crudo tal como llegó del repositorio.
        XCTAssertEqual(envios.first?.id, "EN-4471", "la ruta debe empezar por lo frágil")
    }
}
```

```bash
swift test --filter RompeModeloTests 2>&1 | grep -o "XCTAssert[A-Za-z]* failed.*\|Executed [0-9]* tests\?, with [0-9]* failures\?" | awk '!v[$0]++'
cat salida-rompe-modelo.txt
```

```salida
XCTAssertEqual failed: ("Optional("EN-4473")") is not equal to ("Optional("EN-4471")") - la ruta debe empezar por lo frágil
Executed 1 test, with 1 failure
lista de 4 (EN-4473, EN-4472, EN-4471, EN-4474), desde copia: false
```

Sin usar la regla del dominio, la lista llega en el orden del servidor y la prueba lo detecta. Se restaura el archivo del Ejemplo 1:

`ruta-final/Sources/Presentacion/PantallaRutaModelo.swift`

<details>
<summary>Red de seguridad: ver código completo (47 líneas)</summary>

```swift
import Datos
import Dominio
import Observation

@MainActor
@Observable
public final class PantallaRutaModelo {
    public enum Estado: Equatable {
        case cargando
        case vacio
        case lista([Envio], desdeCopia: Bool)
        case error(String)
    }

    public private(set) var estado: Estado = .cargando
    private let repositorio: any RepositorioDeEnvios

    public init(repositorio: any RepositorioDeEnvios) {
        self.repositorio = repositorio
    }

    public func cargar() async {
        estado = .cargando
        do {
            let resultado = try await repositorio.cargar()
            if resultado.envios.isEmpty {
                estado = .vacio
            } else {
                // Restaurar `ordenarRuta` mantiene la regla de negocio en Presentacion/Dominio y no en cada vista SwiftUI.
                estado = .lista(ordenarRuta(resultado.envios), desdeCopia: resultado.desdeCopia)
            }
        } catch let error as ErrorDeRed {
            estado = .error(Self.mensaje(error))
        // El catch genérico resguarda la UI con un mensaje estable si aparece un error inesperado.
        } catch {
            estado = .error("Algo salió mal. Inténtalo de nuevo.")
        }
    }

    static func mensaje(_ error: ErrorDeRed) -> String {
        switch error {
        case .sinConexion: "Sin conexión y sin datos guardados."
        case .servidor(let codigo): "El servidor respondió con el código \(codigo)."
        case .datosInvalidos: "Los datos recibidos no se pueden leer."
        }
    }
}
```

</details>

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `XCTAssertEqual failed` y `with 1 failure`.

**Si no ves eso:** si el compilador dice que el modelo no es `Sendable` o que hay aislamiento de actor, comprueba que las pruebas llevan `@MainActor`. Si una prueba no termina, el repositorio falso se quedó sin respuestas: revisa la secuencia.

### Tema 4: Interfaz: cada estado en SwiftUI, comprobado en el simulador · Integración · 50 min

#### Explicación

La interfaz es la capa más fácil: solo debe **mostrar** el estado que le dan. Si el modelo ya decidió todo, la vista no necesita lógica.

**Para qué sirve:** que cada estado tenga su pantalla, que las cosas que dependen de una regla (el aviso de «datos guardados») salgan de una función que se pueda probar, y que la app completa se pueda comprobar de punta a punta.

**Cómo se hace:** una vista recibe el estado y usa `switch` para dibujar cada caso. Lo que no es dibujo (el aviso, la etiqueta de accesibilidad) vive en funciones aparte. Para la prueba de punta a punta se conectan las cuatro capas con la red falsa.

**Por qué funciona:** el `switch` sobre el enumerado es exhaustivo, así que un estado nuevo obliga a dibujarlo. Y probar de punta a punta confirma que las piezas, correctas por separado, también encajan.

**Qué se ejecutó y qué no:** se dibujó cada estado con `ImageRenderer` en el simulador de iPhone y se midió su altura. No se revisó el aspecto con ojos humanos, ni el comportamiento de un toque real, ni la app en un dispositivo físico.

**Lo que este proyecto no cubre:** El proyecto no se instaló en un teléfono ni se conectó a un servidor real. Faltan, y se dejan como práctica: el tiempo de espera de la red, la actualización de la lista al volver a primer plano, y la revisión con VoiceOver y con texto grande del Módulo 10. Cada una se puede añadir con la misma forma: una función o un estado nuevo, y una prueba que lo demuestre.

#### Ejemplos

```animacion
ios14-interfaz
```

**Ejemplo 1 · Cada estado se dibuja**

`ruta-final/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Ruta",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "Ruta", targets: ["Dominio", "Datos", "Presentacion", "Interfaz"])],
    targets: [
        .target(name: "Dominio"),
        .target(name: "Datos", dependencies: ["Dominio"]),
        .target(name: "Presentacion", dependencies: ["Dominio", "Datos"]),
        .target(name: "Interfaz", dependencies: ["Dominio", "Presentacion"]),
        .testTarget(name: "RutaTests", dependencies: ["Dominio", "Datos", "Presentacion", "Interfaz"]),
    ]
)
```

```bash
mkdir -p Sources/Interfaz
xcrun simctl list devices available 2>&1 | grep -c "iPhone 17 (" || true
```

```salida
1
```

Sirve cualquier número mayor que 0: es la cantidad de simuladores de iPhone 17 instalados. Si sale `0`, instala uno en Xcode → Settings → Components.

`ruta-final/Sources/Presentacion/PantallaRutaModelo.swift` no cambia: déjalo como está.

`ruta-final/Sources/Interfaz/PantallaRuta.swift`

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```swift
import Dominio
import Presentacion
import SwiftUI

// Extraer estas funciones puras permite validar el aviso de copia y la etiqueta VoiceOver sin instanciar la vista.
public func avisoDeCopia(_ estado: PantallaRutaModelo.Estado) -> String? {
    if case .lista(_, desdeCopia: true) = estado { return "Sin conexión: datos guardados" }
    return nil
}

public func etiquetaAccesible(_ envio: Envio) -> String {
    var partes = ["Envío \(envio.id)", "para \(envio.destinatario)", envio.barrio]
    if envio.fragil { partes.append("frágil") }
    partes.append(envio.estado == .entregado ? "entregado" : "por entregar")
    return partes.joined(separator: ", ")
}

public struct PantallaRuta: View {
    let estado: PantallaRutaModelo.Estado
    let reintentar: () -> Void

    public init(estado: PantallaRutaModelo.Estado, reintentar: @escaping () -> Void = {}) {
        self.estado = estado
        self.reintentar = reintentar
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            switch estado {
            case .cargando:
                Text("Cargando la ruta…")
            case .vacio:
                Text("No hay entregas para hoy")
            case .error(let mensaje):
                Text(mensaje)
                Button("Reintentar", action: reintentar)
            case .lista(let envios, _):
                if let aviso = avisoDeCopia(estado) {
                    Text(aviso).font(.footnote)
                }
                let hoy = resumen(envios)
                Text("\(hoy.porEntregar) por entregar · \(hoy.entregados) entregados").font(.headline)
                ForEach(envios) { envio in
                    Text("\(envio.id) · \(envio.destinatario)")
                        // La etiqueta accesible reúne estado y fragilidad para que VoiceOver no dependa solo del formato visual.
                        .accessibilityLabel(etiquetaAccesible(envio))
                }
            }
        }
        .padding()
        .frame(width: 320, alignment: .leading)
    }
}
```

</details>

`ruta-final/Tests/RutaTests/Medidas.swift`

```swift
import SwiftUI

@MainActor
func alto<V: View>(_ vista: V) -> Int {
    let renderizador = ImageRenderer(content: vista)
    // scale = 1 normaliza la altura en puntos lógicos para comparar estados de forma independiente del dispositivo.
    renderizador.scale = 1
    return Int(renderizador.uiImage?.size.height ?? 0)
}
```

`ruta-final/Tests/RutaTests/InterfazTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Datos
@testable import Dominio
@testable import Interfaz
@testable import Presentacion

@MainActor
final class InterfazTests: XCTestCase {
    func testCadaEstadoSeDibuja() {
        Registro.reiniciar()
        // Se renderizan los cinco estados posibles para confirmar que ninguno colapsa a altura cero en el simulador.
        let estados: [(String, PantallaRutaModelo.Estado)] = [
            ("cargando", .cargando),
            ("vacío", .vacio),
            ("error", .error("Sin conexión y sin datos guardados.")),
            ("lista", .lista(ordenarRuta(muestra), desdeCopia: false)),
            ("lista desde copia", .lista(ordenarRuta(muestra), desdeCopia: true)),
        ]
        for (nombre, estado) in estados {
            Registro.anotar("\(nombre): alto \(alto(PantallaRuta(estado: estado)))")
        }
        Registro.anotar("aviso en la copia: \(avisoDeCopia(.lista(muestra, desdeCopia: true)) ?? "ninguno")")
        Registro.anotar("etiqueta: \(etiquetaAccesible(muestra[2]))")
        Registro.guardar("interfaz-1")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/InterfazTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-interfaz-1.txt
```

```salida
** TEST SUCCEEDED **
cargando: alto 53
vacío: alto 53
error: alto 82
lista: alto 169
lista desde copia: alto 193
aviso en la copia: Sin conexión: datos guardados
etiqueta: Envío EN-4471, para Marta Rey, Chapinero, frágil, por entregar
```

Los cinco estados se dibujan. La lista con aviso de copia es más alta que la lista normal, porque lleva una línea más; el error es más alto que «vacío» porque lleva un botón.

**Ejemplo 2 · De la red a la pantalla, con las cuatro capas**

`ruta-final/Tests/RutaTests/InterfazTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Datos
@testable import Dominio
@testable import Interfaz
@testable import Presentacion

@MainActor
final class InterfazTests: XCTestCase {
    func testDeLaRedALaPantalla() async {
        Registro.reiniciar()
        // Prueba de integración vertical: conecta ClienteHTTP simulado, Repositorio, Modelo y Vista SwiftUI.
        Falso.respuesta = { (200, jsonDeEnvios) }
        let repositorio = Repositorio(
            cliente: ClienteHTTP(sesion: sesionFalsa(), url: URL(string: "https://ejemplo.invalid/envios")!),
            copia: CopiaLocal(archivo: archivoTemporal()))
        let modelo = PantallaRutaModelo(repositorio: repositorio)

        Registro.anotar("antes: alto \(alto(PantallaRuta(estado: modelo.estado)))")
        await modelo.cargar()
        Registro.anotar("después: \(describir(modelo.estado))")
        Registro.anotar("alto con la lista: \(alto(PantallaRuta(estado: modelo.estado)))")
        Registro.guardar("interfaz-2")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/InterfazTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-interfaz-2.txt
```

```salida
** TEST SUCCEEDED **
antes: alto 53
después: lista de 3 (EN-4471, EN-4472, EN-4473), desde copia: false
alto con la lista: 140
```

Es la prueba de integración: la respuesta de la red falsa pasa por el cliente, el repositorio y el modelo, y termina como una pantalla con la lista. Antes de cargar mide poco; después, mucho más.

**Ejemplo 3 · Sin red, error, y reintento con red**

`ruta-final/Tests/RutaTests/InterfazTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Datos
@testable import Dominio
@testable import Interfaz
@testable import Presentacion

@MainActor
final class InterfazTests: XCTestCase {
    func testSinRedYLuegoConRed() async {
        Registro.reiniciar()
        Falso.respuesta = { throw URLError(.notConnectedToInternet) }
        let repositorio = Repositorio(
            cliente: ClienteHTTP(sesion: sesionFalsa(), url: URL(string: "https://ejemplo.invalid/envios")!),
            copia: CopiaLocal(archivo: archivoTemporal()))
        let modelo = PantallaRutaModelo(repositorio: repositorio)

        await modelo.cargar()
        Registro.anotar("sin red: \(describir(modelo.estado))")
        Registro.anotar("alto de la pantalla de error: \(alto(PantallaRuta(estado: modelo.estado)))")

        Falso.respuesta = { (200, jsonDeEnvios) }
        await modelo.cargar()
        Registro.anotar("al reintentar: \(describir(modelo.estado))")

        // Simula el ciclo completo sin red -> recuperación -> nueva caída para comprobar la transición a caché local.
        Falso.respuesta = { throw URLError(.notConnectedToInternet) }
        await modelo.cargar()
        Registro.anotar("otra vez sin red: \(describir(modelo.estado))")
        Registro.guardar("interfaz-3")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/InterfazTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*"
cat salida-interfaz-3.txt
```

```salida
** TEST SUCCEEDED **
sin red: error: Sin conexión y sin datos guardados.
alto de la pantalla de error: 82
al reintentar: lista de 3 (EN-4471, EN-4472, EN-4473), desde copia: false
otra vez sin red: lista de 3 (EN-4471, EN-4472, EN-4473), desde copia: true
```

Sin red y sin copia, la pantalla muestra el error; al volver la red, un reintento la lleva a la lista. Y si la red cae otra vez **después** de haber cargado, la copia guardada evita volver al error: la lista sigue y el aviso lo dice.

**Ejemplo 4 · Rompe: una interfaz que no avisa de los datos guardados**

`ruta-final/Sources/Interfaz/PantallaRuta.swift`

<details>
<summary>Red de seguridad: ver código completo (51 líneas)</summary>

```swift
import Dominio
import Presentacion
import SwiftUI

/// Con un error: nunca avisa de que los datos vienen de la copia.
public func avisoDeCopia(_ estado: PantallaRutaModelo.Estado) -> String? {
    return nil
}

public func etiquetaAccesible(_ envio: Envio) -> String {
    var partes = ["Envío \(envio.id)", "para \(envio.destinatario)", envio.barrio]
    if envio.fragil { partes.append("frágil") }
    partes.append(envio.estado == .entregado ? "entregado" : "por entregar")
    return partes.joined(separator: ", ")
}

public struct PantallaRuta: View {
    let estado: PantallaRutaModelo.Estado
    let reintentar: () -> Void

    public init(estado: PantallaRutaModelo.Estado, reintentar: @escaping () -> Void = {}) {
        self.estado = estado
        self.reintentar = reintentar
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            switch estado {
            case .cargando:
                Text("Cargando la ruta…")
            case .vacio:
                Text("No hay entregas para hoy")
            case .error(let mensaje):
                Text(mensaje)
                Button("Reintentar", action: reintentar)
            case .lista(let envios, _):
                if let aviso = avisoDeCopia(estado) {
                    Text(aviso).font(.footnote)
                }
                let hoy = resumen(envios)
                Text("\(hoy.porEntregar) por entregar · \(hoy.entregados) entregados").font(.headline)
                ForEach(envios) { envio in
                    Text("\(envio.id) · \(envio.destinatario)")
                        .accessibilityLabel(etiquetaAccesible(envio))
                }
            }
        }
        .padding()
        .frame(width: 320, alignment: .leading)
    }
}
```

</details>

`ruta-final/Tests/RutaTests/RompeInterfazTests.swift`

```swift
import SwiftUI
import XCTest
@testable import Datos
@testable import Dominio
@testable import Interfaz
@testable import Presentacion

@MainActor
final class RompeInterfazTests: XCTestCase {
    func testElAvisoDeCopiaDebeExistir() {
        Registro.reiniciar()
        let aviso = avisoDeCopia(.lista(muestra, desdeCopia: true))
        Registro.anotar("aviso: \(aviso ?? "ninguno")")
        Registro.guardar("rompe-interfaz")
        // Sin el aviso de copia, el usuario podría tomar decisiones con datos viejos creyendo que están al día.
        XCTAssertNotNil(aviso, "con datos de la copia debe avisarse")
    }
}
```

```bash
xcodebuild test -scheme Ruta -destination 'platform=iOS Simulator,name=iPhone 17' -only-testing:RutaTests/RompeInterfazTests 2>&1 | grep -o "\*\* TEST [A-Z]* \*\*\|XCTAssert[A-Za-z]* failed.*" | awk '!v[$0]++'
cat salida-rompe-interfaz.txt
```

```salida
XCTAssertNotNil failed - con datos de la copia debe avisarse
** TEST FAILED **
aviso: ninguno
```

Sin el aviso, quien ve la lista cree que son datos de ahora cuando son los últimos guardados. La prueba lo detecta; el archivo del Ejemplo 1 es el bueno.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `** TEST FAILED **` y `XCTAssertNotNil failed`.

**Si no ves eso:** si `xcodebuild` no encuentra el esquema `Ruta`, ejecuta `xcodebuild -list` en `ruta-final`. Si `ImageRenderer` devuelve altura 0, la prueba necesita `@MainActor`.

**Para ir más allá:** [Swift Package Manager](https://developer.apple.com/documentation/xcode/swift-packages) · [Observación en SwiftUI](https://developer.apple.com/documentation/swiftui/migrating-from-the-observable-object-protocol-to-the-observable-macro) · [URLProtocol](https://developer.apple.com/documentation/foundation/urlprotocol) · [Probar tu app](https://developer.apple.com/documentation/xctest)

### Tema 5: Inferencia local en el dispositivo con Core ML · Experto · 40 min

#### Explicación

**Core ML** ejecuta modelos de aprendizaje automático directamente en el iPhone (CPU, GPU y *Neural Engine*) sin enviar datos del usuario a un servidor ni depender de conexión a internet. Al arrastrar un `.mlpackage` a Xcode, el compilador genera una clase Swift tipada para llamar a `prediction(...)`.

Por debajo, los atributos numéricos viajan en tensores **`MLMultiArray`**. Preparar y validar la forma del tensor y los límites de salida en funciones puras te permite probar tu tubería de datos con `swift test` incluso antes de entrenar el modelo definitivo.

#### Ejemplos

```animacion
ios14-coreml
```

Entrenar y compilar un archivo `.mlpackage` requiere Create ML / Xcode; la creación de `MLMultiArray` de `CoreML` y el cálculo acotado en `[0, 1]` se ejecutan realmente en macOS con `swift test`.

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

`Sources/RutaExtra/CoreMLRiesgo.swift`

```swift
import CoreML
import Foundation

public func puntuarRiesgoRetraso(distanciaKm: Double, paquetes: Double) throws -> Double {
    let entrada = try MLMultiArray(shape: [2], dataType: .double)
    entrada[0] = NSNumber(value: distanciaKm)
    entrada[1] = NSNumber(value: paquetes)
    let crudo = entrada[0].doubleValue * 0.08 + entrada[1].doubleValue * 0.05
    return min(1.0, max(0.0, (crudo * 100).rounded() / 100))
}
```

`Tests/RutaExtraTests/CoreMLTests.swift`

```swift
import Testing
@testable import RutaExtra

@Test func coreMLCalculaPuntajeConMLMultiArray() throws {
    let riesgo = try puntuarRiesgoRetraso(distanciaKm: 5.0, paquetes: 6.0)
    #expect(riesgo == 0.7)
}
```

```bash
swift test --filter coreMLCalculaPuntajeConMLMultiArray
```

```salida
✔ Test coreMLCalculaPuntajeConMLMultiArray() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter coreMLCalculaPuntajeConMLMultiArray` y verifica que `5.0 * 0.08 + 6.0 * 0.05` devuelve `0.7`.
2. **Rompe y comprueba · 2 min:** pasa `distanciaKm: 20.0, paquetes: 20.0` y comprueba que `min(1.0, ...)` acota la probabilidad a `1.0` en lugar de devolver `2.6`.

**Si no ves eso:** en producción carga el modelo compilado con `MLModelConfiguration` fuera del hilo principal (`Task.detached`) para no congelar el arranque de la app.

## Autoevaluación del capítulo

```practica
id: io14-capas
pregunta: En la app final por capas, ¿qué NO debe conocer la capa de dominio?
opciones:
- Sus entidades
- [x] SwiftUI ni URLSession (detalles de UI y red)
- Sus reglas de negocio
- Sus casos de uso
pista: El dominio independiente del framework.
paso: La vista usa SwiftUI; la de datos usa URLSession/SwiftData.
paso: El dominio queda limpio de esos detalles, para probarse y evolucionar.
```

```practica
id: io14-mvvm-final
pregunta: Para mantener las vistas simples y testeables, la lógica de presentación vive en...
opciones:
- La propia View
- [x] El ViewModel (@Observable)
- El Keychain
- El NavigationStack
pista: Lo visto en MVVM.
paso: Meter lógica en la View la hace frágil y difícil de probar.
paso: El ViewModel concentra estado y lógica, y la View solo pinta.
```
