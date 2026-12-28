# Módulo 15: OWASP Top 10 en profundidad
**Vienes de:** [Módulo 14: Hardening, defensa en profundidad, Zero Trust y auditoría con Lynis](/curso/ciberseguridad/14).

**Sigues con:** [Módulo 16: Seguridad en la nube y en contenedores](/curso/ciberseguridad/16).

**Objetivo:** auditar una API propia con el OWASP Top 10 de 2025. Encontrarás y corregirás un acceso indebido, una inyección, un script incrustado, una dependencia alterada y un error que dejaba la puerta abierta. Cada corrección queda protegida por una prueba.

**Punto de partida:** Python 3 (Módulo 0). Todo se crea en la subcarpeta `owasp` de `~/labs/ciberseguridad/aurora-cyber` y corre en `127.0.0.1`.

**Para practicar:** la misma API en dos versiones, `insegura` y `segura`, y un auditor que las compara.

## Aprende construyendo

### Tema 1: La lista vigente y cómo auditar con ella · Integración · 40 min

#### Explicación

El **OWASP Top 10** es la lista de referencia de los riesgos más importantes en aplicaciones web. La edición vigente es la de **2025** y reemplaza a la de 2021.

**Para qué sirve:** revisar con método y no por intuición. También da un idioma común: `A01:2025` significa lo mismo para quien audita, quien programa y quien dirige.

**Cómo se hace:** se recorre categoría por categoría y se hace una pregunta concreta sobre la aplicación. La respuesta debe ser una prueba que se pueda repetir, no una opinión.

**Por qué funciona:** agrupa los fallos por su **causa**, así que corregir la causa cierra muchos a la vez. No es una lista completa: es el mínimo. Una aplicación puede pasarla y seguir teniendo problemas propios de su negocio.

#### Ejemplos

```animacion
ciber15-auditoria
```

| Código | Categoría | Pregunta para auditar |
|---|---|---|
| **A01** | Control de acceso roto (incluye SSRF) | ¿El servidor comprueba el permiso sobre **este** recurso? |
| **A02** | Mala configuración de seguridad | ¿Quedó activo el modo de depuración o una clave por defecto? |
| **A03** | Fallos en la cadena de suministro de software | ¿Sabes qué instalas y compruebas que no cambió? |
| **A04** | Fallos criptográficos | ¿Los datos sensibles van y se guardan protegidos? |
| **A05** | Inyección (SQL, XSS, comandos) | ¿La entrada viaja separada de las instrucciones? |
| **A06** | Diseño inseguro | ¿Se pensó en el abuso antes de programar? |
| **A07** | Fallos de autenticación | ¿Hay límite de intentos y segundo factor? |
| **A08** | Fallos de integridad de software o datos | ¿Se verifica lo que se recibe antes de usarlo? |
| **A09** | Fallos de registro y alertas | ¿Alguien se entera cuando esto falla? |
| **A10** | Mal manejo de condiciones excepcionales | Si algo se rompe, ¿queda cerrado o abierto? |

> **Si vienes de la edición 2021:** Inyección pasó de A03 a A05, Fallos criptográficos de A02 a A04 y Mala configuración de A05 a A02. Escribe siempre el año, por ejemplo `A05:2025`.

**Ejemplo 1 · La API que vas a auditar**

`owasp/api.py`

<details>
<summary>Red de seguridad: ver código completo (69 líneas)</summary>

