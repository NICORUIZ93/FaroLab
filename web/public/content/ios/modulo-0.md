# Módulo 0: Fundamentos de Swift

**Objetivo:** aprender las piezas de Swift que sostienen todo lo demás (opcionales, `struct` y `class`, enums con valores asociados, protocolos, closures, genéricos y propiedad de valores) construyendo, paso a paso, el lector de la ruta del día de una bodega de envíos. Todo se ejecuta en la terminal con Swift Package Manager: todavía no hace falta Xcode.

**Punto de partida:** este capítulo es el primero del curso y empieza desde cero. Necesitas un Mac (o Linux) con **Swift 6** instalado: en macOS viene con Xcode o con las Herramientas de Línea de Comandos (`xcode-select --install`). Compruébalo con `swift --version`. En Windows no se puede compilar una app de iPhone (Xcode solo existe para macOS): ahí hace falta un Mac, físico o alquilado en la nube; en Linux sí funciona el lenguaje, pero no SwiftUI ni el simulador.

**Para practicar:** un paquete nuevo `ruta-bodega` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

**Sigues con:** [Módulo 1: SwiftUI: vistas y modificadores](/curso/ios/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#ios)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso usa **Swift** y se trabaja en **Xcode** (solo en Mac), no en VS Code. El código va en archivos `.swift` y se ejecuta con el botón de reproducir de Xcode. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Opcionales: datos que pueden faltar, sin forzar nada · Básico · 45 min

#### Explicación

La bodega envía la ruta del día como líneas de texto: `EN-4472;Luis Pardo;;800;`. Ese envío no tiene teléfono, y es normal. Otra línea trae `cero` en el peso, y eso no es normal: es un error. Un lector de códigos de barras devuelve `EN-44X1` porque leyó mal un dígito. Un programa que trate todo como si siempre estuviera completo se cae en la calle, con el repartidor esperando.

**Para qué sirve:** Swift escribe «puede faltar» **en el tipo**. Un teléfono que puede faltar es `String?` (un **opcional**); uno que no puede faltar es `String`. El compilador no te deja usar un `String?` donde se espera un `String`: te obliga a decidir qué hacer cuando no hay valor.

**Cómo se hace:** hay una herramienta para cada situación. `if let` y `guard let` abren el opcional si trae valor; `?.` encadena sin romperse; `??` pone un valor por defecto; y para lo que **no** es opcional (un peso `cero`), la función lanza un error con nombre (`throws`).

**Por qué funciona:** un opcional es un `enum` con dos casos, `.some(valor)` y `.none` (que se escribe `nil`). No hay un `nil` escondido en cada variable, como en otros lenguajes: solo existe donde el tipo lo declara.

#### Ejemplos

```animacion
ios00-opcionales
```

**Ejemplo 1 · Crear el paquete**

```bash
mkdir ruta-bodega
cd ruta-bodega
swift package init --type executable --name ruta-bodega > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

Se borró lo que generó `swift package init` para escribir a mano lo mínimo. Así se ve cada pieza.

**Ejemplo 2 · El manifiesto y el modelo**

`ruta-bodega/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-bodega",
    targets: [
        .executableTarget(name: "ruta-bodega", path: "Sources")
    ]
)
```

`ruta-bodega/Sources/Envio.swift`

```swift
struct Envio {
    let guia: String
    let destinatario: String
    let telefono: String?
    let pesoGramos: Int
}

