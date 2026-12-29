# Módulo 6: Reconocimiento pasivo y activo: OSINT, DNS y superficie de ataque
**Vienes de:** [Módulo 5: Preparación de un pentest profesional: alcance, reglas y laboratorio víctima](/curso/ciberseguridad/5).

**Sigues con:** [Módulo 7: Escaneo de puertos y enumeración de servicios con Nmap](/curso/ciberseguridad/7).

**Objetivo:** aprender a mapear la superficie de ataque antes de escanear. Vas a leer la huella tecnológica que un servidor filtra en sus cabeceras, auditar los registros DNS de un dominio para detectar correo suplantable y armar un inventario de rutas expuestas. Todo contra objetivos controlados en tu propio equipo.

**Punto de partida:** el Módulo 5 con tu laboratorio montado y Python 3. Nada de esto se lanza contra sistemas ajenos: el reconocimiento activo deja rastro en los logs del objetivo, así que solo se hace sobre lo autorizado.

**Para practicar:** cada ejemplo es un único script de Python que levanta un servidor de prueba en un hilo, le hace la petición dentro del mismo proceso y termina. Así el laboratorio es reproducible y no deja nada encendido. Cada salida se ejecutó de verdad.

## Aprende construyendo

### Tema 1: Reconocimiento activo y huella tecnológica HTTP · Aplicación · 45 min

#### Explicación

![Diferencia entre reconocimiento pasivo OSINT y reconocimiento activo sobre la superficie de ataque](/content/figures/sw-editorial/ciber-m6-superficie-osint.svg)

Muchas brechas empiezan por un detalle tonto: un servidor que anuncia en cada respuesta qué versión exacta de software corre. El atacante lee esa versión y busca sus fallos conocidos.

**Para qué sirve:** descubrir qué le cuenta tu servidor al mundo sin que nadie se lo pregunte, para callarlo antes de que lo aproveche un atacante.

**Cómo se hace:** se piden las cabeceras de la respuesta y se buscan las que revelan versiones (`Server`, `X-Powered-By`). Un pequeño auditor marca cada fuga y recomienda ocultarla.

**Por qué funciona:** el reconocimiento activo interactúa con el objetivo y queda en sus logs, a diferencia del pasivo (DNS, WHOIS, certificados) que consulta a terceros. Por eso el activo solo se hace sobre lo autorizado. Ocultar la versión no corrige el fallo de fondo, pero le quita al atacante el atajo de saber exactamente qué explotar.

#### Ejemplos

```animacion
ciber6-huella
```

**Ejemplo 1 · Un servidor que filtra su versión**

`servidor.py`

```python
import http.server, socketserver, threading, urllib.request

class Fuga(http.server.BaseHTTPRequestHandler):
    # Exponer versiones exactas facilita correlacionar CVEs conocidos en el reconocimiento
    server_version = "DemoHTTP/1.4.2"
    sys_version = ""
    def do_GET(self):
        self.send_response(200)
        self.send_header("X-Powered-By", "PHP/7.2.0")
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(b"Portal Lab")
    def log_message(self, *a): pass

def arrancar(handler):
    srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

if __name__ == "__main__":
    srv, puerto = arrancar(Fuga)
    with urllib.request.urlopen(f"http://127.0.0.1:{puerto}/") as r:
        for h in ("Server", "X-Powered-By"):
            print(f"{h}: {r.headers.get(h)}")
    srv.shutdown()
```

```bash
python3 servidor.py
```

```salida
Server: DemoHTTP/1.4.2 
X-Powered-By: PHP/7.2.0
```

El servidor anuncia su versión en dos cabeceras: `Server` y `X-Powered-By`. Con eso, un atacante ya sabe qué fallos buscar.

**Ejemplo 2 · El auditor que marca cada fuga**

`auditor.py`

