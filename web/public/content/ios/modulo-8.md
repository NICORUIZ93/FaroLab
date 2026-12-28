# Módulo 8: Arquitectura MVVM y capas

**Objetivo:** separar una app en capas con responsabilidades claras (vista, view model, dominio, datos) usando la pantalla de envíos de una ruta de reparto, y comprobar con programas reales que cada capa se prueba sola y que nadie rompe la separación: el view model sin vista, el caso de uso sin view model, las capas como módulos de Swift y un revisor de `import`.

**Vienes de:** [Módulo 7: Combine: flujos de datos reactivos](/curso/ios/7).

**Sigues con:** [Módulo 9: Pruebas automatizadas](/curso/ios/9).

**Punto de partida:** los Módulos 0 a 7 y un Mac con Xcode 16 o posterior. Se trabaja con un paquete de terminal; la vista se mide con `ImageRenderer`, sin abrir el simulador.

**Para practicar:** un paquete nuevo `ruta-mvvm` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: El view model @Observable, probado sin vista · Aplicación · 45 min

#### Explicación

Una pantalla que carga datos, filtra, decide una regla y dibuja, todo dentro de su `body`, solo se puede probar abriéndola. Cambiar el diseño rompe la lógica y cambiar la lógica obliga a revisar el diseño.

![Arquitectura MVVM por capas en iOS](/content/figures/editorial/ios-mvvm-capas.svg)

Observa cómo la Vista SwiftUI solo lee el ViewModel @Observable; las reglas viven en el Dominio y el Repositorio aísla red y disco.

**Para qué sirve:** reunir en una clase el **estado** de la pantalla (qué se muestra) y sus **acciones** (qué puede hacer la persona), de modo que se pueda probar con un programa, sin ninguna vista.

**Cómo se hace:** un view model es una clase `@MainActor @Observable` que no importa `SwiftUI`. Expone propiedades que la vista lee (`titulo`, `visibles`, `estado`, `aviso`), las escribe solo él (`private(set)`) y recibe el repositorio por el inicializador, como un protocolo, para poder darle uno falso.

**Por qué funciona:** `@Observable` anota qué propiedades lee cada vista y avisa solo a quien leyó lo que cambió; `@MainActor` hace que el estado se lea y escriba en el mismo hilo donde SwiftUI dibuja. Como el view model no conoce a la vista, cualquier programa puede leerlo igual que ella.

#### Ejemplos

```animacion
ios08-view-model
```

**Ejemplo 1 · Crear el paquete y el dominio mínimo**

```bash
mkdir ruta-mvvm
cd ruta-mvvm
swift package init --type executable --name ruta-mvvm > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-mvvm/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-mvvm",
    platforms: [.macOS(.v15)],
    targets: [
        .executableTarget(name: "ruta-mvvm", path: "Sources")
    ]
)
```

`ruta-mvvm/Sources/Dominio.swift`

```swift
import Foundation

enum EstadoEnvio: String, Sendable {
    case pendiente
    case entregado
}

struct Envio: Identifiable, Equatable, Sendable {
    var id: String { guia }
    let guia: String
    let destinatario: String
    let fragil: Bool
    var estado: EstadoEnvio = .pendiente
    var firmadoPor: String?
}

enum ErrorEnvios: Error, Equatable, Sendable {
    case requiereFirma(guia: String)
    case noEncontrado(guia: String)
    case almacenamiento(String)
}

/// El contrato que el view model necesita; lo cumple cualquier almacén.
protocol RepositorioEnvios: Sendable {
    func pendientes() async throws(ErrorEnvios) -> [Envio]
    func guardar(_ envio: Envio) async throws(ErrorEnvios)
}

let muestra = [
    Envio(guia: "EN-4471", destinatario: "Marta Rey", fragil: true),
    Envio(guia: "EN-4472", destinatario: "Luis Pardo", fragil: false),
    Envio(guia: "EN-4473", destinatario: "Sara Paz", fragil: false),
]
```

`ruta-mvvm/Sources/RepositorioFalso.swift`

```swift
/// Un doble del contrato: responde lo que la prueba pida y anota lo que se guardó.
actor RepositorioFalso: RepositorioEnvios {
    private let envios: [Envio]
    private let falla: ErrorEnvios?
    private(set) var guardados: [String] = []

    init(_ envios: [Envio], falla: ErrorEnvios? = nil) {
        self.envios = envios
        self.falla = falla
    }

    func pendientes() async throws(ErrorEnvios) -> [Envio] {
        if let falla { throw falla }
        return envios
    }

    func guardar(_ envio: Envio) async throws(ErrorEnvios) {
        if let falla { throw falla }
        guardados.append("\(envio.guia) firmado por \(envio.firmadoPor ?? "nadie")")
    }
}
```

El contrato (`RepositorioEnvios`) vive junto al modelo; el doble lo cumple sin tocar ningún archivo ni la red.

**Ejemplo 2 · El view model con la regla dentro**

`ruta-mvvm/Sources/ListaEnviosViewModel.swift`

<details>
<summary>Red de seguridad: ver código completo (75 líneas)</summary>