enum ErrorDeLinea: Error, Equatable {
    case camposInsuficientes(Int)
    case guiaInvalida(String)
    case pesoInvalido(String)
}
```

**Ejemplo 3 · Leer una línea: lo que falta y lo que está mal**

`ruta-bodega/Sources/Lectura.swift`

```swift
func leer(_ linea: String) throws(ErrorDeLinea) -> Envio {
    let campos = linea.split(separator: ";", omittingEmptySubsequences: false).map(String.init)
    guard campos.count >= 4 else { throw .camposInsuficientes(campos.count) }
    guard campos[0].hasPrefix("EN-"), Int(campos[0].dropFirst(3)) != nil else {
        throw .guiaInvalida(campos[0])
    }
    guard let peso = Int(campos[3]), peso > 0 else { throw .pesoInvalido(campos[3]) }
    let telefono = campos[2].isEmpty ? nil : campos[2]
    return Envio(guia: campos[0], destinatario: campos[1], telefono: telefono, pesoGramos: peso)
}
```

`ruta-bodega/Sources/main.swift`

```swift
let lineas = [
    "EN-4472;Luis Pardo;;800;",
    "EN-4473;Marta Rey;3105550101;1250;",
    "EN-44X1;Ana Gil;;300;",
    "EN-4474;Sara Paz;;cero;",
    "EN-4475;Tomás Vega",
]

for linea in lineas {
    do {
        let envio = try leer(linea)
        let telefono = envio.telefono ?? "sin teléfono"
        let digitos = envio.telefono?.count ?? 0
        print("\(envio.guia) · \(envio.destinatario) · \(telefono) (\(digitos) dígitos) · \(envio.pesoGramos) g")
    } catch {
        print("línea rechazada: \(error)")
    }
}
```

```bash
swift run -q 2>&1
```

```salida
EN-4472 · Luis Pardo · sin teléfono (0 dígitos) · 800 g
EN-4473 · Marta Rey · 3105550101 (10 dígitos) · 1250 g
línea rechazada: guiaInvalida("EN-44X1")
línea rechazada: pesoInvalido("cero")
línea rechazada: camposInsuficientes(2)
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `String?` en `telefono` | Dice en el tipo que puede faltar | Habría que inventar un texto vacío o un valor falso para «no hay» |
| `guard let peso = Int(...), peso > 0` | Abre el opcional y comprueba una condición en una sola línea; si falla, sale | Un peso `cero` o ilegible seguiría adelante |
| `throws(ErrorDeLinea)` | La función declara **qué** errores puede lanzar | Quien llama no sabría qué casos tratar |
| `??` | Valor por defecto cuando es `nil` | Habría que escribir un `if` aparte |
| `?.count` | Pide el largo **solo si** hay teléfono; si no, el resultado es `nil` | Un `nil` sin cuidado rompería el programa |

**Ejemplo 4 · El choque de forzar un opcional**

`!` le dice al compilador «confía en mí, esto no es `nil`». Si lo es, el programa se detiene:

`ruta-bodega/Sources/main.swift`

```swift
let envio = try leer("EN-4472;Luis Pardo;;800;")
print("teléfono: \(envio.telefono!)")
```

```bash
swift run -q 2>&1 | grep -o 'Unexpectedly found nil while unwrapping an Optional value'
```

```salida
Unexpectedly found nil while unwrapping an Optional value
```

El compilador **no avisó**: `!` lo desactiva. En la calle, esto es una aplicación que se cierra sola. Por eso en el código de una app no se escribe `!` sobre datos que vienen de fuera.

#### Comprueba que funciona

1. Ejecuta el paquete con la lista de cinco líneas. Debes ver: `EN-4472 · Luis Pardo · sin teléfono (0 dígitos) · 800 g` y las líneas rechazadas `guiaInvalida("EN-44X1")`, `pesoInvalido("cero")` y `camposInsuficientes(2)`.
2. Fíjate en la línea de Marta Rey. Debes ver: `3105550101 (10 dígitos)`.
3. Rompe y comprueba: usa `envio.telefono!` con el primer envío (sin teléfono). Debes ver: `Unexpectedly found nil while unwrapping an Optional value`. Devuelve `??`.

**Si no ves eso:** `swift: command not found` → instala Xcode o las Herramientas de Línea de Comandos. `error: ... is not a valid executable`→ revisa que `Package.swift` apunte a `path: "Sources"` y que `main.swift` esté dentro. `typed throws` no compila → necesitas Swift 6 o posterior.

### Tema 2: `struct` frente a `class`: copiar o compartir · Básico · 45 min

