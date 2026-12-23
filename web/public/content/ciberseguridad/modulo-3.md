# Módulo 3: Python para ciberseguridad: tu primera caja de herramientas
**Vienes de:** [Módulo 2: La web por dentro: peticiones HTTP, cookies, sesiones, APIs y bases de datos](/curso/ciberseguridad/2).

**Sigues con:** [Módulo 4: Criptografía aplicada: hashes SHA-256, cifrado simétrico/asimétrico y firmas](/curso/ciberseguridad/4).

## Objetivos de aprendizaje
- Aplicar variables, condicionales, bucles, diccionarios y funciones en scripts reales de auditoría.
- Construir un comprobador de puertos TCP local con `socket` y timeout controlado.
- Crear un auditor automático de cabeceras HTTP de seguridad reutilizable.

## Aprende construyendo

### Tema 1: Automatizar auditorías: comprobador TCP y auditor de cabeceras HTTP · Básico · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Comprobar manualmente 15 servicios o 20 cabeceras HTTP en cada despliegue es lento y propenso a olvidos.

**Modelo mental:** Un script en Python es una lista de verificación que **nunca se cansa**: recibe un objetivo autorizado, prueba una hipótesis y te entrega evidencia limpia en segundos.

#### Cómo funciona

Usando solo la librería estándar (`socket`, `urllib.request`, `http.server`), puedes comprobar puertos abiertos en `127.0.0.1` usando `connect_ex()` con un `timeout` corto, e inspeccionar qué cabeceras defensivas faltan en una aplicación web local.

```mermaid
flowchart LR
  List["Lista de puertos / URLs locales"] --> Loop["Bucle Python con timeout"]
  Loop -->|"connect_ex == 0"| Open["Registrar puerto abierto"]
  Loop -->|"Cabeceras faltantes"| Warn["Reportar hallazgo defensivo"]
```

> **Trampa común:** Olvidar cerrar sockets (no usar `with socket.socket() as s:`), agotando descriptores de archivo al escanear rangos grandes.

#### Conceptos clave
- **connect_ex():** Método de `socket` en Python que devuelve `0` si la conexión TCP tuvo éxito en lugar de lanzar excepción.
- **Timeout:** Tiempo máximo de espera antes de cancelar un intento de conexión para evitar bloqueos.

#### Míralo en vivo

```animacion
ciber3-audit
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea `src/port_and_header_audit.py` (levanta un mini servicio temporal y lo audita):**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > src/port_and_header_audit.py
import http.server, socket, threading, urllib.request

class DemoApp(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(b"OK")
    def log_message(self, *args): pass

srv = http.server.HTTPServer(("127.0.0.1", 0), DemoApp)
puerto_demo = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

def check_port(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex((host, port)) == 0

for p in [puerto_demo, puerto_demo + 1]:
    print(f"Puerto {p}: {'ABIERTO' if check_port('127.0.0.1', p) else 'CERRADO'}")

requeridas = ["Strict-Transport-Security", "Content-Security-Policy", "X-Content-Type-Options"]
with urllib.request.urlopen(f"http://127.0.0.1:{puerto_demo}/") as r:
    presentes = {k.lower() for k in r.headers.keys()}
    for h in requeridas:
        estado = "PRESENTE" if h.lower() in presentes else "FALTA"
        print(f"  Cabecera {h:27s}: {estado}")
srv.shutdown()
EOF
python3 src/port_and_header_audit.py
```

#### Ejercicio verificable 1

Al ejecutar `python3 src/port_and_header_audit.py`, ¿cuáles dos cabeceras reporta como `FALTA` y por qué conviene añadirlas en producción?

**Respuesta esperada:** Reporta como `FALTA` a `Strict-Transport-Security` (protege contra downgrade a HTTP) y `Content-Security-Policy` (mitiga ejecución de scripts XSS).

</details>

### Tema 2: Ejercicios prácticos Red Team / Blue Team · Aplicación · 25 min

## Bibliografía recomendada para profundizar
- **Hacking ético con herramientas Python** — José Manuel Ortega Candel, Cap. 1–3 (Sockets, HTTP y automatización).
- **Black Hat Python** — Justin Seitz (Conceptos de networking con sockets estándar).

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: cy3-requests
pregunta: En Python, ¿qué librería se usa habitualmente para hacer peticiones HTTP de forma sencilla?
opciones:
- os
- [x] requests
- re
- sys
pista: Su método estrella es requests.get(url).
paso: os, re y sys no hablan HTTP.
paso: requests envía GET/POST y lee la respuesta en pocas líneas.
```
