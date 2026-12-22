# Módulo 12: iOS en producción — secretos, red segura, registro y sincronización

**Objetivo:** guardar secretos donde corresponde (el llavero), comprobar que una conexión es la esperada con un certificado fijado, dejar rastro útil de lo que pasa con `os.Logger`, y sincronizar con reintentos sin duplicar datos. Todo lo que se pueda ejecutar se ejecuta en tu Mac; lo que solo existe en un teléfono real se dice con claridad.

**Vienes de:** [Módulo 11: Publicación en App Store](/curso/ios/11).

**Sigues con:** [Módulo 13: SwiftUI avanzado — animación, diseño propio con `Layout` e interoperabilidad con UIKit](/curso/ios/13).

**Punto de partida:** los Módulos 0 a 11, un Mac con Xcode y la terminal. No hace falta cuenta de pago de Apple.

**Para practicar:** el paquete `ruta-seguridad` (Temas 1 a 3) y el paquete `ruta-sync` (Tema 4), dentro de una carpeta de trabajo vacía como `~/labs/ios/aurora`. Todo se ejecuta como programas de línea de comandos en macOS, que usa las mismas interfaces de Apple que iOS.

## Aprende construyendo

### Tema 1: Secretos en el llavero (Keychain) · Intermedio · 40 min

#### Explicación

Un token de sesión o una contraseña no se guardan en `UserDefaults` ni en un archivo: ahí quedan en texto claro, en el respaldo del dispositivo y en cualquier copia de la app.

**Para qué sirve:** que un secreto solo lo lea tu app, cifrado por el sistema, y que desaparezca cuando tú lo decidas.

**Cómo se hace:** el llavero (Keychain) se maneja con cuatro funciones de `Security`: `SecItemAdd` para crear, `SecItemCopyMatching` para leer, `SecItemUpdate` para cambiar y `SecItemDelete` para borrar. Cada elemento se identifica con un diccionario de atributos (clase, servicio, cuenta). Se envuelve en una estructura pequeña para no repetir diccionarios.

**Por qué funciona:** el llavero lo gestiona un proceso del sistema que cifra los datos y decide quién puede leerlos. Tu app solo recibe un código de estado (`OSStatus`): `0` es éxito y `-25300` significa «no existe».

**Qué se ejecutó y qué no:** los ejemplos corren en el llavero de tu Mac. En un iPhone el llavero usa las mismas funciones, pero además aplica la clase de protección que elijas (por ejemplo, «solo con el teléfono desbloqueado»); eso no se comprobó aquí.

#### Ejemplos

```animacion
ios12-llavero
```

**Ejemplo 1 · Guardar, leer y borrar un secreto**

```bash
mkdir ruta-seguridad
cd ruta-seguridad
mkdir -p Sources/Ruta
```

`ruta-seguridad/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "RutaSeguridad",
    platforms: [.macOS(.v15)],
    targets: [.executableTarget(name: "Ruta")]
)
```

`ruta-seguridad/Sources/Ruta/Llavero.swift`

```swift
import Foundation
import Security

enum ErrorLlavero: Error, Equatable {
    case noEncontrado
    case estado(OSStatus)
}

struct Llavero {
    let servicio: String

    private func consulta(_ cuenta: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: servicio,
         kSecAttrAccount as String: cuenta]
    }

    func guardar(_ valor: String, cuenta: String) throws {
        let datos = Data(valor.utf8)
        let cambio = [kSecValueData as String: datos]
        let estado = SecItemUpdate(consulta(cuenta) as CFDictionary, cambio as CFDictionary)
        if estado == errSecItemNotFound {
            var alta = consulta(cuenta)
            alta[kSecValueData as String] = datos
            let resultado = SecItemAdd(alta as CFDictionary, nil)
            guard resultado == errSecSuccess else { throw ErrorLlavero.estado(resultado) }
        } else if estado != errSecSuccess {
            throw ErrorLlavero.estado(estado)
        }
    }

    func leer(cuenta: String) throws -> String {
        var pedido = consulta(cuenta)
        pedido[kSecReturnData as String] = true
        pedido[kSecMatchLimit as String] = kSecMatchLimitOne
        var resultado: CFTypeRef?
        let estado = SecItemCopyMatching(pedido as CFDictionary, &resultado)
        if estado == errSecItemNotFound { throw ErrorLlavero.noEncontrado }
        guard estado == errSecSuccess, let datos = resultado as? Data else {
            throw ErrorLlavero.estado(estado)
        }
        return String(decoding: datos, as: UTF8.self)
    }

    func borrar(cuenta: String) throws {
        let estado = SecItemDelete(consulta(cuenta) as CFDictionary)
        guard estado == errSecSuccess || estado == errSecItemNotFound else {
            throw ErrorLlavero.estado(estado)
        }
    }
}
```

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
let llavero = Llavero(servicio: "com.farolab.ruta")
try llavero.borrar(cuenta: "token")

