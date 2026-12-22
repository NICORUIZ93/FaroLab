# Módulo 4: Concurrencia en Swift

**Objetivo:** aprender a hacer varias cosas a la vez sin bloquear la app y sin corromper datos: `async`/`await`, tareas, grupos de tareas, cancelación, actores, `Sendable`, `@MainActor` y flujos asíncronos (`AsyncStream`). Todo con el consultor de estados de una bodega de envíos, y todo **medido**: tiempos, conteos y los errores exactos que da el compilador de Swift 6.

**Vienes de:** [Módulo 3: Navegación](/curso/ios/3).

**Sigues con:** [Módulo 5: Red con URLSession](/curso/ios/5).

**Punto de partida:** el Módulo 0 (Swift) y un Mac con Xcode 16 o posterior (Swift 6). No usa SwiftUI: es un paquete de terminal.

**Para practicar:** un paquete nuevo `ruta-concurrencia` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: `async`/`await` y `Task`: esperar sin bloquear · Intermedio · 40 min

#### Explicación

Consultar el estado de un envío tarda: hay que pedirlo a un servidor. Si el programa se queda quieto esperando la respuesta, la pantalla se congela. Y si hay tres envíos por consultar, esperarlos uno tras otro triplica la espera sin necesidad.

**Para qué sirve:** `async`/`await` permite **pausar** una función mientras espera, dejando que el hilo haga otra cosa, y retomarla cuando llega la respuesta, sin callbacks anidados.

**Cómo se hace:** una función que espera se marca `async`; quien la llama escribe `await`. Para lanzar varias a la vez se usa `async let`: se arrancan todas y se espera el resultado al final. Para empezar trabajo asíncrono desde código normal se usa `Task { ... }`.

**Por qué funciona:** `await` es un punto de suspensión: la función se guarda en su estado actual y el hilo queda libre. Cuando la espera termina, el sistema la reanuda (no necesariamente en el mismo hilo). Por eso `await` se escribe: marca **dónde** puede pasar algo en medio.

#### Ejemplos

```animacion
ios04-async-await
```

**Ejemplo 1 · Crear el paquete**

```bash
mkdir ruta-concurrencia
cd ruta-concurrencia
swift package init --type executable --name ruta-concurrencia > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-concurrencia/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-concurrencia",
    platforms: [.macOS(.v15)],
    targets: [
        .executableTarget(name: "ruta-concurrencia", path: "Sources")
    ]
)
```

`ruta-concurrencia/Sources/Servicio.swift`

```swift
/// Simula una consulta al servidor: tarda 200 ms.
func consultarEstado(de guia: String) async -> String {
    try? await Task.sleep(for: .milliseconds(200))
    return "\(guia): en ruta"
}
```

La función es `async` porque espera. Quien la use tendrá que escribir `await`.

**Ejemplo 2 · Una tras otra y a la vez**

`ruta-concurrencia/Sources/main.swift`

```swift
let reloj = ContinuousClock()

let inicioSecuencial = reloj.now
let a = await consultarEstado(de: "EN-4472")
let b = await consultarEstado(de: "EN-4473")
let c = await consultarEstado(de: "EN-4474")
let secuencial = inicioSecuencial.duration(to: reloj.now)
print(a, b, c, separator: " | ")
print("secuencial tardó al menos 0.6 s:", secuencial >= .milliseconds(600))

let inicioParalelo = reloj.now
async let x = consultarEstado(de: "EN-4472")
async let y = consultarEstado(de: "EN-4473")
async let z = consultarEstado(de: "EN-4474")
let resultados = await [x, y, z]
let paralelo = inicioParalelo.duration(to: reloj.now)
print(resultados.count, "estados")
print("paralelo tardó menos de 0.5 s:", paralelo < .milliseconds(500))
```

```bash
swift run -q 2>&1
```

```salida
EN-4472: en ruta | EN-4473: en ruta | EN-4474: en ruta
secuencial tardó al menos 0.6 s: true
3 estados
paralelo tardó menos de 0.5 s: true
```

Las tres consultas con `async let` esperaron **al mismo tiempo**: el total se parece a una sola espera (200 ms), no a tres.

**Ejemplo 3 · `Task`: empezar trabajo asíncrono desde código normal**

`ruta-concurrencia/Sources/main.swift`