#### Explicación

Asignar `b = a` puede significar dos cosas distintas según el tipo. Con una **`struct`** se hace una **copia**: `a` y `b` son independientes. Con una **`class`** se copia solo la **referencia**: `a` y `b` apuntan al mismo objeto, y cambiar uno cambia el otro.

**Para qué sirve:** decidir bien evita dos clases de error: cambiar sin querer algo que otra parte del programa también usaba (con `class`), o creer que se modificó el original cuando solo se cambió una copia (con `struct`). Una dirección de entrega es un **valor**: dos copias son iguales si dicen lo mismo. Un camión es una **identidad**: hay uno solo y todos hablan del mismo.

**Cómo se hace:** `struct Direccion` para el valor, `final class Camion` para la identidad. Con `===` se pregunta si dos nombres señalan el **mismo** objeto (solo existe para clases).

**Por qué funciona:** una `struct` vive «dentro» de su variable y se copia al asignar; una `class` vive en otro sitio y la variable guarda solo la dirección. Además, `let` sobre una `struct` la congela entera; sobre una `class` solo congela la referencia, no el contenido.

#### Ejemplos

```animacion
ios00-struct-class
```

**Ejemplo 1 · Los dos tipos**

`ruta-bodega/Sources/Tipos.swift`

```swift
struct Direccion {
    var calle: String
    var ciudad: String
}

final class Camion {
    let placa: String
    var cargaKg: Int

    init(placa: String, cargaKg: Int) {
        self.placa = placa
        self.cargaKg = cargaKg
    }
}
```

`ruta-bodega/Sources/main.swift`

```swift
var original = Direccion(calle: "Cra 7 #12-30", ciudad: "Bogotá")
var copia = original
copia.ciudad = "Cali"
print("struct: original=\(original.ciudad), copia=\(copia.ciudad)")

let camion = Camion(placa: "ABC123", cargaKg: 0)
let otroNombre = camion
otroNombre.cargaKg = 40
print("class: camion=\(camion.cargaKg), otroNombre=\(otroNombre.cargaKg), mismo objeto=\(camion === otroNombre)")
```

```bash
swift run -q 2>&1
```

```salida
struct: original=Bogotá, copia=Cali
class: camion=40, otroNombre=40, mismo objeto=true
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `struct` | Un valor que se copia al asignar | Con `class`, cambiar una dirección cambiaría la de todos los que la comparten |
| `final class` | Una identidad compartida y sin herencia | Sin `final`, alguien podría heredar y cambiar el comportamiento |
| `===` | Pregunta «¿es el mismo objeto?» | `==` compara contenido, no identidad |
| `let placa` | Un dato que no cambia nunca | `var` permitiría reemplazar la placa de un camión |

**Ejemplo 2 · `let` no significa lo mismo en los dos**

`ruta-bodega/Sources/main.swift`

```swift
let fija = Direccion(calle: "Cra 7 #12-30", ciudad: "Bogotá")
fija.ciudad = "Cali"

