# Módulo 2: La web por dentro: peticiones HTTP, cookies, sesiones, APIs y bases de datos
**Vienes de:** [Módulo 1: Redes para ciberseguridad: IP, MAC, DNS, puertos, TCP/UDP y HTTP/HTTPS](/curso/ciberseguridad/1).

**Sigues con:** [Módulo 3: Python para ciberseguridad: tu primera caja de herramientas](/curso/ciberseguridad/3).

## Objetivos de aprendizaje
- Leer e inspeccionar peticiones y respuestas HTTP crudas (métodos, rutas, cabeceras y códigos de estado).
- Comprender cómo funcionan cookies y sesiones y qué protege cada bandera (`HttpOnly`, `Secure`, `SameSite`).
- Identificar la frontera de confianza entre navegador, servidor API y base de datos.

## Aprende construyendo

### Tema 1: Anatomía de HTTP, cabeceras de seguridad y frontera de confianza · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Quien solo usa el navegador no ve los encabezados ocultos, redirecciones ni parámetros que manipula cualquier herramienta de auditoría.

**Modelo mental:** HTTP es un intercambio de cartas de texto plano: una **petición** (`GET /perfil HTTP/1.1` + cabeceras) y una **respuesta** (`200 OK` + cabeceras + cuerpo HTML o JSON).

#### Cómo funciona

Todo lo que llega en la petición HTTP (URL, cabeceras `User-Agent`, `Cookie`, cuerpo JSON) está bajo control total del cliente. Por eso la seguridad real siempre se aplica en el **servidor**, que además instruye al navegador mediante cabeceras defensivas (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`).

```mermaid
flowchart LR
  Cli["Cliente (controlable por atacante)"] -->|"GET /api/saldo + Cookie"| Srv["Servidor (frontera de confianza)"]
  Srv -->|"Consulta parametrizada"| DB[("Base de datos")]
  Srv -->|"200 OK + CSP + HSTS"| Cli
```

| Cabecera de respuesta | Qué protege |
|---|---|
| `Strict-Transport-Security` (HSTS) | Fuerza al navegador a usar solo HTTPS |
| `Content-Security-Policy` (CSP) | Limita orígenes de scripts para frenar XSS |
| `X-Content-Type-Options: nosniff` | Evita que el navegador adivine tipos MIME peligrosos |
| `Set-Cookie: ...; HttpOnly; Secure; SameSite=Lax` | Bloquea robo de cookie por JS, tránsito HTTP y CSRF básico |

> **Trampa común:** Olvidar la bandera `Secure` en cookies de sesión: si el usuario cae en una petición HTTP sin cifrar, la cookie viaja en texto claro.

#### Conceptos clave
- **HttpOnly:** Atributo de cookie que impide su lectura desde `document.cookie` en JavaScript.
- **Frontera de confianza:** Límite arquitectónico donde los datos que entran dejan de considerarse confiables y deben validarse.

#### Míralo en vivo

```animacion
ciber2-http
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea un servidor y cliente HTTP local en `src/mini_http_lab.py` para inspeccionar cabeceras reales:**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > src/mini_http_lab.py
import http.server, threading, urllib.request

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Set-Cookie", "sid=abc123; HttpOnly; Secure; SameSite=Lax")
        self.end_headers()
        self.wfile.write(b'{"estado":"ok","lab":"aurora-cyber"}')
    def log_message(self, *args): pass

srv = http.server.HTTPServer(("127.0.0.1", 0), Handler)
port = srv.server_address[1]
threading.Thread(target=srv.handle_request, daemon=True).start()

with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/salud") as r:
    print("Status:", r.status)
    for k, v in r.headers.items():
        print(f"  {k}: {v}")
    print("Body:", r.read().decode())
EOF
python3 src/mini_http_lab.py
```

#### Ejercicio verificable 1

Ejecuta `python3 src/mini_http_lab.py` y verifica qué tres banderas defensivas incluye la cabecera `Set-Cookie`.

**Respuesta esperada:** `HttpOnly`, `Secure` y `SameSite=Lax`.

</details>

### Tema 2: Ejercicios prácticos Red Team / Blue Team · Aplicación · 25 min

## Bibliografía recomendada para profundizar
- **Seguridad en aplicaciones Web Java** — Cap. 1–2 (Protocolo HTTP, sesiones y superficie de ataque web).
- **El Libro Blanco del Hacker (2ª ed.)** — Pablo Gutiérrez Salazar, Cap. 6 (Arquitectura y seguridad web).

#### Míralo en vivo

```animacion
ciber2-headers
```

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: cy2-httponly
pregunta: ¿Qué atributo de una cookie impide que JavaScript la lea y mitiga el robo por XSS?
opciones:
- Secure
- SameSite
- [x] HttpOnly
- Path
pista: Bloquea el acceso desde document.cookie.
paso: Secure la limita a HTTPS y SameSite al mismo sitio, pero no la ocultan de JS.
paso: HttpOnly impide que el JavaScript de la página lea la cookie.
```
