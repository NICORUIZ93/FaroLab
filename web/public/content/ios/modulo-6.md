# Módulo 6: Persistencia con SwiftData

**Objetivo:** aprender a guardar datos en el dispositivo con SwiftData (`@Model`, `ModelContainer`, `ModelContext`, consultas con `#Predicate`, relaciones con reglas de borrado y migraciones de esquema) para que la ruta de una bodega sobreviva a cerrar la app. Cada afirmación se **comprueba contra un almacén real**: se escribe, se cierra, se vuelve a abrir y se cuenta.

**Vienes de:** [Módulo 5: Red con URLSession](/curso/ios/5).

**Sigues con:** [Módulo 7: Combine: flujos de datos reactivos](/curso/ios/7).

**Punto de partida:** los Módulos 0 a 5 (Swift, SwiftUI, estado, concurrencia y red) y un Mac con Xcode 16 o posterior. Como en los capítulos anteriores no hace falta una app: un paquete de terminal usa SwiftData directamente.

**Para practicar:** un paquete nuevo `ruta-datos` dentro de una carpeta de trabajo vacía, por ejemplo `~/labs/ios/aurora`.

## Aprende construyendo

### Tema 1: @Model, ModelContainer y ModelContext · Intermedio · 50 min

#### Explicación

La app de la ruta descarga los envíos del día. Si el repartidor cierra la app, o el teléfono se queda sin batería, esos datos y lo que ya marcó como entregado no pueden desaparecer.

**Para qué sirve:** SwiftData guarda objetos de Swift en un almacén en el disco y los devuelve al reabrir la app, sin escribir SQL ni mapear columnas a mano.

**Cómo se hace:** una clase marcada con `@Model` es una entidad guardable. Un `ModelContainer` es el almacén (dónde y qué tipos guarda). Un `ModelContext` es el cuaderno de trabajo: se le **inserta** un objeto con `insert`, se **guardan** los cambios con `save()` y se **leen** con `fetch`.

**Por qué funciona:** `@Model` reescribe la clase para que cada propiedad avise cuando cambia. El contexto lleva la cuenta de lo nuevo, lo cambiado y lo borrado, y `save()` lo escribe todo al almacén de una vez.

#### Ejemplos

```animacion
ios06-model-context
```

**Ejemplo 1 · Crear el paquete**

```bash
mkdir ruta-datos
cd ruta-datos
swift package init --type executable --name ruta-datos > /dev/null
rm -rf Sources Tests Package.swift
swift --version 2>&1 | head -1 | grep -o 'Swift version [0-9]*'
```

```salida
Swift version 6
```

`ruta-datos/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ruta-datos",
    platforms: [.macOS(.v15)],
    targets: [
        .executableTarget(name: "ruta-datos", path: "Sources")
    ]
)
```

`ruta-datos/Sources/Modelo.swift`

```swift
import SwiftData

@Model
final class Envio {
    var guia: String
    var destinatario: String
    var pesoGramos: Int
    var entregado: Bool

    init(guia: String, destinatario: String, pesoGramos: Int, entregado: Bool = false) {
        self.guia = guia
        self.destinatario = destinatario
        self.pesoGramos = pesoGramos
        self.entregado = entregado
    }
}
```

Una clase normal con `@Model` delante: nada más. El macro agrega todo lo que SwiftData necesita.

**Ejemplo 2 · Insertar, guardar y leer (en memoria)**

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let contenedor = try ModelContainer(
    for: Envio.self,
    configurations: ModelConfiguration(isStoredInMemoryOnly: true)
)
let contexto = contenedor.mainContext

contexto.insert(Envio(guia: "EN-4472", destinatario: "Luis Pardo", pesoGramos: 800))
contexto.insert(Envio(guia: "EN-4473", destinatario: "Marta Rey", pesoGramos: 1250))
contexto.insert(Envio(guia: "EN-4474", destinatario: "Sara Paz", pesoGramos: 300))
print("¿hay cambios sin guardar?", contexto.hasChanges)
try contexto.save()
print("¿hay cambios sin guardar?", contexto.hasChanges)

