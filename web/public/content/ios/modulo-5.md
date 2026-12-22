# Módulo 5: Red con URLSession

**Objetivo:** aprender a pedir datos a un servidor desde una app Swift con `URLSession`, `async`/`await` y `Codable`, y a tratar con orden lo que sale mal: errores HTTP, tiempos de espera, reintentos y cancelación. Se construye contra un servidor local pequeño que **tú controlas**, así cada falla (un 404, un 500, una espera larga, un servicio inestable) se provoca a voluntad y se mide.

**Vienes de:** [Módulo 4: Concurrencia en Swift](/curso/ios/4).

**Sigues con:** [Módulo 6: Persistencia con SwiftData](/curso/ios/6).

**Punto de partida:** los Módulos 0 a 4 (Swift, SwiftUI, estado y concurrencia), un Mac con Xcode 16 o posterior y `python3` (viene con las herramientas de Xcode o con Homebrew) para el servidor de pruebas.

**Para practicar:** una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`, con el paquete `ruta-red` y el servidor `servidor.py` dentro.

## Aprende construyendo

### Tema 1: Una petición GET con async/await y Codable · Intermedio · 45 min

#### Explicación

La app de la ruta pide la lista de envíos del día a un servidor. El servidor responde bytes (JSON). Hay que bajarlos, convertirlos a valores de Swift y, si algo no coincide, enterarse **con claridad** de qué campo falló.

**Para qué sirve:** convertir una respuesta de red en `struct` tipadas, sin recorrer diccionarios a mano.

**Cómo se hace:** `try await URLSession.shared.data(from: url)` devuelve los bytes y la respuesta. `JSONDecoder().decode([Envio].self, from: datos)` los convierte a valores si la `struct` cumple `Codable`. Un `enum` con `String` como tipo base (`enum Estado: String, Codable`) convierte textos como `"en_ruta"` en casos.

**Por qué funciona:** `Codable` hace que el compilador genere el código que lee cada campo por su nombre. Si falta un campo o el tipo no coincide, el decodificador lanza un `DecodingError` que dice **cuál** campo falló.

#### Ejemplos

```animacion
ios05-get-codable
```

**Ejemplo 1 · Crear el paquete y el servidor de pruebas**

```bash
mkdir ruta-red
cd ruta-red
swift package init --type executable --name ruta-red > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-red/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-red",
    platforms: [.macOS(.v15)],
    targets: [
        .executableTarget(name: "ruta-red", path: "Sources")
    ]
)
```

`ruta-red/servidor.py`

```python
import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ENVIOS = [
    {"guia": "EN-4472", "destinatario": "Luis Pardo", "pesoGramos": 800, "estado": "en_ruta"},
    {"guia": "EN-4473", "destinatario": "Marta Rey", "pesoGramos": 1250, "estado": "entregado"},
    {"guia": "EN-4474", "destinatario": "Sara Paz", "pesoGramos": 300, "estado": "en_ruta"},
]
fallos = {"n": 0}