```python
import urllib.request
from servidor import arrancar, Fuga

SOSPECHOSAS = ("Server", "X-Powered-By", "X-AspNet-Version")

def auditar(cabeceras):
    fugas = 0
    for nombre in SOSPECHOSAS:
        valor = cabeceras.get(nombre)
        # Buscar dígitos detecta números de versión que revelan la pila tecnológica
        if valor and any(c.isdigit() for c in valor):
            print(f"[FUGA] {nombre}: {valor} -> oculta la versión")
            fugas += 1
    print(f"total de fugas: {fugas}")
    return fugas

if __name__ == "__main__":
    srv, puerto = arrancar(Fuga)
    with urllib.request.urlopen(f"http://127.0.0.1:{puerto}/") as r:
        auditar(r.headers)
    srv.shutdown()
```

```bash
python3 auditor.py
```

```salida
[FUGA] Server: DemoHTTP/1.4.2  -> oculta la versión
[FUGA] X-Powered-By: PHP/7.2.0 -> oculta la versión
total de fugas: 2
```

El auditor revisa las cabeceras sospechosas y marca las dos que llevan números de versión. Automatizar la revisión evita que se te escape una.

**Ejemplo 3 · Rompe y comprueba: un servidor endurecido**

`servidor_seguro.py`

```python
import http.server, urllib.request
from servidor import arrancar

class Discreto(http.server.BaseHTTPRequestHandler):
    # Ocultar versiones reduce fugas en reconocimiento, pero no sustituye actualizar
    server_version = ""
    sys_version = ""
    def version_string(self): return "servidor"
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(b"Portal Lab")
    def log_message(self, *a): pass

if __name__ == "__main__":
    from auditor import auditar
    srv, puerto = arrancar(Discreto)
    with urllib.request.urlopen(f"http://127.0.0.1:{puerto}/") as r:
        auditar(r.headers)
    srv.shutdown()
```

```bash
python3 servidor_seguro.py
```

```salida
total de fugas: 0
```

El servidor endurecido no anuncia versiones, así que el auditor reporta `total de fugas: 0`. El mismo auditor, sobre un objetivo bien configurado, no encuentra nada que delatar.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `total de fugas: 0`.

**Si no ves eso:** si Python no encuentra `servidor`, revisa que los tres archivos están en la misma carpeta. Si el Ejemplo 3 reporta fugas, confirma que `version_string` devuelve un texto sin números y que `server_version` está vacío.

### Tema 2: Enumeración DNS y correo suplantable · Aplicación · 40 min

#### Explicación

El DNS es la guía telefónica de un dominio. Mal configurado, deja la puerta abierta a que cualquiera envíe correo haciéndose pasar por la empresa.

**Para qué sirve:** leer los registros DNS de un dominio para saber a qué IP apunta, por dónde entra su correo y, sobre todo, si está protegido contra suplantación.

**Cómo se hace:** se consultan los tipos de registro clave (A, MX, NS, TXT) y se revisan los TXT que controlan el correo: SPF dice qué servidores pueden enviar en nombre del dominio, y DMARC dice qué hacer con el correo que no pasa SPF. Aquí se audita una zona de ejemplo guardada en un archivo, para no depender de un dominio real.

**Por qué funciona:** sin un registro DMARC, un atacante puede enviar correo que aparenta venir del dominio y muchos servidores lo aceptan. Detectar su ausencia es un hallazgo real de auditoría, y arreglarlo es una línea de DNS.

#### Ejemplos

```animacion
ciber6-dns
```

**Ejemplo 1 · Los registros de una zona**

`zona-ejemplo.txt`

```text
@       A       203.0.113.10
@       A       203.0.113.11
@       MX      10 mail.ejemplo.com
@       NS      ns1.ejemplo.com
@       NS      ns2.ejemplo.com
@       TXT     v=spf1 include:_spf.ejemplo.com -all
```

`dns_audit.py`