```swift
import Foundation
import Observation

extension ErrorEnvios {
    /// El texto que ve la persona es asunto de la presentación, no del dominio.
    var mensaje: String {
        switch self {
        case .requiereFirma(let guia): "\(guia) es frágil: pide el nombre de quien recibe."
        case .noEncontrado(let guia): "No se encontró la guía \(guia)."
        case .almacenamiento: "No se pudieron leer las entregas guardadas."
        }
    }
}

@MainActor
@Observable
final class ListaEnviosViewModel {
    enum Estado: Equatable {
        case cargando
        case lista
        case vacia
        case error(String)
    }

    private(set) var estado: Estado = .cargando
    private(set) var envios: [Envio] = []
    var filtro = ""
    private(set) var aviso: String?

    private let repositorio: any RepositorioEnvios

    init(repositorio: any RepositorioEnvios) {
        self.repositorio = repositorio
    }

    var titulo: String {
        "Ruta de hoy · \(envios.count) \(envios.count == 1 ? "pendiente" : "pendientes")"
    }

    var visibles: [Envio] {
        let texto = filtro.trimmingCharacters(in: .whitespaces)
        guard !texto.isEmpty else { return envios }
        return envios.filter {
            $0.destinatario.localizedCaseInsensitiveContains(texto) || $0.guia.localizedCaseInsensitiveContains(texto)
        }
    }

    func cargar() async {
        estado = .cargando
        do throws(ErrorEnvios) {
            envios = try await repositorio.pendientes()
            estado = envios.isEmpty ? .vacia : .lista
        } catch {
            estado = .error(error.mensaje)
        }
    }

    func marcar(_ envio: Envio, firma: String? = nil) async {
        if envio.fragil && (firma ?? "").isEmpty {
            aviso = ErrorEnvios.requiereFirma(guia: envio.guia).mensaje
            return
        }
        var hecho = envio
        hecho.estado = .entregado
        hecho.firmadoPor = firma
        do throws(ErrorEnvios) {
            try await repositorio.guardar(hecho)
            envios.removeAll { $0.guia == envio.guia }
            aviso = nil
            if envios.isEmpty { estado = .vacia }
        } catch {
            aviso = error.mensaje
        }
    }
}
```

</details>

`ruta-mvvm/Sources/main.swift`

```swift
// Se inyecta un repositorio en memoria para verificar el flujo del ViewModel sin depender de disco ni red.
let modelo = ListaEnviosViewModel(repositorio: RepositorioFalso(muestra))
print("al crear:", modelo.estado, "·", modelo.titulo)
await modelo.cargar()
print("tras cargar:", modelo.estado, "·", modelo.titulo)
// Cambiar el filtro recalcula `visibles` en el acto sin volver a llamar al repositorio.
modelo.filtro = "luis"
print("filtro «luis»:", modelo.visibles.map(\.guia))
```

```bash
swift run -q 2>&1
```

```salida
al crear: cargando · Ruta de hoy · 0 pendientes
tras cargar: lista · Ruta de hoy · 3 pendientes
filtro «luis»: ["EN-4472"]
```

El título cambió solo al cargar, porque se calcula a partir de `envios` y nunca se guarda dos veces. Todo esto se comprobó sin dibujar nada.

**Ejemplo 3 · Una acción con regla y un doble que anota**

`ruta-mvvm/Sources/main.swift`

```swift
let repo = RepositorioFalso(muestra)
let modelo = ListaEnviosViewModel(repositorio: repo)
await modelo.cargar()

// El envío frágil debe fallar sin firma y dejar intacto el estado observable del ViewModel.
await modelo.marcar(muestra[0])
print("sin firma  → aviso:", modelo.aviso ?? "ninguno", "· quedan", modelo.envios.count)

await modelo.marcar(muestra[0], firma: "Marta Rey")
print("con firma  → aviso:", modelo.aviso ?? "ninguno", "· quedan", modelo.envios.count)
// Inspeccionar el doble confirma qué llegó a persistirse tras cumplir la regla.
print("guardado en el doble:", await repo.guardados)
```

```bash
swift run -q 2>&1
```

```salida
sin firma  → aviso: EN-4471 es frágil: pide el nombre de quien recibe. · quedan 3
con firma  → aviso: ninguno · quedan 2
guardado en el doble: ["EN-4471 firmado por Marta Rey"]
```

La regla «un frágil necesita firma» se probó con tres líneas y sin simulador: el primer intento no guardó nada y puso un aviso; el segundo guardó y quitó el envío de la lista.

**Ejemplo 4 · Qué vistas se enterarían de cada cambio**

`ruta-mvvm/Sources/main.swift`

```swift
import Observation
import Synchronization

let modelo = ListaEnviosViewModel(repositorio: RepositorioFalso(muestra))
await modelo.cargar()

// Se usa Mutex porque el cierre onChange de Observation puede ejecutarse fuera del hilo principal.
let avisos = Mutex(0)
withObservationTracking {
    _ = modelo.titulo
} onChange: {
    avisos.withLock { $0 += 1 }
}

// Si la vista solo lee `titulo`, cambiar `filtro` no debe disparar una actualización innecesaria.
modelo.filtro = "luis"
print("tras cambiar el filtro, avisos a una vista que solo muestra el título:", avisos.withLock { $0 })
await modelo.marcar(muestra[1])
print("tras marcar un envío, avisos a esa vista:", avisos.withLock { $0 })
```

```bash
swift run -q 2>&1
```

```salida
tras cambiar el filtro, avisos a una vista que solo muestra el título: 0
tras marcar un envío, avisos a esa vista: 1
```

`withObservationTracking` hace lo mismo que SwiftUI al ejecutar un `body`. El título no depende de `filtro`, así que cambiarlo no avisó; marcar un envío cambió `envios`, que el título sí lee, y avisó una vez.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4 y fíjate en las dos líneas. Debes ver: 0 avisos tras cambiar el filtro y 1 tras marcar. Si el título leyera `filtro`, el primer número ya sería 1.

**Si no ves eso:** si el compilador dice `no such module 'Synchronization'`, el paquete no declara `platforms: [.macOS(.v15)]`. Si `cargar()` deja el estado en `cargando`, falta el `await` al llamarlo.

### Tema 2: Dominio: casos de uso y repositorios · Integración · 45 min

#### Explicación

En el Tema 1 la regla de la firma quedó dentro del view model. Si mañana otra pantalla (o un widget) también marca entregas, habría que copiar la regla, y probarla exige un view model.

**Para qué sirve:** que las reglas del negocio vivan en un solo lugar, sin saber nada de pantallas ni de cómo se guardan los datos.