```swift
func iniciarConsulta() {
    Task {
        let estado = await consultarEstado(de: "EN-4475")
        print("dentro de la tarea:", estado)
    }
    print("la función sigue sin esperar")
}

iniciarConsulta()
try await Task.sleep(for: .milliseconds(400))
print("fin")
```

```bash
swift run -q 2>&1
```

```salida
la función sigue sin esperar
dentro de la tarea: EN-4475: en ruta
fin
```

`iniciarConsulta` no es `async` y no espera: la tarea corre por su cuenta. Primero se ve el aviso de la función y después el resultado de la tarea.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `async` | Marca una función que puede pausarse | No se puede usar `await` dentro |
| `await` | Marca el punto donde la función se pausa | El compilador no deja llamar una función `async` |
| `async let` | Lanza una consulta sin esperarla todavía | Las consultas quedan una tras otra |
| `Task { }` | Abre trabajo asíncrono desde código normal | Una función normal no podría llamar nada `async` |
| `Task.sleep` | Espera sin bloquear el hilo | `Thread.sleep` sí bloquearía el hilo |

**Ejemplo 4 · Olvidar el `await`**

`ruta-concurrencia/Sources/main.swift`

```swift
let estado = consultarEstado(de: "EN-4472")
print(estado)
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "error: .*" | grep -v "Build failed\|SwiftCompile" | sort -u | head -3
```

```salida
error: 'async' call in a function that does not support concurrency
```

El compilador no deja llamar una función `async` desde código que no admite concurrencia: el nivel superior de `main.swift` solo es asíncrono si contiene algún `await`. Con el `await` puesto, el punto de pausa se **ve** en el código y todo compila.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `secuencial tardó al menos 0.6 s: true` y `paralelo tardó menos de 0.5 s: true`.
2. Ejecuta el Ejemplo 3. Debes ver: `la función sigue sin esperar` **antes** de `dentro de la tarea: EN-4475: en ruta`.
3. Rompe y comprueba: compila el Ejemplo 4, que llama a `consultarEstado` sin `await`. Debes ver: `'async' call in a function that does not support concurrency`. Escribe `await` delante de la llamada y desaparece.

**Si no ves eso:** si `swift run` se queja de `await` en el nivel superior, confirma que el archivo se llama `main.swift` y que `Package.swift` usa `swift-tools-version: 6.0`. Los tiempos se miden con una tolerancia amplia (0.6 s y 0.5 s) para que un Mac cargado no cambie el resultado.

### Tema 2: Concurrencia estructurada: grupos, cancelación y tiempo límite · Avanzado · 45 min

#### Explicación

Hay 20 envíos por consultar. `async let` sirve cuando se sabe cuántas son; con 20, o con un número que cambia, hace falta otra herramienta. Además, si el usuario se arrepiente, las consultas que siguen corriendo gastan batería y red.

**Para qué sirve:** lanzar un número variable de tareas, recoger sus resultados, **cancelarlas** y ponerles un **tiempo límite**.

**Cómo se hace:** `withTaskGroup` abre un grupo; con `group.addTask { }` se agrega una tarea por envío; con `for await` se recogen los resultados según van llegando. Cancelar es avisar con `tarea.cancel()`; la tarea revisa `Task.isCancelled` o llama `try Task.checkCancellation()`. Un tiempo límite es una carrera: dos tareas, la primera en terminar gana y se cancela la otra.

**Por qué funciona:** las tareas de un grupo **pertenecen** al grupo: el grupo no termina hasta que todas terminan, y cancelar el grupo cancela a todas. Eso es la concurrencia *estructurada*: ninguna tarea queda suelta.

#### Ejemplos

```animacion
ios04-grupos
```

**Ejemplo 1 · Un grupo de consultas**

`ruta-concurrencia/Sources/Servicio.swift`

```swift
/// Simula una consulta al servidor: tarda 200 ms.
func consultarEstado(de guia: String) async -> String {
    try? await Task.sleep(for: .milliseconds(200))
    return "\(guia): en ruta"
}

/// Una consulta que respeta la cancelación.
func consultarCancelable(de guia: String) async throws -> String {
    try await Task.sleep(for: .seconds(5))
    return "\(guia): en ruta"
}
```

`ruta-concurrencia/Sources/main.swift`

