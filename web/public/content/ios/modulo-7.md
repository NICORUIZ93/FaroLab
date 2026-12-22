# Módulo 7: Combine: flujos de datos reactivos

**Objetivo:** aprender a describir cómo **fluye** un dato a lo largo del tiempo con Combine (publicadores, suscriptores, operadores, `@Published`) construyendo el buscador de envíos de una bodega, y a decidir cuándo conviene Combine y cuándo `async`/`await`. Cada comportamiento (los retrasos de `debounce`, descartar una búsqueda vieja, una referencia circular que impide liberar un objeto) se **mide con un programa** y no se supone.

**Vienes de:** [Módulo 6: Persistencia con SwiftData](/curso/ios/6).

**Sigues con:** [Módulo 8: Arquitectura MVVM y capas](/curso/ios/8).

**Punto de partida:** los Módulos 0 a 6 y un Mac con Xcode 16 o posterior. Combine es un marco de Apple (macOS, iOS): no existe en Linux. Es un paquete de terminal, sin interfaz.

**Para practicar:** un paquete nuevo `ruta-combine` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: Publicadores, suscriptores y cancelables · Intermedio · 40 min

#### Explicación

El buscador de la app recibe lo que el usuario teclea, letra por letra. Eso no es un valor: es una **secuencia de valores en el tiempo**. Combine describe esas secuencias como tuberías: algo las **publica**, algo las **recibe**.

**Para qué sirve:** reaccionar a una secuencia de eventos con una descripción declarativa, en vez de callbacks sueltos.

**Cómo se hace:** un **publicador** (`Publisher`) emite valores y, al final, una finalización o un error. Un **suscriptor** los recibe: `sink` es el más usado. Un `PassthroughSubject` es un publicador al que se le envía a mano con `send`; un `CurrentValueSubject` además recuerda el último valor. `sink` devuelve un `AnyCancellable` que **hay que guardar**.

**Por qué funciona:** la suscripción vive mientras viva el `AnyCancellable`. Si se descarta, Combine cancela la suscripción: es la forma de cortar el flujo, y también la causa del error más común, que es no guardarlo.

#### Ejemplos

```animacion
ios07-publicadores
```

**Ejemplo 1 · Crear el paquete**

```bash
mkdir ruta-combine
cd ruta-combine
swift package init --type executable --name ruta-combine > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-combine/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-combine",
    platforms: [.macOS(.v15)],
    targets: [
        .executableTarget(name: "ruta-combine", path: "Sources")
    ]
)
```

`ruta-combine/Sources/Laboratorio.swift`

```swift
import Foundation

/// Herramienta solo del laboratorio: deja que el reloj avance para que lleguen los eventos.
@MainActor
func esperar(_ segundos: Double = 0.4) {
    RunLoop.main.run(until: Date().addingTimeInterval(segundos))
}
```

Combine reparte sus eventos con el reloj del programa; `esperar` lo deja avanzar un momento.

**Ejemplo 2 · Un publicador, un suscriptor y una finalización**

`ruta-combine/Sources/main.swift`

```swift
import Combine

let pesos = [800, 1250, 300].publisher
let suscripcion = pesos.sink(
    receiveCompletion: { print("terminó:", $0) },
    receiveValue: { print("llegó un peso:", $0) }
)
print("fin del programa; suscripción viva:", suscripcion is AnyCancellable)
```

```bash
swift run -q 2>&1
```

```salida
llegó un peso: 800
llegó un peso: 1250
llegó un peso: 300
terminó: finished
fin del programa; suscripción viva: true
```

Un arreglo se vuelve publicador con `.publisher`: entrega sus tres valores y luego avisa que **terminó**. El `sink` recibe las dos cosas por separado: valores y finalización.

**Ejemplo 3 · Un `Subject`: enviar valores a mano**

`ruta-combine/Sources/main.swift`