try llavero.guardar("secreto-abc", cuenta: "token")
print("guardado")
print("leído:", try llavero.leer(cuenta: "token"))
try llavero.borrar(cuenta: "token")
print("borrado")
```

```bash
swift run -q 2>&1 | tail -5
```

```salida
guardado
leído: secreto-abc
borrado
```

El secreto se guardó, se leyó igual y se borró. Se empezó con un `borrar` por si una ejecución anterior dejó algo: borrar algo que no existe no es un error.

**Ejemplo 2 · Cambiar un secreto y pedir uno que no existe**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
let llavero = Llavero(servicio: "com.farolab.ruta")
try llavero.borrar(cuenta: "token")

try llavero.guardar("versión-1", cuenta: "token")
try llavero.guardar("versión-2", cuenta: "token")
print("tras cambiar:", try llavero.leer(cuenta: "token"))
try llavero.borrar(cuenta: "token")

do {
    _ = try llavero.leer(cuenta: "token")
} catch {
    print("tras borrar:", error)
}
```

```bash
swift run -q 2>&1 | tail -5
```

```salida
tras cambiar: versión-2
tras borrar: noEncontrado
```

Guardar dos veces **no** crea dos elementos: la segunda vez actualiza. Y pedir lo que no existe produce un error que tu código puede distinguir (`noEncontrado`) de un fallo del sistema.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `kSecClassGenericPassword` | Dice que es una contraseña o token genérico | El sistema no sabe qué tipo de elemento buscas |
| `kSecAttrService` y `kSecAttrAccount` | Identifican el elemento (qué servicio, qué cuenta) | Se mezclan secretos de distintas cosas |
| `SecItemUpdate` antes de `SecItemAdd` | Cambia sin duplicar | Un segundo alta falla con «duplicado» |
| `kSecMatchLimitOne` | Pide un solo resultado | La búsqueda devuelve una lista |
| `OSStatus` | Dice qué pasó | No distingues «no existe» de «sin permiso» |

**Ejemplo 3 · Por qué `UserDefaults` no sirve para un secreto**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
import Foundation

let llavero = Llavero(servicio: "com.farolab.ruta.pruebas")
let ajustes = UserDefaults(suiteName: "com.farolab.ruta-demo")!

if CommandLine.arguments.count > 1 && CommandLine.arguments[1] == "limpiar" {
    try llavero.borrar(cuenta: "token")
    ajustes.removeObject(forKey: "token")
    print("limpio")
} else {
    try llavero.guardar("secreto-abc", cuenta: "token")
    ajustes.set("secreto-abc", forKey: "token")
    ajustes.synchronize()
    print("guardado en los dos sitios")
}
```

```bash
swift run -q 2>&1 | tail -2
defaults read com.farolab.ruta-demo | grep -c "secreto-abc"
security find-generic-password -s com.farolab.ruta.pruebas -a token 2>&1 | grep -c "secreto-abc"
swift run -q Ruta limpiar 2>&1 | tail -1
```

```salida
guardado en los dos sitios
1
0
limpio
```

El valor aparece en claro en el archivo de ajustes y **no** aparece al consultar el llavero con la herramienta `security`, que solo muestra los atributos del elemento. Para ver el valor habría que pedirlo expresamente y el sistema pediría autorización: ese es el punto del llavero. La última línea borra lo que creó el ejemplo, con el mismo programa que lo creó (el llavero de macOS pide permiso si otro programa distinto toca un elemento ajeno).

**Ejemplo 4 · Rompe: un servicio equivocado no encuentra el secreto**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
let bueno = Llavero(servicio: "com.farolab.ruta.pruebas")
let otro = Llavero(servicio: "com.otra.app")

try bueno.borrar(cuenta: "token")
try bueno.guardar("secreto-abc", cuenta: "token")
print("mismo servicio:", try bueno.leer(cuenta: "token"))
do {
    _ = try otro.leer(cuenta: "token")
} catch {
    print("otro servicio:", error)
}
try bueno.borrar(cuenta: "token")
```

```bash
swift run -q 2>&1 | tail -3
```

```salida
mismo servicio: secreto-abc
otro servicio: noEncontrado
```

El mismo secreto es invisible desde otro servicio. En un iPhone, además, otra **app** distinta tampoco puede leerlo (cada app tiene su grupo de acceso); esa parte no se comprobó aquí.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `guardado`, `leído: secreto-abc` y `borrado`.
2. Ejecuta el Ejemplo 3. Debes ver: `1` en la lectura de `UserDefaults` y `0` en la del llavero.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `otro servicio: noEncontrado`.