```swift
let guias = (4470...4479).map { "EN-\($0)" }

let estados = await withTaskGroup(of: String.self) { grupo in
    for guia in guias {
        grupo.addTask { await consultarEstado(de: guia) }
    }
    var recogidos: [String] = []
    for await estado in grupo {
        recogidos.append(estado)
    }
    return recogidos
}
print("llegaron", estados.count, "estados")
print(estados.sorted().first ?? "-", "...", estados.sorted().last ?? "-")
```

```bash
swift run -q 2>&1
```

```salida
llegaron 10 estados
EN-4470: en ruta ... EN-4479: en ruta
```

Diez consultas de 200 ms terminaron juntas. Los resultados llegan en **cualquier orden**; por eso se ordenan antes de mostrarlos.

**Ejemplo 2 · Cancelar**

`ruta-concurrencia/Sources/main.swift`

```swift
let tarea = Task {
    do {
        let estado = try await consultarCancelable(de: "EN-4472")
        print("terminó:", estado)
    } catch {
        print("la consulta fue cancelada")
    }
}
try await Task.sleep(for: .milliseconds(200))
tarea.cancel()
await tarea.value
print("fin")
```

```bash
swift run -q 2>&1
```

```salida
la consulta fue cancelada
fin
```

La consulta tardaba 5 s, pero al cancelarla `Task.sleep` lanzó `CancellationError` **de inmediato**. Cancelar es un aviso; funciona porque la tarea colabora.

**Ejemplo 3 · Tiempo límite**

`ruta-concurrencia/Sources/main.swift`

```swift
func conLimite<T: Sendable>(_ limite: Duration, _ trabajo: @escaping @Sendable () async throws -> T) async -> T? {
    await withTaskGroup(of: T?.self) { grupo in
        grupo.addTask { try? await trabajo() }
        grupo.addTask {
            try? await Task.sleep(for: limite)
            return nil
        }
        let primero = await grupo.next() ?? nil
        grupo.cancelAll()
        return primero
    }
}

let rapida = await conLimite(.seconds(1)) { await consultarEstado(de: "EN-4472") }
print("consulta rápida:", rapida ?? "tiempo agotado")

let lenta = await conLimite(.milliseconds(300)) { try await consultarCancelable(de: "EN-4473") }
print("consulta lenta:", lenta ?? "tiempo agotado")
```

```bash
swift run -q 2>&1
```

```salida
consulta rápida: EN-4472: en ruta
consulta lenta: tiempo agotado
```

La primera tarea en terminar gana; `cancelAll()` detiene a la otra. La consulta lenta, que tardaría 5 s, se cortó a los 300 ms.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `withTaskGroup` | Agrupa un número variable de tareas | `async let` solo sirve con un número fijo |
| `grupo.addTask` | Agrega una tarea al grupo | El grupo queda vacío |
| `for await` | Recoge resultados a medida que llegan | Habría que esperar uno por uno |
| `tarea.cancel()` | Avisa que el resultado ya no interesa | La tarea sigue gastando recursos |
| `grupo.cancelAll()` | Detiene lo que sobra al terminar la carrera | La tarea perdedora seguiría corriendo |

**Ejemplo 4 · La cancelación solo funciona si la tarea la mira**

`ruta-concurrencia/Sources/main.swift`

```swift
let terca = Task {
    var vueltas = 0
    for _ in 0..<5 {
        try? await Task.sleep(for: .milliseconds(100))
        vueltas += 1
    }
    print("terca terminó sus", vueltas, "vueltas aunque fue cancelada, isCancelled =", Task.isCancelled)
}
try await Task.sleep(for: .milliseconds(150))
terca.cancel()
await terca.value
```

```bash
swift run -q 2>&1
```

```salida
terca terminó sus 5 vueltas aunque fue cancelada, isCancelled = true
```

Esa tarea ignora la cancelación con `try?`: `Task.isCancelled` es `true`, pero ella siguió trabajando (los `sleep` que lanzan error se tragan con `try?`). Para que la cancelación sirva, hay que **propagar** el error (`try`) o revisar `Task.isCancelled` y salir.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `llegaron 10 estados` y el primero y el último ordenados (`EN-4470` y `EN-4479`).
2. Ejecuta el Ejemplo 2. Debes ver: `la consulta fue cancelada` y luego `fin`, sin esperar los 5 s.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: que la tarea imprime sus 5 vueltas con `isCancelled = true`: cancelar no la detuvo.