**Cómo se hace:** un **caso de uso** es una estructura con un método (`MarcarEntregado.ejecutar`) que aplica la regla y pide al **repositorio** lo que necesita guardar. El repositorio es un protocolo; la capa de datos lo cumple con un almacén real (aquí un archivo JSON), y las pruebas con uno falso. El archivo guarda su propio formato (`EnvioDTO`), y se traduce al modelo del dominio.

**Por qué funciona:** el caso de uso depende de un protocolo, no de un archivo; por eso se prueba sin disco ni vista. Y como el dominio no sabe de `Codable`, cambiar el formato del archivo no toca las reglas.

#### Ejemplos

```animacion
ios08-dominio
```

**Ejemplo 1 · Sacar la regla a un caso de uso**

`ruta-mvvm/Sources/MarcarEntregado.swift`

```swift
import Foundation

/// La regla «un frágil necesita firma», una sola vez, sin saber nada de pantallas.
struct MarcarEntregado: Sendable {
    let repositorio: any RepositorioEnvios

    func ejecutar(_ envio: Envio, firma: String?) async throws(ErrorEnvios) -> Envio {
        let nombre = (firma ?? "").trimmingCharacters(in: .whitespaces)
        if envio.fragil && nombre.isEmpty { throw .requiereFirma(guia: envio.guia) }
        var hecho = envio
        hecho.estado = .entregado
        hecho.firmadoPor = nombre.isEmpty ? nil : nombre
        try await repositorio.guardar(hecho)
        return hecho
    }
}
```

`ruta-mvvm/Sources/ListaEnviosViewModel.swift`

<details>
<summary>Red de seguridad: ver código completo (71 líneas)</summary>

```swift
import Foundation
import Observation

extension ErrorEnvios {
    var mensaje: String {
        switch self {
        case .requiereFirma(let guia): "\(guia) es frágil: pide el nombre de quien recibe."
        case .noEncontrado(let guia): "No se encontró la guía \(guia)."
        case .almacenamiento: "No se pudieron leer las entregas guardadas."
        }
    }
}

// @MainActor garantiza que todo cambio de estado observable ocurra en el hilo principal de la UI.
@MainActor
@Observable
final class ListaEnviosViewModel {
    enum Estado: Equatable {
        case cargando
        case lista
        case vacia
        case error(String)
    }

    private(set) var estado: Estado = .cargando
    private(set) var envios: [Envio] = []
    var filtro = ""
    private(set) var aviso: String?

    private let repositorio: any RepositorioEnvios
    private let marcarEntregado: MarcarEntregado

    init(repositorio: any RepositorioEnvios) {
        self.repositorio = repositorio
        self.marcarEntregado = MarcarEntregado(repositorio: repositorio)
    }

    var titulo: String {
        "Ruta de hoy · \(envios.count) \(envios.count == 1 ? "pendiente" : "pendientes")"
    }

    var visibles: [Envio] {
        let texto = filtro.trimmingCharacters(in: .whitespaces)
        guard !texto.isEmpty else { return envios }
        return envios.filter {
            $0.destinatario.localizedCaseInsensitiveContains(texto) || $0.guia.localizedCaseInsensitiveContains(texto)
        }
    }

    func cargar() async {
        estado = .cargando
        // Los errores tipados (throws(ErrorEnvios)) impiden dejar casos sin traducir a un mensaje legible.
        do throws(ErrorEnvios) {
            envios = try await repositorio.pendientes()
            estado = envios.isEmpty ? .vacia : .lista
        } catch {
            estado = .error(error.mensaje)
        }
    }

    func marcar(_ envio: Envio, firma: String? = nil) async {
        do throws(ErrorEnvios) {
            _ = try await marcarEntregado.ejecutar(envio, firma: firma)
            envios.removeAll { $0.guia == envio.guia }
            aviso = nil
            if envios.isEmpty { estado = .vacia }
        } catch {
            aviso = error.mensaje
        }
    }
}
```

</details>

`ruta-mvvm/Sources/main.swift`

```swift
let repo = RepositorioFalso(muestra)
let modelo = ListaEnviosViewModel(repositorio: repo)
await modelo.cargar()

// Primero se verifica el rechazo sin firma para confirmar que `envios` no se muta antes de guardar.
await modelo.marcar(muestra[0])
print("sin firma  → aviso:", modelo.aviso ?? "ninguno", "· quedan", modelo.envios.count)

// Con firma válida, el ViewModel limpia `aviso` y persiste la entrega a través del repositorio inyectado.
await modelo.marcar(muestra[0], firma: "Marta Rey")
print("con firma  → aviso:", modelo.aviso ?? "ninguno", "· quedan", modelo.envios.count)
print("guardado en el doble:", await repo.guardados)
```

```bash
swift run -q 2>&1
```

```salida
sin firma  → aviso: EN-4471 es frágil: pide el nombre de quien recibe. · quedan 3
con firma  → aviso: ninguno · quedan 2
guardado en el doble: ["EN-4471 firmado por Marta Rey"]
```

El comportamiento es idéntico al del Tema 1: la regla se movió y nada de lo que ve la persona cambió. Ahora la regla tiene su propia casa.

**Ejemplo 2 · El caso de uso, probado sin view model**

`ruta-mvvm/Sources/main.swift`

```swift
let repo = RepositorioFalso(muestra)
let caso = MarcarEntregado(repositorio: repo)

// Se prueban firma nil y espacios en blanco porque ambos deben tratarse como firma vacía en envíos frágiles.
for (envio, firma) in [(muestra[0], nil), (muestra[0], "   "), (muestra[1], nil), (muestra[0], "Marta Rey")] as [(Envio, String?)] {
    do throws(ErrorEnvios) {
        let hecho = try await caso.ejecutar(envio, firma: firma)
        print(envio.guia, "firma", firma.map { "«\($0)»" } ?? "ninguna", "→", hecho.estado, "firmado por", hecho.firmadoPor ?? "nadie")
    } catch {
        print(envio.guia, "firma", firma.map { "«\($0)»" } ?? "ninguna", "→ rechazado:", error)
    }
}
print("lo que llegó al repositorio:", await repo.guardados)
```