**Si no ves eso:** si `swift run` dice que no encuentra `Llavero`, revisa que el archivo esté en `Sources/Ruta`. Si el sistema pide permiso para usar el llavero, el programa se quedará esperando: cancela con Ctrl+C y borra el elemento con la aplicación Acceso a Llaveros; un error `-34018` indica que falta un permiso propio de apps firmadas y no ocurre con este programa de terminal.

### Tema 2: Seguridad en tránsito: App Transport Security y fijación de certificados · Avanzado · 45 min

#### Explicación

Por defecto iOS obliga a usar HTTPS con un certificado que el sistema reconozca. A veces eso no basta: quien controle una autoridad de confianza o instale un certificado en el teléfono puede interponerse.

**Para qué sirve:** asegurar que tu app habla con **tu** servidor y no con un intermediario, aunque el intermediario tenga un certificado «válido».

**Cómo se hace:** dos capas. **App Transport Security (ATS)** se configura en el `Info.plist`: lo recomendable es no tocarlo y nunca poner `NSAllowsArbitraryLoads` en `true`. La **fijación de certificado** se programa: un delegado de `URLSession` recibe el certificado que presenta el servidor, calcula su huella SHA-256 y la compara con una guardada en la app; si no coincide, cancela la conexión.

**Por qué funciona:** la huella cambia si cambia un solo byte del certificado. Un intermediario, aunque sea de confianza para el sistema, presenta otro certificado y por tanto otra huella.

**Qué se ejecutó y qué no:** se probó contra un servidor HTTPS local con un certificado propio. ATS en una app real no se ejecutó: solo se valida el archivo de configuración. Una app de producción fijaría la clave pública (que sobrevive a renovar el certificado) y guardaría una huella de reserva; aquí se fija el certificado entero para que el ejemplo sea corto.

#### Ejemplos

```animacion
ios12-pinning
```

**Ejemplo 1 · Un servidor HTTPS local y lo que dice el sistema**

`ruta-seguridad/servidor-tls.py`

```python
import http.server
import socketserver
import ssl


class Servidor(http.server.HTTPServer):
    def server_bind(self):
        # Evita la búsqueda inversa de nombre, que en algunos Mac tarda mucho.
        socketserver.TCPServer.server_bind(self)
        self.server_name = "localhost"
        self.server_port = 8443


class Manejador(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *args):
        pass


contexto = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
contexto.load_cert_chain("cert.pem", "clave.pem")
servidor = Servidor(("127.0.0.1", 8443), Manejador)
servidor.socket = contexto.wrap_socket(servidor.socket, server_side=True)
servidor.serve_forever()
```

```bash
openssl req -x509 -newkey rsa:2048 -nodes -keyout clave.pem -out cert.pem -days 2 -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" 2>/dev/null
nohup python3 servidor-tls.py > /dev/null 2>&1 & echo $! > servidor.pid
sleep 2
curl -sk -m 5 --retry 5 --retry-connrefused https://127.0.0.1:8443
```

```salida
ok
```

El servidor responde `ok` (`-k` le dice a `curl` que ignore la validación, solo para comprobar que está vivo). El certificado lo firmó el propio servidor: ninguna autoridad de confianza lo respalda.

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
import Foundation

let url = URL(string: "https://127.0.0.1:8443")!
do {
    _ = try await URLSession.shared.data(from: url)
    print("respuesta recibida")
} catch {
    print("sin fijación, el sistema dice:", (error as NSError).code)
}
```

```bash
swift run -q 2>&1 | tail -2
```

```salida
sin fijación, el sistema dice: -1202
```

El sistema rechaza el certificado porque no lo reconoce. Un servidor con un certificado corriente funcionaría; el que construimos no, y eso es lo que hace útil la comparación que sigue.

**Ejemplo 2 · Fijar el certificado: coincide**

`ruta-seguridad/Sources/Ruta/Fijador.swift`

```swift
import CryptoKit
import Foundation

final class Fijador: NSObject, URLSessionDelegate, Sendable {
    let huellaEsperada: String

    init(huellaEsperada: String) {
        self.huellaEsperada = huellaEsperada
    }

    func urlSession(
        _ session: URLSession,
        didReceive challenge: URLAuthenticationChallenge
    ) async -> (URLSession.AuthChallengeDisposition, URLCredential?) {
        guard challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust,
              let confianza = challenge.protectionSpace.serverTrust,
              let cadena = SecTrustCopyCertificateChain(confianza) as? [SecCertificate],
              let certificado = cadena.first
        else {
            return (.cancelAuthenticationChallenge, nil)
        }
        let datos = SecCertificateCopyData(certificado) as Data
        let huella = SHA256.hash(data: datos).map { String(format: "%02x", $0) }.joined()
        if huella == huellaEsperada {
            return (.useCredential, URLCredential(trust: confianza))
        }
        return (.cancelAuthenticationChallenge, nil)
    }
}
```

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
import Foundation

let huella = CommandLine.arguments[1]
let sesion = URLSession(
    configuration: .ephemeral,
    delegate: Fijador(huellaEsperada: huella),
    delegateQueue: nil)
let url = URL(string: "https://127.0.0.1:8443")!
do {
    let (datos, _) = try await sesion.data(from: url)
    print("huella coincide, respuesta:", String(decoding: datos, as: UTF8.self))
} catch {
    print("conexión cancelada:", (error as NSError).code)
}
```

