# Módulo 2: La web por dentro: peticiones HTTP, cookies, sesiones, APIs y bases de datos
**Vienes de:** [Módulo 1: Redes para ciberseguridad: IP, MAC, DNS, puertos, TCP/UDP y HTTP/HTTPS](/curso/ciberseguridad/1).

**Sigues con:** [Módulo 3: Python para ciberseguridad: tu primera caja de herramientas](/curso/ciberseguridad/3).

**Objetivo:** construir una tienda pequeña con sesiones y base de datos, hablarle sin navegador y descubrir qué partes de una petición controla el usuario. Luego corregirás los fallos que nacen de confiar en ellas.

**Punto de partida:** Python 3 y `curl` (Módulo 0). Todo se crea en la subcarpeta `web` de `~/labs/ciberseguridad/aurora-cyber`, sin instalar librerías.

**Para practicar:** un servidor propio en `127.0.0.1`, que solo es visible desde tu equipo.

## Aprende construyendo

### Tema 1: Una petición HTTP completa · Fundamentos · 40 min

#### Explicación

![Ciclo petición-respuesta HTTP con cookies seguras HttpOnly, Secure y SameSite](/content/figures/sw-editorial/ciber-m2-http-sesiones.svg)

HTTP es una conversación de texto. El cliente envía una **petición**: método, ruta, cabeceras y a veces un cuerpo. El servidor contesta con un **código**, cabeceras y contenido.

**Para qué sirve:** ver lo que el navegador esconde. Quien audita una web trabaja con la petición completa, no con la página dibujada.

**Cómo se hace:** `curl` envía peticiones desde la terminal, y con `-v` muestra todo. Las líneas con `>` son lo que envías y las que empiezan por `<`, lo que recibes.

**Por qué funciona:** el servidor no sabe si le habla un navegador, `curl` o un programa. Solo ve texto. De ahí sale la regla principal del módulo: **todo lo que llega en la petición lo decide quien la envía**.

#### Ejemplos

```animacion
ciber2-http
```

**Ejemplo 1 · La tienda**

`web/tienda.py`

<details>
<summary>Red de seguridad: ver código completo (75 líneas)</summary>

```python
"""Tienda de laboratorio. Uso: python3 tienda.py <puerto> <insegura|segura>"""
import json, secrets, sqlite3, sys
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SEGURA = sys.argv[2] == "segura"
bd = sqlite3.connect(":memory:", check_same_thread=False)
bd.executescript("""
CREATE TABLE productos (id INTEGER PRIMARY KEY, nombre TEXT, precio INTEGER);
INSERT INTO productos VALUES (1, 'Teclado', 180000), (2, 'Monitor', 950000);
CREATE TABLE pedidos (id INTEGER PRIMARY KEY, usuario TEXT, producto INTEGER, total INTEGER);
""")
SESIONES = {}                                    # identificador de sesión -> usuario
CLAVES = {"ana": "clave-ana", "luis": "clave-luis"}

class Tienda(BaseHTTPRequestHandler):
    def responder(self, codigo, datos, cabeceras=()):
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        if SEGURA:                               # instrucciones defensivas para el navegador
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'none'")
            self.send_header("Cache-Control", "no-store")
        for nombre, valor in cabeceras:
            self.send_header(nombre, valor)
        self.end_headers()
        self.wfile.write(json.dumps(datos, ensure_ascii=False).encode() + b"\n")

    def cuerpo(self):
        return json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or "{}")

    def usuario(self):
        galletas = SimpleCookie(self.headers.get("Cookie", ""))
        if SEGURA:                               # la cookie es una llave al azar; quién es, lo sabe el servidor
            return SESIONES.get(galletas["sesion"].value) if "sesion" in galletas else None
        return galletas["usuario"].value if "usuario" in galletas else None   # FALLO: le cree al cliente

    def do_GET(self):
        if self.path == "/productos":
            filas = bd.execute("SELECT id, nombre, precio FROM productos").fetchall()
            self.responder(200, [dict(zip(("id", "nombre", "precio"), f)) for f in filas])
        elif self.path == "/perfil":
            quien = self.usuario()
            self.responder(200, {"usuario": quien}) if quien else self.responder(401, {"error": "inicia sesión"})
        else:
            self.responder(404, {"error": "no existe"})

    def do_POST(self):
        datos = self.cuerpo()
        if self.path == "/entrar":
            quien = datos.get("usuario", "")
            if not secrets.compare_digest(CLAVES.get(quien, "").encode(), datos.get("clave", "").encode()) or not quien:
                return self.responder(401, {"error": "usuario o clave incorrectos"})
            if SEGURA:
                llave = secrets.token_urlsafe(32)
                SESIONES[llave] = quien
                galleta = f"sesion={llave}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600"
            else:
                galleta = f"usuario={quien}; Path=/"
            return self.responder(200, {"hola": quien}, [("Set-Cookie", galleta)])
        if self.path == "/pedidos":
            quien = self.usuario()
            if not quien:
                return self.responder(401, {"error": "inicia sesión"})
            fila = bd.execute("SELECT nombre, precio FROM productos WHERE id = ?", (datos.get("producto"),)).fetchone()
            if not fila:
                return self.responder(400, {"error": "producto desconocido"})
            precio = fila[1] if SEGURA else datos.get("precio", fila[1])   # FALLO: acepta el precio del cliente
            bd.execute("INSERT INTO pedidos (usuario, producto, total) VALUES (?, ?, ?)", (quien, datos["producto"], precio))
            return self.responder(201, {"pedido": fila[0], "total": precio, "usuario": quien})
        self.responder(404, {"error": "no existe"})

    def log_message(self, *args): pass

ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), Tienda).serve_forever()
```

