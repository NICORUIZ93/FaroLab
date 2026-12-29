# Módulo 12: iOS en producción — secretos, red segura, registro y sincronización

**Objetivo:** guardar secretos donde corresponde (el llavero), comprobar que una conexión es la esperada con un certificado fijado, dejar rastro útil de lo que pasa con `os.Logger`, y sincronizar con reintentos sin duplicar datos. Todo lo que se pueda ejecutar se ejecuta en tu Mac; lo que solo existe en un teléfono real se dice con claridad.

**Vienes de:** [Módulo 11: Publicación en App Store](/curso/ios/11).

**Sigues con:** [Módulo 13: SwiftUI avanzado — animación, diseño propio con `Layout` e interoperabilidad con UIKit](/curso/ios/13).

**Punto de partida:** los Módulos 0 a 11, un Mac con Xcode y la terminal. No hace falta cuenta de pago de Apple.

**Para practicar:** el paquete `ruta-seguridad` (Temas 1 a 3) y el paquete `ruta-sync` (Tema 4), dentro de una carpeta de trabajo vacía como `~/labs/ios/aurora`. Todo se ejecuta como programas de línea de comandos en macOS, que usa las mismas interfaces de Apple que iOS.

## Aprende construyendo

### Tema 1: Secretos en el llavero (Keychain) · Aplicación · 40 min

#### Explicación

![Arquitectura de iOS en producción: Keychain para tokens, ATS/TLS, OSLog estructurado y sincronización offline](/content/figures/sw-editorial/ios-m12-produccion-segura.svg)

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

<details>
<summary>Red de seguridad: ver código completo (53 líneas)</summary>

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
        // Se intenta actualizar primero porque SecItemAdd falla con errSecDuplicateItem si la cuenta ya existe.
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
        // Tratar errSecItemNotFound como éxito hace que borrar sea idempotente al cerrar sesión.
        guard estado == errSecSuccess || estado == errSecItemNotFound else {
            throw ErrorLlavero.estado(estado)
        }
    }
}
```

</details>

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
let llavero = Llavero(servicio: "com.farolab.ruta")
// Limpieza previa para que ejecuciones repetidas partan siempre de un Llavero sin residuos.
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

// Sobrescribir la misma cuenta valida el camino de SecItemUpdate y la lectura posterior del valor nuevo.
try llavero.guardar("versión-1", cuenta: "token")
try llavero.guardar("versión-2", cuenta: "token")
print("tras cambiar:", try llavero.leer(cuenta: "token"))
try llavero.borrar(cuenta: "token")

// Leer tras borrar confirma que no quedan copias obsoletas y que se lanza ErrorLlavero.noEncontrado.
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
    // Se guarda el mismo token en Llavero y UserDefaults para contrastar el almacenamiento cifrado frente al texto plano.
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

**Nombres que aparecen aquí por primera vez:**

- `defaults`: lee o cambia las preferencias que guarda una aplicación en macOS.

El valor aparece en claro en el archivo de ajustes y **no** aparece al consultar el llavero con la herramienta `security`, que solo muestra los atributos del elemento. Para ver el valor habría que pedirlo expresamente y el sistema pediría autorización: ese es el punto del llavero. La última línea borra lo que creó el ejemplo, con el mismo programa que lo creó (el llavero de macOS pide permiso si otro programa distinto toca un elemento ajeno).

**Ejemplo 4 · Rompe: un servicio equivocado no encuentra el secreto**

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
let bueno = Llavero(servicio: "com.farolab.ruta.pruebas")
// Cambiar `servicio` aísla entradas del Llavero; una app o módulo distinto no debe recuperar el mismo secreto.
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

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `otro servicio: noEncontrado`.

**Si no ves eso:** si `swift run` dice que no encuentra `Llavero`, revisa que el archivo esté en `Sources/Ruta`. Si el sistema pide permiso para usar el llavero, el programa se quedará esperando: cancela con Ctrl+C y borra el elemento con la aplicación Acceso a Llaveros; un error `-34018` indica que falta un permiso propio de apps firmadas y no ocurre con este programa de terminal.

### Tema 2: Seguridad en tránsito: App Transport Security y fijación de certificados · Integración · 45 min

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

**Nombres que aparecen aquí por primera vez:**

- `nohup`: deja un programa corriendo aunque cierres la terminal.

El servidor responde `ok` (`-k` le dice a `curl` que ignore la validación, solo para comprobar que está vivo). El certificado lo firmó el propio servidor: ninguna autoridad de confianza lo respalda.

`ruta-seguridad/Sources/Ruta/main.swift`

```swift
import Foundation

