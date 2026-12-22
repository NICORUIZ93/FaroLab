# Módulo 1: SwiftUI: vistas y modificadores

**Objetivo:** aprender a construir interfaz con SwiftUI (vistas, composición, modificadores, pilas, marcos y listas perezosas) armando las tarjetas de la ruta de una bodega de envíos, y **comprobar con números** lo que cada decisión de diseño produce: el tipo de la vista, su tamaño y el color de un píxel concreto.

**Vienes de:** [Módulo 0: Fundamentos de Swift](/curso/ios/0).

**Sigues con:** [Módulo 2: Estado y flujo de datos](/curso/ios/2).

**Punto de partida:** el Módulo 0 (Swift: opcionales, `struct`, enums, closures) y un Mac con Xcode 16 o posterior. Este capítulo no necesita un proyecto de app: usa un paquete de Swift Package Manager que **dibuja las vistas en memoria** con `ImageRenderer` y mide el resultado. El código de las vistas es exactamente el que pondrías en una app de iOS.

**Para practicar:** un paquete nuevo `ruta-vistas` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: El protocolo View y la composición · Básico · 45 min

#### Explicación

La app de la ruta muestra cada envío en una tarjeta: guía, destinatario, barrio y estado. La primera versión es una sola vista enorme con todo dentro. Cuando el estado aparece también en el detalle y en el historial, alguien copia y pega el bloque, y al cambiar el color de «Fallido» se le olvida una copia.

**Para qué sirve:** en SwiftUI una pantalla es una **descripción**, no una orden de dibujo. Se escribe como un árbol de vistas pequeñas, cada una con un solo trabajo, y se reutilizan como piezas del sistema.

**Cómo se hace:** una vista es una `struct` que cumple el protocolo `View` y tiene una propiedad `body` que devuelve `some View`. Dentro de `body` se pueden escribir varias vistas seguidas y hasta un `if`: SwiftUI las junta con `@ViewBuilder`.

**Por qué funciona:** `some View` es un **tipo opaco**: un solo tipo exacto que el compilador conoce, aunque tú no lo escribas. Por eso un `if` con dos ramas de tipos distintos funciona dentro de `body` (que ya trae `@ViewBuilder`, y construye un tipo que contiene las dos ramas) y falla en una función normal (que debe devolver **un** tipo).

#### Ejemplos

```animacion
ios01-view-composicion
```

**Ejemplo 1 · Crear el paquete y el modelo**

```bash
mkdir ruta-vistas
cd ruta-vistas
swift package init --type executable --name ruta-vistas > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-vistas/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-vistas",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(name: "ruta-vistas", path: "Sources")
    ]
)
```

`ruta-vistas/Sources/Modelo.swift`

```swift
enum EstadoEnvio: String {
    case enRuta = "En ruta"
    case entregado = "Entregado"
    case fallido = "Fallido"
}

struct Envio: Identifiable {
    let id: String
    let destinatario: String
    let barrio: String
    let pesoGramos: Int
    let estado: EstadoEnvio
}
```

`ruta-vistas/Sources/Medir.swift`

```swift
import SwiftUI
import AppKit

/// Herramientas solo del laboratorio: dibujan una vista en memoria y la miden.
@MainActor
func tamano<V: View>(_ vista: V) -> String {
    let r = ImageRenderer(content: vista)
    r.scale = 1
    guard let img = r.nsImage else { return "sin imagen" }
    return "\(Int(img.size.width))x\(Int(img.size.height))"
}

@MainActor
func hayColorEn<V: View>(_ vista: V, x: Int, y: Int) -> Bool {
    let r = ImageRenderer(content: vista)
    r.scale = 1
    guard let cg = r.cgImage, let c = NSBitmapImageRep(cgImage: cg).colorAt(x: x, y: y) else { return false }
    return c.alphaComponent > 0.5
}

@MainActor
func guardarPNG<V: View>(_ vista: V, en ruta: String) {
    let r = ImageRenderer(content: vista)
    r.scale = 1
    guard let cg = r.cgImage,
          let datos = NSBitmapImageRep(cgImage: cg).representation(using: .png, properties: [:]) else { return }
    try? datos.write(to: URL(fileURLWithPath: ruta))
}
```