let todos = try contexto.fetch(FetchDescriptor<Envio>(sortBy: [SortDescriptor(\.guia)]))
for envio in todos {
    print(envio.guia, "·", envio.destinatario, "·", envio.pesoGramos, "g")
}
```

```bash
swift run -q 2>&1
```

```salida
¿hay cambios sin guardar? true
¿hay cambios sin guardar? false
EN-4472 · Luis Pardo · 800 g
EN-4473 · Marta Rey · 1250 g
EN-4474 · Sara Paz · 300 g
```

Los tres envíos pasaron por el contexto antes de llegar al almacén; `hasChanges` lo muestra: verdadero mientras hay algo pendiente, falso después de `save()`.

**Ejemplo 3 · Persistir de verdad: cerrar y volver a abrir**

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let archivo = URL(fileURLWithPath: "almacen.store")
for sufijo in ["", "-shm", "-wal"] {
    try? FileManager.default.removeItem(atPath: archivo.path + sufijo)
}

do {
    let contenedor = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(url: archivo))
    let contexto = contenedor.mainContext
    contexto.insert(Envio(guia: "EN-4472", destinatario: "Luis Pardo", pesoGramos: 800))
    contexto.insert(Envio(guia: "EN-4473", destinatario: "Marta Rey", pesoGramos: 1250))
    try contexto.save()
    print("escribí", try contexto.fetchCount(FetchDescriptor<Envio>()), "envíos")
}

let otro = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(url: archivo))
print("al reabrir hay", try otro.mainContext.fetchCount(FetchDescriptor<Envio>()), "envíos")
print("el archivo existe:", FileManager.default.fileExists(atPath: archivo.path))
```

```bash
swift run -q 2>&1
```

```salida
escribí 2 envíos
al reabrir hay 2 envíos
el archivo existe: true
```

El primer contenedor desapareció al terminar el bloque `do`, y un contenedor **nuevo** encontró los dos envíos en el disco. Eso es persistir.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `@Model` | Hace que la clase sea guardable y observable | SwiftData no reconoce el tipo |
| `ModelContainer` | Es el almacén: dónde y qué tipos guarda | No hay dónde guardar |
| `ModelConfiguration(url:)` | Un archivo concreto en el disco | Se usa la ubicación por defecto de la app |
| `isStoredInMemoryOnly: true` | Un almacén que desaparece al cerrar: ideal para pruebas | Cada prueba dejaría archivos |
| `contexto.save()` | Escribe al almacén lo pendiente | Los cambios solo viven en el contexto |

**Ejemplo 4 · Qué pasa si no se guarda**

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let archivo = URL(fileURLWithPath: "almacen.store")
for sufijo in ["", "-shm", "-wal"] {
    try? FileManager.default.removeItem(atPath: archivo.path + sufijo)
}

do {
    let contenedor = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(url: archivo))
    contenedor.mainContext.insert(Envio(guia: "EN-4472", destinatario: "Luis Pardo", pesoGramos: 800))
    print("insertado, sin llamar a save()")
}

let otro = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(url: archivo))
print("al reabrir hay", try otro.mainContext.fetchCount(FetchDescriptor<Envio>()), "envíos")
```

```bash
swift run -q 2>&1
```

```salida
insertado, sin llamar a save()
al reabrir hay 0 envíos
```

Sin `save()` y sin que pase tiempo para el guardado automático, el envío **no llegó al disco**. En una app, el contexto principal guarda solo en momentos oportunos; para datos importantes se llama a `save()` explícitamente.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `¿hay cambios sin guardar? true`, luego `false`, y los tres envíos ordenados por guía.
2. Ejecuta el Ejemplo 3. Debes ver: `escribí 2 envíos` y `al reabrir hay 2 envíos`.
3. Rompe y comprueba: ejecuta el Ejemplo 4, sin `save()`. Debes ver: `al reabrir hay 0 envíos`. Guarda siempre lo que no puedas perder.

**Si no ves eso:** si ves `no such module 'SwiftData'`, compila en macOS con Xcode (`xcode-select -p`). Si el macro `@Model` falla con un error de «plugin», abre el paquete una vez en Xcode o actualiza las herramientas. Los archivos `almacen.store*` quedan en la carpeta del paquete: son el almacén y se pueden borrar.

### Tema 2: Consultas con FetchDescriptor, #Predicate y @Query · Intermedio · 50 min

#### Explicación

Con mil envíos guardados, la pantalla no debe cargar todos y filtrar en Swift: debe pedir **solo** los pesados, ordenados, quizá los primeros 20. Esa selección la hace el almacén, que es mucho más rápido.

**Para qué sirve:** pedir al almacén exactamente los objetos que se necesitan.

**Cómo se hace:** un `FetchDescriptor<Envio>` describe la consulta: `predicate` (el filtro, escrito con `#Predicate`), `sortBy` (el orden) y `fetchLimit` (el tope). En una vista, `@Query` hace lo mismo y además mantiene la lista **actualizada** cuando el almacén cambia.