let url = URL(string: "https://127.0.0.1:8443")!
do {
    // Sin delegado de fijación ni CA confiable, URLSession rechaza el certificado autofirmado por defecto.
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
        // Cualquier desafío distinto de serverTrust o sin cadena válida se cancela en lugar de aceptar a ciegas.
        guard challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust,
              let confianza = challenge.protectionSpace.serverTrust,
              let cadena = SecTrustCopyCertificateChain(confianza) as? [SecCertificate],
              let certificado = cadena.first
        else {
            return (.cancelAuthenticationChallenge, nil)
        }
        let datos = SecCertificateCopyData(certificado) as Data
        // Se compara la huella SHA-256 del certificado hoja para detectar intermediarios aunque el sistema confíe en su CA.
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
    // .ephemeral evita persistir caché o cookies en disco mientras se verifica la conexión fijada.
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
<!-- NSAllowsArbitraryLoads desactiva ATS de forma global; solo se justifica temporalmente y dispara revisión en App Store. -->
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

**Nombres que aparecen aquí por primera vez:**

- `kill`: detiene el programa que tenga ese número de proceso.

El archivo es válido, pero la regla local detecta que desactiva ATS por completo. Una comprobación así en tu proceso de publicación evita que ese ajuste llegue a la tienda. El último comando detiene el servidor de pruebas que iniciaste.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `ATS apagado: no lo publiques así`.

**Si no ves eso:** si el Ejemplo 2 dice que no se pudo conectar, el servidor no arrancó: ejecuta `curl -sk -m 5 https://127.0.0.1:8443` y revisa que Python 3 esté instalado y que otro servidor anterior no siga ocupando el puerto 8443 (`lsof -nP -iTCP:8443`). Si la huella no coincide aunque usas la correcta, regeneraste `cert.pem` después de calcularla: calcula la huella otra vez.

### Tema 3: Operación: registro con `os.Logger` e informes de MetricKit · Integración · 45 min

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
// En os.Logger los valores interpolados se censuran por defecto salvo que se marquen explícitamente como .public.
registro.notice("marca-uno: reintento \(2, privacy: .public) de \(5, privacy: .public)")
registro.error("marca-dos: la sincronización falló")
// La pausa permite que el demonio de registro unificado vacíe los mensajes antes de terminar el proceso CLI.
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
// Omitir `privacy:` tiene el mismo efecto que .private en el sistema: protege datos personales frente a fugas en logs.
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
// MXMetricManager entrega informes de energía y fallos en lotes del sistema; en macOS/CLI solo se valida la suscripción.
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
// `print` escribe en stdout y no entra al registro unificado de Apple, por lo que no se puede consultar con `log show`.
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

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `0` en la última línea.

**Si no ves eso:** si `log show` no devuelve nada, espera un par de segundos y repite: el sistema escribe el registro con un pequeño retraso. Si ves `log: too many arguments`, estás llamando a un comando interno de `zsh`: usa la ruta completa `/usr/bin/log`.

### Tema 4: Sincronización con reintentos: cola de salida, retroceso e idempotencia · Integración · 50 min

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
    // Verifica backoff exponencial y límite superior para evitar esperas infinitas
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

<details>
<summary>Red de seguridad: ver código completo (81 líneas)</summary>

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

</details>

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
    // Inyecta un reloj falso para probar reintentos sin dormir segundos reales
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

**Ejemplo 3 · Idempotencia: la respuesta se pierde y no se duplica**

`ruta-sync/Tests/SincronizacionTests/Pruebas.swift`

```swift
import Testing
@testable import Sincronizacion

@Test func unaRespuestaPerdidaNoDuplicaElEfecto() async {
    // Comprueba idempotencia cuando el servidor procesa pero la respuesta se pierde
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
    // Simula un servidor sin clave de idempotencia para evidenciar el doble cobro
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

1. Rompe y comprueba: ejecuta el Ejemplo 4. Debes ver: `failed`.

**Si no ves eso:** si `swift test` falla al compilar con «cannot find 'Esperas'», falta el archivo `Dobles.swift` en `Tests/SincronizacionTests`. Si los números de pruebas no coinciden, revisa que en `Pruebas.swift` solo estén las pruebas del ejemplo que ejecutas (el archivo se reemplaza en cada ejemplo).

**Para ir más allá:** [Almacenar claves en el llavero](https://developer.apple.com/documentation/security/keychain-services) · [Mitigar ataques de intermediario con certificados](https://developer.apple.com/documentation/security/preventing-insecure-network-connections) · [Registro unificado](https://developer.apple.com/documentation/os/logging) · [MetricKit](https://developer.apple.com/documentation/metrickit)

### Tema 5: Autenticación con Sign in with Apple (AuthenticationServices) · Experto · 40 min

#### Explicación

Si tu app iOS ofrece inicio de sesión con terceros (Google, Facebook), Apple exige incluir también **Sign in with Apple** (`AuthenticationServices`). Devuelve un identificador estable (`user`), un `identityToken` JWT que valida tu backend y, opcionalmente, nombre y correo (real o privado `@privaterelay.appleid.com`).

El fallo más frecuente en producción: Apple **solo envía `fullName` y `email` la primera vez** que el usuario autoriza tu app. En los inicios siguientes llegan en `nil`, así que nunca debes sobrescribir el perfil guardado con valores vacíos.

#### Ejemplos

```animacion
ios12-sign-in-apple
```

El diálogo nativo `SignInWithAppleButton` requiere capacidad firmada con cuenta Apple Developer; la lógica de conservación de perfil ante valores `nil` se comprueba con `swift test`.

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

`Sources/RutaExtra/SignInApple.swift`

```swift
public struct PerfilApple: Equatable, Sendable {
    public let userId: String
    public let nombre: String?
    public let email: String?
    public init(userId: String, nombre: String?, email: String?) {
        self.userId = userId; self.nombre = nombre; self.email = email
    }
}

public func fusionarCredencialApple(
    existente: PerfilApple?,
    nuevoUserId: String,
    nuevoNombre: String?,
    nuevoEmail: String?
) -> PerfilApple {
    PerfilApple(
        userId: nuevoUserId,
        nombre: nuevoNombre ?? existente?.nombre,
        email: nuevoEmail ?? existente?.email
    )
}
```

`Tests/RutaExtraTests/SignInAppleTests.swift`

```swift
import Testing
@testable import RutaExtra

@Test func signInWithAppleConservaNombreEnSegundoLogin() {
    let primero = fusionarCredencialApple(existente: nil, nuevoUserId: "001234.abc", nuevoNombre: "Ana", nuevoEmail: "ana@privaterelay.appleid.com")
    let segundo = fusionarCredencialApple(existente: primero, nuevoUserId: "001234.abc", nuevoNombre: nil, nuevoEmail: nil)
    #expect(segundo.nombre == "Ana")
    #expect(segundo.email == "ana@privaterelay.appleid.com")
}
```

```bash
swift test --filter signInWithAppleConservaNombreEnSegundoLogin
```

```salida
✔ Test signInWithAppleConservaNombreEnSegundoLogin() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter signInWithAppleConservaNombreEnSegundoLogin` y confirma que el segundo login conserva nombre y correo.
2. **Rompe y comprueba · 2 min:** cambia `nuevoNombre ?? existente?.nombre` por `nuevoNombre` y repite `swift test`. Fallará al perder `"Ana"` y quedar en `nil`.

**Si no ves eso:** en producción guarda `userId` en el Keychain y verifica el JWT `identityToken` en tu servidor contra las claves públicas de Apple.

### Tema 6: Notificaciones push con APNs y UserNotifications · Experto · 40 min

#### Explicación

Las notificaciones push en iOS pasan siempre por **APNs** (*Apple Push Notification service*). Tu app pide permiso con `UNUserNotificationCenter.current().requestAuthorization`, solicita registro remoto y recibe en el delegado un `deviceToken: Data` binario que debes convertir a hexadecimal antes de enviarlo a tu backend.

Cuando llega una notificación, su JSON trae la clave reservada `aps` (`alert`, `badge`, `sound`) junto a claves propias (como `guia`) para abrir la pantalla correcta sin confiar ciegamente en campos faltantes.

#### Ejemplos

```animacion
ios12-push
```

El envío real por APNs requiere llave `.p8` de cuenta Apple Developer y un iPhone físico (o archivo `.apns` arrastrado al simulador); el formateo del token y la decodificación del payload se verifican con `swift test`.

Sigue en el paquete `ruta-extra` que creaste en el tema «Autenticación con Sign in with Apple (AuthenticationServices)», dentro de este módulo.

`Sources/RutaExtra/PushAPNs.swift`

```swift
import Foundation

public func hexDeviceToken(_ data: Data) -> String {
    data.map { String(format: "%02x", $0) }.joined()
}

public struct PayloadPush: Decodable, Equatable, Sendable {
    public struct Aps: Decodable, Equatable, Sendable {
        public let alert: String
        public let badge: Int
    }
    public let aps: Aps
    public let guia: String
}
```

`Tests/RutaExtraTests/PushTests.swift`

```swift
import Testing
import Foundation
@testable import RutaExtra

@Test func pushFormateaTokenHexYDecodificaPayload() throws {
    let hex = hexDeviceToken(Data([0x0a, 0xff, 0x10]))
    #expect(hex == "0aff10")
    let json = #"{"aps":{"alert":"Pedido en camino","badge":2},"guia":"G-42"}"#.data(using: .utf8)!
    let p = try JSONDecoder().decode(PayloadPush.self, from: json)
    #expect(p.guia == "G-42" && p.aps.badge == 2)
}
```

```bash
swift test --filter pushFormateaTokenHexYDecodificaPayload
```

```salida
✔ Test pushFormateaTokenHexYDecodificaPayload() passed after 0.001 seconds.
```

#### Comprueba que funciona

1. Ejecuta `swift test --filter pushFormateaTokenHexYDecodificaPayload` y verifica `0aff10` y `G-42`.
2. **Rompe y comprueba · 2 min:** cambia `"%02x"` por `"%x"` en `hexDeviceToken` y repite la prueba. `0x0a` perderá el cero inicial (`"aff10"`) y el token quedará corrupto para APNs.

**Si no ves eso:** en simulador puedes probar banners locales arrastrando un archivo `.apns` con el campo `"Simulator Target Bundle"` directamente sobre la ventana del iPhone.

## Autoevaluación del capítulo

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