```swift
import Combine

let texto = PassthroughSubject<String, Never>()
var guardados = Set<AnyCancellable>()

texto.sink { print("buscador recibió:", $0) }.store(in: &guardados)

texto.send("l")
texto.send("lu")
texto.send("lui")

let estado = CurrentValueSubject<String, Never>("en ruta")
estado.sink { print("estado actual:", $0) }.store(in: &guardados)
estado.send("entregado")
print("último valor guardado:", estado.value)
```

```bash
swift run -q 2>&1
```

```salida
buscador recibió: l
buscador recibió: lu
buscador recibió: lui
estado actual: en ruta
estado actual: entregado
último valor guardado: entregado
```

El `PassthroughSubject` no recuerda nada: solo entrega lo que se envía **después** de suscribirse. El `CurrentValueSubject` entregó de inmediato su valor actual («en ruta») y luego el nuevo, y guarda el último en `value`.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `Publisher` | Emite valores y una finalización o error | No hay flujo que escuchar |
| `sink` | Recibe valores y la finalización | El flujo no llega a nadie |
| `PassthroughSubject` | Un publicador al que se envía a mano con `send` | Habría que crear un publicador propio |
| `CurrentValueSubject` | Igual, pero recuerda el último valor | Un suscriptor tardío no sabría el estado actual |
| `AnyCancellable` + `store(in:)` | Mantiene viva la suscripción | La suscripción se cancela sola |

**Ejemplo 4 · No guardar el `AnyCancellable`**

`ruta-combine/Sources/main.swift`

```swift
import Combine

let texto = PassthroughSubject<String, Never>()

@MainActor func suscribir() {
    texto.sink { print("recibió:", $0) }
}
suscribir()
texto.send("EN-4472")
print("se envió un valor")
```

```bash
swift run -q 2>&1
```

```salida
se envió un valor
```

El valor se envió pero **nadie lo recibió**: como el `AnyCancellable` no se guardó, la suscripción se canceló apenas se creó. En una pantalla real, esto es un buscador que «no hace nada».

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: tres líneas `llegó un peso` y después `terminó: finished`.
2. Ejecuta el Ejemplo 3. Debes ver: tres líneas `buscador recibió`, luego `estado actual: en ruta`, `estado actual: entregado` y `último valor guardado: entregado`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: solo `se envió un valor`, sin ninguna línea `recibió:`. Guarda el cancelable con `store(in:)`.

**Si no ves eso:** si el compilador dice `no such module 'Combine'`, estás fuera de macOS. Si el Ejemplo 4 sí imprime el valor, revisa que `suscribir()` no guarde el resultado en ninguna parte.

### Tema 2: Operadores para un buscador: `debounce`, `removeDuplicates`, `combineLatest` y `switchToLatest` · Avanzado · 50 min

#### Explicación

Si el buscador consulta al servidor en cada letra, «luis» hace cuatro consultas y las respuestas pueden llegar en desorden: la de «lu» después de la de «luis», y la pantalla muestra lo viejo.

**Para qué sirve:** convertir el flujo crudo de letras en un flujo **útil**: esperar a que el usuario pare de escribir, no repetir la misma búsqueda y quedarse solo con la respuesta más reciente.

**Cómo se hace:** los **operadores** se encadenan sobre el publicador: `debounce(for:scheduler:)` espera una pausa; `removeDuplicates()` descarta repetidos; `combineLatest` junta dos flujos (texto y filtro); `map` + `switchToLatest()` cancela la búsqueda anterior cuando llega una nueva.

**Por qué funciona:** cada operador es un publicador que **envuelve** al anterior y transforma lo que pasa por él. `switchToLatest` se suscribe al último publicador que llegue y **suelta** el anterior: por eso una respuesta vieja nunca pisa a una nueva.

#### Ejemplos

```animacion
ios07-operadores
```

**Ejemplo 1 · `debounce`: esperar a que el usuario pare**

`ruta-combine/Sources/main.swift`