```bash
swift run -q 2>&1
```

```salida
EN-4471 firma ninguna → rechazado: requiereFirma(guia: "EN-4471")
EN-4471 firma «   » → rechazado: requiereFirma(guia: "EN-4471")
EN-4472 firma ninguna → entregado firmado por nadie
EN-4471 firma «Marta Rey» → entregado firmado por Marta Rey
lo que llegó al repositorio: ["EN-4472 firmado por nadie", "EN-4471 firmado por Marta Rey"]
```

La regla se probó sin ninguna pantalla: una firma vacía o de solo espacios no vale, un envío no frágil no necesita firma, y solo lo aceptado llegó al repositorio.

**Ejemplo 3 · El repositorio real: un archivo JSON**

`ruta-mvvm/envios.json`

```json
[
  {"guia": "EN-4471", "destinatario": "Marta Rey", "fragil": true, "estado": "pendiente"},
  {"guia": "EN-4472", "destinatario": "Luis Pardo", "fragil": false, "estado": "pendiente"},
  {"guia": "EN-4473", "destinatario": "Sara Paz", "fragil": false, "estado": "pendiente"}
]
```

`ruta-mvvm/Sources/RepositorioEnviosJSON.swift`

<details>
<summary>Red de seguridad: ver código completo (51 líneas)</summary>

```swift
import Foundation

/// Cómo se guarda un envío en el archivo: es asunto de esta capa, no del dominio.
struct EnvioDTO: Codable {
    let guia: String
    let destinatario: String
    let fragil: Bool
    var estado: String
    var firmadoPor: String?

    var dominio: Envio {
        Envio(guia: guia, destinatario: destinatario, fragil: fragil,
              estado: EstadoEnvio(rawValue: estado) ?? .pendiente, firmadoPor: firmadoPor)
    }
}

actor RepositorioEnviosJSON: RepositorioEnvios {
    private let archivo: URL

    init(archivo: URL) {
        self.archivo = archivo
    }

    private func leer() throws(ErrorEnvios) -> [EnvioDTO] {
        do {
            return try JSONDecoder().decode([EnvioDTO].self, from: Data(contentsOf: archivo))
        } catch {
            throw .almacenamiento("\(error.localizedDescription)")
        }
    }

    func pendientes() async throws(ErrorEnvios) -> [Envio] {
        try leer().filter { $0.estado == "pendiente" }.map(\.dominio)
    }

    func guardar(_ envio: Envio) async throws(ErrorEnvios) {
        var todos = try leer()
        guard let i = todos.firstIndex(where: { $0.guia == envio.guia }) else {
            throw .noEncontrado(guia: envio.guia)
        }
        todos[i].estado = envio.estado.rawValue
        todos[i].firmadoPor = envio.firmadoPor
        do {
            let codificador = JSONEncoder()
            codificador.outputFormatting = .sortedKeys
            try codificador.encode(todos).write(to: archivo)
        } catch {
            throw .almacenamiento("\(error.localizedDescription)")
        }
    }
}
```

</details>

`ruta-mvvm/Sources/main.swift`

```swift
import Foundation

let repo = RepositorioEnviosJSON(archivo: URL(fileURLWithPath: "envios.json"))
let modelo = ListaEnviosViewModel(repositorio: repo)
await modelo.cargar()
print("cargado desde el archivo:", modelo.titulo)
await modelo.marcar(muestra[1])
print("tras marcar EN-4472:", modelo.titulo)

// Crear un segundo ViewModel confirma que el cambio sobrevivió en disco y no solo en memoria.
let otraVez = ListaEnviosViewModel(repositorio: RepositorioEnviosJSON(archivo: URL(fileURLWithPath: "envios.json")))
await otraVez.cargar()
print("un view model nuevo lee del archivo:", otraVez.envios.map(\.guia))
```

```bash
swift run -q 2>&1
```

```salida
cargado desde el archivo: Ruta de hoy · 3 pendientes
tras marcar EN-4472: Ruta de hoy · 2 pendientes
un view model nuevo lee del archivo: ["EN-4471", "EN-4473"]
```

El mismo view model y el mismo caso de uso funcionaron con un almacén real. Lo guardado sobrevivió: un view model nuevo ya no ve el envío entregado.

```bash
grep -o '"estado":"[a-z]*"' envios.json
```

```salida
"estado":"pendiente"
"estado":"entregado"
"estado":"pendiente"
```

El archivo dice lo mismo, en el orden del arreglo: pendiente, entregado, pendiente.

**Ejemplo 4 · Una guía que no existe**

`ruta-mvvm/Sources/main.swift`

```swift
import Foundation

let modelo = ListaEnviosViewModel(repositorio: RepositorioEnviosJSON(archivo: URL(fileURLWithPath: "envios.json")))
await modelo.cargar()
// Forzar una guía inexistente verifica que el ViewModel informe el error del repositorio sin alterar la lista.
let fantasma = Envio(guia: "EN-9999", destinatario: "Nadie", fragil: false)
await modelo.marcar(fantasma)
print("aviso:", modelo.aviso ?? "ninguno", "· quedan", modelo.envios.count)
```

```bash
swift run -q 2>&1
```

```salida
aviso: No se encontró la guía EN-9999. · quedan 2
```

El repositorio detectó que la guía no estaba en el archivo, lanzó `noEncontrado`, y el view model la tradujo a un mensaje para la persona sin tocar la lista.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `No se encontró la guía EN-9999.` y los envíos que quedaban sin cambios.