**Si no ves eso:** si las líneas del Ejemplo 3 salen al revés, revisa que `cancelAll()` esté **después** de `grupo.next()`. Si el compilador protesta por `Sendable` en `conLimite`, copia la firma exactamente como está.

### Tema 3: Actores: carreras de datos y reentrancia · Avanzado · 45 min

#### Explicación

Un contador de «envíos procesados» lo suben diez tareas a la vez. Si es una variable normal, dos tareas leen el mismo valor, cada una suma uno y escribe: se pierde una suma. Es una **carrera de datos**, y es el error más difícil de encontrar porque a veces funciona.

**Para qué sirve:** un **actor** protege un dato: solo una tarea a la vez puede tocar su estado.

**Cómo se hace:** se escribe `actor Contador { var total = 0; func sumar() { total += 1 } }`. Desde fuera, cada llamada es `await contador.sumar()`.

**Por qué funciona:** el actor tiene una cola de mensajes y los atiende **de uno en uno**. Mientras atiende uno, los demás esperan su turno (por eso hace falta `await`). Pero cuidado: si dentro del actor hay un `await`, el actor queda libre y otro mensaje puede entrar en medio: es la **reentrancia**.

#### Ejemplos

```animacion
ios04-actores
```

**Ejemplo 1 · El mismo contador, sin y con actor**

`ruta-concurrencia/Sources/Contadores.swift`

```swift
actor ContadorSeguro {
    private(set) var total = 0

    func sumar() {
        total += 1
    }
}
```

`ruta-concurrencia/Sources/main.swift`

```swift
let contador = ContadorSeguro()
await withTaskGroup(of: Void.self) { grupo in
    for _ in 0..<1000 {
        grupo.addTask { await contador.sumar() }
    }
}
print("total con actor:", await contador.total)
```

```bash
swift run -q 2>&1
```

```salida
total con actor: 1000
```

Mil tareas sumaron uno, y el total es **exactamente** 1000, siempre.

**Ejemplo 2 · Swift 6 impide la carrera al compilar**

`ruta-concurrencia/Sources/main.swift`

```swift
final class ContadorLibre {
    var total = 0
}

let libre = ContadorLibre()
await withTaskGroup(of: Void.self) { grupo in
    for _ in 0..<1000 {
        grupo.addTask { libre.total += 1 }
    }
}
print(libre.total)
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "error: .*" | grep -v "Build failed\|SwiftCompile" | sort -u | head -3
```

```salida
error: main actor-isolated let 'libre' cannot be accessed from outside of the actor
error: non-Sendable type 'ContadorLibre' of let 'libre' cannot exit main actor-isolated context [#NonSendableExitingActor]
```

En Swift 5 este código compilaba y podía dar resultados distintos cada vez. En Swift 6 el compilador **se niega**: una clase mutable (no `Sendable`) no puede salir del contexto donde vive hacia otras tareas.

**Ejemplo 3 · Reentrancia: otro mensaje entra durante un `await`**

`ruta-concurrencia/Sources/Contadores.swift`

```swift
actor Caja {
    private(set) var saldo = 100

    func retirar(_ monto: Int, quien: String) async -> Bool {
        guard saldo >= monto else { return false }
        try? await Task.sleep(for: .milliseconds(100))
        saldo -= monto
        print(quien, "retiró", monto, "→ saldo", saldo)
        return true
    }
}
```

`ruta-concurrencia/Sources/main.swift`

```swift
let caja = Caja()
async let uno = caja.retirar(80, quien: "uno")
async let dos = caja.retirar(80, quien: "dos")
_ = await (uno, dos)
print("saldo final:", await caja.saldo)
```

```bash
swift run -q 2>&1
```

```salida
dos retiró 80 → saldo 20
uno retiró 80 → saldo -60
saldo final: -60
```

Los dos retiros pasaron la verificación `saldo >= monto` **antes** de que ninguno descontara, porque el `await` dejó libre al actor. El saldo quedó negativo. El actor protege cada instrucción, no la secuencia completa.

**Ejemplo 4 · La corrección: decidir y modificar sin `await` en medio**