```swift
import Combine
import Foundation

let teclas = PassthroughSubject<String, Never>()
var guardados = Set<AnyCancellable>()

teclas
    .debounce(for: .milliseconds(200), scheduler: RunLoop.main)
    .sink { print("consulto:", $0) }
    .store(in: &guardados)

for letra in ["l", "lu", "lui", "luis"] {
    teclas.send(letra)
    esperar(0.05)
}
esperar(0.5)
teclas.send("marta")
esperar(0.5)
```

```bash
swift run -q 2>&1
```

```salida
consulto: luis
consulto: marta
```

Cuatro letras seguidas, separadas por 50 ms, produjeron **una sola** consulta: la de «luis», porque el usuario hizo una pausa después. «marta» llegó tras otra pausa y produjo la suya.

**Ejemplo 2 · `removeDuplicates` y `combineLatest`**

`ruta-combine/Sources/main.swift`

```swift
import Combine

let texto = CurrentValueSubject<String, Never>("")
let soloPesados = CurrentValueSubject<Bool, Never>(false)
var guardados = Set<AnyCancellable>()

texto
    .removeDuplicates()
    .combineLatest(soloPesados.removeDuplicates())
    .sink { print("filtro → texto:«\($0)» pesados:\($1)") }
    .store(in: &guardados)

texto.send("luis")
texto.send("luis")
soloPesados.send(true)
texto.send("marta")
```

```bash
swift run -q 2>&1
```

```salida
filtro → texto:«» pesados:false
filtro → texto:«luis» pesados:false
filtro → texto:«luis» pesados:true
filtro → texto:«marta» pesados:true
```

El segundo «luis» se descartó, y cada vez que **cualquiera** de los dos flujos cambió, el filtro recibió la combinación **más reciente** de los dos.

**Ejemplo 3 · `switchToLatest`: la búsqueda vieja no pisa a la nueva**

`ruta-combine/Sources/main.swift`

```swift
import Combine
import Foundation

/// Una "consulta" falsa: la primera tarda 400 ms y las demás 50 ms.
func buscar(_ texto: String) -> AnyPublisher<String, Never> {
    let tardanza = texto == "lu" ? 400 : 50
    return Just("resultados de «\(texto)»")
        .delay(for: .milliseconds(tardanza), scheduler: RunLoop.main)
        .eraseToAnyPublisher()
}

let teclas = PassthroughSubject<String, Never>()
var guardados = Set<AnyCancellable>()

teclas
    .map(buscar)
    .switchToLatest()
    .sink { print($0) }
    .store(in: &guardados)

teclas.send("lu")
esperar(0.1)
teclas.send("luis")
esperar(0.8)
```

```bash
swift run -q 2>&1
```

```salida
resultados de «luis»
```

La consulta de «lu» tardaba 400 ms y la de «luis» solo 50. Sin `switchToLatest`, la vieja habría llegado **después** y pisado a la buena. Con él, solo se ve la de «luis»: al llegar una búsqueda nueva, se soltó la anterior.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `debounce` | Espera una pausa antes de emitir | Una consulta por cada letra |
| `removeDuplicates` | Descarta valores iguales seguidos | Se repite la misma búsqueda |
| `combineLatest` | Junta dos flujos y emite con los últimos de cada uno | Habría que guardar a mano el último valor de cada flujo |
| `map(buscar)` | Convierte cada texto en una consulta | — |
| `switchToLatest` | Se queda con la consulta más reciente | Una respuesta lenta puede pisar a una nueva |

**Ejemplo 4 · Sin `switchToLatest`: llegan en desorden**

`ruta-combine/Sources/main.swift`