**Si no ves eso:** si el compilador dice `cannot find 'RepositorioEnviosJSON'`, falta declarar `RepositorioEnviosJSON.swift` en `Sources/`. Si el Ejemplo 3 empieza con menos de 3 envíos, el archivo `envios.json` quedó de una ejecución anterior: vuelve a escribirlo como arriba.

### Tema 3: Capas como módulos y una prueba de arquitectura · Integración · 45 min

#### Explicación

Mientras todo viva en una sola carpeta, nada impide que el dominio importe una pantalla o que un view model use directamente el archivo. Una separación que solo existe en la cabeza se rompe en el primer apuro.

**Para qué sirve:** que el compilador (y una comprobación automática) impidan cruzar las capas por descuido.

**Cómo se hace:** cada capa es un **target** de Swift Package con sus dependencias declaradas: `Dominio` no depende de nada; `Datos` y `Presentacion` dependen de `Dominio`; solo `App` conoce a las tres. Lo que una capa ofrece a otra se marca `public`. Como el compilador solo vigila lo declarado en `Package.swift`, se añade una **prueba de arquitectura**: un recorrido de los `import` de cada carpeta.

**Por qué funciona:** si `Presentacion` no declara `Datos` como dependencia, `import Datos` no compila en una compilación limpia. Pero un `import SwiftUI` en `Dominio` sí compila (SwiftUI existe en el Mac), así que ese hueco lo cierra la prueba de `import`.

#### Ejemplos

```animacion
ios08-capas
```

**Ejemplo 1 · El paquete de cuatro módulos**

```bash
rm -f Sources/*.swift
mkdir -p Sources/Dominio Sources/Datos Sources/Presentacion Sources/App
ls Sources
```

```salida
App
Datos
Dominio
Presentacion
```

**Nombres que aparecen aquí por primera vez:**

- `ls`: lista los archivos de una carpeta.

`ruta-mvvm/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-mvvm",
    platforms: [.macOS(.v15)],
    targets: [
        .target(name: "Dominio", path: "Sources/Dominio"),
        .target(name: "Datos", dependencies: ["Dominio"], path: "Sources/Datos"),
        .target(name: "Presentacion", dependencies: ["Dominio"], path: "Sources/Presentacion"),
        .executableTarget(name: "ruta-mvvm", dependencies: ["Dominio", "Datos", "Presentacion"], path: "Sources/App"),
    ]
)
```

`ruta-mvvm/Sources/Dominio/Dominio.swift`

<details>
<summary>Red de seguridad: ver código completo (55 líneas)</summary>

```swift
import Foundation

public enum EstadoEnvio: String, Sendable {
    case pendiente
    case entregado
}

public struct Envio: Identifiable, Equatable, Sendable {
    public var id: String { guia }
    public let guia: String
    public let destinatario: String
    public let fragil: Bool
    public var estado: EstadoEnvio
    public var firmadoPor: String?

    public init(guia: String, destinatario: String, fragil: Bool = false,
                estado: EstadoEnvio = .pendiente, firmadoPor: String? = nil) {
        self.guia = guia
        self.destinatario = destinatario
        self.fragil = fragil
        self.estado = estado
        self.firmadoPor = firmadoPor
    }
}

public enum ErrorEnvios: Error, Equatable, Sendable {
    case requiereFirma(guia: String)
    case noEncontrado(guia: String)
    case almacenamiento(String)
}

// Sendable permite cruzar el límite entre el ViewModel (@MainActor) y actores de datos con concurrencia estricta.
public protocol RepositorioEnvios: Sendable {
    func pendientes() async throws(ErrorEnvios) -> [Envio]
    func guardar(_ envio: Envio) async throws(ErrorEnvios)
}

public struct MarcarEntregado: Sendable {
    let repositorio: any RepositorioEnvios

    public init(repositorio: any RepositorioEnvios) {
        self.repositorio = repositorio
    }

    public func ejecutar(_ envio: Envio, firma: String?) async throws(ErrorEnvios) -> Envio {
        // Se recorta el espacio en blanco para que una firma vacía no burle la validación de paquetes frágiles.
        let nombre = (firma ?? "").trimmingCharacters(in: .whitespaces)
        if envio.fragil && nombre.isEmpty { throw .requiereFirma(guia: envio.guia) }
        var hecho = envio
        hecho.estado = .entregado
        hecho.firmadoPor = nombre.isEmpty ? nil : nombre
        try await repositorio.guardar(hecho)
        return hecho
    }
}
```

</details>

`ruta-mvvm/Sources/Datos/RepositorioEnviosJSON.swift`

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

```swift
import Dominio
import Foundation

// El DTO desacopla el formato JSON del modelo de dominio para poder cambiar el esquema sin romper la UI.
struct EnvioDTO: Codable {
    let guia: String
    let destinatario: String
    let fragil: Bool
    var estado: String
    var firmadoPor: String?

    var dominio: Envio {
        Envio(guia: guia, destinatario: destinatario, fragil: fragil,
              estado: EstadoEnvio(rawValue: estado) ?? .pendiente, firmadoPor: firmadoPor)
    }
}

// Ser un actor serializa las lecturas y escrituras sobre el archivo y evita carreras entre tareas concurrentes.
public actor RepositorioEnviosJSON: RepositorioEnvios {
    private let archivo: URL

    public init(archivo: URL) {
        self.archivo = archivo
    }

    private func leer() throws(ErrorEnvios) -> [EnvioDTO] {
        do {
            return try JSONDecoder().decode([EnvioDTO].self, from: Data(contentsOf: archivo))
        } catch {
            throw .almacenamiento("\(error.localizedDescription)")
        }
    }

    public func pendientes() async throws(ErrorEnvios) -> [Envio] {
        try leer().filter { $0.estado == "pendiente" }.map(\.dominio)
    }

    public func guardar(_ envio: Envio) async throws(ErrorEnvios) {
        var todos = try leer()
        guard let i = todos.firstIndex(where: { $0.guia == envio.guia }) else {
            throw .noEncontrado(guia: envio.guia)
        }
        todos[i].estado = envio.estado.rawValue
        todos[i].firmadoPor = envio.firmadoPor
        do {
            let codificador = JSONEncoder()
            codificador.outputFormatting = .sortedKeys
            try codificador.encode(todos).write(to: archivo)
        } catch {
            throw .almacenamiento("\(error.localizedDescription)")
        }
    }
}
```