Se separó el modelo (datos) de las herramientas del laboratorio (que dependen de macOS) y de las vistas, que irán en su propio archivo.

**Ejemplo 2 · Una vista pequeña con un `if`**

`ruta-vistas/Sources/Vistas.swift`

```swift
import SwiftUI

struct InsigniaEstado: View {
    let estado: EstadoEnvio

    var body: some View {
        if estado == .entregado {
            Label(estado.rawValue, systemImage: "checkmark.circle.fill")
        } else {
            Text(estado.rawValue)
        }
    }
}
```

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

print(type(of: InsigniaEstado(estado: .entregado).body))
```

```bash
swift run -q 2>&1
```

```salida
_ConditionalContent<Label<Text, Image>, Text>
```

El tipo del cuerpo contiene **las dos ramas** del `if`, porque SwiftUI necesita saber en compilación qué puede aparecer. No elegiste ese tipo: lo armó `@ViewBuilder`.

**Ejemplo 3 · Componer: una tarjeta que reutiliza la insignia**

`ruta-vistas/Sources/Vistas.swift`

```swift
import SwiftUI

struct InsigniaEstado: View {
    let estado: EstadoEnvio

    var body: some View {
        if estado == .entregado {
            Label(estado.rawValue, systemImage: "checkmark.circle.fill")
        } else {
            Text(estado.rawValue)
        }
    }
}

struct TarjetaEnvio: View {
    let envio: Envio

    var body: some View {
        VStack(alignment: .leading) {
            Text(envio.id).font(.headline)
            Text("\(envio.destinatario) · \(envio.barrio)")
            InsigniaEstado(estado: envio.estado)
        }
    }
}
```

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let envio = Envio(id: "EN-4472", destinatario: "Luis Pardo", barrio: "Chapinero", pesoGramos: 800, estado: .enRuta)
let tarjeta = TarjetaEnvio(envio: envio)
print("tarjeta:", tamano(tarjeta))
guardarPNG(tarjeta, en: "tarjeta.png")
```

```bash
swift run -q 2>&1
file tarjeta.png | grep -o 'PNG image data, [0-9]* x [0-9]*'
```

```salida
tarjeta: 137x50
PNG image data, 137 x 50
```

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `struct ...: View` | Declara que es una vista y la hace barata de crear y descartar | No se puede poner dentro de otra vista |
| `var body: some View` | La descripción del aspecto; SwiftUI la pide cuando necesita dibujar | No compila: el protocolo exige `body` |
| `InsigniaEstado(estado:)` dentro de la tarjeta | Reutiliza la pieza sin copiar su contenido | El color de «Fallido» habría que cambiarlo en cada copia |
| `VStack(alignment: .leading)` | Apila tres vistas con una alineación | Un `body` con tres vistas sueltas no las apila: las superpone o las trata como un grupo sin orden visual |

**Ejemplo 4 · El error de las dos ramas fuera de `body`**

Una función normal debe devolver **un** tipo. Con un `if` de ramas distintas, no lo hace:

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

func insignia(entregado: Bool) -> some View {
    if entregado {
        return Text("Entregado")
    } else {
        return Image(systemName: "xmark")
    }
}
print(tamano(insignia(entregado: true)))
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "do not have matching underlying types" | sort -u
```

```salida
do not have matching underlying types
```

La corrección es marcar la función con `@ViewBuilder` y quitar los `return`: es lo que `body` ya trae puesto sin que lo escribas.

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

@ViewBuilder
func insignia(entregado: Bool) -> some View {
    if entregado {
        Text("Entregado")
    } else {
        Image(systemName: "xmark")
    }
}
print(tamano(insignia(entregado: true)))
```