let camion = Camion(placa: "ABC123", cargaKg: 0)
camion.cargaKg = 40
print(camion.cargaKg)
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "error: cannot assign to property: 'fija' is a 'let' constant" | sort -u
```

```salida
error: cannot assign to property: 'fija' is a 'let' constant
```

(`NO_COLOR=1` apaga los colores del compilador para poder filtrar su texto con `grep`.) La `struct` constante no se puede modificar: todo su contenido queda congelado. El camión sí se modifica aunque esté en un `let`, porque el `let` solo impide apuntar a otro camión.

#### Comprueba que funciona

1. Ejecuta el primer `main.swift`. Debes ver: `struct: original=Bogotá, copia=Cali` y `class: camion=40, otroNombre=40, mismo objeto=true`.
2. Cambia la `struct` por `class` (con un `init`). Debes ver: que `original` y `copia` ahora cambian juntos.
3. Rompe y comprueba: el ejemplo 2 con `let fija`. Debes ver: `cannot assign to property: 'fija' is a 'let' constant`. Quita la línea de `fija.ciudad`.

**Si no ves eso:** `error: ... has no initializer` en la clase → una `class` necesita `init` escrito (una `struct` lo recibe gratis). `error: 'main' attribute cannot be used in a module that contains top-level code` → hay un `@main` y un `main.swift` a la vez: deja uno solo.

### Tema 3: Enums con valores asociados y protocolos · Intermedio · 40 min

#### Explicación

Un envío no está simplemente «en un estado»: si está en ruta, importa **quién** lo lleva; si se entregó, **quién firmó**; si falló, **por qué** y **cuántos intentos** van. Un `enum` de Swift puede cargar esos datos dentro de cada caso (**valores asociados**).

**Para qué sirve:** con un enum, un estado imposible no se puede escribir (no existe «entregado sin firma»). Y con un `switch` el compilador obliga a tratar **todos** los casos: si agregas uno nuevo, te dice dónde falta.

**Cómo se hace:** `enum EstadoEnvio` con cuatro casos y datos propios en cada uno. Un **protocolo** (`Describible`) define lo que un tipo debe ofrecer (una propiedad `resumen`) sin decir cómo; tanto el estado como el envío lo cumplen con una `extension`.

**Por qué funciona:** el `switch` sobre un enum es **exhaustivo**: el compilador conoce la lista cerrada de casos. Un protocolo permite tratar tipos distintos de la misma forma (una lista de `Describible`).

#### Ejemplos

```animacion
ios00-enum-protocolo
```

**Ejemplo 1 · El estado y el protocolo**

`ruta-bodega/Sources/Estado.swift`

```swift
enum EstadoEnvio {
    case recibido
    case enRuta(conductor: String)
    case entregado(firma: String)
    case fallido(motivo: String, intentos: Int)
}

protocol Describible {
    var resumen: String { get }
}

extension EstadoEnvio: Describible {
    var resumen: String {
        switch self {
        case .recibido:
            return "recibido en bodega"
        case .enRuta(let conductor):
            return "en ruta con \(conductor)"
        case .entregado(let firma):
            return "entregado, firmó \(firma)"
        case .fallido(let motivo, let intentos):
            return "fallido (\(motivo)), \(intentos) intento(s)"
        }
    }
}

extension Envio: Describible {
    var resumen: String { "\(guia) para \(destinatario)" }
}
```

`ruta-bodega/Sources/main.swift`

```swift
let envio = try leer("EN-4472;Luis Pardo;;800;")
let estados: [EstadoEnvio] = [
    .recibido,
    .enRuta(conductor: "Camila"),
    .entregado(firma: "L. Pardo"),
    .fallido(motivo: "nadie en casa", intentos: 2),
]
let todo: [any Describible] = [envio] + estados
for elemento in todo {
    print(elemento.resumen)
}
```

```bash
swift run -q 2>&1
```

```salida
EN-4472 para Luis Pardo
recibido en bodega
en ruta con Camila
entregado, firmó L. Pardo
fallido (nadie en casa), 2 intento(s)
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Valores asociados (`firma:`, `motivo:`) | Cada caso guarda solo los datos que le corresponden | Habría campos opcionales sueltos y combinaciones imposibles |
| `switch` exhaustivo | El compilador comprueba que tratas todos los casos | Un estado nuevo pasaría desapercibido |
| `protocol Describible` | Un contrato común para tipos distintos | Dos funciones casi iguales, una por tipo |
| `extension ... : Describible` | Agrega el cumplimiento sin tocar el tipo original | Habría que editar `Envio` y `EstadoEnvio` |
| `any Describible` | Una lista que mezcla tipos que cumplen el protocolo | La lista solo podría guardar un tipo |

**Ejemplo 2 · Agregar un caso nuevo**

```bash
cp Sources/Estado.swift ../estado.guardado
perl -pi -e 's/^    case recibido$/    case recibido\n    case devuelto/' Sources/Estado.swift
NO_COLOR=1 swift build 2>&1 | grep -o "error: switch must be exhaustive" | sort -u
cp ../estado.guardado Sources/Estado.swift; echo "restaurado"
```