</details>

`ruta-mvvm/Sources/Presentacion/ListaEnviosViewModel.swift`

<details>
<summary>Red de seguridad: ver código completo (72 líneas)</summary>

```swift
import Dominio
import Foundation
import Observation

extension ErrorEnvios {
    var mensaje: String {
        switch self {
        case .requiereFirma(let guia): "\(guia) es frágil: pide el nombre de quien recibe."
        case .noEncontrado(let guia): "No se encontró la guía \(guia)."
        case .almacenamiento: "No se pudieron leer las entregas guardadas."
        }
    }
}

// El módulo se aísla en @MainActor y solo expone `public` lo necesario para blindar la frontera con la vista.
@MainActor
@Observable
public final class ListaEnviosViewModel {
    public enum Estado: Equatable {
        case cargando
        case lista
        case vacia
        case error(String)
    }

    public private(set) var estado: Estado = .cargando
    public private(set) var envios: [Envio] = []
    public var filtro = ""
    public private(set) var aviso: String?

    private let repositorio: any RepositorioEnvios
    private let marcarEntregado: MarcarEntregado

    public init(repositorio: any RepositorioEnvios) {
        self.repositorio = repositorio
        self.marcarEntregado = MarcarEntregado(repositorio: repositorio)
    }

    public var titulo: String {
        "Ruta de hoy · \(envios.count) \(envios.count == 1 ? "pendiente" : "pendientes")"
    }

    public var visibles: [Envio] {
        let texto = filtro.trimmingCharacters(in: .whitespaces)
        guard !texto.isEmpty else { return envios }
        return envios.filter {
            $0.destinatario.localizedCaseInsensitiveContains(texto) || $0.guia.localizedCaseInsensitiveContains(texto)
        }
    }

    public func cargar() async {
        estado = .cargando
        do throws(ErrorEnvios) {
            envios = try await repositorio.pendientes()
            estado = envios.isEmpty ? .vacia : .lista
        } catch {
            estado = .error(error.mensaje)
        }
    }

    public func marcar(_ envio: Envio, firma: String? = nil) async {
        do throws(ErrorEnvios) {
            // La lista local se actualiza solo después de confirmar el guardado para evitar estados optimistas inconsistentes.
            _ = try await marcarEntregado.ejecutar(envio, firma: firma)
            envios.removeAll { $0.guia == envio.guia }
            aviso = nil
            if envios.isEmpty { estado = .vacia }
        } catch {
            aviso = error.mensaje
        }
    }
}
```

</details>

`ruta-mvvm/Sources/App/RepositorioFalso.swift`

```swift
import Dominio

// El doble de pruebas es un actor para cumplir Sendable y registrar `guardados` de forma segura bajo concurrencia.
actor RepositorioFalso: RepositorioEnvios {
    private let envios: [Envio]
    private let falla: ErrorEnvios?
    private(set) var guardados: [String] = []

    init(_ envios: [Envio], falla: ErrorEnvios? = nil) {
        self.envios = envios
        self.falla = falla
    }

    func pendientes() async throws(ErrorEnvios) -> [Envio] {
        if let falla { throw falla }
        return envios
    }

    func guardar(_ envio: Envio) async throws(ErrorEnvios) {
        if let falla { throw falla }
        guardados.append("\(envio.guia) firmado por \(envio.firmadoPor ?? "nadie")")
    }
}

let muestra = [
    Envio(guia: "EN-4471", destinatario: "Marta Rey", fragil: true),
    Envio(guia: "EN-4472", destinatario: "Luis Pardo", fragil: false),
    Envio(guia: "EN-4473", destinatario: "Sara Paz", fragil: false),
]
```

`ruta-mvvm/Sources/App/main.swift`

```swift
import Dominio
import Presentacion

// El módulo App actúa como raíz de composición: conecta Presentacion con un repositorio concreto sin acoplarlos.
let repo = RepositorioFalso(muestra)
let modelo = ListaEnviosViewModel(repositorio: repo)
await modelo.cargar()
await modelo.marcar(muestra[0])
print("sin firma →", modelo.aviso ?? "ninguno")
await modelo.marcar(muestra[0], firma: "Marta Rey")
print("con firma →", modelo.titulo, "· guardado:", await repo.guardados)
```

```bash
swift run -q 2>&1
```

```salida
sin firma → EN-4471 es frágil: pide el nombre de quien recibe.
con firma → Ruta de hoy · 2 pendientes · guardado: ["EN-4471 firmado por Marta Rey"]
```

Las cuatro capas compilan por separado y el comportamiento es el mismo. Lo que cambió es el costo: cada cosa que otra capa usa tuvo que marcarse `public`. Esa fricción es la frontera funcionando.

**Ejemplo 2 · El compilador cierra una puerta**

`ruta-mvvm/Sources/Presentacion/Atajo.swift`

```swift
// Violación intencionada: Presentacion no declara dependencia sobre Datos para impedir saltarse el protocolo.
import Datos

func atajo() {
    _ = RepositorioEnviosJSON.self
}
```

```bash
rm -rf .build
swift build 2>&1 | grep -oE "(no such module|unable to resolve module dependency:) 'Datos'" | sort -u
```

```salida
no such module 'Datos'
```

Con otra versión de Swift el mensaje es `unable to resolve module dependency: 'Datos'`. Dice lo mismo.