```python
import sys

def leer(ruta):
    registros = []
    with open(ruta) as f:
        for linea in f:
            partes = linea.split(None, 2)
            if len(partes) == 3:
                registros.append((partes[0], partes[1], partes[2].strip()))
    return registros

def resumen(registros):
    for tipo in ("A", "MX", "NS"):
        cuantos = sum(1 for _, t, _ in registros if t == tipo)
        print(f"{tipo}: {cuantos}")

def correo(registros):
    txt = [v for n, t, v in registros if t == "TXT"]
    spf = any(v.startswith("v=spf1") for v in txt)
    # Sin DMARC válido, terceros pueden suplantar el dominio por correo sin política de rechazo
    dmarc = any(n == "_dmarc" and v.startswith("v=DMARC1") for n, t, v in registros)
    print("SPF:", "presente" if spf else "ausente")
    if dmarc:
        print("DMARC: presente")
    else:
        print("[HALLAZGO] DMARC ausente -> el dominio es suplantable por correo")

if __name__ == "__main__":
    r = leer("zona-ejemplo.txt")
    resumen(r)
    correo(r)
```

```bash
python3 dns_audit.py
```

```salida
A: 2
MX: 1
NS: 2
SPF: presente
[HALLAZGO] DMARC ausente -> el dominio es suplantable por correo
```

La auditoría cuenta los registros por tipo y revisa el correo: hay SPF, pero no hay DMARC, así que marca el dominio como suplantable.

**Ejemplo 2 · Rompe y comprueba: añadir DMARC cierra el hallazgo**

`zona-ejemplo.txt`

```text
@       A       203.0.113.10
@       A       203.0.113.11
@       MX      10 mail.ejemplo.com
@       NS      ns1.ejemplo.com
@       NS      ns2.ejemplo.com
@       TXT     v=spf1 include:_spf.ejemplo.com -all
_dmarc  TXT     v=DMARC1; p=quarantine; rua=mailto:dmarc@ejemplo.com
```

```bash
python3 dns_audit.py
```

```salida
A: 2
MX: 1
NS: 2
SPF: presente
DMARC: presente
```

Con el registro DMARC añadido, el mismo auditor ya no reporta el hallazgo: el dominio deja de ser suplantable. Restaura la zona del Ejemplo 1 para conservar el caso vulnerable de práctica.

#### Comprueba que funciona

1. Observa que el hallazgo describe el riesgo real: correo suplantable.
2. Rompe y comprueba: ejecuta el Ejemplo 2. Debes ver: `DMARC: presente` y ningún hallazgo.

**Si no ves eso:** si `dns_audit.py` no cuenta bien, revisa que las columnas de la zona están separadas por espacios o tabulaciones y que cada línea tiene nombre, tipo y valor. Si el DMARC no se detecta, comprueba que su nombre es exactamente `_dmarc`.

### Tema 3: Mapa de superficie de ataque · Aplicación · 35 min

#### Explicación

Antes de escanear a fondo conviene saber qué rutas expone un servicio. Una ruta olvidada (`/backup`, `/admin`) suele ser la puerta por la que entra un atacante.

**Para qué sirve:** recorrer una lista de rutas conocidas, anotar cuáles responden y marcar las sensibles que no deberían estar abiertas.

**Cómo se hace:** un rastreador pide cada ruta de una lista, guarda el código de respuesta y arma un inventario. Las rutas sensibles que responden con 200 se marcan como hallazgo.

**Por qué funciona:** el mapa de superficie es la base de todo lo que viene después: no se puede proteger ni atacar lo que no se sabe que existe. Convertirlo en un inventario con prioridades hace que el escaneo posterior vaya directo a lo que importa.

#### Ejemplos

```animacion
ciber6-superficie
```

**Ejemplo 1 · Un servicio con varias rutas**

`rutas.py`