`ruta-concurrencia/Sources/Contadores.swift`

```swift
actor Caja {
    private(set) var saldo = 100

    func retirar(_ monto: Int, quien: String) async -> Bool {
        guard saldo >= monto else { return false }
        saldo -= monto
        try? await Task.sleep(for: .milliseconds(100))
        print(quien, "retiró", monto, "→ saldo", saldo)
        return true
    }
}
```

```bash
swift run -q 2>&1
```

```salida
uno retiró 80 → saldo 20
saldo final: 20
```

Ahora se verifica y se descuenta **sin pausas en medio**; el `await` quedó al final. Solo uno de los dos retiros se aprueba y el saldo nunca baja de cero.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `actor` | Protege su estado con una cola de un mensaje a la vez | Dos tareas pisan el mismo dato |
| `await contador.sumar()` | Pide turno al actor | El compilador no deja llamar sin `await` |
| `private(set)` | Solo el actor modifica el valor | Cualquiera podría escribir desde fuera |
| Verificar y modificar sin `await` en medio | Evita la reentrancia | Otro mensaje cambia el estado entre la verificación y el cambio |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `total con actor: 1000`.
2. Ejecuta el Ejemplo 3. Debes ver: los dos retiros aprobados, y `saldo final:` con un valor **negativo**.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: un solo retiro de 80 y `saldo final: 20`.

**Si no ves eso:** si el Ejemplo 2 compila, confirma que `Package.swift` usa `swift-tools-version: 6.0` (el modo Swift 6 es el que activa la comprobación). Si el orden de los dos retiros cambia entre ejecuciones, es normal: lo que importa es el saldo.

### Tema 4: `Sendable`, `@MainActor` y la concurrencia estricta de Swift 6 · Avanzado · 50 min

#### Explicación

Swift 6 revisa en compilación que ningún dato mutable cruce de una tarea a otra sin protección. Los mensajes al principio se ven largos, pero siempre piden una de tres cosas: que el tipo sea `Sendable`, que el dato viva en un actor, o que el código corra en el actor principal.

**Para qué sirve:** entender qué piden esos errores y cómo cumplirlos sin silenciarlos.

**Cómo se hace:** un tipo es `Sendable` si es seguro enviarlo a otra tarea: una `struct` de valores lo es automáticamente. Una clase mutable no. Para código que toca la interfaz se usa `@MainActor`: garantiza que corre en el hilo principal, y el compilador impide llamarlo desde otro sin `await`.

**Por qué funciona:** `Sendable` es una promesa que el compilador verifica: «copiar esto entre hilos no crea una carrera». `@MainActor` es un actor global: todo lo que lleva la marca comparte la misma cola, la del hilo principal.

#### Ejemplos

```animacion
ios04-sendable
```

**Ejemplo 1 · Un valor `Sendable` cruza sin problema**

`ruta-concurrencia/Sources/Modelo.swift`

```swift
struct Envio: Sendable {
    let guia: String
    let peso: Int
}
```

`ruta-concurrencia/Sources/main.swift`

```swift
let envio = Envio(guia: "EN-4472", peso: 800)
let tarea = Task.detached {
    "la tarea recibió \(envio.guia) de \(envio.peso) g"
}
print(await tarea.value)
```

```bash
swift run -q 2>&1
```

```salida
la tarea recibió EN-4472 de 800 g
```

Una `struct` con solo valores inmutables es `Sendable`: se copia y cada tarea tiene lo suyo.

**Ejemplo 2 · Una clase mutable no cruza**

`ruta-concurrencia/Sources/Modelo.swift`

```swift
final class EnvioMutable {
    var estado = "en ruta"
}
```

`ruta-concurrencia/Sources/main.swift`

```swift
let envio = EnvioMutable()
let tarea = Task.detached {
    envio.estado = "entregado"
}
await tarea.value
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "error: .*" | grep -v "Build failed\|SwiftCompile" | sort -u | head -3
```

```salida
error: main actor-isolated let 'envio' cannot be accessed from outside of the actor
error: non-Sendable type 'EnvioMutable' of let 'envio' cannot exit main actor-isolated context [#NonSendableExitingActor]
```