```python
"""API de facturas de laboratorio. Uso: python3 api.py <puerto> <insegura|segura>"""
import html, json, sqlite3, sys, traceback, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SEGURA = sys.argv[2] == "segura"
bd = sqlite3.connect(":memory:", check_same_thread=False)
bd.executescript("""
CREATE TABLE facturas (id INTEGER PRIMARY KEY, dueno TEXT, concepto TEXT, total INTEGER);
INSERT INTO facturas VALUES (1,'ana','teclado',180000),(2,'luis','monitor',950000),(3,'luis','silla',420000);
""")
FICHAS = {"ficha-ana": "ana", "ficha-luis": "luis"}      # sesiones ya iniciadas

def tiene_deuda(usuario):
    raise ConnectionError("el servicio de cartera no responde")   # dependencia externa caída

class API(BaseHTTPRequestHandler):
    def enviar(self, codigo, texto, tipo="application/json"):
        self.send_response(codigo)
        self.send_header("Content-Type", tipo + "; charset=utf-8")
        if SEGURA and tipo == "text/html":
            self.send_header("Content-Security-Policy", "default-src 'none'")   # segunda capa contra XSS
        self.end_headers()
        self.wfile.write(texto.encode() + b"\n")

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        parametros = dict(urllib.parse.parse_qsl(url.query))
        usuario = FICHAS.get(self.headers.get("Authorization", ""))
        if not usuario:
            return self.enviar(401, '{"error": "identifícate"}')
        try:
            self.atender(url.path, parametros, usuario)
        except Exception as error:
            if SEGURA:                      # A02 y A10: detalle al registro interno, mensaje neutro afuera
                print("ERROR", type(error).__name__, file=sys.stderr)
                self.enviar(500, '{"error": "algo falló, inténtalo más tarde"}')
            else:
                self.enviar(500, traceback.format_exc(), "text/plain")

    def atender(self, ruta, parametros, usuario):
        if ruta.startswith("/facturas/"):   # A01: ¿de quién es la factura?
            numero = ruta.rsplit("/", 1)[1]
            if SEGURA:
                fila = bd.execute("SELECT * FROM facturas WHERE id = ? AND dueno = ?", (numero, usuario)).fetchone()
            else:
                fila = bd.execute("SELECT * FROM facturas WHERE id = ?", (numero,)).fetchone()
            return self.enviar(200, json.dumps(fila)) if fila else self.enviar(404, '{"error": "no existe"}')
        if ruta == "/buscar":               # A05: texto del usuario dentro de una consulta
            texto = parametros.get("q", "")
            if SEGURA:
                filas = bd.execute("SELECT id, concepto FROM facturas WHERE dueno = ? AND concepto LIKE ?",
                                   (usuario, f"%{texto}%")).fetchall()
            else:
                filas = bd.execute(f"SELECT id, concepto FROM facturas WHERE dueno = '{usuario}' AND concepto LIKE '%{texto}%'").fetchall()
            return self.enviar(200, json.dumps(filas))
        if ruta == "/saludo":               # A05: texto del usuario dentro de una página
            nombre = parametros.get("nombre", "")
            return self.enviar(200, f"<p>Hola, {html.escape(nombre) if SEGURA else nombre}</p>", "text/html")
        if ruta == "/credito":              # A10: ¿qué se decide cuando algo falla?
            try:
                aprobado = not tiene_deuda(usuario)
            except ConnectionError:
                aprobado = not SEGURA       # FALLO en la insegura: si no se pudo comprobar, aprueba
            return self.enviar(200 if aprobado else 503, json.dumps({"aprobado": aprobado}))
        self.enviar(404, '{"error": "no existe"}')

    def log_message(self, *args): pass

ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), API).serve_forever()
```

</details>

```bash
cd owasp && mkdir -p informes
pkill -f 'api.py 80' ; sleep 0.5
(python3 api.py 8051 insegura > /dev/null 2>&1 &) ; (python3 api.py 8052 segura > /dev/null 2> informes/errores.log &) ; sleep 1
for p in 8051 8052; do curl -s -H 'Authorization: ficha-ana' http://127.0.0.1:$p/facturas/1; done
```

```salida
[1, "ana", "teclado", 180000]
[1, "ana", "teclado", 180000]
```

Usadas como se espera, las dos versiones son idénticas. Por eso las pruebas normales no descubren estos fallos.

**Ejemplo 2 · Un error que cuenta demasiado (A02)**

```bash
curl -s -H 'Authorization: ficha-ana' "http://127.0.0.1:8051/buscar?q='" | grep -E 'sqlite3|line [0-9]+, in atender' | sed -E 's/"[^"]*api.py"/"api.py"/'
curl -s -H 'Authorization: ficha-ana' "http://127.0.0.1:8052/buscar?q='"
```