```bash
swift build -q 2>&1 | tail -3
swift run -q Ruta $(openssl x509 -in cert.pem -outform DER | openssl dgst -sha256 -hex | sed 's/.*= //') 2>&1 | tail -2
```

```salida
huella coincide, respuesta: ok
```

Con la huella correcta la conexión se acepta y llega la respuesta. La huella se calculó con `openssl` sobre el mismo certificado; en una app se escribiría una vez en el código.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `URLSessionDelegate` | Recibe el desafío de confianza del servidor | La app solo usa la validación del sistema |
| `SecTrustCopyCertificateChain` | Obtiene el certificado que presenta el servidor | No hay nada que comparar |
| `SHA256` del certificado | Huella única del certificado | No se puede comparar con un valor corto |
| `.cancelAuthenticationChallenge` | Corta la conexión si no coincide | Se habla con un intermediario sin saberlo |
| `Sendable` en el delegado | Permite usarlo desde varias tareas | El compilador de Swift 6 lo rechaza |

**Ejemplo 3 · Rompe: una huella equivocada**

```bash
swift run -q Ruta 0000000000000000000000000000000000000000000000000000000000000000 2>&1 | tail -2
```

```salida
conexión cancelada: -999
```

Con otra huella la conexión se **cancela** antes de enviar nada. Eso es exactamente lo que ocurriría si un intermediario presentara su propio certificado.

**Ejemplo 4 · ATS en el `Info.plist`: validar la configuración**

`ruta-seguridad/Info.plist`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSAppTransportSecurity</key>
    <dict>
        <key>NSAllowsArbitraryLoads</key>
        <true/>
    </dict>
</dict>
</plist>
```

```bash
plutil -lint Info.plist
if [ "$(plutil -extract NSAppTransportSecurity.NSAllowsArbitraryLoads raw -o - Info.plist)" = "true" ]; then echo "ATS apagado: no lo publiques así"; else echo "ATS activo"; fi
kill $(cat servidor.pid)
```

```salida
Info.plist: OK
ATS apagado: no lo publiques así
```

El archivo es válido, pero la regla local detecta que desactiva ATS por completo. Una comprobación así en tu proceso de publicación evita que ese ajuste llegue a la tienda. El último comando detiene el servidor de pruebas que iniciaste.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `huella coincide, respuesta: ok`.
2. Ejecuta el Ejemplo 3. Debes ver: `conexión cancelada:` seguido de un código de error.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `ATS apagado: no lo publiques así`.

**Si no ves eso:** si el Ejemplo 2 dice que no se pudo conectar, el servidor no arrancó: ejecuta `curl -sk -m 5 https://127.0.0.1:8443` y revisa que Python 3 esté instalado y que otro servidor anterior no siga ocupando el puerto 8443 (`lsof -nP -iTCP:8443`). Si la huella no coincide aunque usas la correcta, regeneraste `cert.pem` después de calcularla: calcula la huella otra vez.

### Tema 3: Operación: registro con `os.Logger` e informes de MetricKit · Avanzado · 45 min

#### Explicación

Cuando algo falla en el teléfono de otra persona, lo único que tienes es el rastro que dejaste. `print` no sirve: no llega a ningún sitio donde puedas leerlo después.

**Para qué sirve:** dejar mensajes con nivel y categoría, sin filtrar datos personales, que se puedan consultar luego.

**Cómo se hace:** se crea un `Logger(subsystem:, category:)` y se escribe con `info`, `notice`, `error` o `fault`. Cada valor interpolado puede marcarse `.public` (visible) o `.private` (oculto). Para métricas de uso real (arranques lentos, cierres, consumo) iOS entrega informes con **MetricKit**: tu app se suscribe a `MXMetricManager` y recibe cargas ya agregadas.

**Por qué funciona:** el sistema guarda los mensajes en un registro unificado, filtrable por subsistema. Un valor marcado `.private` se lee como `<private>`. MetricKit recoge mediciones sobre uso real y las entrega una vez al día aproximadamente.

**Qué se ejecutó y qué no:** el registro se probó completo en el Mac. De MetricKit solo se comprobó que la interfaz existe y que no llega nada por sí sola: los informes los genera el sistema en dispositivos reales, con la app en uso, y no se pueden fabricar aquí.

#### Ejemplos