```swift
import Combine
import Foundation

func buscar(_ texto: String) -> AnyPublisher<String, Never> {
    let tardanza = texto == "lu" ? 400 : 50
    return Just("resultados de «\(texto)»")
        .delay(for: .milliseconds(tardanza), scheduler: RunLoop.main)
        .eraseToAnyPublisher()
}

let teclas = PassthroughSubject<String, Never>()
var guardados = Set<AnyCancellable>()

teclas
    .flatMap(buscar)
    .sink { print($0) }
    .store(in: &guardados)

teclas.send("lu")
esperar(0.1)
teclas.send("luis")
esperar(0.8)
```

```bash
swift run -q 2>&1
```

```salida
resultados de «luis»
resultados de «lu»
```

Con `flatMap` **conviven** las dos consultas: la de «luis» llegó primero y la de «lu», más lenta, llegó **después**: la pantalla terminaría mostrando la búsqueda vieja. Es el error que `switchToLatest` evita.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `consulto: luis` y `consulto: marta`, solo dos líneas.
2. Ejecuta el Ejemplo 3. Debes ver: una sola línea, `resultados de «luis»`.
3. Rompe y comprueba: ejecuta el Ejemplo 4 con `flatMap`. Debes ver: dos líneas, primero `resultados de «luis»` y después `resultados de «lu»`.

**Si no ves eso:** si el `debounce` entrega más de una consulta, aumenta la pausa entre letras o baja los 50 ms de `esperar`: los tiempos son relativos al reloj del Mac. Si no sale nada, falta `esperar`: sin avanzar el reloj, los eventos retrasados no llegan.

### Tema 3: Combine en SwiftUI y la memoria: `@Published`, `assign(to:)` y `[weak self]` · Avanzado · 45 min

#### Explicación

Un modelo de pantalla suele exponer propiedades que cambian y suscribirse a flujos que cambian. Dos cosas salen mal con frecuencia: confundir **cuándo** ve el nuevo valor un suscriptor de `@Published`, y crear una **referencia circular** que impide liberar el objeto.

**Para qué sirve:** conectar un flujo de Combine con una propiedad del modelo, sin fugas de memoria.

**Cómo se hace:** `@Published var texto` expone un publicador (`$texto`). `publicador.assign(to: &$otra)` copia cada valor a otra propiedad `@Published` y se cancela solo cuando el objeto se libera. Con un `sink` que usa `self`, se escribe `[weak self]` para no retener el objeto.

**Por qué funciona:** `@Published` emite **antes** de que la propiedad cambie (`willSet`): dentro del `sink`, la propiedad aún tiene el valor viejo. Y un objeto que guarda su `AnyCancellable` cuyo cierre captura `self` con fuerza forma un ciclo: nadie lo puede liberar.

#### Ejemplos

```animacion
ios07-memoria
```

**Ejemplo 1 · `@Published`: el suscriptor ve el valor nuevo antes que la propiedad**

`ruta-combine/Sources/Modelo.swift`

```swift
import Combine

final class Buscador: ObservableObject {
    @Published var texto = ""
    @Published var consulta = ""
    private var guardados = Set<AnyCancellable>()

    init() {
        $texto
            .map { $0.lowercased() }
            .assign(to: &$consulta)
    }

    func observar() {
        $texto
            .dropFirst()
            .sink { [weak self] nuevo in
                guard let self else { return }
                print("sink recibe «\(nuevo)» mientras la propiedad vale «\(self.texto)»")
            }
            .store(in: &guardados)
    }
}
```

`ruta-combine/Sources/main.swift`

```swift
let buscador = Buscador()
buscador.observar()
buscador.texto = "LUIS"
print("después del cambio, texto = «\(buscador.texto)» y consulta = «\(buscador.consulta)»")
```

```bash
swift run -q 2>&1
```

```salida
sink recibe «LUIS» mientras la propiedad vale «»
después del cambio, texto = «LUIS» y consulta = «luis»
```

Dentro del `sink`, la propiedad todavía valía vacío aunque el valor nuevo ya llegaba. Si ahí se necesita el valor, se usa el que **trae** el cierre (`nuevo`), no `self.texto`. `assign(to: &$consulta)` copió el texto en minúsculas a la otra propiedad.