```salida
error: switch must be exhaustive
restaurado
```

El compilador marcó el `switch` de `resumen` como incompleto: no se puede olvidar el caso nuevo. En un lenguaje sin esta comprobación, el estado `devuelto` se mostraría vacío en producción.

#### Comprueba que funciona

1. Ejecuta el programa. Debes ver: `EN-4472 para Luis Pardo`, `recibido en bodega`, `en ruta con Camila`, `entregado, firmó L. Pardo` y `fallido (nadie en casa), 2 intento(s)`.
2. Cambia `.fallido(motivo:intentos:)` por `.fallido(motivo: "x")`. Debes ver: error de compilación por falta del segundo valor.
3. Rompe y comprueba: agrega el caso `devuelto` sin tratarlo en el `switch`. Debes ver: `switch must be exhaustive`. Restaura.

**Si no ves eso:** `any Describible` no compila → necesitas Swift 5.6 o posterior (aquí 6). `value of type 'Envio' has no member 'resumen'` → falta la `extension Envio: Describible`.

### Tema 4: Closures, colecciones y genéricos con propósito · Intermedio · 45 min

#### Explicación

Una **closure** es un trozo de código que se puede guardar en una variable o pasar a otra función. Con ellas, las colecciones (`map`, `filter`, `reduce`, `sorted`) permiten decir **qué** quieres («los envíos de más de un kilo») sin escribir el bucle.

**Para qué sirve:** trabajar con listas de envíos en una o dos líneas legibles. Y con **genéricos** se escribe la lógica una sola vez para cualquier tipo: «dame el elemento mayor según este criterio» sirve para envíos, camiones o direcciones.

**Cómo se hace:** `filter { ... }`, `map(\.pesoGramos)`, `reduce(0, +)`, `Dictionary(grouping:by:)`, y una función `mayorPor<T, K: Comparable>` con dos tipos genéricos: el del elemento (`T`) y el de la clave (`K`), que debe poder compararse.

**Por qué funciona:** `$0` es el primer parámetro de la closure; `\.pesoGramos` es un atajo («toma ese campo»). El compilador comprueba las restricciones de los genéricos al compilar, no al ejecutar.

#### Ejemplos

```animacion
ios00-closures-genericos
```

**Ejemplo 1 · Preguntas sobre una lista**

`ruta-bodega/Sources/Genericos.swift`

```swift
func mayorPor<T, K: Comparable>(_ elementos: [T], clave: (T) -> K) -> T? {
    var mejor: T?
    for elemento in elementos {
        if let actual = mejor {
            if clave(elemento) > clave(actual) { mejor = elemento }
        } else {
            mejor = elemento
        }
    }
    return mejor
}
```

`ruta-bodega/Sources/main.swift`

```swift
let envios = [
    try leer("EN-4472;Luis Pardo;;800;"),
    try leer("EN-4473;Marta Rey;3105550101;1250;"),
    try leer("EN-4476;Iván Ríos;3125550102;2100;"),
    try leer("EN-4477;Elena Sol;;450;"),
]

let pesados = envios.filter { $0.pesoGramos > 1000 }.map(\.guia)
print("más de un kilo:", pesados)

let totalKg = Double(envios.map(\.pesoGramos).reduce(0, +)) / 1000
print("total: \(totalKg) kg")

let porTelefono = Dictionary(grouping: envios) { $0.telefono == nil ? "sin teléfono" : "con teléfono" }
for grupo in porTelefono.keys.sorted() {
    print("\(grupo): \(porTelefono[grupo]!.count)")
}

let masPesado = mayorPor(envios) { $0.pesoGramos }
print("el más pesado:", masPesado?.guia ?? "ninguno")
print("lista vacía:", mayorPor([Envio]()) { $0.pesoGramos }?.guia ?? "ninguno")
```

```bash
swift run -q 2>&1
```