```salida
  File "api.py", line 54, in atender
sqlite3.OperationalError: unrecognized token: "'"
[]
```

La versión insegura revela el archivo, la línea y el motor de base de datos. Con una comilla, quien explora ya sabe que hay una inyección posible.

#### Comprueba que funciona

1. Recorre la tabla con una aplicación tuya y escribe, por categoría, qué prueba harías. Las que no sepas contestar son por donde conviene empezar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «La lista vigente y cómo auditar con ella», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si `curl` no conecta, arranca `api.py` sin `> /dev/null` para leer el error.

### Tema 2: A01, control de acceso: la factura de otro · Integración · 45 min

#### Explicación

Estar identificado no da derecho a verlo todo. El fallo más frecuente es simple: el servidor comprueba **quién eres** y olvida comprobar **si esto es tuyo**.

**Para qué sirve:** reconocer el caso que encabeza la lista. Se conoce como BOLA o IDOR: basta cambiar un número en la dirección.

**Cómo se hace:** la condición de pertenencia va **dentro** de la consulta: «trae la factura 2 que sea de ana». Si no hay resultado, se contesta 404, sin confirmar siquiera que existe.

**Por qué funciona:** al buscar por número y dueño a la vez, no hay un momento en que el programa tenga en la mano una factura ajena. Revisar después también sirve, hasta el día en que alguien agrega una ruta nueva y lo olvida.

#### Ejemplos

```animacion
ciber15-acceso
```

**Ejemplo 1 · Cambia un número**

```bash
for p in 8051 8052; do for n in 1 2 3; do curl -s -o /dev/null -w "$p factura $n -> %{http_code}\n" -H 'Authorization: ficha-ana' http://127.0.0.1:$p/facturas/$n; done; done
curl -s -H 'Authorization: ficha-ana' http://127.0.0.1:8051/facturas/2
```

```salida
8051 factura 1 -> 200
8051 factura 2 -> 200
8051 factura 3 -> 200
8052 factura 1 -> 200
8052 factura 2 -> 404
8052 factura 3 -> 404
[2, "luis", "monitor", 950000]
```

`ana` lee lo que compró `luis`. No necesitó ninguna herramienta, y en los registros parece una visita normal: por eso estos casos tardan tanto en descubrirse.

**Ejemplo 2 · Un auditor de permisos**

`owasp/auditar_acceso.py`

```python
"""auditar_acceso.py <puerto>: cada usuario pide todas las facturas y se compara con lo que le corresponde."""
import sys, urllib.error, urllib.request

ESPERADO = {("ana", 1), ("luis", 2), ("luis", 3)}        # quién DEBE ver qué: sale del negocio, no del código
fallos = 0
for usuario in ("ana", "luis"):
    for numero in (1, 2, 3):
        p = urllib.request.Request(f"http://127.0.0.1:{sys.argv[1]}/facturas/{numero}", headers={"Authorization": f"ficha-{usuario}"})
        try:
            pudo = urllib.request.urlopen(p).status == 200
        except urllib.error.HTTPError:
            pudo = False
        if pudo != ((usuario, numero) in ESPERADO):
            fallos += 1
            print(f"FALLA: {usuario} {'ve' if pudo else 'no ve'} la factura {numero}")
print(f"{6 - fallos} de 6 combinaciones correctas")
sys.exit(bool(fallos))
```

```bash
echo '[insegura]'; python3 auditar_acceso.py 8051
echo '[segura]'; python3 auditar_acceso.py 8052
```

```salida
[insegura]
FALLA: ana ve la factura 2
FALLA: ana ve la factura 3
FALLA: luis ve la factura 1
3 de 6 combinaciones correctas
[segura]
6 de 6 combinaciones correctas
```

La **matriz de permisos** prueba lo permitido y lo prohibido. Se corre en cada cambio y también atrapa el error contrario, el que deja a alguien sin ver lo suyo.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `AND dueno = ?` | Ata el recurso a su dueño | Cambiar el número abre lo ajeno |
| 404 en vez de 403 | No confirma que existe | Permite contar cuántas facturas hay |
| Matriz de permisos | Define lo correcto fuera del código | El error queda escrito en la prueba |
| Números impredecibles (UUID) | Dificultan adivinar | Es un estorbo, no un control |