**Ejemplo 2 · Una referencia circular que impide liberar el objeto**

`ruta-combine/Sources/Modelo.swift`

```swift
import Combine

final class Pantalla {
    let id: String
    let eventos = PassthroughSubject<String, Never>()
    private var guardados = Set<AnyCancellable>()

    init(id: String) {
        self.id = id
        eventos
            .sink { evento in
                print("\(self.id) recibió \(evento)")
            }
            .store(in: &guardados)
    }

    deinit {
        print("\(id) se liberó")
    }
}
```

`ruta-combine/Sources/main.swift`

```swift
do {
    let pantalla = Pantalla(id: "pantalla-A")
    pantalla.eventos.send("hola")
}
print("fin del bloque: ¿se liberó pantalla-A?")
```

```bash
swift run -q 2>&1
```

```salida
pantalla-A recibió hola
fin del bloque: ¿se liberó pantalla-A?
```

El bloque terminó y **nunca apareció** «se liberó»: el `sink` captura `self` con fuerza, y `self` guarda el `AnyCancellable`: se sostienen mutuamente y nadie los suelta. Es una fuga de memoria.

**Ejemplo 3 · `[weak self]` rompe el ciclo**

`ruta-combine/Sources/Modelo.swift`

```swift
import Combine

final class Pantalla {
    let id: String
    let eventos = PassthroughSubject<String, Never>()
    private var guardados = Set<AnyCancellable>()

    init(id: String) {
        self.id = id
        eventos
            .sink { [weak self] evento in
                guard let self else { return }
                print("\(self.id) recibió \(evento)")
            }
            .store(in: &guardados)
    }

    deinit {
        print("\(id) se liberó")
    }
}
```

```bash
swift run -q 2>&1
```

```salida
pantalla-A recibió hola
pantalla-A se liberó
fin del bloque: ¿se liberó pantalla-A?
```

Con `[weak self]` el cierre no retiene el objeto: al terminar el bloque aparece «pantalla-A se liberó». El `guard let self` evita actuar si el objeto ya no existe.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Published` | Expone la propiedad como publicador (`$texto`) | No hay flujo al que suscribirse |
| `assign(to: &$otra)` | Copia el flujo a una propiedad y se cancela con el objeto | Un `sink` manual que puede fugarse |
| `[weak self]` | El cierre no retiene el objeto | Ciclo: el objeto nunca se libera |
| `guard let self` | Sale si el objeto ya no existe | Se usaría un objeto liberado |
| `deinit` con `print` | Hace visible la liberación | La fuga pasa desapercibida |

**Ejemplo 4 · `assign(to:on:)` también retiene**

`ruta-combine/Sources/Modelo.swift`

```swift
import Combine

final class Pantalla {
    var titulo = ""
    private var guardados = Set<AnyCancellable>()

    init(fuente: PassthroughSubject<String, Never>) {
        fuente
            .assign(to: \.titulo, on: self)
            .store(in: &guardados)
    }

    deinit {
        print("Pantalla se liberó")
    }
}
```

`ruta-combine/Sources/main.swift`

```swift
import Combine