`Presentacion` no declara `Datos` entre sus dependencias, así que en una compilación limpia no puede importarlo. Pon atención al `rm -rf .build`: sin él, una compilación anterior deja `Datos` a la vista y el `import` pasa. En ese caso (lo medí así en el Mac) el compilador no basta, y por eso hace falta la prueba que sigue.

```bash
rm Sources/Presentacion/Atajo.swift
```

**Ejemplo 3 · La prueba de arquitectura**

Hay cruces que el compilador no ve, porque los marcos de Apple están disponibles para cualquier módulo. Para ellos se recorren los `import` de cada carpeta y se compara con lo permitido.

```bash
grep -rh "^import" Sources/Dominio | grep -v "Foundation" || echo "Dominio: solo importa Foundation"
```

```salida
Dominio: solo importa Foundation
```

```bash
grep -rh "^import" Sources/Datos | grep -v "Dominio\|Foundation" || echo "Datos: solo importa Dominio y Foundation"
```

```salida
Datos: solo importa Dominio y Foundation
```

```bash
grep -rh "^import" Sources/Presentacion | grep -v "Dominio\|Foundation\|Observation" || echo "Presentacion: solo importa Dominio, Foundation y Observation"
```

```salida
Presentacion: solo importa Dominio, Foundation y Observation
```

Cada comprobación imprime una línea de aprobado cuando no queda ningún `import` fuera de lo permitido.

**Ejemplo 4 · El `import` que el compilador sí deja pasar**

`ruta-mvvm/Sources/Dominio/Color.swift`

```swift
// Violación intencionada: el compilador permite SwiftUI aquí porque es un framework del sistema, aunque rompa la capa.
import SwiftUI

public let colorDeAlerta = 0
```

```bash
swift build 2>&1 | grep -c "error:" || true
```

```salida
0
```

```bash
grep -rn "^import" Sources/Dominio | grep -v "Foundation" || echo "Dominio: solo importa Foundation"
```

```salida
Sources/Dominio/Color.swift:1:import SwiftUI
```

El compilador no se quejó (cero errores): SwiftUI existe en el Mac y `Dominio` puede importarlo sin ser dependencia. La prueba de `import` sí lo detectó y nombró el archivo.

```bash
rm Sources/Dominio/Color.swift
```

#### Comprueba que funciona

1. Rompe y comprueba: pon el Ejemplo 4 y ejecuta la prueba de `import` del dominio. Debes ver: el archivo `Sources/Dominio/Color.swift` con `import SwiftUI`, mientras la compilación da 0 errores.

**Si no ves eso:** si el Ejemplo 1 no compila por `cannot find type ... in scope`, falta un `public` en lo que otra capa usa. Si el Ejemplo 2 no muestra el error, falta el `rm -rf .build` (una compilación anterior deja el módulo a la vista). Si la prueba de `import` no encuentra ninguna violación en el Ejemplo 4, revisa que `Color.swift` esté en `Sources/Dominio`.

### Tema 4: Composición y vistas: cada estado de la pantalla · Integración · 40 min

#### Explicación

Las capas están separadas y alguien tiene que conectarlas: crear el repositorio, dárselo al view model y dárselo a la vista. Si cada pantalla lo hace a su manera, se pierde la ventaja de poder cambiar el almacén.

**Para qué sirve:** decidir en un solo lugar qué almacén usa la app (el real o uno de prueba) y comprobar que la vista dibuja cada estado del view model.

**Cómo se hace:** una **raíz de composición** (`crearModelo`) es la única función que conoce las tres capas; devuelve un view model ya conectado. La vista recibe el view model y solo lee sus propiedades. Para ver la vista sin simulador se usa `ImageRenderer`, que la dibuja en memoria y permite medirla.

**Por qué funciona:** la vista no sabe de dónde vienen los datos; cambiar de almacén es cambiar un argumento en la raíz. Y al ser una función de su estado, cada estado del view model produce un dibujo que se puede medir.

#### Ejemplos

```animacion
ios08-composicion
```

**Ejemplo 1 · La raíz de composición**

`ruta-mvvm/Sources/App/Raiz.swift`

```swift
import Datos
import Dominio
import Foundation
import Presentacion

enum Entorno {
    case real(archivo: String)
    case prueba(falla: Bool)
}

/// El único lugar que conoce las tres capas y las conecta.
@MainActor
func crearModelo(_ entorno: Entorno) -> ListaEnviosViewModel {
    switch entorno {
    case .real(let archivo):
        ListaEnviosViewModel(repositorio: RepositorioEnviosJSON(archivo: URL(fileURLWithPath: archivo)))
    case .prueba(let falla):
        ListaEnviosViewModel(repositorio: RepositorioFalso(muestra, falla: falla ? .almacenamiento("sin disco") : nil))
    }
}
```

`ruta-mvvm/envios.json`

```json
[
  {"guia": "EN-4471", "destinatario": "Marta Rey", "fragil": true, "estado": "pendiente"},
  {"guia": "EN-4472", "destinatario": "Luis Pardo", "fragil": false, "estado": "pendiente"},
  {"guia": "EN-4473", "destinatario": "Sara Paz", "fragil": false, "estado": "pendiente"}
]
```

`ruta-mvvm/Sources/App/main.swift`

```swift
// La misma fábrica `crearModelo` intercambia disco y dobles de prueba sin cambiar una línea del ViewModel.
for entorno in [Entorno.real(archivo: "envios.json"), .prueba(falla: false), .prueba(falla: true)] {
    let modelo = crearModelo(entorno)
    await modelo.cargar()
    print(entorno, "→", modelo.estado, "·", modelo.titulo)
}
```

```bash
swift run -q 2>&1
```

```salida
real(archivo: "envios.json") → lista · Ruta de hoy · 3 pendientes
prueba(falla: false) → lista · Ruta de hoy · 3 pendientes
prueba(falla: true) → error("No se pudieron leer las entregas guardadas.") · Ruta de hoy · 0 pendientes
```