```salida
más de un kilo: ["EN-4473", "EN-4476"]
total: 4.6 kg
con teléfono: 2
sin teléfono: 2
el más pesado: EN-4476
lista vacía: ninguno
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `filter { $0.pesoGramos > 1000 }` | Se queda con los que cumplen la condición | Un bucle con `if` y una lista auxiliar |
| `map(\.guia)` | Convierte cada envío en su número de guía | Otro bucle |
| `reduce(0, +)` | Suma empezando desde cero | Una variable acumuladora |
| `Dictionary(grouping:)` | Agrupa por una clave calculada | Un diccionario armado a mano |
| `<T, K: Comparable>` | Funciona con cualquier tipo, y exige que la clave se pueda comparar | Una función por cada tipo |
| Resultado `T?` | La lista vacía no tiene «mayor»: devuelve `nil` | Tendrías que inventar un valor o romper |

**Ejemplo 2 · La restricción de los genéricos**

```bash
cp Sources/main.swift ../main.guardado
printf 'let envio = try leer("EN-4472;Luis Pardo;;800;")\nlet r = mayorPor([envio]) { [$0.pesoGramos] }\nprint(r as Any)\n' > Sources/main.swift
NO_COLOR=1 swift build 2>&1 | grep -o "error: global function 'mayorPor(_:clave:)' requires that '\[Int\]' conform to 'Comparable'" | sort -u
cp ../main.guardado Sources/main.swift; echo "restaurado"
```

```salida
error: global function 'mayorPor(_:clave:)' requires that '[Int]' conform to 'Comparable'
restaurado
```

Una lista de enteros (`[Int]`) no se puede comparar con `>`, así que el compilador rechaza la llamada **antes** de ejecutar nada.

#### Comprueba que funciona

1. Ejecuta el programa. Debes ver: `más de un kilo: ["EN-4473", "EN-4476"]` y `total: 4.6 kg`.
2. Mira los grupos. Debes ver: `con teléfono: 2` y `sin teléfono: 2`.
3. Rompe y comprueba: usa como clave `{ [$0.pesoGramos] }`. Debes ver: `requires that '[Int]' conform to 'Comparable'`. Restaura.

**Si no ves eso:** `cannot convert value ... to closure result type` → la closure de `mayorPor` debe devolver un valor comparable. `$0` no se reconoce → la closure va **fuera** de los paréntesis (cola de la llamada) o entre llaves bien cerradas.

### Tema 5: Propiedad de valores: `borrowing`, `consuming` y tipos `~Copyable` · Avanzado · 45 min

#### Explicación

Normalmente un valor se puede copiar sin límite. Algunos valores **no deberían**: un sello de entrega que solo vale una vez, un archivo abierto, una firma digital. Swift permite marcarlos como **`~Copyable`** (no copiables) y exige decir qué hace cada función con ellos: **tomar prestado** (`borrowing`: mirar sin quedarse) o **consumir** (`consuming`: quedarse con él y dejarlo inutilizable para quien llama).

**Para qué sirve:** que «este sello se usa una sola vez» lo garantice el **compilador**, no la disciplina del equipo. Si alguien intenta reutilizar un sello ya consumido, no compila.

**Cómo se hace:** `struct Sello: ~Copyable`, una función `inspeccionar(_ s: borrowing Sello)` que solo mira, y un método `consuming func usar()` que lo gasta.

**Por qué funciona:** como el valor no se copia, solo puede haber un dueño a la vez. `consuming` transfiere la propiedad; después de eso la variable original ya no es válida, y el compilador lo comprueba línea a línea.

#### Ejemplos

```animacion
ios00-ownership
```

**Ejemplo 1 · Un sello de un solo uso**

`ruta-bodega/Sources/Sello.swift`

```swift
struct Sello: ~Copyable {
    let codigo: String

    consuming func usar() -> String {
        "entrega sellada con \(codigo)"
    }
}