</details>

```bash
cd ~/labs/ciberseguridad/aurora-cyber/web && mkdir -p informes
pkill -f 'tienda.py' ; sleep 1
(python3 tienda.py 8021 insegura > /dev/null 2>&1 &) ; (python3 tienda.py 8022 segura > /dev/null 2>&1 &) ; sleep 1
curl -sv http://127.0.0.1:8021/productos 2>&1 | grep -E '^[<>] (GET|HTTP|User-Agent|Content-Type)|^\['
```

```salida
> GET /productos HTTP/1.1
> User-Agent: curl/8.5.0
< HTTP/1.0 200 OK
< Content-Type: application/json; charset=utf-8
[{"id": 1, "nombre": "Teclado", "precio": 180000}, {"id": 2, "nombre": "Monitor", "precio": 950000}]
```

Los mismos datos que una página mostraría con botones y colores son, en realidad, esas pocas líneas.

**Ejemplo 2 · Los códigos cuentan qué pasó**

```bash
for ruta in productos perfil no-existe; do curl -s -o /dev/null -w "/$ruta -> %{http_code}\n" http://127.0.0.1:8021/$ruta; done
curl -s -o /dev/null -w 'navegador falso -> %{http_code}\n' -A 'Mozilla/5.0 (soy un teléfono)' http://127.0.0.1:8021/productos
```

```salida
/productos -> 200
/perfil -> 401
/no-existe -> 404
navegador falso -> 200
```

El último comando se presentó como un teléfono con una sola opción. Ninguna cabecera sirve para decidir en quién confiar.

| Código | Significado | Qué te dice al auditar |
|---|---|---|
| 200, 201 | Correcto, creado | La acción ocurrió |
| 401 | No sé quién eres | Hay control de identidad |
| 403 | Sé quién eres y no puedes | Hay control de permisos |
| 404 | No existe | O no quieren decirte que existe |
| 500 | Falló el servidor | Una entrada que nadie previó |

#### Comprueba que funciona

1. Rompe y comprueba: envía un cuerpo que no es JSON con `curl -s -d 'hola' http://127.0.0.1:8021/entrar`. La conexión se corta sin respuesta: nadie previó esa entrada, y eso es justo lo que busca quien audita.

**Si no ves eso:** si `curl` no conecta, la tienda no arrancó: ejecútala sin `> /dev/null` y lee el error. Si el puerto está ocupado, usa otro número.

### Tema 2: Sesiones y cookies que no se pueden inventar · Fundamentos · 45 min

#### Explicación

HTTP no recuerda nada: cada petición llega sola. Para saber que sigues siendo tú, el servidor entrega una **cookie**, un dato pequeño que el navegador devuelve en cada visita.

**Para qué sirve:** mantener una **sesión** abierta. También es lo más valioso para robar: quien tenga tu cookie es tú, sin conocer tu contraseña.

**Cómo se hace:** la cookie debe contener una llave larga al azar, sin significado. El servidor guarda aparte a quién pertenece. Además lleva banderas que limitan cómo la usa el navegador.

**Por qué funciona:** si la cookie dice `usuario=ana`, basta escribir otro nombre. Si es una llave de 32 bytes al azar, adivinarla es impracticable. La información importante se queda en el servidor, del lado que tú controlas.