```bash
swift run -q 2>&1
```

```salida
63x16
```

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: un tipo que empieza por `_ConditionalContent<`, con las dos ramas dentro.
2. Ejecuta el Ejemplo 3. Debes ver la línea `tarjeta:` con un tamaño en píxeles y, con `file`, que `tarjeta.png` es una imagen PNG del mismo tamaño.
3. Rompe y comprueba: vuelve a la versión de `insignia` con `return` dentro del `if`. Debes ver: `do not have matching underlying types`. Devuelve `@ViewBuilder`.

**Si no ves eso:** `no such module 'SwiftUI'` → compila en macOS con Xcode instalado (`xcode-select -p` debe apuntar a Xcode). `'ImageRenderer' is only available in macOS 13.0 or newer` → revisa `platforms: [.macOS(.v14)]` en `Package.swift`. Si `file` no muestra nada, la imagen no se guardó: ejecuta `swift run -q` primero y revisa que el nombre sea `tarjeta.png`.

### Tema 2: El orden de los modificadores · Básico · 40 min

#### Explicación

El mismo código con dos líneas intercambiadas produce dos pantallas distintas. Un `.background` antes o después de un `.padding` cambia si el color rodea el margen o solo el texto, y nada falla: simplemente sale otra cosa.

**Para qué sirve:** entender el orden permite predecir el resultado sin ejecutarlo y evita probar cambios al azar hasta que «se ve bien».

**Cómo se hace:** los modificadores se encadenan con punto y se leen **de arriba abajo**: cada uno recibe la vista que armó el anterior y devuelve una nueva envuelta. `.padding().background(.red)` pinta el rojo sobre texto **más** margen; `.background(.red).padding()` pinta el rojo solo sobre el texto y luego agrega el margen **sin color**.

**Por qué funciona:** un modificador no cambia la vista: crea otra que contiene la anterior (`ModifiedContent`). El segundo modificador actúa sobre la caja que dejó el primero, no sobre el texto original.

#### Ejemplos

```animacion
ios01-orden-modificadores
```

**Ejemplo 1 · Margen y fondo**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let a = Text("Hola").padding(20).background(Color.red)
let b = Text("Hola").background(Color.red).padding(20)
print("padding y luego fondo:", tamano(a), "· color en la esquina:", hayColorEn(a, x: 2, y: 2))
print("fondo y luego padding:", tamano(b), "· color en la esquina:", hayColorEn(b, x: 2, y: 2))
```

```bash
swift run -q 2>&1
```

```salida
padding y luego fondo: 68x56 · color en la esquina: true
fondo y luego padding: 68x56 · color en la esquina: false
```

Los dos miden lo mismo: lo que cambia es **dónde está el color**. En la primera el rojo llega a la esquina; en la segunda la esquina está vacía.

**Ejemplo 2 · Tamaño fijo y fondo**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let a = Text("Hola").frame(width: 120, height: 60).background(Color.red)
let b = Text("Hola").background(Color.red).frame(width: 120, height: 60)
print("marco y luego fondo:", tamano(a), "· color en (5,5):", hayColorEn(a, x: 5, y: 5))
print("fondo y luego marco:", tamano(b), "· color en (5,5):", hayColorEn(b, x: 5, y: 5))
```

```bash
swift run -q 2>&1
```

```salida
marco y luego fondo: 120x60 · color en (5,5): true
fondo y luego marco: 120x60 · color en (5,5): false
```

`.frame` crea una caja de 120 × 60 **alrededor** del texto. Si el fondo va después, pinta la caja entera; si va antes, pinta solo el texto y la caja grande queda transparente.