do {
    let fuente = PassthroughSubject<String, Never>()
    let pantalla = Pantalla(fuente: fuente)
    fuente.send("Ruta del lunes")
    print("título:", pantalla.titulo)
}
print("fin del bloque")
```

```bash
swift run -q 2>&1
```

```salida
título: Ruta del lunes
fin del bloque
```

`assign(to:on: self)` retiene `self` igual que el cierre sin `[weak self]`: «Pantalla se liberó» **no** aparece. Por eso, para copiar a una propiedad `@Published` se prefiere `assign(to: &$propiedad)`, que no retiene.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: la línea del `sink` con la propiedad todavía vacía, y después `texto = «LUIS» y consulta = «luis»`.
2. Ejecuta el Ejemplo 2. Debes ver: `pantalla-A recibió hola` y `fin del bloque`, **sin** la línea `se liberó`.
3. Rompe y comprueba: pon la versión con `[weak self]` (Ejemplo 3) y ejecuta de nuevo el Ejemplo 2. Debes ver: `pantalla-A se liberó` antes de `fin del bloque`.

**Si no ves eso:** si en el Ejemplo 3 el objeto no se libera, revisa que no quede otra referencia (una variable global o un arreglo que lo guarde). Un `deinit` que no se imprime es la señal más sencilla de una fuga.

### Tema 4: Combine frente a `async`/`await`: puentes y cuándo usar cada uno · Avanzado · 40 min

#### Explicación

Una app moderna mezcla los dos mundos: el código nuevo usa `async`/`await` y los flujos (como un `@Published`) siguen siendo Combine. Hace falta saber pasar de uno al otro y elegir bien.

**Para qué sirve:** reutilizar flujos de Combine desde código `async`, y envolver trabajo `async` como un publicador cuando una API lo pide.

**Cómo se hace:** todo publicador que no falla ofrece `.values`, una secuencia asíncrona que se recorre con `for await`. En sentido contrario, `Future` envuelve un trabajo que termina una vez y entrega **un** valor.

**Por qué funciona:** un `async` produce **un** resultado en el tiempo; un flujo produce **varios**. `.values` convierte los varios en una `AsyncSequence`; `Future` convierte el uno en un publicador de un solo valor.

#### Ejemplos

```animacion
ios07-puentes
```

**Ejemplo 1 · De Combine a `async`: `.values`**

`ruta-combine/Sources/main.swift`

```swift
import Combine

let estados = PassthroughSubject<String, Never>()

Task {
    for await estado in estados.values {
        print("recibido con for await:", estado)
    }
    print("el flujo terminó")
}

try await Task.sleep(for: .milliseconds(100))
for estado in ["recogido", "en ruta", "entregado"] {
    estados.send(estado)
    try await Task.sleep(for: .milliseconds(100))
}
estados.send(completion: .finished)
try await Task.sleep(for: .milliseconds(100))
```

```bash
swift run -q 2>&1
```

```salida
recibido con for await: recogido
recibido con for await: en ruta
recibido con for await: entregado
el flujo terminó
```

El mismo flujo que antes se recibía con `sink` se recorre ahora con `for await`; y cuando el publicador terminó, el bucle terminó solo.

**Ejemplo 2 · De `async` a Combine: `Future`**

`ruta-combine/Sources/Servicio.swift`

```swift
import Combine

func consultarEstado(_ guia: String) async -> String {
    try? await Task.sleep(for: .milliseconds(100))
    return "\(guia): en ruta"
}

func estadoPublicado(_ guia: String) -> Future<String, Never> {
    Future { promesa in
        nonisolated(unsafe) let promesa = promesa
        Task {
            promesa(.success(await consultarEstado(guia)))
        }
    }
}
```

`ruta-combine/Sources/main.swift`

```swift
import Combine
import Foundation

var guardados = Set<AnyCancellable>()
estadoPublicado("EN-4472")
    .receive(on: DispatchQueue.main)
    .sink { print("el Future entregó:", $0) }
    .store(in: &guardados)
try await Task.sleep(for: .milliseconds(300))
```

```bash
swift run -q 2>&1
```

```salida
el Future entregó: EN-4472: en ruta
```

Un `Future` entrega **un** valor y termina. El marco `Combine` sabe poco de `async`, así que se usa un `Task` para llamar a la función asíncrona y se entrega el resultado por la `promesa`. El `receive(on: DispatchQueue.main)` devuelve la entrega al hilo principal: la `Task` termina en otro hilo y, sin esa línea, el programa se detuvo con `Trace/BPT trap` en el Mac.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `publicador.values` | Convierte un flujo en una `AsyncSequence` | Habría que suscribirse con `sink` en código `async` |
| `for await` | Recorre los valores según llegan | No se puede leer un flujo desde `async` |
| `Future` | Envuelve un trabajo de un solo resultado | Una API que pide un publicador no recibiría lo `async` |
| `send(completion: .finished)` | Cierra el flujo | El `for await` esperaría para siempre |

**Ejemplo 3 · Cuándo usar cada uno**

`ruta-combine/Sources/main.swift`

```swift
import Combine
import Foundation