#### Comprueba que funciona

1. Rompe y comprueba: en la versión segura cambia `dueno = ?` por `dueno <> ?`, reinicia y audita. Fallan las seis: la prueba detecta también que nadie vea lo suyo. Restaura el valor.

**Si no ves eso:** si todo da 401, revisa la cabecera `Authorization`.

### Tema 3: A05, inyección: cuando un dato se vuelve instrucción · Integración · 50 min

#### Explicación

Una **inyección** ocurre cuando el texto del usuario se mezcla con instrucciones. El intérprete no distingue cuál escribiste tú, y obedece.

**Para qué sirve:** entender que SQL, HTML y la consola comparten el mismo fallo, y que se corrige con la misma idea.

**Cómo se hace:** en SQL, con **parámetros**: la consulta va por un lado y los valores por otro. En una página, **escapando** el texto según el lugar donde se escribe, algo que casi todas las plantillas modernas hacen solas.

**Por qué funciona:** separados, el dato nunca llega al intérprete como instrucción. Filtrar palabras «malas» no sirve, porque siempre queda otra forma de escribirlas. Como segunda capa, una **política de contenido** (CSP) le dice al navegador que no ejecute scripts incrustados.

#### Ejemplos

```animacion
ciber15-inyeccion
```

**Ejemplo 1 · La búsqueda que devuelve de más**

```bash
for p in 8051 8052; do echo "[$p]"; curl -s -G -H 'Authorization: ficha-ana' --data-urlencode "q=tecla" http://127.0.0.1:$p/buscar; curl -s -G -H 'Authorization: ficha-ana' --data-urlencode "q=' OR 1=1 --" http://127.0.0.1:$p/buscar; done
```

```salida
[8051]
[[1, "teclado"]]
[[1, "teclado"], [2, "monitor"], [3, "silla"]]
[8052]
[[1, "teclado"]]
[]
```

La búsqueda normal da igual en las dos. Con la comilla, la insegura entrega las facturas de todos: `OR 1=1` siempre se cumple y `--` convierte en comentario el resto de la consulta. La segura buscó ese texto literal y no encontró nada.

**Ejemplo 2 · El mismo fallo en una página**

```bash
for p in 8051 8052; do echo "[$p]"; curl -s -i -G -H 'Authorization: ficha-ana' --data-urlencode 'nombre=<script>alert(1)</script>' http://127.0.0.1:$p/saludo | grep -E '^<p>|Security-Policy' | tr -d '\r'; done
```

```salida
[8051]
<p>Hola, <script>alert(1)</script></p>
[8052]
Content-Security-Policy: default-src 'none'
<p>Hola, &lt;script&gt;alert(1)&lt;/script&gt;</p>
```

En la primera, el navegador recibe una etiqueta `<script>` y la ejecuta con la sesión de quien mira la página. En la segunda recibe `&lt;script&gt;`, que se **ve** como texto y no hace nada.

| Lugar donde escribes | Defensa principal | Error común |
|---|---|---|
| Consulta SQL | Parámetros | Quitar comillas a mano |
| Texto en HTML | Escapar al mostrar | Escapar al guardar y olvidar otra salida |
| Nombre de tabla u orden | Lista permitida | Creer que se puede parametrizar |
| Orden del sistema | Lista de argumentos, sin consola | Concatenar la línea |

#### Comprueba que funciona

1. Rompe y comprueba: en la versión segura quita `html.escape(...)` y deja solo la política CSP. El script vuelve a la página, pero el navegador se niega a ejecutarlo. Esa es la utilidad de tener dos capas. Restaura el valor.

**Si no ves eso:** usa `--data-urlencode` como en el ejemplo; sin él, `curl` corta el texto en el primer espacio.

### Tema 4: A03 y A10, las categorías nuevas · Experto · 50 min

#### Explicación

La edición 2025 agregó dos preguntas que antes se pasaban por alto: ¿puedes confiar en lo que **instalas**? y ¿qué hace tu sistema cuando algo **falla**?