```animacion
ios12-registro
```

**Ejemplo 1 · Escribir en el registro y leerlo después**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
import Foundation
import os

let registro = Logger(subsystem: "com.farolab.ruta", category: "red")
registro.notice("marca-uno: reintento \(2, privacy: .public) de \(5, privacy: .public)")
registro.error("marca-dos: la sincronización falló")
Thread.sleep(forTimeInterval: 1)
print("escrito")
```

```bash
swift run -q 2>&1 | tail -1
/usr/bin/log show --last 20s --predicate 'subsystem == "com.farolab.ruta"' --style compact 2>&1 | grep -o "marca-\(uno\|dos\): .*" | sort -u
```

```salida
escrito
marca-dos: la sincronización falló
marca-uno: reintento 2 de 5
```

Los dos mensajes están en el registro del sistema, con sus valores. Se leen con `log show` filtrando por subsistema; en Xcode aparecen en la consola y en la aplicación Consola.

**Ejemplo 2 · Marcar qué es público y qué es privado**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
import Foundation
import os

let registro = Logger(subsystem: "com.farolab.ruta", category: "sesion")
let correo = "marta@ejemplo.com"
registro.notice("marca-tres: entró \(correo, privacy: .private) con \(3, privacy: .public) permisos")
registro.notice("marca-tresb: entró \(correo) sin marcar")
Thread.sleep(forTimeInterval: 1)
print("escrito")
```

```bash
swift run -q 2>&1 | tail -1
/usr/bin/log show --last 20s --predicate 'subsystem == "com.farolab.ruta"' --style compact 2>&1 | grep -o "marca-tres[b]*: .*" | sort -u
```

```salida
escrito
marca-tres: entró <private> con 3 permisos
marca-tresb: entró marta@ejemplo.com sin marcar
```

Con `.private` el correo se lee como `<private>`. Sin ninguna marca, en este Mac el mismo correo **se ve completo**: el valor por defecto de un texto depende de cómo se lea el registro, así que no te apoyes en él. Marca `.private` lo que identifique a alguien y `.public` solo lo que no.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `subsystem` | Agrupa los mensajes de tu app | No puedes filtrar tus mensajes entre miles |
| `category` | Separa áreas (red, sesión…) | Todo mezclado |
| Nivel (`notice`, `error`…) | Indica la gravedad | No se distingue lo importante |
| `privacy: .public` / `.private` | Dice qué dato puede verse y cuál no | Dependes del valor por defecto, que en este Mac dejó ver un correo |
| `log show` | Lee el registro después | El rastro no sirve para investigar |

**Ejemplo 3 · MetricKit: la interfaz existe, los informes no se fabrican**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
import Foundation
import MetricKit

final class Suscriptor: NSObject, MXMetricManagerSubscriber {
    func didReceive(_ payloads: [MXMetricPayload]) {
        print("llegaron \(payloads.count) informes de métricas")
    }
    func didReceive(_ payloads: [MXDiagnosticPayload]) {
        print("llegaron \(payloads.count) informes de diagnóstico")
    }
}

let suscriptor = Suscriptor()
MXMetricManager.shared.add(suscriptor)
print("suscrito")
print("informes ya entregados:", MXMetricManager.shared.pastPayloads.count)
print("informes de diagnóstico ya entregados:", MXMetricManager.shared.pastDiagnosticPayloads.count)
MXMetricManager.shared.remove(suscriptor)
```

```bash
swift run -q 2>&1 | tail -4
```

```salida
suscrito
informes ya entregados: 0
informes de diagnóstico ya entregados: 0
```

El código compila y se suscribe, pero no hay informes: el sistema los entrega por su cuenta en un teléfono real. En una app real se manda cada informe al servidor desde `didReceive`; probar esa parte exige un dispositivo con la app instalada.

**Ejemplo 4 · Rompe: `print` no deja rastro**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
print("marca-cuatro: esto va solo a la salida estándar")
```

```bash
swift run -q 2>&1 | tail -1
/usr/bin/log show --last 20s --predicate 'eventMessage CONTAINS "marca-cuatro"' --style compact 2>&1 | grep -c "marca-cuatro: esto va solo"
```

```salida
marca-cuatro: esto va solo a la salida estándar
0
```

El mensaje salió por pantalla y desapareció: el registro del sistema no tiene ninguna línea con él. Un `print` en una app instalada no lo lee nadie después.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `marca-dos: la sincronización falló` y una línea `marca-uno` con `reintento 2 de 5`.
2. Ejecuta el Ejemplo 2. Debes ver: `marca-tres: entró <private> con 3 permisos` y, en la línea `marca-tresb`, el correo sin marcar.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `0` en la última línea.

**Si no ves eso:** si `log show` no devuelve nada, espera un par de segundos y repite: el sistema escribe el registro con un pequeño retraso. Si ves `log: too many arguments`, estás llamando a un comando interno de `zsh`: usa la ruta completa `/usr/bin/log`.