**Por qué funciona:** `#Predicate` no ejecuta tu código: lo **traduce** a una condición que el almacén entiende. Por eso solo admite expresiones que sepa traducir, y el compilador rechaza el resto.

#### Ejemplos

```animacion
ios06-consultas
```

**Ejemplo 1 · Filtrar, ordenar y limitar**

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let contenedor = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(isStoredInMemoryOnly: true))
let contexto = contenedor.mainContext
let datos = [("EN-4472", "Luis Pardo", 800), ("EN-4473", "Marta Rey", 1250), ("EN-4474", "Sara Paz", 300),
             ("EN-4475", "Ana Gil", 2100), ("EN-4476", "Tomás Vega", 1700)]
for (guia, nombre, peso) in datos {
    contexto.insert(Envio(guia: guia, destinatario: nombre, pesoGramos: peso))
}
try contexto.save()

var pesados = FetchDescriptor<Envio>(
    predicate: #Predicate { $0.pesoGramos > 1000 },
    sortBy: [SortDescriptor(\.pesoGramos, order: .reverse)]
)
print("pesados:", try contexto.fetch(pesados).map(\.guia))

pesados.fetchLimit = 2
print("los 2 más pesados:", try contexto.fetch(pesados).map(\.guia))

let minimo = 500
let medianos = FetchDescriptor<Envio>(predicate: #Predicate { $0.pesoGramos > minimo && $0.pesoGramos < 1500 })
print("entre 500 y 1500:", try contexto.fetchCount(medianos))
```

```bash
swift run -q 2>&1
```

```salida
pesados: ["EN-4475", "EN-4476", "EN-4473"]
los 2 más pesados: ["EN-4475", "EN-4476"]
entre 500 y 1500: 2
```

El filtro puede usar variables de fuera (`minimo`) y combinarse con `&&`. `fetchCount` pide solo el **número**, sin traer los objetos.

**Ejemplo 2 · Buscar por texto**

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let contenedor = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(isStoredInMemoryOnly: true))
let contexto = contenedor.mainContext
for (guia, nombre) in [("EN-4472", "Luis Pardo"), ("EN-4473", "Marta Rey"), ("EN-4474", "Luisa Gil")] {
    contexto.insert(Envio(guia: guia, destinatario: nombre, pesoGramos: 500))
}
try contexto.save()

let texto = "luis"
let busqueda = FetchDescriptor<Envio>(
    predicate: #Predicate { $0.destinatario.localizedStandardContains(texto) },
    sortBy: [SortDescriptor(\.destinatario)]
)
print("contienen «luis»:", try contexto.fetch(busqueda).map(\.destinatario))
```

```bash
swift run -q 2>&1
```

```salida
contienen «luis»: ["Luis Pardo", "Luisa Gil"]
```

`localizedStandardContains` ignora mayúsculas y acentos, como un buscador de verdad.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `FetchDescriptor` | Describe una consulta completa | Se traerían todos los objetos |
| `#Predicate { ... }` | El filtro, traducido al almacén | Habría que filtrar en Swift tras cargar todo |
| `SortDescriptor` | El orden | Los resultados llegan en un orden indefinido |
| `fetchLimit` | El tope de resultados | Se traen todos aunque solo se muestren 20 |
| `fetchCount` | Solo cuenta | Se cargarían objetos para contarlos |

**Ejemplo 3 · `@Query`: una lista que se actualiza sola**

`ruta-datos/Sources/Vistas.swift`

```swift
import SwiftUI
import SwiftData

struct ListaPesados: View {
    @Query(filter: #Predicate<Envio> { $0.pesoGramos > 1000 }, sort: \Envio.guia)
    private var pesados: [Envio]

    var body: some View {
        let _ = registrar("la lista tiene \(pesados.count) pesados")
        List(pesados) { Text($0.guia) }
    }
}
```

`ruta-datos/Sources/main.swift`

```swift
import SwiftUI
import SwiftData

let contenedor = try ModelContainer(for: Envio.self, configurations: ModelConfiguration(isStoredInMemoryOnly: true))
let ventana = montar(ListaPesados().modelContainer(contenedor))
esperar()
let contexto = contenedor.mainContext
contexto.insert(Envio(guia: "EN-4475", destinatario: "Ana Gil", pesoGramos: 2100))
try contexto.save()
esperar()
contexto.insert(Envio(guia: "EN-4476", destinatario: "Tomás Vega", pesoGramos: 300))
try contexto.save()
esperar()
contexto.insert(Envio(guia: "EN-4477", destinatario: "Eva Ruiz", pesoGramos: 1700))
try contexto.save()
esperar()
mostrarRegistro()
```

Las herramientas del laboratorio son las del Módulo 2 (montan la vista en una ventana oculta y anotan en un registro):

`ruta-datos/Sources/Laboratorio.swift`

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

```bash
swift run -q 2>&1
```

```salida
la lista tiene 0 pesados
la lista tiene 1 pesados
la lista tiene 1 pesados
la lista tiene 1 pesados
la lista tiene 1 pesados
la lista tiene 2 pesados
la lista tiene 2 pesados
```

La lista empezó en 0 pesados, subió a 1 al guardar el primer envío y llegó a 2 con el último. Nadie le avisó a la vista: `@Query` observa el almacén. Las líneas se repiten porque un guardado puede evaluar `body` más de una vez; lo que importa es el primer y el último valor.

**Ejemplo 4 · Un predicado que el almacén no puede traducir**

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

func esPesado(_ peso: Int) -> Bool { peso > 1000 }

let consulta = FetchDescriptor<Envio>(predicate: #Predicate { esPesado($0.pesoGramos) })
print(consulta.predicate != nil)
```

```bash
NO_COLOR=1 swift build 2>&1 | grep -o "error: .*" | grep -v "Build failed\|SwiftCompile" | sort -u | head -3
```

```salida
error: Global functions are not supported in this predicate (from macro 'Predicate')
```

Una función propia no se puede traducir a una condición del almacén: el compilador lo dice y obliga a escribir la condición dentro del `#Predicate`.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `pesados: ["EN-4475", "EN-4476", "EN-4473"]`, `los 2 más pesados: ["EN-4475", "EN-4476"]` y `entre 500 y 1500: 2`.
2. Ejecuta el Ejemplo 3. Debes ver: `la lista tiene 0 pesados` como primera línea y `la lista tiene 2 pesados` como última, con valores de 1 entre medias.
3. Rompe y comprueba: compila el Ejemplo 4. Debes ver: `Global functions are not supported in this predicate`. Escribe la comparación dentro del predicado.

**Si no ves eso:** si el Ejemplo 3 deja el registro vacío, sube el tiempo de `esperar()`. Si `@Query` se queja de que falta el contenedor, falta `.modelContainer(contenedor)` en la vista raíz.

### Tema 3: Relaciones y reglas de borrado · Intermedio · 40 min

#### Explicación

Una ruta tiene muchos envíos. Si se borra la ruta, ¿qué pasa con sus envíos? Puede que deban borrarse con ella, o que deban quedar sueltos para reasignarse. Si nadie lo decide, quedan **huérfanos**.

**Para qué sirve:** declarar la relación entre dos modelos y la **regla de borrado** que dice qué pasa con los hijos.

**Cómo se hace:** en el padre, `@Relationship(deleteRule: .cascade, inverse: \Envio.ruta) var envios: [Envio] = []`; en el hijo, `var ruta: Ruta?`. `.cascade` borra los hijos; `.nullify` (el valor por defecto) los deja con `ruta = nil`.

**Por qué funciona:** SwiftData mantiene los dos extremos sincronizados: al agregar un envío a `ruta.envios`, también pone `envio.ruta`. Al borrar el padre, aplica la regla elegida sobre cada hijo.

#### Ejemplos

```animacion
ios06-relaciones
```

**Ejemplo 1 · Dos modelos relacionados**

`ruta-datos/Sources/Modelo.swift`

```swift
import SwiftData

@Model
final class Ruta {
    var nombre: String
    @Relationship(deleteRule: .cascade, inverse: \Envio.ruta)
    var envios: [Envio] = []

    init(nombre: String) {
        self.nombre = nombre
    }
}

@Model
final class Envio {
    var guia: String
    var destinatario: String
    var pesoGramos: Int
    var entregado: Bool
    var ruta: Ruta?

    init(guia: String, destinatario: String, pesoGramos: Int, entregado: Bool = false) {
        self.guia = guia
        self.destinatario = destinatario
        self.pesoGramos = pesoGramos
        self.entregado = entregado
    }
}
```

`ruta-datos/Sources/main.swift`

```swift
import SwiftData

let contenedor = try ModelContainer(for: Ruta.self, Envio.self, configurations: ModelConfiguration(isStoredInMemoryOnly: true))
let contexto = contenedor.mainContext

let norte = Ruta(nombre: "Norte")
contexto.insert(norte)
let envio = Envio(guia: "EN-4472", destinatario: "Luis Pardo", pesoGramos: 800)
norte.envios.append(envio)
try contexto.save()

print("la ruta del envío:", envio.ruta?.nombre ?? "ninguna")
print("envíos de la ruta:", norte.envios.map(\.guia))
```

```bash
swift run -q 2>&1
```

```salida
la ruta del envío: Norte
envíos de la ruta: ["EN-4472"]
```

Solo se agregó el envío a `norte.envios`, y el otro extremo (`envio.ruta`) quedó puesto solo, y el envío se guardó sin insertarlo aparte: entró con su ruta.

**Ejemplo 2 · Borrar la ruta en cascada**

`ruta-datos/Sources/main.swift`

```swift
import SwiftData

let contenedor = try ModelContainer(for: Ruta.self, Envio.self, configurations: ModelConfiguration(isStoredInMemoryOnly: true))
let contexto = contenedor.mainContext

let norte = Ruta(nombre: "Norte")
contexto.insert(norte)
for n in 1...3 {
    norte.envios.append(Envio(guia: "EN-447\(n)", destinatario: "Cliente \(n)", pesoGramos: 100 * n))
}
try contexto.save()
print("antes: rutas =", try contexto.fetchCount(FetchDescriptor<Ruta>()), "· envíos =", try contexto.fetchCount(FetchDescriptor<Envio>()))

contexto.delete(norte)
try contexto.save()
print("después: rutas =", try contexto.fetchCount(FetchDescriptor<Ruta>()), "· envíos =", try contexto.fetchCount(FetchDescriptor<Envio>()))
```

```bash
swift run -q 2>&1
```

```salida
antes: rutas = 1 · envíos = 3
después: rutas = 0 · envíos = 0
```

Con `.cascade`, borrar la ruta borró también sus tres envíos.

**Ejemplo 3 · `.nullify`: los envíos quedan sueltos**

`ruta-datos/Sources/Modelo.swift`

```swift
import SwiftData

@Model
final class Ruta {
    var nombre: String
    @Relationship(deleteRule: .nullify, inverse: \Envio.ruta)
    var envios: [Envio] = []

    init(nombre: String) {
        self.nombre = nombre
    }
}

@Model
final class Envio {
    var guia: String
    var destinatario: String
    var pesoGramos: Int
    var entregado: Bool
    var ruta: Ruta?

    init(guia: String, destinatario: String, pesoGramos: Int, entregado: Bool = false) {
        self.guia = guia
        self.destinatario = destinatario
        self.pesoGramos = pesoGramos
        self.entregado = entregado
    }
}
```

```bash
swift run -q 2>&1
```

```salida
antes: rutas = 1 · envíos = 3
después: rutas = 0 · envíos = 3
```

Con `.nullify`, la ruta se borró pero los tres envíos **siguen existiendo**, con `ruta` en `nil`: listos para asignarse a otra.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `var ruta: Ruta?` | El extremo «hijo»: a qué ruta pertenece | No se sabe a qué ruta pertenece un envío |
| `@Relationship(inverse:)` | Une los dos extremos para que se mantengan en sincronía | Cada lado se actualizaría por separado |
| `deleteRule: .cascade` | Borra los hijos con el padre | Quedan envíos huérfanos |
| `deleteRule: .nullify` | Deja a los hijos sueltos, sin padre | — (es el valor por defecto) |

**Ejemplo 4 · Una relación debe poder ser `nil`**

`ruta-datos/Sources/Modelo.swift`

```swift
import SwiftData

@Model
final class Ruta {
    var nombre: String
    @Relationship(deleteRule: .nullify, inverse: \Envio.ruta)
    var envios: [Envio] = []

    init(nombre: String) {
        self.nombre = nombre
    }
}

@Model
final class Envio {
    var guia: String
    var ruta: Ruta?

    init(guia: String) {
        self.guia = guia
    }
}
```

`ruta-datos/Sources/Vistas.swift`

```swift
import SwiftUI
```

`ruta-datos/Sources/main.swift`

```swift
import SwiftData

let contenedor = try ModelContainer(for: Ruta.self, Envio.self, configurations: ModelConfiguration(isStoredInMemoryOnly: true))
let contexto = contenedor.mainContext
let suelto = Envio(guia: "EN-4472")
contexto.insert(suelto)
try contexto.save()
print("envío sin ruta:", suelto.ruta?.nombre ?? "sin ruta")
```

```bash
swift run -q 2>&1
```

```salida
envío sin ruta: sin ruta
```

Un envío puede existir **sin** ruta: por eso el extremo hijo es opcional (`Ruta?`). Con `.nullify` ese es el estado normal tras borrar al padre.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `la ruta del envío: Norte` y `envíos de la ruta: ["EN-4472"]`.
2. Ejecuta el Ejemplo 2 con `.cascade` (el `Modelo.swift` del Ejemplo 1). Debes ver: `antes: rutas = 1 · envíos = 3` y `después: rutas = 0 · envíos = 0`.
3. Rompe y comprueba: con `.nullify` (Ejemplo 3) ejecuta el Ejemplo 2 otra vez. Debes ver: `después: rutas = 0 · envíos = 3`.

**Si no ves eso:** si el Ejemplo 1 falla con un error de relación inversa, confirma que `inverse:` apunta a `\Envio.ruta` y que ambos tipos se pasan al `ModelContainer`. Para repetir el Ejemplo 2 con `.cascade`, vuelve a poner el `Modelo.swift` del Ejemplo 1.

### Tema 4: Migraciones con VersionedSchema · Avanzado · 50 min

#### Explicación

La versión 2 de la app necesita un dato nuevo: la **prioridad** de cada envío. Los usuarios ya tienen miles de envíos guardados con la forma vieja. Si el almacén no sabe pasar de una forma a otra, la app falla al abrirse, o peor, pierde datos.

**Para qué sirve:** describir cada versión del esquema y el paso de una a otra, para que los datos existentes sobrevivan a un cambio del modelo.

**Cómo se hace:** cada versión es un `enum` que cumple `VersionedSchema` y contiene su propia copia del modelo. Un `SchemaMigrationPlan` lista las versiones y las **etapas** entre ellas: `.lightweight` para cambios simples (agregar una propiedad con valor por defecto), `.custom` cuando hay que transformar datos.

**Por qué funciona:** al abrir el almacén, SwiftData compara la versión guardada con la actual y ejecuta las etapas que faltan, en orden. En la migración ligera, las filas viejas reciben el valor por defecto de la propiedad nueva.

#### Ejemplos

```animacion
ios06-migraciones
```

**Ejemplo 1 · Guardar con la versión 1**

Los modelos de los temas anteriores se quitan: ahora cada versión del esquema lleva su propia copia.

`ruta-datos/Sources/Modelo.swift`

```swift
import SwiftData
```

`ruta-datos/Sources/Esquemas.swift`

```swift
import SwiftData

enum EsquemaV1: VersionedSchema {
    static let versionIdentifier = Schema.Version(1, 0, 0)
    static var models: [any PersistentModel.Type] { [Envio.self] }

    @Model
    final class Envio {
        var guia: String
        var destinatario: String

        init(guia: String, destinatario: String) {
            self.guia = guia
            self.destinatario = destinatario
        }
    }
}
```

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let archivo = URL(fileURLWithPath: "migracion.store")
for sufijo in ["", "-shm", "-wal"] {
    try? FileManager.default.removeItem(atPath: archivo.path + sufijo)
}

let contenedor = try ModelContainer(
    for: Schema(versionedSchema: EsquemaV1.self),
    configurations: ModelConfiguration(url: archivo)
)
let contexto = contenedor.mainContext
contexto.insert(EsquemaV1.Envio(guia: "EN-4472", destinatario: "Luis Pardo"))
contexto.insert(EsquemaV1.Envio(guia: "EN-4473", destinatario: "Marta Rey"))
try contexto.save()
print("guardados con la versión 1:", try contexto.fetchCount(FetchDescriptor<EsquemaV1.Envio>()))
```

```bash
swift run -q 2>&1
```

```salida
guardados con la versión 1: 2
```

Hay dos envíos en el disco con la forma vieja: solo `guia` y `destinatario`.

**Ejemplo 2 · Abrir con la versión 2 y un plan de migración**

`ruta-datos/Sources/Esquemas.swift`

```swift
import SwiftData

enum EsquemaV1: VersionedSchema {
    static let versionIdentifier = Schema.Version(1, 0, 0)
    static var models: [any PersistentModel.Type] { [Envio.self] }

    @Model
    final class Envio {
        var guia: String
        var destinatario: String

        init(guia: String, destinatario: String) {
            self.guia = guia
            self.destinatario = destinatario
        }
    }
}

enum EsquemaV2: VersionedSchema {
    static let versionIdentifier = Schema.Version(2, 0, 0)
    static var models: [any PersistentModel.Type] { [Envio.self] }

    @Model
    final class Envio {
        var guia: String
        var destinatario: String
        var prioridad: Int = 0

        init(guia: String, destinatario: String, prioridad: Int = 0) {
            self.guia = guia
            self.destinatario = destinatario
            self.prioridad = prioridad
        }
    }
}

enum PlanDeMigracion: SchemaMigrationPlan {
    static var schemas: [any VersionedSchema.Type] { [EsquemaV1.self, EsquemaV2.self] }
    static var stages: [MigrationStage] {
        [.lightweight(fromVersion: EsquemaV1.self, toVersion: EsquemaV2.self)]
    }
}
```

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let archivo = URL(fileURLWithPath: "migracion.store")
let contenedor = try ModelContainer(
    for: Schema(versionedSchema: EsquemaV2.self),
    migrationPlan: PlanDeMigracion.self,
    configurations: ModelConfiguration(url: archivo)
)
let contexto = contenedor.mainContext
let envios = try contexto.fetch(FetchDescriptor<EsquemaV2.Envio>(sortBy: [SortDescriptor(\.guia)]))
for envio in envios {
    print(envio.guia, "·", envio.destinatario, "· prioridad", envio.prioridad)
}
envios.first?.prioridad = 5
try contexto.save()
print("tras editar:", try contexto.fetch(FetchDescriptor<EsquemaV2.Envio>(sortBy: [SortDescriptor(\.guia)])).map(\.prioridad))
```

```bash
swift run -q 2>&1
```

```salida
EN-4472 · Luis Pardo · prioridad 0
EN-4473 · Marta Rey · prioridad 0
tras editar: [5, 0]
```

Los dos envíos guardados con la versión 1 se abrieron con la versión 2, y recibieron `prioridad 0`, el valor por defecto de la propiedad nueva. Después ya se pudo editar y guardar.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `VersionedSchema` | Congela la forma del modelo en una versión | La forma vieja se pierde y no se puede migrar desde ella |
| `Envio` anidado en cada `enum` | Cada versión conserva su propia copia | Dos versiones no podrían convivir |
| `SchemaMigrationPlan` | Lista las versiones y sus etapas | SwiftData no sabe cómo pasar de una a otra |
| `.lightweight` | Migra sin código cuando el cambio es simple | Habría que escribir la transformación |
| `prioridad: Int = 0` | El valor por defecto para filas viejas | La migración ligera no puede decidir qué poner |

**Ejemplo 3 · Una propiedad nueva sin valor por defecto**

`ruta-datos/Sources/Esquemas.swift`

```swift
import SwiftData

enum EsquemaV1: VersionedSchema {
    static let versionIdentifier = Schema.Version(1, 0, 0)
    static var models: [any PersistentModel.Type] { [Envio.self] }

    @Model
    final class Envio {
        var guia: String
        var destinatario: String

        init(guia: String, destinatario: String) {
            self.guia = guia
            self.destinatario = destinatario
        }
    }
}

enum EsquemaV2: VersionedSchema {
    static let versionIdentifier = Schema.Version(2, 0, 0)
    static var models: [any PersistentModel.Type] { [Envio.self] }

    @Model
    final class Envio {
        var guia: String
        var destinatario: String
        var prioridad: Int

        init(guia: String, destinatario: String, prioridad: Int) {
            self.guia = guia
            self.destinatario = destinatario
            self.prioridad = prioridad
        }
    }
}

enum PlanDeMigracion: SchemaMigrationPlan {
    static var schemas: [any VersionedSchema.Type] { [EsquemaV1.self, EsquemaV2.self] }
    static var stages: [MigrationStage] {
        [.lightweight(fromVersion: EsquemaV1.self, toVersion: EsquemaV2.self)]
    }
}
```

`ruta-datos/Sources/main.swift`

```swift
import Foundation
import SwiftData

let archivo = URL(fileURLWithPath: "migracion.store")
for sufijo in ["", "-shm", "-wal"] {
    try? FileManager.default.removeItem(atPath: archivo.path + sufijo)
}
do {
    let v1 = try ModelContainer(for: Schema(versionedSchema: EsquemaV1.self), configurations: ModelConfiguration(url: archivo))
    v1.mainContext.insert(EsquemaV1.Envio(guia: "EN-4472", destinatario: "Luis Pardo"))
    try v1.mainContext.save()
}
do {
    let v2 = try ModelContainer(
        for: Schema(versionedSchema: EsquemaV2.self),
        migrationPlan: PlanDeMigracion.self,
        configurations: ModelConfiguration(url: archivo)
    )
    print("abrió con", try v2.mainContext.fetchCount(FetchDescriptor<EsquemaV2.Envio>()), "envío")
} catch {
    print("la migración falló")
}
```

```bash
swift run -q 2>&1 | grep -o "Validation error missing attribute values on mandatory destination attribute\|la migración falló" | sort -u
```

```salida
la migración falló
Validation error missing attribute values on mandatory destination attribute
```

Sin un valor por defecto, la migración ligera **no sabe qué poner** en la columna nueva de las filas viejas y se rinde. La salida es dar un valor por defecto (`= 0`) o escribir una etapa `.custom`.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `guardados con la versión 1: 2`.
2. Ejecuta el Ejemplo 2 (con el `Esquemas.swift` correcto, con `= 0`). Debes ver: los dos envíos con `prioridad 0` y `tras editar: [5, 0]`.
3. Rompe y comprueba: aplica el Ejemplo 3 (sin valor por defecto). Debes ver: `la migración falló` y el motivo que da CoreData, `Validation error missing attribute values on mandatory destination attribute`. Vuelve a poner `= 0`.

**Si no ves eso:** si el Ejemplo 2 no encuentra los envíos, el archivo `migracion.store` se borró: repite el Ejemplo 1 primero. Si el compilador protesta por `static var` y concurrencia, usa `static let` para `versionIdentifier`, como en los ejemplos.

**Para ir más allá:** [SwiftData](https://developer.apple.com/documentation/swiftdata) · [Migraciones con VersionedSchema](https://developer.apple.com/documentation/swiftdata/schemamigrationplan)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io6-swiftdata
pregunta: ¿Qué macro marca una clase como modelo persistente en SwiftData?
texto: @Model
texto: Model
pista: El "modelo" persistido.
paso: SwiftData persiste objetos en el dispositivo.
paso: @Model marca la clase para que SwiftData la guarde.
```

```practica
id: io6-context
pregunta: En SwiftData, los cambios se guardan a través del...
opciones:
- URLSession
- [x] ModelContext (el contexto que rastrea y persiste los objetos)
- NavigationStack
- body
pista: El "contexto" del modelo.
paso: Los objetos se insertan/editan en un contexto.
paso: El ModelContext rastrea esos cambios y los persiste.
```