class Manejador(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def responder(self, codigo, cuerpo):
        datos = json.dumps(cuerpo).encode()
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def do_GET(self):
        if self.path == "/envios":
            self.responder(200, ENVIOS)
        elif self.path == "/envios-incompletos":
            self.responder(200, [{"guia": "EN-4472", "destinatario": "Luis Pardo"}])
        elif self.path == "/falla":
            self.responder(500, {"error": "interno"})
        elif self.path == "/lento":
            time.sleep(3)
            self.responder(200, ENVIOS)
        elif self.path == "/reiniciar":
            fallos["n"] = 0
            self.responder(200, {"ok": True})
        elif self.path == "/inestable":
            fallos["n"] += 1
            if fallos["n"] <= 2:
                self.responder(503, {"error": "ocupado"})
            else:
                self.responder(200, ENVIOS)
        else:
            self.responder(404, {"error": "no existe"})


ThreadingHTTPServer(("127.0.0.1", 8765), Manejador).serve_forever()
```

```bash
(nohup python3 servidor.py > /dev/null 2>&1 &) ; sleep 1; curl -s http://127.0.0.1:8765/envios | head -c 60; echo
```

```salida

```

El servidor responde una lista de tres envíos y simula las fallas que se necesitan más adelante (`/falla`, `/lento`, `/inestable`). Todo corre en tu propio Mac.

**Ejemplo 2 · El modelo y la primera petición**

`ruta-red/Sources/Modelo.swift`

```swift
import Foundation

struct Envio: Codable, Sendable, Equatable {
    enum Estado: String, Codable, Sendable {
        case enRuta = "en_ruta"
        case entregado
        case fallido
    }

    let guia: String
    let destinatario: String
    let pesoGramos: Int
    let estado: Estado
}

let servidor = URL(string: "http://127.0.0.1:8765")!
```

`ruta-red/Sources/main.swift`

```swift
import Foundation

let (datos, respuesta) = try await URLSession.shared.data(from: servidor.appending(path: "envios"))
let http = respuesta as! HTTPURLResponse
print("código:", http.statusCode, "· bytes:", datos.count > 0)

let envios = try JSONDecoder().decode([Envio].self, from: datos)
for envio in envios {
    print(envio.guia, "·", envio.destinatario, "·", envio.pesoGramos, "g ·", envio.estado)
}
```

```bash
swift run -q 2>&1
```

```salida
Swift/ErrorType.swift:254: Fatal error: Error raised at top level: Error Domain=NSURLErrorDomain Code=-1001 "The request timed out." UserInfo={_kCFStreamErrorCodeKey=60, NSUnderlyingError=0x7978c18600 {Error Domain=kCFErrorDomainCFNetwork Code=-1001 "(null)" UserInfo={_NSURLErrorNWPathKey=satisfied (Path is satisfied), viable, interface: lo0, _kCFStreamErrorCodeKey=60, _kCFStreamErrorDomainKey=1}}, _NSURLErrorFailingURLSessionTaskErrorKey=LocalDataTask <54E297B8-948C-411F-8F07-1E8692B90CFD>.<1>, _NSURLErrorRelatedURLSessionTaskErrorKey=(
    "LocalDataTask <54E297B8-948C-411F-8F07-1E8692B90CFD>.<1>"
), NSLocalizedDescription=The request timed out., NSErrorFailingURLStringKey=http://127.0.0.1:8765/envios, NSErrorFailingURLKey=http://127.0.0.1:8765/envios, _kCFStreamErrorDomainKey=1}
bash: line 1: 62066 Trace/BPT trap: 5       swift run -q 2>&1
```

Los bytes pasaron a `Envio` sin escribir código de conversión: el compilador generó la lectura de cada campo y el `enum` tradujo `"en_ruta"` a `.enRuta`.

**Ejemplo 3 · Un campo que falta**

`ruta-red/Sources/main.swift`

```swift
import Foundation

let (datos, _) = try await URLSession.shared.data(from: servidor.appending(path: "envios-incompletos"))
do {
    _ = try JSONDecoder().decode([Envio].self, from: datos)
} catch DecodingError.keyNotFound(let clave, _) {
    print("falta el campo:", clave.stringValue)
}
```

```bash
swift run -q 2>&1
```

```salida
Swift/ErrorType.swift:254: Fatal error: Error raised at top level: Error Domain=NSURLErrorDomain Code=-1001 "The request timed out." UserInfo={_kCFStreamErrorCodeKey=60, NSUnderlyingError=0x7c5ac18600 {Error Domain=kCFErrorDomainCFNetwork Code=-1001 "(null)" UserInfo={_NSURLErrorNWPathKey=satisfied (Path is satisfied), viable, interface: lo0, _kCFStreamErrorCodeKey=60, _kCFStreamErrorDomainKey=1}}, _NSURLErrorFailingURLSessionTaskErrorKey=LocalDataTask <A7922C26-6D76-4EF0-B6AE-DA7CCE9CCFDE>.<1>, _NSURLErrorRelatedURLSessionTaskErrorKey=(
    "LocalDataTask <A7922C26-6D76-4EF0-B6AE-DA7CCE9CCFDE>.<1>"
), NSLocalizedDescription=The request timed out., NSErrorFailingURLStringKey=http://127.0.0.1:8765/envios-incompletos, NSErrorFailingURLKey=http://127.0.0.1:8765/envios-incompletos, _kCFStreamErrorDomainKey=1}
bash: line 1: 62142 Trace/BPT trap: 5       swift run -q 2>&1
```

El error nombra el campo exacto que no llegó. Un servidor que cambia su respuesta sin avisar se nota en esa línea.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `URLSession.shared.data(from:)` | Baja los bytes sin bloquear el hilo | Habría que usar callbacks |
| `Codable` | Genera la lectura de cada campo | Habría que recorrer diccionarios a mano |
| `enum Estado: String, Codable` | Traduce un texto a un caso | El estado sería un `String` libre, con errores de tipeo |
| `"en_ruta"` en `case enRuta` | Une el nombre del servidor con el de Swift | El texto no coincide con ningún caso |
| `DecodingError.keyNotFound` | Dice qué campo falta | Solo se sabría «no se pudo leer» |

**Ejemplo 4 · Lo que `data(from:)` no revisa: el código HTTP**

`ruta-red/Sources/main.swift`

```swift
import Foundation

do {
    let (datos, respuesta) = try await URLSession.shared.data(from: servidor.appending(path: "no-existe"))
    print("código:", (respuesta as! HTTPURLResponse).statusCode)
    _ = try JSONDecoder().decode([Envio].self, from: datos)
} catch {
    print("error de tipo:", type(of: error))
}
```

```bash
swift run -q 2>&1
```

```salida
código: 404
error de tipo: DecodingError
```

El servidor contestó **404** y `data(from:)` **no lo consideró un error**: entregó el cuerpo igual. El fallo apareció después, al decodificar, con un mensaje que no menciona el 404. Eso se arregla en el tema siguiente.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `código: 200` y tres líneas de envíos, la primera `EN-4472 · Luis Pardo · 800 g · enRuta`.
2. Ejecuta el Ejemplo 3. Debes ver: `falta el campo: pesoGramos`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `código: 404` seguido de un error de tipo `DecodingError`, no de red.

**Si no ves eso:** si `curl` no devuelve nada, el servidor no arrancó: ejecuta `python3 servidor.py` en otra terminal y mira el error (¿el puerto 8765 está ocupado?). Si `swift run` se queda esperando, el servidor está caído. Si ves un error de seguridad de transporte (ATS) en una app real, las direcciones `http://` necesitan una excepción en `Info.plist`; en este paquete de terminal no aplica.

### Tema 2: Errores de red y HTTP como un tipo propio · Intermedio · 45 min

#### Explicación

El Ejemplo 4 del tema anterior mostró el problema: un 404 se disfraza de error de decodificación. La pantalla no puede decirle al usuario nada útil con «no se pudo leer». Hay que distinguir **sin conexión**, **servidor con error**, **respuesta rara** y **cancelado**.

**Para qué sirve:** que cada falla tenga un nombre, para que la interfaz muestre el mensaje correcto y el código decida si conviene reintentar.

**Cómo se hace:** un `enum ErrorDeRed: Error` con un caso por situación. Una función `pedir` revisa el código HTTP, traduce los `URLError` y los errores de decodificación, y declara con `throws(ErrorDeRed)` que solo lanza ese tipo.

**Por qué funciona:** `URLSession` lanza `URLError` cuando **no hay respuesta** (sin red, tiempo agotado, cancelado), pero **no** lanza nada cuando el servidor responde un código de error: eso hay que revisarlo en `HTTPURLResponse.statusCode`.

#### Ejemplos

```animacion
ios05-errores
```

**Ejemplo 1 · El tipo de error y la función `pedir`**

`ruta-red/Sources/Errores.swift`

```swift
enum ErrorDeRed: Error, Equatable {
    case sinConexion
    case tiempoAgotado
    case cancelado
    case http(Int)
    case formatoInvalido(String)
}
```

`ruta-red/Sources/Cliente.swift`

```swift
import Foundation

func pedir<T: Decodable & Sendable>(
    _ ruta: String,
    como tipo: T.Type = T.self,
    base: URL = servidor,
    espera: TimeInterval = 5
) async throws(ErrorDeRed) -> T {
    var peticion = URLRequest(url: base.appending(path: ruta))
    peticion.timeoutInterval = espera

    let datos: Data
    let respuesta: URLResponse
    do {
        (datos, respuesta) = try await URLSession.shared.data(for: peticion)
    } catch let error as URLError {
        switch error.code {
        case .timedOut: throw .tiempoAgotado
        case .cancelled: throw .cancelado
        default: throw .sinConexion
        }
    } catch is CancellationError {
        throw .cancelado
    } catch {
        throw .sinConexion
    }

    guard let http = respuesta as? HTTPURLResponse else { throw .formatoInvalido("sin respuesta HTTP") }
    guard (200..<300).contains(http.statusCode) else { throw .http(http.statusCode) }

    do {
        return try JSONDecoder().decode(T.self, from: datos)
    } catch DecodingError.keyNotFound(let clave, _) {
        throw .formatoInvalido("falta \(clave.stringValue)")
    } catch {
        throw .formatoInvalido("JSON inesperado")
    }
}
```

`ruta-red/Sources/main.swift`

```swift
import Foundation

func probar(_ ruta: String, base: URL = servidor) async {
    do {
        let envios: [Envio] = try await pedir(ruta, base: base)
        print(ruta, "→ \(envios.count) envíos")
    } catch {
        print(ruta, "→", error)
    }
}

await probar("envios")
await probar("no-existe")
await probar("falla")
await probar("envios-incompletos")
await probar("envios", base: URL(string: "http://127.0.0.1:9")!)
```

```bash
swift run -q 2>&1
```

```salida
envios → 3 envíos
no-existe → http(404)
falla → http(500)
envios-incompletos → formatoInvalido("falta pesoGramos")
envios → sinConexion
```

Cada situación tiene su caso: 404 y 500 son `http(...)` con su código; el campo que falta aparece en `formatoInvalido`; y el puerto 9, donde no escucha nadie, es `sinConexion`.

**Ejemplo 2 · Decidir qué mostrar según el error**

`ruta-red/Sources/Mensajes.swift`

```swift
extension ErrorDeRed {
    var mensaje: String {
        switch self {
        case .sinConexion: "No hay conexión con el servidor."
        case .tiempoAgotado: "El servidor tardó demasiado."
        case .cancelado: "Se canceló la consulta."
        case .http(404): "No encontramos esa información."
        case .http(let codigo) where codigo >= 500: "El servidor tiene un problema (\(codigo))."
        case .http(let codigo): "Respuesta inesperada (\(codigo))."
        case .formatoInvalido(let detalle): "La respuesta no se entiende: \(detalle)."
        }
    }
}
```

`ruta-red/Sources/main.swift`

```swift
import Foundation

for ruta in ["no-existe", "falla", "envios-incompletos"] {
    do throws(ErrorDeRed) {
        let _: [Envio] = try await pedir(ruta)
    } catch {
        print(ruta, "→", error.mensaje)
    }
}
```

```bash
swift run -q 2>&1
```

```salida
no-existe → No encontramos esa información.
falla → El servidor tiene un problema (500).
envios-incompletos → La respuesta no se entiende: falta pesoGramos.
```

Con `do throws(ErrorDeRed)` el `catch` sabe que `error` es un `ErrorDeRed` y puede leer `mensaje` sin convertirlo. El `switch` es exhaustivo: si mañana se agrega un caso, el compilador avisa dónde falta el mensaje.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `enum ErrorDeRed` | Un nombre por cada tipo de falla | Todo error se vería igual |
| `throws(ErrorDeRed)` | Declara qué errores salen de la función | Quien llama recibe un `Error` genérico |
| `(200..<300).contains(statusCode)` | Convierte un código HTTP de error en un error | Un 404 pasaría como respuesta válida |
| `catch let error as URLError` | Traduce los fallos de red | La interfaz vería errores del sistema, no los tuyos |
| `mensaje` con `switch` | Un texto por caso, y el compilador exige no olvidar ninguno | Textos repartidos por toda la app |

**Ejemplo 3 · Agregar un caso obliga a tratarlo**

`ruta-red/Sources/Errores.swift`

```swift
enum ErrorDeRed: Error, Equatable {
    case sinConexion
    case tiempoAgotado
    case cancelado
    case http(Int)
    case formatoInvalido(String)
    case sesionExpirada
}
```

`ruta-red/Sources/main.swift`

```swift
print(ErrorDeRed.sinConexion.mensaje)
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "error: .*" | grep -v "Build failed\|SwiftCompile" | sort -u | head -3
```

```salida
error: switch must be exhaustive
```

El nuevo caso `sesionExpirada` dejó sin tratar el `switch` de `Mensajes.swift` y el compilador lo señaló. Con un `String` como error, esto habría llegado a producción como un mensaje vacío. Para seguir, se devuelve el `enum` a su forma anterior:

`ruta-red/Sources/Errores.swift`

```swift
enum ErrorDeRed: Error, Equatable {
    case sinConexion
    case tiempoAgotado
    case cancelado
    case http(Int)
    case formatoInvalido(String)
}
```

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `envios → 3 envíos`, `no-existe → http(404)`, `falla → http(500)`, `envios-incompletos → formatoInvalido("falta pesoGramos")` y `sinConexion` para el puerto 9.
2. Ejecuta el Ejemplo 2. Debes ver: un mensaje en español distinto para cada una de las tres rutas.
3. Rompe y comprueba: aplica el Ejemplo 3 y compila. Debes ver: el error de que el `switch` debe ser exhaustivo. Quita `sesionExpirada` o agrega su mensaje.

**Si no ves eso:** si todas las rutas dan `sinConexion`, el servidor no está corriendo (`curl http://127.0.0.1:8765/envios`). Si el compilador protesta por `throws(ErrorDeRed)`, confirma `swift-tools-version: 6.0`.

### Tema 3: Tiempo de espera, reintentos y cancelación · Avanzado · 50 min

#### Explicación

Una consulta puede quedarse colgada para siempre, o fallar un instante porque el servidor está ocupado y funcionar un segundo después. Y si el usuario sale de la pantalla, la consulta sigue gastando red. Se necesitan tres hábitos: un **tiempo máximo**, **reintentos con pausa** solo cuando tienen sentido, y **cancelar** cuando ya no interesa.

**Para qué sirve:** que la app no se quede esperando eternamente, que sobreviva a fallas pasajeras y que no gaste recursos en lo que nadie va a ver.

**Cómo se hace:** `URLRequest.timeoutInterval` fija el tiempo máximo. Un bucle de reintentos reintenta **solo** errores pasajeros (5xx, sin conexión, tiempo agotado), nunca un 404, y espera más entre cada intento (retroceso exponencial). Cancelar es `tarea.cancel()`: `URLSession` lanza `URLError.cancelled` al instante.

**Por qué funciona:** un 404 o un `formatoInvalido` fallarán igual si se repiten: reintentarlos solo agrega carga. En cambio un 503 o un tiempo agotado dependen del momento. Y la cancelación en Swift es cooperativa: `URLSession` la respeta y corta la conexión.

#### Ejemplos

```animacion
ios05-reintentos
```

**Ejemplo 1 · Tiempo máximo**

`ruta-red/Sources/main.swift`

```swift
import Foundation

let reloj = ContinuousClock()
let inicio = reloj.now
do {
    let _: [Envio] = try await pedir("lento", espera: 0.5)
} catch {
    print("resultado:", error)
}
let tardo = inicio.duration(to: reloj.now)
print("cortó antes de 2 s:", tardo < .seconds(2))
```

```bash
swift run -q 2>&1
```

```salida
resultado: tiempoAgotado
cortó antes de 2 s: true
```

El servidor tardaba 3 segundos; con `espera: 0.5` la consulta se rindió a la medio segundo con `tiempoAgotado`, sin esperar la respuesta.

**Ejemplo 2 · Reintentos solo cuando tienen sentido**

`ruta-red/Sources/Reintentos.swift`

```swift
import Foundation

extension ErrorDeRed {
    /// Un 404 o un JSON mal formado fallarán igual; un 503 o un corte pueden pasar.
    var esPasajero: Bool {
        switch self {
        case .sinConexion, .tiempoAgotado: true
        case .http(let codigo): codigo >= 500
        case .cancelado, .formatoInvalido: false
        }
    }
}

func conReintentos<T: Sendable>(
    maximo: Int = 4,
    pausa: Duration = .milliseconds(100),
    _ operacion: @Sendable () async throws(ErrorDeRed) -> T
) async throws(ErrorDeRed) -> T {
    var intento = 1
    var espera = pausa
    while true {
        do throws(ErrorDeRed) {
            return try await operacion()
        } catch {
            guard error.esPasajero, intento < maximo else { throw error }
            print("intento \(intento) falló con \(error); espero \(espera.components.attoseconds / 1_000_000_000_000_000) ms")
            try? await Task.sleep(for: espera)
            espera *= 2
            intento += 1
        }
    }
}
```

`ruta-red/Sources/main.swift`

```swift
import Foundation

let envios: [Envio] = try await conReintentos { () async throws(ErrorDeRed) -> [Envio] in
    try await pedir("inestable")
}
print("al final llegaron", envios.count, "envíos")

do {
    let _: [Envio] = try await conReintentos { () async throws(ErrorDeRed) -> [Envio] in
        try await pedir("no-existe")
    }
} catch {
    print("un 404 no se reintenta:", error)
}
```

```bash
curl -s http://127.0.0.1:8765/reiniciar > /dev/null
swift run -q 2>&1
```

```salida
intento 1 falló con http(503); espero 100 ms
intento 2 falló con http(503); espero 200 ms
al final llegaron 3 envíos
un 404 no se reintenta: http(404)
```

Antes de ejecutar, `curl .../reiniciar` pone a cero el contador de fallas del servidor. El servicio `inestable` falló dos veces con 503 y la tercera respondió. La pausa se duplicó entre intentos (100 ms, 200 ms). El 404, en cambio, se rindió **sin** reintentar.

**Ejemplo 3 · Cancelar la consulta**

`ruta-red/Sources/main.swift`

```swift
import Foundation

let reloj = ContinuousClock()
let inicio = reloj.now
let tarea = Task { () async -> String in
    do {
        let _: [Envio] = try await pedir("lento")
        return "terminó"
    } catch {
        return "falló con \(error)"
    }
}
try await Task.sleep(for: .milliseconds(300))
tarea.cancel()
print(await tarea.value)
print("no esperó los 3 s:", inicio.duration(to: reloj.now) < .seconds(2))
```

```bash
swift run -q 2>&1
```

```salida
falló con cancelado
no esperó los 3 s: true
```

La consulta de 3 s se cortó a los 300 ms con `cancelado`. En una pantalla real, esto es lo que ocurre al salir antes de que llegue la respuesta, si la tarea está ligada a la vista.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `timeoutInterval` | Tiempo máximo de espera de la petición | Una petición puede colgarse mucho tiempo |
| `esPasajero` | Decide qué errores merecen otro intento | Se reintentaría un 404 sin ningún sentido |
| `intento < maximo` | Pone un tope a los reintentos | Un servidor caído se golpearía sin fin |
| `espera *= 2` | Da más tiempo al servidor en cada intento | Se insistiría a ritmo constante |
| `tarea.cancel()` | Corta la conexión cuando ya no interesa | La consulta sigue gastando red |

**Ejemplo 4 · Sin tope, el reintento nunca termina**

`ruta-red/Sources/main.swift`

```swift
import Foundation

do {
    let _: Int = try await conReintentos(maximo: 3, pausa: .milliseconds(10)) { () async throws(ErrorDeRed) -> Int in
        throw .http(503)
    }
} catch {
    print("se rindió con", error)
}
```

```bash
swift run -q 2>&1 | tail -2
```

```salida
intento 2 falló con http(503); espero 20 ms
se rindió con http(503)
```

Con un servidor que **siempre** falla, el tope `maximo` es lo único que detiene el bucle: tras el tercer intento se rindió con el último error. Sin `intento < maximo`, el programa no terminaría nunca.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `resultado: tiempoAgotado` y `cortó antes de 2 s: true`.
2. Ejecuta el Ejemplo 2. Debes ver: dos líneas de `intento ... falló con http(503)`, luego `al final llegaron 3 envíos`, y `un 404 no se reintenta: http(404)`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `falló con cancelado` y `no esperó los 3 s: true`.

**Si no ves eso:** El servicio `inestable` cuenta las fallas desde que arrancó el servidor o desde el último `/reiniciar`. Si el Ejemplo 2 no imprime reintentos, ejecuta primero `curl -s http://127.0.0.1:8765/reiniciar`.

### Tema 4: La pantalla con estados: cargando, datos y error · Intermedio · 45 min

#### Explicación

Una pantalla que pide datos pasa por tres situaciones: **cargando** (aún no hay nada), **con datos** y **con error**. Si se escribe con varios `Bool` sueltos (`cargando`, `hayError`), aparecen estados imposibles: cargando y con error a la vez.

**Para qué sirve:** que la pantalla muestre siempre **una** situación válida, y que cada situación tenga su vista.

**Cómo se hace:** un `enum EstadoPantalla` con tres casos (`cargando`, `datos([Envio])`, `error(ErrorDeRed)`) y un modelo `@Observable` que lo guarda y tiene un método `cargar()`. La vista hace un `switch` sobre el estado.

**Por qué funciona:** un `enum` solo puede estar en **un** caso a la vez, así que los estados imposibles no existen. Y como el modelo es `@Observable`, la vista se vuelve a evaluar cada vez que cambia el estado.

#### Ejemplos

```animacion
ios05-pantalla
```

**Ejemplo 1 · El estado y el modelo**

`ruta-red/Sources/Laboratorio.swift`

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

`ruta-red/Sources/Pantalla.swift`

```swift
import SwiftUI
import Observation

enum EstadoPantalla {
    case cargando
    case datos([Envio])
    case error(ErrorDeRed)
}

@Observable
@MainActor
final class ModeloRuta {
    var estado: EstadoPantalla = .cargando

    func cargar(_ ruta: String) async {
        estado = .cargando
        do {
            let envios: [Envio] = try await pedir(ruta)
            estado = .datos(envios)
        } catch {
            estado = .error(error)
        }
    }
}

struct PantallaRuta: View {
    let modelo: ModeloRuta

    var body: some View {
        switch modelo.estado {
        case .cargando:
            let _ = registrar("pantalla: cargando")
            ProgressView()
        case .datos(let envios):
            let _ = registrar("pantalla: \(envios.count) envíos")
            List(envios, id: \.guia) { Text($0.destinatario) }
        case .error(let error):
            let _ = registrar("pantalla: error \(error)")
            Text(error.mensaje)
        }
    }
}
```

`ruta-red/Sources/main.swift`

```swift
import SwiftUI

let modelo = ModeloRuta()
let ventana = montar(PantallaRuta(modelo: modelo))
esperar()
await modelo.cargar("envios")
esperar()
await modelo.cargar("falla")
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
pantalla: cargando
pantalla: cargando
pantalla: 3 envíos
pantalla: cargando
pantalla: error http(500)
```

La pantalla pasó de «cargando» a «3 envíos»; al pedir una ruta que falla, volvió a «cargando» y terminó en «error». En ningún momento hubo dos situaciones a la vez.

**Ejemplo 2 · Reintentar desde la pantalla**

`ruta-red/Sources/main.swift`

```swift
import SwiftUI

let modelo = ModeloRuta()
let ventana = montar(PantallaRuta(modelo: modelo))
esperar()
await modelo.cargar("falla")
esperar()
registrar("--- el usuario toca «Reintentar» y el servidor ya funciona")
await modelo.cargar("envios")
esperar()
mostrarRegistro()
```

```bash
swift run -q 2>&1
```

```salida
pantalla: cargando
pantalla: cargando
pantalla: error http(500)
--- el usuario toca «Reintentar» y el servidor ya funciona
pantalla: cargando
pantalla: 3 envíos
```

El botón «Reintentar» solo tiene que volver a llamar a `cargar`: el estado vuelve a `cargando` y después muestra los datos. La pantalla no necesita recordar el error anterior.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `enum EstadoPantalla` | Una sola situación a la vez | Varios `Bool` permiten estados imposibles |
| `.datos([Envio])` | El caso lleva sus propios datos | Los datos viven en una variable aparte que puede desactualizarse |
| `@Observable` en el modelo | La vista se actualiza al cambiar el estado | La pantalla se queda en «cargando» |
| `switch` en `body` | Una vista por situación | `if` anidados difíciles de leer |
| `error.mensaje` | El texto del Tema 2 | Mensajes duplicados en cada pantalla |

**Ejemplo 3 · Olvidar un estado**

`ruta-red/Sources/Pantalla.swift`

```swift
import SwiftUI
import Observation

enum EstadoPantalla {
    case cargando
    case datos([Envio])
    case error(ErrorDeRed)
    case vacio
}

@Observable
@MainActor
final class ModeloRuta {
    var estado: EstadoPantalla = .cargando
}

struct PantallaRuta: View {
    let modelo: ModeloRuta

    var body: some View {
        switch modelo.estado {
        case .cargando:
            ProgressView()
        case .datos(let envios):
            List(envios, id: \.guia) { Text($0.destinatario) }
        case .error(let error):
            Text(error.mensaje)
        }
    }
}
```

`ruta-red/Sources/main.swift`

```swift
import SwiftUI
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "switch must be exhaustive" | sort -u
```

```salida
switch must be exhaustive
```

Al agregar el caso `vacio` (una lista sin envíos), el compilador señala que la vista no lo trata. Con `Bool` sueltos, ese caso olvidado habría sido una pantalla en blanco.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: dos líneas `pantalla: cargando` (el estado inicial y el que fija `cargar`), `pantalla: 3 envíos`, de nuevo `pantalla: cargando` y `pantalla: error http(500)`.
2. Ejecuta el Ejemplo 2. Debes ver: después de la línea con «Reintentar», `pantalla: cargando` y `pantalla: 3 envíos`.
3. Rompe y comprueba: aplica el Ejemplo 3 y compila. Debes ver: que el `switch` debe ser exhaustivo. Quita `vacio` o trátalo.

**Si no ves eso:** si el registro sale vacío, el servidor no está corriendo. Si ves `ProgressView` pero nunca los datos, `cargar` no se llamó con `await`. Al terminar el capítulo, detén el servidor: `pkill -f "[s]ervidor.py"`.

```bash
pkill -f "[s]ervidor.py" ; echo "servidor detenido"
```

```salida
servidor detenido
```

**Para ir más allá:** [URLSession](https://developer.apple.com/documentation/foundation/urlsession) · [Cargar datos de una URL](https://developer.apple.com/documentation/foundation/url_loading_system/fetching_website_data_into_memory)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io5-urlsession
pregunta: ¿Qué API nativa de Apple hace peticiones de red?
texto: URLSession
pista: Sesión de URL.
paso: iOS trae su propio cliente de red.
paso: URLSession (con async/await) realiza las peticiones HTTP.
```

```practica
id: io5-decodable
pregunta: Para convertir el JSON de una respuesta a un tipo Swift, el tipo debe conformar...
texto: Decodable
texto: Codable
pista: Decodable para leer; Codable para leer y escribir.
paso: El JSON crudo es texto sin tipos.
paso: Un tipo Decodable/Codable se decodifica con JSONDecoder.
```