**Para qué sirve:** cubrir fallos que no se ven leyendo tu código. En la **cadena de suministro**, el problema llega dentro de una librería. En las **condiciones excepcionales**, aparece solo el día que un servicio se cae.

**Cómo se hace:** para lo primero, se fija la versión exacta y su **huella**, y el instalador rechaza lo que no coincida. Para lo segundo, se decide de antemano: ante la duda, el control debe **cerrar**.

**Por qué funciona:** la huella convierte «confío en este nombre» en «confío en este archivo exacto». Y fallar cerrado evita que una caída se convierta en un permiso: provocar un error suele ser más fácil que romper un control.

#### Ejemplos

```animacion
ciber15-nuevas
```

**Ejemplo 1 · Una librería que cambió por el camino (A03)**

`owasp/suministro.sh`

```bash
#!/bin/bash
# Construye una librería propia, anota su huella y luego la altera sin cambiar nombre ni versión
set -e
rm -rf paquete entrega && mkdir -p paquete entrega
crear() {
  printf 'def iva(valor):\n    return round(valor * %s)\n' "$1" > paquete/aurora_iva.py
  python3 - <<'EOF'
import zipfile
with zipfile.ZipFile("entrega/aurora_iva-1.0-py3-none-any.whl", "w") as z:
    def poner(nombre, texto):    # fecha fija: el mismo contenido da siempre la misma huella
        z.writestr(zipfile.ZipInfo(nombre, (2026, 1, 1, 0, 0, 0)), texto)
    poner("aurora_iva.py", open("paquete/aurora_iva.py").read())
    d = "aurora_iva-1.0.dist-info/"
    poner(d + "METADATA", "Metadata-Version: 2.1\nName: aurora-iva\nVersion: 1.0\n")
    poner(d + "WHEEL", "Wheel-Version: 1.0\nGenerator: aurora\nRoot-Is-Purelib: true\nTag: py3-none-any\n")
    poner(d + "RECORD", "aurora_iva.py,,\n" + "".join(f"{d}{n},,\n" for n in ("METADATA", "WHEEL", "RECORD")))
EOF
}
crear 0.19
huella=$(python3 -c "import hashlib; print(hashlib.sha256(open('entrega/aurora_iva-1.0-py3-none-any.whl','rb').read()).hexdigest())")
echo "aurora-iva==1.0 --hash=sha256:$huella" > requisitos.txt
[ "$1" = alterada ] && crear 0.91
exit 0
```

```bash
python3 -m venv .venv
bash suministro.sh original
.venv/bin/pip install -q --disable-pip-version-check --no-index --find-links entrega --require-hashes -r requisitos.txt && .venv/bin/python -c "import aurora_iva; print('iva de 1000:', aurora_iva.iva(1000))"
bash suministro.sh alterada
.venv/bin/pip install -q --disable-pip-version-check --no-index --find-links entrega --force-reinstall --require-hashes -r requisitos.txt 2>&1 | grep -oE 'THESE PACKAGES DO NOT MATCH THE HASHES' 
.venv/bin/pip install -q --disable-pip-version-check --no-index --find-links entrega --force-reinstall aurora-iva==1.0 && .venv/bin/python -c "import aurora_iva; print('sin huella, iva de 1000:', aurora_iva.iva(1000))"
```

```salida
iva de 1000: 190
THESE PACKAGES DO NOT MATCH THE HASHES
sin huella, iva de 1000: 910
```

El nombre y la versión no cambiaron. Con la huella, la instalación se detiene. Sin ella, entra el código alterado y nadie recibe un aviso. En proyectos reales, `pip-compile --generate-hashes` o `uv lock` anotan las huellas por ti; en JavaScript lo hace `npm ci` con su archivo de bloqueo.

**Ejemplo 2 · El servicio de cartera se cae (A10)**

```bash
for p in 8051 8052; do curl -s -w " -> %{http_code}\n" -H 'Authorization: ficha-ana' http://127.0.0.1:$p/credito | tr '\n' ' '; echo; done
```

```salida
{"aprobado": true}  -> 200 
{"aprobado": false}  -> 503 
```