### Tema 4: Sincronización con reintentos: cola de salida, retroceso e idempotencia · Avanzado · 50 min

#### Explicación

Una app móvil pierde la red a mitad de una operación. Si reintenta sin cuidado, puede enviar dos veces lo mismo (dos pedidos, dos cobros) o saturar al servidor.

**Para qué sirve:** que lo que hace la persona sin conexión no se pierda, se envíe cuando haya red y se aplique **una sola vez**.

**Cómo se hace:** tres piezas. Una **cola de salida** guarda las operaciones pendientes en disco. El **retroceso exponencial** espera cada vez más entre reintentos (1, 2, 4, 8 segundos…) hasta un tope. Una **clave de idempotencia** (un identificador único por operación) viaja con cada envío para que el servidor reconozca los repetidos y no los aplique de nuevo.

**Por qué funciona:** al esperar más cada vez no se castiga a un servidor caído. Y el caso difícil, «el servidor lo procesó pero la respuesta se perdió», se resuelve porque el reintento lleva la misma clave: el servidor responde lo mismo sin repetir el efecto.

**Qué se ejecutó y qué no:** la lógica se probó con un servidor falso y un reloj falso (las esperas se anotan, no se esperan). El comportamiento contra un servidor real y la reacción del sistema ante la falta de red no se ejecutaron.

#### Ejemplos

```animacion
ios12-sync
```

**Ejemplo 1 · El retroceso exponencial con tope**

```bash
cd ~/labs/ios/aurora
mkdir ruta-sync
cd ruta-sync
mkdir -p Sources/Sincronizacion Tests/SincronizacionTests
```

`ruta-sync/Package.swift`

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "RutaSync",
    platforms: [.macOS(.v15)],
    targets: [
        .target(name: "Sincronizacion"),
        .testTarget(name: "SincronizacionTests", dependencies: ["Sincronizacion"]),
    ]
)
```

`ruta-sync/Sources/Sincronizacion/Retroceso.swift`

```swift
public struct Retroceso: Sendable {
    public let base: Duration
    public let tope: Duration

    public init(base: Duration = .seconds(1), tope: Duration = .seconds(30)) {
        self.base = base
        self.tope = tope
    }

    /// Cuánto esperar antes del intento número `intento` (empezando en 0).
    public func espera(intento: Int) -> Duration {
        let factor = 1 << min(intento, 20)
        return min(base * factor, tope)
    }
}
```

`ruta-sync/Tests/SincronizacionTests/Pruebas.swift`

```swift
import Testing
@testable import Sincronizacion