El compilador lo rechaza con dos quejas: la variable vive en el hilo principal y la clase no es `Sendable`. Una clase mutable compartida es justo la carrera de datos del tema anterior. Las salidas son tres: volverla `struct`, ponerla en un actor, o hacerla inmutable (`let`) y `final` para que sea `Sendable`.

**Ejemplo 3 · `@MainActor`: el hilo principal como actor**

`ruta-concurrencia/Sources/Modelo.swift`

```swift
@MainActor
final class PantallaRuta {
    var titulo = "Ruta"

    func actualizar(_ nuevo: String) {
        titulo = nuevo
    }
}
```

`ruta-concurrencia/Sources/main.swift`

```swift
let pantalla = PantallaRuta()
let tarea = Task.detached {
    await pantalla.actualizar("Ruta del lunes")
}
await tarea.value
print("título:", pantalla.titulo)
```

```bash
swift run -q 2>&1
```

```salida
título: Ruta del lunes
```

Desde otra tarea hay que escribir `await`: el compilador sabe que la clase vive en el hilo principal y obliga a pedirle turno.

**Ejemplo 4 · Llamar un método `@MainActor` sin turno**

`ruta-concurrencia/Sources/main.swift`

```swift
func intentar(_ pantalla: PantallaRuta) {
    Task.detached {
        pantalla.actualizar("directo")
    }
}
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "error: .*" | grep -v "Build failed\|SwiftCompile" | sort -u | head -3
```

```salida
error: main actor-isolated instance method 'actualizar' cannot be called from outside of the actor
```

Sin el `await`, el compilador se niega. Es la regla que evita tocar la interfaz desde un hilo de fondo.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `Sendable` | Promete que enviar el valor a otra tarea es seguro | El compilador rechaza cruzarlo |
| `struct` de valores | Es `Sendable` sin escribir nada | — |
| `@MainActor` | Fija una clase al hilo principal | Cualquier hilo podría tocar la interfaz |
| `await pantalla.actualizar` | Pide turno al hilo principal | No compila desde otra tarea |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `la tarea recibió EN-4472 de 800 g`.
2. Ejecuta el Ejemplo 3. Debes ver: `título: Ruta del lunes`.
3. Rompe y comprueba: compila los Ejemplos 2 y 4. Debes ver: un error de concurrencia en cada uno, y ninguno compila hasta aplicar una de las salidas indicadas.

**Si no ves eso:** si el Ejemplo 2 compila, confirma `swift-tools-version: 6.0` en `Package.swift`: es lo que activa la verificación estricta. Si ves advertencias en lugar de errores, falta ese modo.

### Tema 5: `AsyncSequence` y `AsyncStream`: valores que llegan con el tiempo · Avanzado · 40 min

#### Explicación

Un estado de envío no llega una vez: «recogido», «en ruta», «a 3 paradas», «entregado». Una función `async` devuelve **un** valor; aquí llegan varios, repartidos en el tiempo.

**Para qué sirve:** recorrer con `for await` una secuencia de valores que llegan de a poco, y poder cortarla cuando ya no interesa.

**Cómo se hace:** se crea un `AsyncStream` con `AsyncStream.makeStream(of: Tipo.self)`: devuelve el `stream` (para leer) y la `continuación` (para escribir con `yield` y cerrar con `finish`). Quien lee usa `for await valor in stream`.

**Por qué funciona:** el `for await` se pausa mientras no hay valores, igual que un `await`, y despierta cuando llega uno. Cuando se llama `finish()`, el bucle termina solo.

#### Ejemplos

```animacion
ios04-streams
```

**Ejemplo 1 · Un productor y un lector**

`ruta-concurrencia/Sources/main.swift`

```swift
let (estados, continuacion) = AsyncStream.makeStream(of: String.self)

Task {
    for estado in ["recogido", "en ruta", "a 3 paradas", "entregado"] {
        try? await Task.sleep(for: .milliseconds(50))
        continuacion.yield(estado)
    }
    continuacion.finish()
}

for await estado in estados {
    print("llegó:", estado)
}
print("el flujo terminó")
```

```bash
swift run -q 2>&1
```

```salida
llegó: recogido
llegó: en ruta
llegó: a 3 paradas
llegó: entregado
el flujo terminó
```

El lector se fue pausando entre mensajes y el bucle terminó **solo** cuando el productor llamó a `finish()`.

**Ejemplo 2 · Operadores sobre el flujo**