// Un valor, una vez: async/await alcanza.
let uno = await consultarEstado("EN-4472")
print("una consulta:", uno)

// Un flujo con operadores de tiempo: Combine los trae hechos.
let teclas = PassthroughSubject<String, Never>()
var guardados = Set<AnyCancellable>()
teclas
    .debounce(for: .milliseconds(100), scheduler: RunLoop.main)
    .sink { print("flujo con debounce:", $0) }
    .store(in: &guardados)
teclas.send("l")
teclas.send("lu")
try await Task.sleep(for: .milliseconds(300))
```

```bash
swift run -q 2>&1
```

```salida
una consulta: EN-4472: en ruta
flujo con debounce: lu
```

Los dos `send` seguidos produjeron una sola línea, la última (`lu`): `debounce` descartó la primera. Una consulta que termina una vez es más simple con `async`/`await`. Un flujo que necesita **tiempo y combinación** (esperar una pausa, juntar dos fuentes) ya viene resuelto en Combine con operadores de una línea.

**Ejemplo 4 · El `for await` que nunca termina**

`ruta-combine/Sources/main.swift`

```swift
import Combine

let estados = PassthroughSubject<String, Never>()

let lector = Task {
    for await estado in estados.values {
        print("recibido:", estado)
    }
    print("el flujo terminó")
}

try await Task.sleep(for: .milliseconds(100))
estados.send("recogido")
try await Task.sleep(for: .milliseconds(200))
print("sin completion, el lector sigue esperando")
lector.cancel()
await lector.value
print("fin")
```

```bash
swift run -q 2>&1
```

```salida
recibido: recogido
sin completion, el lector sigue esperando
el flujo terminó
fin
```

Sin `send(completion: .finished)`, el `for await` no termina por sí solo: seguía esperando hasta que se **canceló** la tarea. Un publicador que nunca termina necesita quien lo cancele.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: tres líneas `recibido con for await` (recogido, en ruta, entregado) y al final `el flujo terminó`.
2. Ejecuta el Ejemplo 2. Debes ver: `el Future entregó: EN-4472: en ruta`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `recibido: recogido`, luego `sin completion, el lector sigue esperando`, y solo después de cancelar, `el flujo terminó` y `fin`.

**Si no ves eso:** si el compilador protesta por concurrencia en el `Future`, copia la línea `nonisolated(unsafe) let promesa = promesa` tal como está. Si el programa termina con `Trace/BPT trap`, falta el `receive(on: DispatchQueue.main)`. Si el Ejemplo 1 no imprime nada, el `Task` empezó después del `send`: la pausa inicial de 100 ms evita eso.

**Para ir más allá:** [Combine](https://developer.apple.com/documentation/combine) · [Publisher.values](https://developer.apple.com/documentation/combine/publisher/values-1dm9r)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io7-publisher
pregunta: En Combine, lo que emite valores en el tiempo se llama...
texto: Publisher
pista: "Publica" valores a quien se suscribe.
paso: Combine modela flujos de datos reactivos.
paso: Un Publisher emite valores y los Subscribers los reciben.
```

```practica
id: io7-cancellable
pregunta: Para no filtrar memoria, una suscripción de Combine se guarda en un...
opciones:
- Optional
- [x] AnyCancellable (que cancela la suscripción al liberarse)
- actor
- body
pista: Se "cancela" al desaparecer.
paso: Una suscripción viva sin dueño filtra memoria.
paso: Guardarla en un AnyCancellable la cancela cuando su dueño se libera.
```