La insegura aprueba créditos justo cuando no puede comprobarlos. La segura responde 503: no puede contestar ahora, y lo dice. Fallar cerrado tiene un costo, porque alguien espera, y por eso es una decisión del negocio y no del programador a última hora.

**Ejemplo 3 · Todo junto, en cada cambio**

`owasp/prueba_owasp.py`

```python
"""prueba_owasp.py <puerto>: una comprobación por riesgo. Sale con error si alguna falla."""
import sys, urllib.error, urllib.parse, urllib.request

def pedir(ruta, **parametros):
    url = f"http://127.0.0.1:{sys.argv[1]}{ruta}?{urllib.parse.urlencode(parametros)}"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"Authorization": "ficha-ana"})) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()

# Cada comprobación valida una mitigación OWASP: control de acceso, errores, SQLi, XSS y fallo cerrado (503)
casos = {
    "A01 no muestra facturas ajenas": pedir("/facturas/2")[0] == 404,
    "A02 no revela detalles internos": "Traceback" not in pedir("/buscar", q="'")[1],
    "A05 la búsqueda no se puede inyectar": pedir("/buscar", q="' OR 1=1 --")[1].strip() == "[]",
    "A05 el texto se escapa en la página": "<script>" not in pedir("/saludo", nombre="<script>x</script>")[1],
    "A10 ante un fallo, no aprueba": pedir("/credito")[0] == 503,
}
for nombre, bien in casos.items():
    print("PASA " if bien else "FALLA", nombre)
sys.exit(not all(casos.values()))
```

```bash
echo '[insegura]'; python3 prueba_owasp.py 8051
echo '[segura]'; python3 prueba_owasp.py 8052
pkill -f 'api.py 80'
```

```salida
[insegura]
FALLA A01 no muestra facturas ajenas
FALLA A02 no revela detalles internos
FALLA A05 la búsqueda no se puede inyectar
FALLA A05 el texto se escapa en la página
FALLA A10 ante un fallo, no aprueba
[segura]
PASA  A01 no muestra facturas ajenas
PASA  A02 no revela detalles internos
PASA  A05 la búsqueda no se puede inyectar
PASA  A05 el texto se escapa en la página
PASA  A10 ante un fallo, no aprueba
```

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Huella por dependencia | Fija el archivo exacto | Entra código que nadie revisó |
| Menos dependencias | Reduce de quién dependes | Cada una trae las suyas |
| Fallar cerrado | Un error no concede permisos | Tumbar un servicio abre la puerta |
| Prueba por riesgo | Evita que vuelva | Se corrige y reaparece en seis meses |

#### Comprueba que funciona

1. Rompe y comprueba: en la versión segura cambia `aprobado = not SEGURA` por `aprobado = True`, reinicia y corre la prueba. Solo cae A10. Restaura el valor.

**Si no ves eso:** si `pip` dice que no encuentra el paquete, `suministro.sh` no terminó: ejecútalo solo y lee el error.

**Lo que este laboratorio no cubre:** A06, A07, A08 y A09 no tienen ejercicio propio aquí. El límite de intentos está en el Módulo 9, los registros y alertas en los Módulos 12 y 13, y la firma de evidencia en el 19.