```python
import http.server, socketserver, threading, urllib.request

RUTAS = {"/": 200, "/login": 200, "/api/estado": 200, "/backup": 200, "/admin": 403}
LISTA = ["/", "/login", "/api/estado", "/backup", "/admin", "/secreto"]

class App(http.server.BaseHTTPRequestHandler):
    server_version = ""; sys_version = ""
    def do_GET(self):
        self.send_response(RUTAS.get(self.path, 404))
        self.end_headers()
        self.wfile.write(b"ok")
    def log_message(self, *a): pass

def arrancar():
    srv = socketserver.TCPServer(("127.0.0.1", 0), App)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

def probar(puerto, ruta):
    try:
        return urllib.request.urlopen(f"http://127.0.0.1:{puerto}{ruta}").status
    except urllib.error.HTTPError as e:
        # Conservar 403/404 revela si una ruta existe aunque deniegue el acceso
        return e.code

if __name__ == "__main__":
    srv, puerto = arrancar()
    for ruta in LISTA:
        print(f"{probar(puerto, ruta)} {ruta}")
    srv.shutdown()
```

```bash
python3 rutas.py
```

```salida
200 /
200 /login
200 /api/estado
200 /backup
403 /admin
404 /secreto
```

Cada ruta responde con su código: las que existen dan 200, `/admin` está protegida con 403 y `/secreto` no existe (404). Ese es el mapa en bruto.

**Ejemplo 2 · El inventario que marca lo sensible**

`inventario.py`

```python
import urllib.error
from rutas import arrancar, probar, LISTA

SENSIBLES = {"/backup", "/admin", "/.git", "/config"}

def inventario(puerto):
    hallazgos = 0
    for ruta in LISTA:
        # Solo se alertan rutas sensibles con 200 porque implican exposición sin autenticación
        if probar(puerto, ruta) == 200:
            marca = "  <- SENSIBLE EXPUESTA" if ruta in SENSIBLES else ""
            if marca:
                hallazgos += 1
            print(f"activo: {ruta} (200){marca}")
    print(f"rutas sensibles expuestas: {hallazgos}")

if __name__ == "__main__":
    srv, puerto = arrancar()
    inventario(puerto)
    srv.shutdown()
```

```bash
python3 inventario.py
```

```salida
activo: / (200)
activo: /login (200)
activo: /api/estado (200)
activo: /backup (200)  <- SENSIBLE EXPUESTA
rutas sensibles expuestas: 1
```

El inventario lista solo las rutas que responden y marca `/backup` como ruta sensible expuesta: ese es el primer objetivo a cerrar.

**Ejemplo 3 · Rompe y comprueba: proteger la ruta sensible**

`rutas.py`

```python
import http.server, socketserver, threading, urllib.request

# 403 cierra el acceso directo a /backup, aunque lo ideal es sacarlo de la raíz web
RUTAS = {"/": 200, "/login": 200, "/api/estado": 200, "/backup": 403, "/admin": 403}
LISTA = ["/", "/login", "/api/estado", "/backup", "/admin", "/secreto"]

class App(http.server.BaseHTTPRequestHandler):
    server_version = ""; sys_version = ""
    def do_GET(self):
        self.send_response(RUTAS.get(self.path, 404))
        self.end_headers()
        self.wfile.write(b"ok")
    def log_message(self, *a): pass

def arrancar():
    srv = socketserver.TCPServer(("127.0.0.1", 0), App)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

def probar(puerto, ruta):
    try:
        return urllib.request.urlopen(f"http://127.0.0.1:{puerto}{ruta}").status
    except urllib.error.HTTPError as e:
        return e.code
```

```bash
python3 inventario.py
```

```salida
activo: / (200)
activo: /login (200)
activo: /api/estado (200)
rutas sensibles expuestas: 0
```

Al cambiar `/backup` a 403 en el servidor, el mismo inventario deja de marcar rutas sensibles: `rutas sensibles expuestas: 0`. Un hallazgo cerrado es una puerta menos. Restaura la versión del Ejemplo 1 para conservar el caso de práctica.

#### Comprueba que funciona

1. Rompe y comprueba: cambia `/backup` a `403` en `rutas.py` y ejecuta el Ejemplo 3. Debes ver: `rutas sensibles expuestas: 0`.

**Si no ves eso:** si todos los códigos son 404, revisa que las rutas de `RUTAS` empiezan por `/`. Si `inventario.py` no importa `rutas`, confirma que ambos archivos están en la misma carpeta.