**Ejemplo 3 · Esquinas redondeadas: recortar antes o después del fondo**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let forma = RoundedRectangle(cornerRadius: 20)
let a = Text("Hola").padding(30).background(Color.red).clipShape(forma)
let b = Text("Hola").padding(30).clipShape(forma).background(Color.red)
print("fondo y luego recorte:", "esquina con color:", hayColorEn(a, x: 0, y: 0))
print("recorte y luego fondo:", "esquina con color:", hayColorEn(b, x: 0, y: 0))
let c = Text("Hola").padding(30).background(Color.red)
print("sin recorte:", "esquina con color:", hayColorEn(c, x: 0, y: 0))
```

```bash
swift run -q 2>&1
```

```salida
fondo y luego recorte: esquina con color: false
recorte y luego fondo: esquina con color: true
sin recorte: esquina con color: true
```

Recortar **después** del fondo redondea el color; recortar **antes** deja el fondo cuadrado, porque el fondo se pinta fuera del recorte.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `.padding(20)` | Agrega margen interior alrededor de lo que ya hay | La vista queda pegada a sus bordes |
| `.background(Color.red)` | Pinta detrás de la caja que tiene la vista **en ese momento** | Sin fondo no hay color; con el orden equivocado, el color queda donde no querías |
| `.frame(width:height:)` | Crea una caja de tamaño fijo alrededor de la vista | El tamaño depende solo del contenido |
| `.clipShape(...)` | Recorta lo que se pintó **antes** | Las esquinas quedan cuadradas |

**Ejemplo 4 · Los modificadores son tipos anidados**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let v = Text("Hola").padding(20).background(Color.red)
print(type(of: v))
```

```bash
swift run -q 2>&1
```

```salida
ModifiedContent<ModifiedContent<Text, _PaddingLayout>, _BackgroundStyleModifier<Color>>
```

Se lee de adentro hacia afuera: el `Text`, envuelto por el margen, envuelto por el fondo. Es la forma literal del encadenamiento.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `color en la esquina: true` para «padding y luego fondo» y `false` para «fondo y luego padding».
2. Ejecuta el Ejemplo 3. Debes ver: `false` cuando el recorte va después del fondo y `true` cuando va antes.
3. Rompe y comprueba: en el Ejemplo 3 observa la tercera línea, la de la vista sin `.clipShape`. Debes ver: `sin recorte: esquina con color: true`, igual que «recorte y luego fondo»: solo recortar **después** del fondo redondea el color.

**Si no ves eso:** si ves `sin imagen`, la vista no se pudo dibujar: revisa que el archivo `main.swift` tenga `import SwiftUI`. Si la esquina da otro resultado, confirma el orden exacto de las líneas.

### Tema 3: Pilas, Spacer, frame y padding: filas que no se rompen · Intermedio · 50 min

#### Explicación

Una fila de la ruta tiene la guía a la izquierda y el peso a la derecha. En pantallas pequeñas el nombre del destinatario es largo y empuja todo. Sin entender cómo se reparte el espacio, la fila se ve bien con «Ana» y se rompe con «María Fernanda Rodríguez».

**Para qué sirve:** controlar cuánto espacio pide cada pieza, cuánto cede y quién se queda con el sobrante.

**Cómo se hace:** `HStack` y `VStack` ponen vistas en fila o en columna; `Spacer` toma todo el espacio libre; `.frame(maxWidth: .infinity)` ofrece ancho disponible; `.lineLimit` corta el texto; `.fixedSize` hace que la vista pida su tamaño ideal en vez de aceptar el que le dan.

**Por qué funciona:** SwiftUI negocia en tres pasos: el padre **propone** un tamaño, el hijo **elige** el suyo dentro de eso, y el padre lo **coloca**. Un `Spacer` acepta lo que le sobre; un `Text` pide lo justo para su contenido y, si no cabe, parte en líneas.

#### Ejemplos

```animacion
ios01-pilas-spacer-frame
```