Tres entornos, el mismo view model. El tercero falla a propósito y el estado lo dice con un mensaje; la raíz es lo único que cambió.

**Ejemplo 2 · La vista y su medición**

`ruta-mvvm/Sources/App/PantallaEnvios.swift`

```swift
import Dominio
import Presentacion
import SwiftUI

struct PantallaEnvios: View {
    let modelo: ListaEnviosViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(modelo.titulo).font(.headline)
            // El switch exhaustivo sobre `Estado` obliga a cubrir carga, vacío, error y lista sin estados imposibles.
            switch modelo.estado {
            case .cargando:
                Text("Cargando…")
            case .vacia:
                Text("No quedan envíos")
            case .error(let mensaje):
                Text(mensaje).foregroundStyle(.red)
                Text("Desliza para reintentar")
            case .lista:
                ForEach(modelo.visibles) { envio in
                    Text("\(envio.guia) · \(envio.destinatario)")
                }
            }
            // `aviso` se muestra aparte de `estado` para conservar la lista visible cuando falla una acción puntual.
            if let aviso = modelo.aviso {
                Text(aviso).foregroundStyle(.orange)
            }
        }
        .padding()
        .frame(width: 320, alignment: .leading)
    }
}
```

`ruta-mvvm/Sources/App/Medir.swift`

```swift
import SwiftUI

/// Dibuja la vista en memoria y devuelve su alto en puntos.
@MainActor
func alto<V: View>(_ vista: V) -> Int {
    let renderizador = ImageRenderer(content: vista)
    renderizador.scale = 1
    return Int(renderizador.nsImage?.size.height ?? 0)
}
```

`ruta-mvvm/Sources/App/main.swift`

```swift
let modelo = crearModelo(.prueba(falla: false))
// Se compara la altura renderizada porque en pruebas de paquete no hay simulación táctil de UIKit.
let sinCargar = alto(PantallaEnvios(modelo: modelo))
await modelo.cargar()
let tres = alto(PantallaEnvios(modelo: modelo))
modelo.filtro = "luis"
let una = alto(PantallaEnvios(modelo: modelo))
print("estado:", modelo.estado, "· con tres filas es más alta que con una:", tres > una, "· la vista se dibuja:", una > 0)
print("filas visibles con el filtro:", modelo.visibles.count, "· sin cargar la vista era más baja que con tres filas:", sinCargar < tres)
```

```bash
swift run -q 2>&1
```

```salida
estado: lista · con tres filas es más alta que con una: true · la vista se dibuja: true
filas visibles con el filtro: 1 · sin cargar la vista era más baja que con tres filas: true
```

Cada fila suma alto y el filtro la achica: la vista es una función del estado. Nada de esto abrió el simulador.

**Ejemplo 3 · El estado de error**

`ruta-mvvm/Sources/App/main.swift`

```swift
let bien = crearModelo(.prueba(falla: false))
await bien.cargar()
let mal = crearModelo(.prueba(falla: true))
await mal.cargar()

print("error:", mal.estado)
// Comprobar el orden de alturas confirma que el estado de error renderiza el mensaje y el aviso de reintento.
print("el error dibuja más líneas que la carga:", alto(PantallaEnvios(modelo: mal)) > alto(PantallaEnvios(modelo: crearModelo(.prueba(falla: false)))))
print("la lista de tres sigue siendo más alta que el error:", alto(PantallaEnvios(modelo: bien)) > alto(PantallaEnvios(modelo: mal)))
```

```bash
swift run -q 2>&1
```

```salida
error: error("No se pudieron leer las entregas guardadas.")
el error dibuja más líneas que la carga: true
la lista de tres sigue siendo más alta que el error: true
```

El error no deja la pantalla en blanco: muestra su mensaje y una indicación. Y como el estado de error es un caso del `enum`, olvidar dibujarlo no compilaría.

**Ejemplo 4 · Olvidar cargar**

`ruta-mvvm/Sources/App/main.swift`

```swift
let modelo = crearModelo(.prueba(falla: false))
// Falta: await modelo.cargar()
print("estado:", modelo.estado, "· filas:", modelo.visibles.count, "· título:", modelo.titulo)
```

```bash
swift run -q 2>&1
```

```salida
estado: cargando · filas: 0 · título: Ruta de hoy · 0 pendientes
```

Sin `cargar()`, el view model queda en `cargando` con cero filas y la pantalla se quedaría en «Cargando…» para siempre. Por eso la vista real llama a `cargar()` con `.task`.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `estado: cargando · filas: 0 · título: Ruta de hoy · 0 pendientes`.

**Si no ves eso:** si `ImageRenderer` devuelve alto 0, la vista no se pudo dibujar: revisa que el programa corra en macOS y que `alto` esté marcada `@MainActor`. Si el Ejemplo 1 no encuentra `envios.json`, ejecuta `swift run` desde la carpeta `ruta-mvvm`.

**Para ir más allá:** [Observation](https://developer.apple.com/documentation/observation) · [Swift Package Manager: targets](https://www.swift.org/documentation/package-manager/)

## Autoevaluación del capítulo

```practica
id: io8-mvvm
pregunta: En MVVM, ¿qué contiene el ViewModel?
opciones:
- El diseño visual
- [x] El estado y la lógica de presentación, separados de la vista
- Las consultas SQL
- Los colores
pista: Media entre la vista y los datos.
paso: La vista solo debe pintar.
paso: El ViewModel guarda el estado y la lógica de presentación, testeable aparte.
```

```practica
id: io8-observable
pregunta: Para que la vista reaccione a cambios del ViewModel en Swift moderno, el ViewModel se marca con...
texto: @Observable
texto: Observable
pista: La macro de observación moderna.
paso: La vista necesita enterarse de los cambios del ViewModel.
paso: @Observable hace que SwiftUI repinte al cambiar sus propiedades.
```