**Para ir más allá:** [OWASP: cabeceras seguras](https://owasp.org/www-project-secure-headers/) · [SPF, DKIM y DMARC explicados](https://www.cloudflare.com/learning/dns/dns-records/dns-dmarc-record/) · [crt.sh, transparencia de certificados](https://crt.sh/) · [Guía de reconocimiento de la OWASP WSTG](https://owasp.org/www-project-web-security-testing-guide/)

### Tema 4: Proxy de intercepción HTTP y auditoría con Burp Suite en laboratorio propio · Aplicación · 40 min

#### Explicación

Un **proxy de intercepción** como Burp Suite (Proxy y Repeater) se coloca entre tu navegador y una aplicación de tu propio laboratorio (`127.0.0.1`) para ver y reenviar peticiones HTTP sin pasar por las validaciones del formulario.

En auditoría defensiva sirve para demostrar que nunca debe confiarse en campos que llegan del cliente (como precios, roles o descuentos) y verificar que el servidor rechaza cualquier parámetro manipulado.

#### Ejemplos

```animacion
ciber6-burp
```

Burp Suite Community requiere entorno gráfico para interceptar el navegador; este laboratorio reproduce el mismo ciclo de Burp Repeater contra una tienda local en `127.0.0.1` en dos versiones: `/v1/comprar` confía en `descuento` y `/v2/comprar` lo rechaza.

`burp_proxy_lab.py`

```python
import http.server, json, threading, urllib.request, urllib.error

class TiendaHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        datos = json.loads(self.rfile.read(n))
        precio = 100
        if self.path == "/v1/comprar":
            total = max(0, precio - int(datos.get("descuento", 0)))
            self._resp(200, {"total": total})
        elif self.path == "/v2/comprar":
            if "descuento" in datos:
                self._resp(400, {"error": "descuento no aceptado desde cliente"})
            else:
                self._resp(200, {"total": precio})
    def _resp(self, code, body):
        raw = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(raw)

srv = http.server.HTTPServer(("127.0.0.1", 0), TiendaHandler)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

def repeater(ruta, payload):
    req = urllib.request.Request(
        f"http://127.0.0.1:{port}{ruta}",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()

print("v1 manipulado:", *repeater("/v1/comprar", {"producto": "curso", "descuento": 90}))
print("v2 manipulado:", *repeater("/v2/comprar", {"producto": "curso", "descuento": 90}))
print("v2 legitimo:", *repeater("/v2/comprar", {"producto": "curso"}))
srv.shutdown()
```

```bash
python3 burp_proxy_lab.py
```

```salida
v1 manipulado: 200 {"total": 10}
v2 manipulado: 400 {"error": "descuento no aceptado desde cliente"}
v2 legitimo: 200 {"total": 100}
```

#### Comprueba que funciona

1. Ejecuta `python3 burp_proxy_lab.py` y verifica que `v1` acepta el descuento manipulado (`10`) mientras `v2` devuelve `400`.
2. **Rompe y comprueba · 2 min:** cambia `{"producto": "curso"}` en la última línea a `{"producto": "curso", "descuento": 5}` y vuelve a ejecutar. Incluso un descuento pequeño debe responder `400`.

**Si no ves eso:** asegúrate de usar `127.0.0.1` y puerto `0` (el sistema asigna uno libre automáticamente).

### Tema 5: Phishing defensivo: análisis de cabeceras, SPF/DKIM/DMARC y detección · Aplicación · 35 min

#### Explicación

El **phishing** busca engañar a personas con correos que imitan a un remitente legítimo. Como defensor, nunca haces clic en el enlace ni abres adjuntos: primero inspeccionas las cabeceras crudas del correo.

Tres comprobaciones rápidas revelan la mayoría de los intentos: comparar el dominio visible (`From`) contra el sobre real (`Return-Path`), leer el resultado de `SPF`, `DKIM` y `DMARC` en `Authentication-Results`, y verificar si el dominio real de los enlaces coincide con el remitente.

#### Ejemplos

```animacion
ciber6-phishing
```

`analizar_correo.py`

```python
from email.parser import Parser
import re

CORREO_SOSPECHOSO = """From: Soporte Banco <soporte@banco-ejemplo.com>
Return-Path: <envios@promociones-externas.invalid>
Authentication-Results: mx.local; spf=fail; dkim=none; dmarc=fail
Subject: URGENTE: verifica tu cuenta hoy

Haz clic en http://banco-ejemplo.com.acceso-rapido.invalid/login
"""

CORREO_LIMPIO = """From: Avisos <avisos@banco-ejemplo.com>
Return-Path: <avisos@banco-ejemplo.com>
Authentication-Results: mx.local; spf=pass; dkim=pass; dmarc=pass
Subject: Estado de cuenta mensual

Consulta tu portal en https://banco-ejemplo.com/resumen
"""

def dominio(cabecera):
    m = re.search(r"@([a-z0-9.-]+)", cabecera.lower())
    return m.group(1) if m else ""

def auditar(crudo):
    msg = Parser().parsestr(crudo)
    senales = []
    d_from, d_ret = dominio(msg["From"]), dominio(msg["Return-Path"])
    if d_from != d_ret:
        senales.append(f"From ({d_from}) != Return-Path ({d_ret})")
    auth = msg["Authentication-Results"].lower()
    if "spf=fail" in auth or "dmarc=fail" in auth:
        senales.append("SPF/DMARC fallido")
    cuerpo = msg.get_payload()
    for url in re.findall(r"https?://([^/\s]+)", cuerpo):
        if not url.endswith(d_from):
            senales.append(f"enlace externo: {url}")
    estado = "PHISHING" if senales else "LIMPIO"
    return f"VEREDICTO: {estado} ({len(senales)} senales)" + ("" if not senales else " -> " + "; ".join(senales))

print("Caso 1:", auditar(CORREO_SOSPECHOSO))
print("Caso 2:", auditar(CORREO_LIMPIO))
```

```bash
python3 analizar_correo.py
```

```salida
Caso 1: VEREDICTO: PHISHING (3 senales) -> From (banco-ejemplo.com) != Return-Path (promociones-externas.invalid); SPF/DMARC fallido; enlace externo: banco-ejemplo.com.acceso-rapido.invalid
Caso 2: VEREDICTO: LIMPIO (0 senales)
```

#### Comprueba que funciona

1. Ejecuta `python3 analizar_correo.py` y confirma las 3 señales en el Caso 1 y `LIMPIO (0 senales)` en el Caso 2.
2. **Rompe y comprueba · 2 min:** cambia `dmarc=pass` por `dmarc=fail` en `CORREO_LIMPIO` y vuelve a ejecutar. El Caso 2 debe pasar a `VEREDICTO: PHISHING (1 senales)`.

**Si no ves eso:** revisa que la línea en blanco entre las cabeceras y el cuerpo del correo se conserve intacta, pues así separa RFC 5322 ambos bloques.

## Autoevaluación del capítulo

```practica
id: cy6-pasivo
pregunta: El reconocimiento PASIVO (OSINT) se diferencia del activo en que...
opciones:
- Es más rápido
- [x] No toca directamente los sistemas del objetivo; usa fuentes públicas
- Usa Nmap
- Requiere credenciales
pista: Pasivo = no dejas huella en el objetivo.
paso: El activo envía paquetes al objetivo (deja rastro).
paso: El pasivo recopila de fuentes públicas sin tocar sus sistemas.
```

```practica
id: cy6-superficie
pregunta: La "superficie de ataque" es...
opciones:
- El informe final
- [x] El conjunto de puntos expuestos (servicios, dominios, puertos) por donde se podría entrar
- Un tipo de malware
- Una contraseña
pista: Todo lo que da hacia afuera.
paso: Cada servicio o dominio expuesto es una posible vía de entrada.
paso: La suma de todos ellos es la superficie de ataque.
```