**Ejemplo 1 · Con y sin `Spacer`**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let sin = HStack { Text("EN-4472"); Text("800 g") }.frame(width: 240)
let con = HStack { Text("EN-4472"); Spacer(); Text("800 g") }.frame(width: 240)
print("sin Spacer:", tamano(sin))
print("con Spacer:", tamano(con))
print("contenido solo:", tamano(HStack { Text("EN-4472"); Text("800 g") }))
```

```bash
swift run -q 2>&1
```

```salida
sin Spacer: 240x16
con Spacer: 240x16
contenido solo: 99x16
```

La caja mide 240 de ancho en ambos casos, porque la fijó el `frame`. La diferencia está **dentro**: sin `Spacer` el contenido se centra y ocupa lo justo; con `Spacer` los dos textos se van a los extremos.

**Ejemplo 2 · Texto largo: cortar, partir o respetar**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let nombre = "María Fernanda Rodríguez de la Torre"
print("partido en líneas:", tamano(Text(nombre).frame(width: 120)))
print("una sola línea:", tamano(Text(nombre).lineLimit(1).frame(width: 120)))
print("ancho ideal:", tamano(Text(nombre).fixedSize()))
```

```bash
swift run -q 2>&1
```

```salida
partido en líneas: 120x48
una sola línea: 120x16
ancho ideal: 227x16
```

Con ancho fijo de 120 el texto **parte en líneas** y crece hacia abajo; con `.lineLimit(1)` se queda en una línea y se corta con puntos suspensivos; con `.fixedSize()` pide su ancho completo e ignora los 120.

**Ejemplo 3 · Una fila que aguanta nombres largos**

`ruta-vistas/Sources/Vistas.swift`

```swift
import SwiftUI

struct FilaEnvio: View {
    let envio: Envio

    var body: some View {
        HStack {
            Text(envio.id).font(.headline)
            Text(envio.destinatario).lineLimit(1)
            Spacer()
            Text("\(envio.pesoGramos) g").fixedSize()
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .frame(width: 280)
    }
}
```

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let corto = Envio(id: "EN-4472", destinatario: "Ana", barrio: "Suba", pesoGramos: 800, estado: .enRuta)
let largo = Envio(id: "EN-4473", destinatario: "María Fernanda Rodríguez de la Torre", barrio: "Suba", pesoGramos: 1250, estado: .enRuta)
print("fila corta:", tamano(FilaEnvio(envio: corto)))
print("fila larga:", tamano(FilaEnvio(envio: largo)))
```

```bash
swift run -q 2>&1
```

```salida
fila corta: 280x32
fila larga: 280x32
```

Las dos filas miden **lo mismo**: el nombre largo se corta en una línea y el peso nunca se comprime. Eso es una fila que no se rompe.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `Spacer()` | Empuja las vistas a los extremos con el espacio sobrante | Los textos quedan juntos en el centro |
| `.lineLimit(1)` | Evita que el nombre crezca en altura | La fila cambia de alto con cada nombre |
| `.fixedSize()` en el peso | Obliga a mostrar el peso completo | El peso podría cortarse antes que el nombre |
| `.padding(.horizontal, 12)` | Margen solo a los lados | Los textos tocan el borde de la tarjeta |
| `.frame(width: 280)` | Fija el ancho de la fila para la prueba | El tamaño dependería de su contenido |

**Ejemplo 4 · Qué pasa sin proteger el nombre**

`ruta-vistas/Sources/Vistas.swift`

```swift
import SwiftUI

struct FilaEnvio: View {
    let envio: Envio