#### Ejemplos

```animacion
ciber2-sesion
```

**Ejemplo 1 · Una cookie que se puede escribir a mano**

```bash
curl -s http://127.0.0.1:8021/perfil
curl -s -H 'Cookie: usuario=luis' http://127.0.0.1:8021/perfil
```

```salida
{"error": "inicia sesión"}
{"usuario": "luis"}
```

Sin contraseña, el servidor inseguro te saluda como `luis`. Nunca entraste: solo escribiste un nombre.

**Ejemplo 2 · Una llave al azar con sus banderas**

```bash
curl -s -H 'Cookie: usuario=luis' http://127.0.0.1:8022/perfil
curl -s -H 'Cookie: sesion=inventada' http://127.0.0.1:8022/perfil
curl -s -D informes/cabeceras.txt -d '{"usuario":"ana","clave":"clave-ana"}' http://127.0.0.1:8022/entrar
grep -i '^set-cookie' informes/cabeceras.txt | sed -E 's/sesion=[^;]+/sesion=(43 caracteres al azar)/'
curl -s -H "Cookie: $(grep -i '^set-cookie' informes/cabeceras.txt | cut -d' ' -f2 | tr -d ';')" http://127.0.0.1:8022/perfil
```

```salida
{"error": "inicia sesión"}
{"error": "inicia sesión"}
{"hola": "ana"}
Set-Cookie: sesion=(43 caracteres al azar); HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600
{"usuario": "ana"}
```

Las dos primeras respuestas rechazan la cookie falsa y la inventada. Solo la llave entregada por el servidor abre el perfil.

| Bandera | Qué hace el navegador | Qué ataque frena |
|---|---|---|
| `HttpOnly` | Esconde la cookie del JavaScript | Robo por XSS |
| `Secure` | La envía solo por HTTPS | Lectura en una red abierta |
| `SameSite=Lax` | No la envía en formularios de otros sitios | Acciones a tu nombre (CSRF) |
| `Max-Age` | La borra al cumplirse el plazo | Sesiones eternas en equipos ajenos |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. El servidor inseguro debe creerte que eres `luis`.
2. Ejecuta el Ejemplo 2. Debes ver dos rechazos y al final `{"usuario": "ana"}`.
3. Rompe y comprueba: guarda la cookie de `ana`, reinicia la tienda segura y úsala otra vez. Falla, porque las sesiones vivían en memoria. Así funciona también cerrar una sesión: se borra en el servidor, no solo en el navegador.

**Si no ves eso:** si el último comando dice que inicies sesión, mira `informes/cabeceras.txt`: la entrada falló y no hay cookie.

### Tema 3: No le creas al cliente: precios y consultas · Aplicación · 45 min

#### Explicación

La página muestra un precio y envía el pedido. ¿De dónde saca el servidor el valor a cobrar? Si lo toma de la petición, el cliente pone el precio.

**Para qué sirve:** aprender a trazar la **frontera de confianza**, la línea entre lo que tú controlas y lo que controla otro. Casi todos los fallos web son una línea mal trazada.

**Cómo se hace:** del cliente se acepta solo lo que únicamente él sabe, como qué producto quiere. Todo lo demás (precio, dueño, permisos) se consulta en la base de datos. Las comprobaciones de la página ayudan al usuario, pero no protegen.

**Por qué funciona:** el atacante puede cambiar cualquier byte de la petición, pero no tu base de datos. Si la decisión depende solo de datos que están de tu lado, cambiar la petición no cambia el resultado.

#### Ejemplos

```animacion
ciber2-confianza
```

**Ejemplo 1 · El cliente pone el precio**

```bash
curl -s -H 'Cookie: usuario=ana' -d '{"producto":2,"precio":950000}' http://127.0.0.1:8021/pedidos
curl -s -H 'Cookie: usuario=ana' -d '{"producto":2,"precio":1}' http://127.0.0.1:8021/pedidos
```

```salida
{"pedido": "Monitor", "total": 950000, "usuario": "ana"}
{"pedido": "Monitor", "total": 1, "usuario": "ana"}
```

Un monitor de 950 000 pesos por un peso. No hubo ningún truco técnico: se cambió un número.

**Ejemplo 2 · El servidor consulta su propio precio**