@Test func laEsperaSeDuplicaYTieneTope() {
    let retroceso = Retroceso(base: .seconds(1), tope: .seconds(30))
    #expect(retroceso.espera(intento: 0) == .seconds(1))
    #expect(retroceso.espera(intento: 1) == .seconds(2))
    #expect(retroceso.espera(intento: 2) == .seconds(4))
    #expect(retroceso.espera(intento: 4) == .seconds(16))
    #expect(retroceso.espera(intento: 5) == .seconds(30))
    #expect(retroceso.espera(intento: 50) == .seconds(30))
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 1 test in 0 suites passed
```

La espera se duplica en cada intento y nunca pasa de 30 segundos, incluso con un número de intento enorme (el desplazamiento está limitado para no desbordar).

**Ejemplo 2 · La cola: reintenta con esperas crecientes**

`ruta-sync/Sources/Sincronizacion/Cola.swift`

```swift
import Foundation

public struct Operacion: Codable, Sendable, Equatable, Identifiable {
    public let id: UUID
    public let carga: String

    public init(id: UUID = UUID(), carga: String) {
        self.id = id
        self.carga = carga
    }
}

public enum ErrorRed: Error, Equatable {
    case sinConexion
    case tiempoAgotado
}

public protocol Servidor: Sendable {
    func enviar(_ operacion: Operacion) async throws
}

public actor Cola {
    private var pendientes: [Operacion]
    private let almacen: URL?
    private let retroceso: Retroceso
    private let maxIntentos: Int
    private let dormir: @Sendable (Duration) async -> Void

    public init(
        almacen: URL? = nil,
        retroceso: Retroceso = Retroceso(),
        maxIntentos: Int = 5,
        dormir: @escaping @Sendable (Duration) async -> Void = { try? await Task.sleep(for: $0) }
    ) {
        self.almacen = almacen
        self.retroceso = retroceso
        self.maxIntentos = maxIntentos
        self.dormir = dormir
        if let almacen,
           let datos = try? Data(contentsOf: almacen),
           let guardadas = try? JSONDecoder().decode([Operacion].self, from: datos) {
            pendientes = guardadas
        } else {
            pendientes = []
        }
    }

    public var cantidad: Int { pendientes.count }

    public func encolar(_ operacion: Operacion) {
        pendientes.append(operacion)
        guardar()
    }

    /// Envía en orden. Devuelve cuántas operaciones se enviaron.
    public func vaciar(en servidor: some Servidor) async -> Int {
        var enviadas = 0
        while let operacion = pendientes.first {
            var intento = 0
            while true {
                do {
                    try await servidor.enviar(operacion)
                    break
                } catch {
                    intento += 1
                    if intento >= maxIntentos { return enviadas }
                    await dormir(retroceso.espera(intento: intento - 1))
                }
            }
            pendientes.removeFirst()
            guardar()
            enviadas += 1
        }
        return enviadas
    }

    private func guardar() {
        guard let almacen, let datos = try? JSONEncoder().encode(pendientes) else { return }
        try? datos.write(to: almacen, options: .atomic)
    }
}
```

`ruta-sync/Tests/SincronizacionTests/Dobles.swift`

```swift
import Foundation
@testable import Sincronizacion

actor Esperas {
    private(set) var lista: [Duration] = []
    func anotar(_ espera: Duration) { lista.append(espera) }
}

/// Servidor falso con idempotencia: aplica cada identificador una sola vez.
actor ServidorFalso: Servidor {
    private(set) var llamadas = 0
    private(set) var aplicadas: [UUID: String] = [:]
    private var fallosAntes: Int
    private var respuestasPerdidas: Int

    init(fallosAntes: Int = 0, respuestasPerdidas: Int = 0) {
        self.fallosAntes = fallosAntes
        self.respuestasPerdidas = respuestasPerdidas
    }

    func enviar(_ operacion: Operacion) async throws {
        llamadas += 1
        if fallosAntes > 0 {
            fallosAntes -= 1
            throw ErrorRed.sinConexion
        }
        if aplicadas[operacion.id] == nil { aplicadas[operacion.id] = operacion.carga }
        if respuestasPerdidas > 0 {
            respuestasPerdidas -= 1
            throw ErrorRed.tiempoAgotado
        }
    }
}
```

`ruta-sync/Tests/SincronizacionTests/Pruebas.swift`

```swift
import Testing
@testable import Sincronizacion

@Test func reintentaConEsperasCrecientesHastaQueFunciona() async {
    let esperas = Esperas()
    let cola = Cola(dormir: { await esperas.anotar($0) })
    let servidor = ServidorFalso(fallosAntes: 2)
    await cola.encolar(Operacion(carga: "pedido-1"))

    let enviadas = await cola.vaciar(en: servidor)

    #expect(enviadas == 1)
    #expect(await servidor.llamadas == 3)
    #expect(await esperas.lista == [.seconds(1), .seconds(2)])
    #expect(await cola.cantidad == 0)
}

@Test func seRindeTrasElMaximoDeIntentosYConservaLaOperacion() async {
    let esperas = Esperas()
    let cola = Cola(maxIntentos: 5, dormir: { await esperas.anotar($0) })
    let servidor = ServidorFalso(fallosAntes: 100)
    await cola.encolar(Operacion(carga: "pedido-2"))

    let enviadas = await cola.vaciar(en: servidor)

    #expect(enviadas == 0)
    #expect(await cola.cantidad == 1)
    #expect(await esperas.lista == [.seconds(1), .seconds(2), .seconds(4), .seconds(8)])
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 2 tests in 0 suites passed
```

Con dos fallos seguidos la cola espera 1 y 2 segundos y al tercer intento envía. Con un servidor que nunca responde se rinde tras cinco intentos y **conserva** la operación, para intentarlo más tarde. Como el reloj es falso, la prueba no espera de verdad.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Cola persistente | No perder lo hecho sin conexión | Un cierre de la app borra las operaciones pendientes |
| `Retroceso` | Espacia los reintentos | Un servidor caído recibe cientos de peticiones por segundo |
| `maxIntentos` | Evita bloquear la cola para siempre | Un fallo permanente la detiene |
| `Operacion.id` | Clave de idempotencia | El servidor no distingue un reintento de una operación nueva |
| Reloj inyectado (`dormir`) | Probar sin esperar | Las pruebas tardan segundos o minutos |

**Ejemplo 3 · Idempotencia: la respuesta se pierde y no se duplica**

`ruta-sync/Tests/SincronizacionTests/Pruebas.swift`

```swift
import Testing
@testable import Sincronizacion

@Test func unaRespuestaPerdidaNoDuplicaElEfecto() async {
    let cola = Cola(dormir: { _ in })
    let servidor = ServidorFalso(respuestasPerdidas: 1)
    let operacion = Operacion(carga: "cobro-9")
    await cola.encolar(operacion)

    let enviadas = await cola.vaciar(en: servidor)

    #expect(enviadas == 1)
    #expect(await servidor.llamadas == 2)
    #expect(await servidor.aplicadas.count == 1)
    #expect(await servidor.aplicadas[operacion.id] == "cobro-9")
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 1 test in 0 suites passed
```

El servidor procesó el cobro, la respuesta se perdió, la cola reintentó **con el mismo identificador** y el efecto quedó aplicado una sola vez: dos llamadas, un cobro.

**Ejemplo 4 · Rompe: un servidor sin idempotencia duplica**

`ruta-sync/Tests/SincronizacionTests/Pruebas.swift`

```swift
import Foundation
import Testing
@testable import Sincronizacion

actor ServidorIngenuo: Servidor {
    private(set) var cobros: [String] = []
    private var respuestasPerdidas = 1

    func enviar(_ operacion: Operacion) async throws {
        cobros.append(operacion.carga)
        if respuestasPerdidas > 0 {
            respuestasPerdidas -= 1
            throw ErrorRed.tiempoAgotado
        }
    }
}

@Test func sinIdempotenciaElReintentoDuplicaElCobro() async {
    let cola = Cola(dormir: { _ in })
    let servidor = ServidorIngenuo()
    await cola.encolar(Operacion(carga: "cobro-9"))

    _ = await cola.vaciar(en: servidor)

    #expect(await servidor.cobros.count == 1)
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 1 test in 0 suites failed
```

Sin una clave que el servidor reconozca, el reintento aplica el cobro dos veces y la prueba lo detecta. Reintentar y garantizar idempotencia son cosas distintas: lo primero lo hace el cliente; lo segundo exige que el servidor coopere.

**Ejemplo 5 · La cola sobrevive a un cierre de la app**

`ruta-sync/Tests/SincronizacionTests/Pruebas.swift`

```swift
import Foundation
import Testing
@testable import Sincronizacion

@Test func lasOperacionesPendientesSobreviven() async {
    let archivo = FileManager.default.temporaryDirectory
        .appendingPathComponent("cola-\(UUID().uuidString).json")
    defer { try? FileManager.default.removeItem(at: archivo) }

    let primera = Cola(almacen: archivo, dormir: { _ in })
    await primera.encolar(Operacion(carga: "a"))
    await primera.encolar(Operacion(carga: "b"))
    #expect(await primera.cantidad == 2)

    // «Cierre»: se crea otra cola que lee el mismo archivo.
    let segunda = Cola(almacen: archivo, dormir: { _ in })
    #expect(await segunda.cantidad == 2)

    let servidor = ServidorFalso()
    let enviadas = await segunda.vaciar(en: servidor)
    #expect(enviadas == 2)

    let tercera = Cola(almacen: archivo, dormir: { _ in })
    #expect(await tercera.cantidad == 0)
}
```

```bash
swift test 2>&1 | grep -o "Test run with [0-9]* tests\? in [0-9]* suites\? \(passed\|failed\)"
```

```salida
Test run with 1 test in 0 suites passed
```

Las dos operaciones pendientes estaban en el archivo cuando se creó la segunda cola. Tras enviarlas, el archivo quedó vacío y una tercera cola no encontró nada.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver: `Test run with 2 tests` y `passed`.
2. Ejecuta el Ejemplo 3. Debes ver: `Test run with 1 test` y `passed`.
3. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `failed`.

**Si no ves eso:** si `swift test` falla al compilar con «cannot find 'Esperas'», falta el archivo `Dobles.swift` en `Tests/SincronizacionTests`. Si los números de pruebas no coinciden, revisa que en `Pruebas.swift` solo estén las pruebas del ejemplo que ejecutas (el archivo se reemplaza en cada ejemplo).

**Para ir más allá:** [Almacenar claves en el llavero](https://developer.apple.com/documentation/security/keychain-services) · [Mitigar ataques de intermediario con certificados](https://developer.apple.com/documentation/security/preventing-insecure-network-connections) · [Registro unificado](https://developer.apple.com/documentation/os/logging) · [MetricKit](https://developer.apple.com/documentation/metrickit)


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: io12-keychain
pregunta: ¿Dónde se guardan tokens y contraseñas de forma segura en iOS?
texto: Keychain
pista: El "llavero" de Apple.
paso: UserDefaults guarda en claro, no es seguro.
paso: El Keychain almacena secretos cifrados y protegidos por el sistema.
```

```practica
id: io12-ats
pregunta: App Transport Security (ATS) obliga por defecto a que la red use...
opciones:
- HTTP sin cifrar
- [x] HTTPS (conexiones cifradas)
- FTP
- Solo WiFi
pista: Cifrado obligatorio por defecto.
paso: El tráfico en claro es interceptable.
paso: ATS exige HTTPS por defecto para proteger los datos en tránsito.
```