    var body: some View {
        HStack {
            Text(envio.id).font(.headline)
            Text(envio.destinatario)
            Spacer()
            Text("\(envio.pesoGramos) g")
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .frame(width: 280)
    }
}
```

```bash
swift run -q 2>&1
```

```salida
fila corta: 280x32
fila larga: 280x48
```

Sin `.lineLimit(1)` la fila larga **sí** cambia de tamaño respecto de la corta: el nombre parte en varias líneas y el peso se aprieta.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `sin Spacer: 240x`, `con Spacer: 240x` con la misma altura, y `contenido solo:` con un ancho menor.
2. Ejecuta el Ejemplo 3. Debes ver: las dos filas con **el mismo tamaño**.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: la fila larga con una **altura mayor** que la corta. Vuelve a poner `.lineLimit(1)` y `.fixedSize()`.

**Si no ves eso:** si las dos filas miden lo mismo en el Ejemplo 4, revisa que `Vistas.swift` tenga la versión **sin** `.lineLimit(1)`. Los números exactos de altura dependen de la fuente del sistema: lo que importa es la comparación entre la corta y la larga.

### Tema 4: ScrollView, pilas perezosas, LazyVGrid y vistas previas · Intermedio · 50 min

#### Explicación

La ruta del día puede tener cientos de envíos. Una `ScrollView` con un `VStack` crea **todas** las filas al abrir la pantalla, aunque solo se vean seis. El resultado es una pantalla que tarda en aparecer y gasta memoria.

**Para qué sirve:** mostrar listas largas sin pagar por lo que no se ve, y repartir tarjetas en una cuadrícula que se adapta al ancho.

**Cómo se hace:** `ScrollView` da desplazamiento; dentro, `LazyVStack` crea las filas solo cuando están por aparecer; `LazyVGrid` hace lo mismo en columnas. `ForEach` recorre una colección de elementos con `id` estable. Las vistas previas (`#Preview`) dibujan una vista suelta en Xcode sin ejecutar toda la app.

**Por qué funciona:** una pila normal conoce a todos sus hijos al construirse; una pila perezosa pide al sistema «¿qué se ve ahora?» y crea solo esos. Cada fila que se crea evalúa su `body`, así que contar esas evaluaciones mide el trabajo realizado.

#### Ejemplos

```animacion
ios01-lazy-grid
```

**Ejemplo 1 · Contar cuántas filas se crean**

`ruta-vistas/Sources/Vistas.swift`

```swift
import SwiftUI

@MainActor
enum Registro {
    static var cuenta = 0
}

struct FilaContada: View {
    let numero: Int

    var body: some View {
        let _ = Registro.cuenta += 1
        Text("Envío \(numero)").frame(height: 30)
    }
}
```

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

@MainActor
func medirFilas<V: View>(_ nombre: String, _ vista: V) {
    Registro.cuenta = 0
    let r = ImageRenderer(content: vista.frame(width: 200, height: 300))
    _ = r.cgImage
    print("\(nombre): \(Registro.cuenta) filas creadas")
}

medirFilas("VStack", ScrollView { VStack { ForEach(0..<200, id: \.self) { FilaContada(numero: $0) } } })
medirFilas("LazyVStack", ScrollView { LazyVStack { ForEach(0..<200, id: \.self) { FilaContada(numero: $0) } } })
medirFilas("LazyVStack de 2000", ScrollView { LazyVStack { ForEach(0..<2000, id: \.self) { FilaContada(numero: $0) } } })
```

```bash
swift run -q 2>&1
```

```salida
VStack: 200 filas creadas
LazyVStack: 9 filas creadas
LazyVStack de 2000: 9 filas creadas
```

La pila normal evalúa las 200 filas; la perezosa, solo las que caben en la ventana de 300 puntos de alto. Y con 2000 filas la perezosa trabaja **lo mismo**: el costo depende de lo visible, no del total.

**Ejemplo 2 · Una cuadrícula de dos columnas**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

let columnas = [GridItem(.flexible()), GridItem(.flexible())]
let rejilla = LazyVGrid(columns: columnas, spacing: 8) {
    ForEach(0..<6, id: \.self) { n in
        Color.blue.frame(height: 50).overlay(Text("\(n)"))
    }
}
.frame(width: 200)
print("cuadrícula de 6 en 2 columnas:", tamano(rejilla))
```

```bash
swift run -q 2>&1
```

```salida
cuadrícula de 6 en 2 columnas: 200x166
```

Seis celdas en dos columnas son tres filas: 3 × 50 de alto más 2 separaciones de 8.

**Ejemplo 3 · Adaptable: tantas columnas como quepan**

`ruta-vistas/Sources/main.swift`

```swift
import SwiftUI

func rejilla(ancho: CGFloat) -> some View {
    LazyVGrid(columns: [GridItem(.adaptive(minimum: 80))], spacing: 8) {
        ForEach(0..<6, id: \.self) { _ in Color.blue.frame(height: 50) }
    }
    .frame(width: ancho)
}
print("ancho 200:", tamano(rejilla(ancho: 200)))
print("ancho 400:", tamano(rejilla(ancho: 400)))
```

```bash
swift run -q 2>&1
```

```salida
ancho 200: 200x166
ancho 400: 400x108
```

Con 200 caben dos celdas por fila (tres filas); con 400 caben cinco (dos filas). La misma cuadrícula se reacomoda sola.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `ScrollView` | Da desplazamiento al contenido | El contenido se corta en vez de moverse |
| `LazyVStack` | Crea filas solo cuando se necesitan | Se crean todas al abrir la pantalla |
| `ForEach(..., id: \.self)` | Recorre una colección con identidad estable | SwiftUI no sabe qué fila es cuál al cambiar la lista |
| `GridItem(.flexible())` | Una columna que reparte el ancho | No hay columnas |
| `GridItem(.adaptive(minimum:))` | Tantas columnas como quepan con ese mínimo | Hay que calcular las columnas a mano |

**Ejemplo 4 · Vista previa para trabajar sin ejecutar la app**

`ruta-vistas/Sources/Vistas.swift`

```swift
import SwiftUI

struct TarjetaMini: View {
    let titulo: String

    var body: some View {
        Text(titulo).padding().background(Color.blue.opacity(0.2))
    }
}

#Preview("Tarjeta corta") {
    TarjetaMini(titulo: "EN-4472")
}
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -c "error:"
```

```salida
0
```

Un `#Preview` compila junto con el resto del código. En un proyecto de Xcode, el lienzo de vistas previas lo dibuja sin lanzar la app; en este paquete de terminal solo se comprueba que compila.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `VStack: 200 filas creadas` y para `LazyVStack` un número **mucho menor**.
2. Ejecuta el Ejemplo 3. Debes ver: el ancho 400 con **menos altura** que el ancho 200.
3. Rompe y comprueba: en el Ejemplo 1 compara `LazyVStack` con `LazyVStack de 2000`. Debes ver: el **mismo** número de filas creadas, aunque la lista sea diez veces más larga.

**Si no ves eso:** si `LazyVStack` también crea todas las filas, confirma que la vista esté dentro de una `ScrollView` con altura limitada (`.frame(height:)`): sin límite de altura, «lo que cabe» es todo.

**Para ir más allá:** [Documentación de SwiftUI](https://developer.apple.com/documentation/swiftui) · [Layout en SwiftUI (WWDC)](https://developer.apple.com/videos/play/wwdc2022/10056/)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io1-body
pregunta: En SwiftUI, una vista describe su interfaz dentro de la propiedad...
texto: body
pista: El "cuerpo" de la vista.
paso: Una View conforma un protocolo que exige describir su contenido.
paso: Ese contenido va en la propiedad body.
```

```practica
id: io1-modificador
pregunta: En SwiftUI, .padding() o .foregroundStyle(...) son...
opciones:
- Funciones globales
- [x] Modificadores que devuelven una nueva vista con ese cambio aplicado
- Variables
- Clases
pista: Se encadenan sobre una vista.
paso: SwiftUI es declarativo: no mutas la vista.
paso: Cada modificador devuelve una vista nueva con el ajuste.
```