`ruta-concurrencia/Sources/main.swift`

```swift
let (estados, continuacion) = AsyncStream.makeStream(of: Int.self)

Task {
    for peso in [400, 1200, 800, 2500, 300] {
        continuacion.yield(peso)
    }
    continuacion.finish()
}

let pesados = estados.filter { $0 > 1000 }.map { "\($0) g" }
for await texto in pesados {
    print("pesado:", texto)
}
```

```bash
swift run -q 2>&1
```

```salida
pesado: 1200 g
pesado: 2500 g
```

Un `AsyncSequence` se recorre y se transforma con `filter` y `map` como un arreglo, pero cada elemento puede llegar más tarde.

**Ejemplo 3 · Cortar el flujo cuando ya no interesa**

`ruta-concurrencia/Sources/main.swift`

```swift
let (estados, continuacion) = AsyncStream.makeStream(of: Int.self)

let productor = Task {
    var n = 0
    while !Task.isCancelled {
        n += 1
        continuacion.yield(n)
        try? await Task.sleep(for: .milliseconds(20))
    }
}

for await n in estados {
    print("valor", n)
    if n == 3 { break }
}
productor.cancel()
await productor.value
print("fin")
```

```bash
swift run -q 2>&1
```

```salida
valor 1
valor 2
valor 3
fin
```

Al salir del bucle con `break`, el lector dejó de leer, pero el productor no se entera solo: hay que **cancelarlo** (`productor.cancel()`). Sin eso seguiría produciendo para nadie.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `AsyncStream.makeStream` | Crea el lado de lectura y el de escritura | Habría que usar callbacks |
| `continuacion.yield` | Envía un valor al lector | El lector espera para siempre |
| `continuacion.finish()` | Cierra el flujo | El `for await` nunca termina |
| `for await` | Lee valores a medida que llegan | Habría que preguntar con un temporizador |
| `productor.cancel()` y `Task.isCancelled` | Detienen al productor cuando ya no hay lector | El productor sigue trabajando para nadie |

**Ejemplo 4 · Olvidar `finish()`**

`ruta-concurrencia/Sources/main.swift`

```swift
let (estados, continuacion) = AsyncStream.makeStream(of: String.self)
continuacion.yield("recogido")

let lector = Task {
    for await estado in estados {
        print("llegó:", estado)
    }
    print("terminó")
}
try await Task.sleep(for: .milliseconds(300))
print("el lector sigue esperando, cancelado =", lector.isCancelled)
lector.cancel()
await lector.value
print("fin")
```

```bash
swift run -q 2>&1
```

```salida
llegó: recogido
el lector sigue esperando, cancelado = false
terminó
fin
```

Sin `finish()`, el lector sigue esperando más valores: la línea «terminó» solo apareció **después** de cancelarlo desde fuera. Un flujo sin `finish()` es una tarea colgada hasta que alguien la cancele.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: las cuatro líneas `llegó:` y después `el flujo terminó`.
2. Ejecuta el Ejemplo 2. Debes ver: `pesado: 1200 g` y `pesado: 2500 g`.
3. Rompe y comprueba: ejecuta el Ejemplo 4, sin `finish()`. Debes ver: `llegó: recogido`, luego `el lector sigue esperando, cancelado = false` y, solo después de cancelar, `terminó` y `fin`.

**Si no ves eso:** si el programa del Ejemplo 1 no termina, falta `continuacion.finish()`. Si los valores del Ejemplo 3 pasan de 3 antes del `break`, es normal: el productor puede adelantarse un valor.

**Para ir más allá:** [Concurrencia en The Swift Programming Language](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/) · [Migración a Swift 6](https://www.swift.org/migration/documentation/migrationguide/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io4-await
pregunta: En la concurrencia moderna de Swift, ¿qué palabra espera un resultado asíncrono sin bloquear?
texto: await
pista: Acompaña a async.
paso: Una función async produce un valor más tarde.
paso: await lo espera sin bloquear el hilo principal.
```

```practica
id: io4-actor
pregunta: ¿Qué tipo protege un estado compartido de accesos concurrentes (evita data races)?
texto: actor
pista: Serializa el acceso a su estado.
paso: Varios hilos tocando el mismo estado causan data races.
paso: Un actor serializa el acceso a su estado interno, evitándolas.
```