**Para ir más allá:** [OWASP Top 10:2025](https://owasp.org/Top10/2025/) · [Control de acceso (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) · [Prevenir XSS (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) · [Instalación con huellas (pip)](https://pip.pypa.io/en/stable/topics/secure-installs/)

### Tema 5: CSRF y SSRF: suplantación de peticiones y cómo bloquearlas · Experto · 45 min

#### Explicación

En **CSRF** (*Cross-Site Request Forgery*), una página maliciosa hace que el navegador de la víctima envíe una petición a tu sitio adjuntando su cookie de sesión automáticamente. Se bloquea combinando cookies `SameSite=Lax` o `Strict` con un **token anti-CSRF** impredecible verificado con comparación en tiempo constante (`secrets.compare_digest`).

En **SSRF** (*Server-Side Request Forgery*), el servidor descarga una URL suministrada por el usuario y puede ser engañado para consultar servicios internos (`127.0.0.1`, `::1` o metadatos de nube en `169.254.169.254`). La defensa exige lista blanca de esquemas (`http`/`https`) y bloquear direcciones locales, privadas o reservadas.

#### Ejemplos

```animacion
ciber15-csrf-ssrf
```

`defensa_csrf_ssrf.py`

```python
import ipaddress, secrets, urllib.parse

def validar_csrf(token_sesion, token_peticion):
    if not token_peticion or not secrets.compare_digest(token_sesion, token_peticion):
        return "403 CSRF bloqueado"
    return "200 accion autorizada"

def validar_url_ssrf(url):
    p = urllib.parse.urlparse(url)
    if p.scheme not in ("http", "https") or not p.hostname:
        return "BLOQUEADO (esquema invalido)"
    try:
        ip = ipaddress.ip_address(p.hostname)
        if ip.is_loopback or ip.is_private or ip.is_link_local or ip.is_reserved:
            return f"BLOQUEADO ({p.hostname} red interna)"
    except ValueError:
        pass
    return f"PERMITIDO ({p.hostname})"

tok = secrets.token_hex(16)
print("CSRF sin token:", validar_csrf(tok, ""))
print("CSRF valido:", validar_csrf(tok, tok))
print("SSRF metadata:", validar_url_ssrf("http://169.254.169.254/latest/meta-data/"))
print("SSRF ipv6:", validar_url_ssrf("http://[::1]/admin"))
print("SSRF externo:", validar_url_ssrf("https://api.ejemplo.com/estado"))
```

```bash
python3 defensa_csrf_ssrf.py
```

```salida
CSRF sin token: 403 CSRF bloqueado
CSRF valido: 200 accion autorizada
SSRF metadata: BLOQUEADO (169.254.169.254 red interna)
SSRF ipv6: BLOQUEADO (::1 red interna)
SSRF externo: PERMITIDO (api.ejemplo.com)
```

#### Comprueba que funciona

1. Ejecuta `python3 defensa_csrf_ssrf.py` y verifica que tanto el envío sin token CSRF como las URLs internas (IPv4 e IPv6) quedan bloqueadas.
2. **Rompe y comprueba · 2 min:** agrega `print(validar_url_ssrf("file:///etc/passwd"))` al final y ejecuta. Debe responder `BLOQUEADO (esquema invalido)`.

**Si no ves eso:** en producción, además de validar la IP literal, resuelve el DNS antes de abrir el socket y vuelve a validar la IP resuelta para evitar *DNS rebinding*.

## Autoevaluación del capítulo

```practica
id: cy15-owasp
pregunta: ¿Qué categoría encabeza el OWASP Top 10 (2025)?
opciones:
- Inyección
- [x] Pérdida de control de acceso (Broken Access Control)
- Cross-Site Scripting
- Configuración incorrecta
pista: Ya era la nº 1 en la edición 2021.
paso: En 2025 la inyección está en el quinto puesto y la mala configuración en el segundo.
paso: El control de acceso roto sigue encabezando la lista en 2025.
```

```practica
id: cy15-bola
pregunta: Un usuario identificado cambia /facturas/1 por /facturas/2 y ve la de otro. ¿Dónde se corrige?
opciones:
- Ocultando el botón en la página
- Pidiendo la contraseña otra vez
- [x] En el servidor, filtrando también por el dueño del recurso
- Usando números más largos
pista: El fallo no es quién eres, sino si eso es tuyo.
paso: La identidad ya estaba comprobada y no bastó.
paso: La consulta debe exigir que el recurso pertenezca a quien lo pide.
```

```practica
id: cy15-cerrado
pregunta: El servicio que comprueba permisos no responde. ¿Qué debe hacer la aplicación?
opciones:
- Permitir, para no molestar
- [x] Negar y avisar que no puede atender ahora
- Usar el último permiso de otro usuario
- Reintentar sin límite
pista: ¿Qué preferiría quien quiere saltarse el control?
paso: Si un fallo concede acceso, provocar el fallo se vuelve un ataque.
paso: Negar mantiene el control mientras se resuelve la caída.
```