func inspeccionar(_ sello: borrowing Sello) -> Int {
    sello.codigo.count
}
```

`ruta-bodega/Sources/main.swift`

```swift
func demo() {
    let sello = Sello(codigo: "S-0042")
    print("largo del código:", inspeccionar(sello))
    print("largo otra vez:", inspeccionar(sello))
    print(sello.usar())
}
demo()
```

```bash
swift run -q 2>&1
```

```salida
largo del código: 6
largo otra vez: 6
entrega sellada con S-0042
```

El demo va dentro de una función porque `main.swift` es código global, y Swift no deja consumir un valor global (el error sería `cannot consume noncopyable stored property 'sello' that is global`). `inspeccionar` se puede llamar cuantas veces haga falta porque solo **toma prestado**. `usar()` lo **consume**: es lo último que se puede hacer con ese sello.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `~Copyable` | Prohíbe copiar el valor | Cualquiera podría duplicar el sello y usarlo dos veces |
| `borrowing` | Mira sin quedarse con él | La función tendría que consumirlo o pedir una copia |
| `consuming` | Entrega la propiedad y lo gasta | El sello seguiría disponible después de usarse |

**Ejemplo 2 · Usarlo después de consumirlo**

```bash
cp Sources/main.swift ../main.guardado
printf 'func demo() {\n    let sello = Sello(codigo: "S-0042")\n    print(sello.usar())\n    print(sello.usar())\n}\ndemo()\n' > Sources/main.swift
NO_COLOR=1 swift build 2>&1 | grep -o "error: 'sello' consumed more than once" | sort -u
cp ../main.guardado Sources/main.swift; echo "restaurado"
```

```salida
error: 'sello' consumed more than once
restaurado
```

La segunda llamada a `usar()` no compila: «consumido más de una vez». Un error de lógica del negocio (sellar dos veces) se convirtió en un error de compilación.

**Ejemplo 3 · Copiarlo**

```bash
printf 'func demo() {\n    let sello = Sello(codigo: "S-0042")\n    let otro = sello\n    print(inspeccionar(sello))\n    print(inspeccionar(otro))\n}\ndemo()\n' > Sources/main.swift
NO_COLOR=1 swift build 2>&1 | grep -o "error: 'sello' used after consume" | sort -u
cp ../main.guardado Sources/main.swift; echo "restaurado"
```

```salida
error: 'sello' used after consume
restaurado
```

`let otro = sello` **mueve** el sello: ya no se puede seguir usando `sello`. Para un tipo `~Copyable` asignar es transferir, no copiar.

#### Comprueba que funciona

1. Ejecuta el primer programa. Debes ver: `largo del código: 6`, `largo otra vez: 6` y `entrega sellada con S-0042`.
2. Llama dos veces a `usar()`. Debes ver: `consumed more than once`.
3. Rompe y comprueba: quita `~Copyable` de `Sello` y vuelve a llamar dos veces a `usar()`. Debes ver: `entrega sellada con S-0042` impreso dos veces: sin la marca, el sello se puede duplicar. Devuélvela.

**Si no ves eso:** `~Copyable` no se reconoce → necesitas Swift 5.9 o posterior. Un `print(sello)` directo no compila con tipos no copiables en versiones antiguas: imprime campos concretos.

**Para ir más allá:** [The Swift Programming Language](https://docs.swift.org/swift-book/) · [Ownership en Swift (SE-0377 y SE-0390)](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0390-noncopyable-structs-and-enums.md)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io0-letvar
pregunta: En Swift, para un valor que NO cambia, ¿qué palabra usas?
texto: let
pista: var cambia; la otra no.
paso: var declara una variable mutable.
paso: let declara una constante que no se reasigna.
```

```practica
id: io0-optional
pregunta: Un Optional en Swift (String?) representa...
opciones:
- Un texto vacío
- [x] Un valor que puede estar presente o ser nil (ausente)
- Un error
- Un número
pista: El ? marca que puede faltar.
paso: Swift no deja usar nil donde se espera un valor.
paso: Un Optional modela explícitamente la posible ausencia (nil).
```