```bash
galleta=$(curl -s -D - -o /dev/null -d '{"usuario":"ana","clave":"clave-ana"}' http://127.0.0.1:8022/entrar | grep -i '^set-cookie' | cut -d' ' -f2 | tr -d ';')
curl -s -H "Cookie: $galleta" -d '{"producto":2,"precio":1}' http://127.0.0.1:8022/pedidos
curl -s -H "Cookie: $galleta" -d '{"producto":2,"usuario":"luis"}' http://127.0.0.1:8022/pedidos
curl -s -H "Cookie: $galleta" -d '{"producto":99}' http://127.0.0.1:8022/pedidos
```

```salida
{"pedido": "Monitor", "total": 950000, "usuario": "ana"}
{"pedido": "Monitor", "total": 950000, "usuario": "ana"}
{"error": "producto desconocido"}
```

El precio falso se ignora y el pedido queda a nombre de `ana` aunque la petición diga `luis`. Un producto que no existe se rechaza con un mensaje claro.

**Ejemplo 3 · Una prueba que evita que el fallo vuelva**

`web/prueba_tienda.py`

```python
"""prueba_tienda.py <puerto>: comprueba que la tienda no confía en el cliente."""
import json, sys, urllib.error, urllib.request

base = f"http://127.0.0.1:{sys.argv[1]}"

def pedir(ruta, datos=None, galleta=""):
    p = urllib.request.Request(base + ruta, json.dumps(datos).encode() if datos else None, {"Cookie": galleta})
    try:
        with urllib.request.urlopen(p) as r:
            return r.status, json.load(r), r.headers
    except urllib.error.HTTPError as e:
        return e.code, json.load(e), e.headers

_, _, cab = pedir("/entrar", {"usuario": "ana", "clave": "clave-ana"})
galleta = cab["Set-Cookie"]
llave = galleta.split(";")[0]
casos = {
    "no acepta una cookie escrita a mano": pedir("/perfil", galleta="usuario=luis")[0] == 401,
    # HttpOnly, Secure y SameSite mitigan robo por XSS, envío en claro y CSRF
    "la cookie lleva HttpOnly, Secure y SameSite": all(b in galleta for b in ("HttpOnly", "Secure", "SameSite")),
    # Un precio manipulado desde el cliente verifica que el servidor lo recalcula en origen
    "cobra el precio de la base de datos": pedir("/pedidos", {"producto": 2, "precio": 1}, llave)[1].get("total") == 950000,
    "rechaza productos inexistentes": pedir("/pedidos", {"producto": 99}, llave)[0] == 400,
}
for nombre, bien in casos.items():
    print("PASA " if bien else "FALLA", nombre)
sys.exit(not all(casos.values()))
```

```bash
echo '[insegura]'; python3 prueba_tienda.py 8021
echo '[segura]'; python3 prueba_tienda.py 8022
pkill -f 'tienda.py'
```

```salida
[insegura]
FALLA no acepta una cookie escrita a mano
FALLA la cookie lleva HttpOnly, Secure y SameSite
FALLA cobra el precio de la base de datos
PASA  rechaza productos inexistentes
[segura]
PASA  no acepta una cookie escrita a mano
PASA  la cookie lleva HttpOnly, Secure y SameSite
PASA  cobra el precio de la base de datos
PASA  rechaza productos inexistentes
```

| Dato de la petición | ¿Se puede aceptar? | De dónde sale el valor real |
|---|---|---|
| Producto elegido | Sí, comprobando que existe | Lo decide el cliente |
| Precio | No | Base de datos |
| Dueño del pedido | No | La sesión guardada en el servidor |
| Rol o permisos | Nunca | Base de datos |

#### Comprueba que funciona

1. Rompe y comprueba: en `tienda.py` quita `HttpOnly;` de la cookie segura, reinicia y corre la prueba. Esa línea pasa a `FALLA`: el error se descubre antes de publicar. Restaura el valor.

**Si no ves eso:** si la prueba se queda esperando, la tienda no está en marcha: vuelve a arrancar las dos como en el Tema 1.

**Para ir más allá:** [HTTP en MDN](https://developer.mozilla.org/es/docs/Web/HTTP) · [Manejo de sesiones (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Cookies seguras (MDN)](https://developer.mozilla.org/es/docs/Web/HTTP/Cookies)

## Autoevaluación del capítulo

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

```practica
id: cy2-precio
pregunta: ¿De dónde debe tomar el servidor el precio de un pedido?
opciones:
- De un campo oculto del formulario
- De la cookie
- [x] De su propia base de datos
- Del JavaScript de la página
pista: ¿Qué puede cambiar el cliente?
paso: Formularios, cookies y JavaScript están en manos del cliente.
paso: La base de datos es lo único que él no puede modificar.
```
