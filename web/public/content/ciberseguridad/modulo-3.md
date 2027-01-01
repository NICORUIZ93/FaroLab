# Módulo 3: Python para ciberseguridad: tu primera caja de herramientas
**Vienes de:** [Módulo 2: La web por dentro: peticiones HTTP, cookies, sesiones, APIs y bases de datos](/curso/ciberseguridad/2).

**Sigues con:** [Módulo 4: Criptografía aplicada: hashes SHA-256, cifrado simétrico/asimétrico y firmas](/curso/ciberseguridad/4).

**Objetivo:** construir tres herramientas defensivas que usarás de verdad: un inventario de puertos, un auditor de cabeceras web y un vigilante de archivos. Cada una se prueba y devuelve un resultado que otros programas entienden.

**Punto de partida:** Python 3 (Módulo 0). Todo se crea en la subcarpeta `herramientas` de `~/labs/ciberseguridad/aurora-cyber` y usa solo la librería estándar.

**Para practicar:** servicios propios en `127.0.0.1`. Las herramientas se niegan a trabajar fuera de tu laboratorio.

## Aprende construyendo

### Tema 1: Inventario de puertos: rápido, con límites y comparable · Aplicación · 50 min

#### Explicación

![Flujo de un script defensivo de auditoría en Python con sockets, timeouts y reporte JSON](/content/figures/sw-editorial/ciber-m3-python-audit.svg)

No puedes defender lo que no sabes que tienes. Un inventario de servicios, repetido cada día, descubre el programa que alguien encendió «un momento» y nunca apagó.

**Para qué sirve:** listar qué responde en tus equipos y, sobre todo, avisar de lo que **cambió**.

**Cómo se hace:** por cada puerto se intenta una conexión con `connect_ex`, que devuelve 0 si alguien contesta. Se hace con varios hilos a la vez, porque casi todo el tiempo es espera. El resultado se guarda y se compara con el anterior.

**Por qué funciona:** el **tiempo límite** es lo que hace útil la herramienta. Sin él, un puerto filtrado la deja esperando minutos. Y Nmap ya escanea mejor que tú: lo que aporta un programa propio es la comparación y la integración con tu forma de trabajar.

#### Ejemplos

```animacion
ciber3-inventario
```

**Ejemplo 1 · La herramienta**

`herramientas/inventario.py`

```python
"""inventario.py <equipo> <desde-hasta> [--guardar base.json | --comparar base.json]"""
import argparse, ipaddress, json, pathlib, socket, sys, time
from concurrent.futures import ThreadPoolExecutor

PERMITIDAS = [ipaddress.ip_network(r) for r in ("127.0.0.0/8", "10.77.0.0/16")]   # tu alcance autorizado

def abierto(equipo, puerto, limite=0.5):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:   # «with» cierra siempre la conexión
        s.settimeout(limite)
        return s.connect_ex((equipo, puerto)) == 0

def inventariar(equipo, desde, hasta):
    puertos = range(desde, hasta + 1)
    with ThreadPoolExecutor(max_workers=50) as hilos:              # 50 a la vez, no miles
        return [p for p, si in zip(puertos, hilos.map(lambda p: abierto(equipo, p), puertos)) if si]

if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("equipo"); a.add_argument("rango")
    a.add_argument("--guardar"); a.add_argument("--comparar")
    op = a.parse_args()
    ip = ipaddress.ip_address(socket.gethostbyname(op.equipo))
    if not any(ip in red for red in PERMITIDAS):
        sys.exit(f"{ip} está fuera de tu alcance autorizado")
    inicio = time.perf_counter()
    ahora = inventariar(str(ip), *map(int, op.rango.split("-")))
    print(f"abiertos: {ahora}")
    print(f"tiempo: {'menos de 3 s' if time.perf_counter() - inicio < 3 else 'más de 3 s'}", file=sys.stderr)
    if op.guardar:
        pathlib.Path(op.guardar).write_text(json.dumps(ahora))
    if op.comparar:
        antes = set(json.loads(pathlib.Path(op.comparar).read_text()))
        nuevos, cerrados = sorted(set(ahora) - antes), sorted(antes - set(ahora))
        print(f"nuevos: {nuevos} · cerrados: {cerrados}")
        sys.exit(1 if nuevos else 0)                                # 1 = hay algo que revisar
```

```bash
cd ~/labs/ciberseguridad/aurora-cyber/herramientas && mkdir -p informes
pkill -f 'http.server 81' ; sleep 0.5
(python3 -m http.server 8131 --bind 127.0.0.1 > /dev/null 2>&1 &) ; sleep 1
python3 inventario.py 127.0.0.1 8100-8199 --guardar informes/base.json
python3 inventario.py 8.8.8.8 1-10
```

```salida
abiertos: [8131]
tiempo: menos de 3 s
8.8.8.8 está fuera de tu alcance autorizado
```

Cien puertos en un momento, y un rechazo inmediato fuera del alcance. El tiempo se escribe en la salida de errores para no ensuciar el resultado.

**Ejemplo 2 · Aparece un servicio nuevo**

```bash
python3 inventario.py 127.0.0.1 8100-8199 --comparar informes/base.json 2> /dev/null; echo "código de salida: $?"
(python3 -m http.server 8177 --bind 127.0.0.1 > /dev/null 2>&1 &) ; sleep 1
python3 inventario.py 127.0.0.1 8100-8199 --comparar informes/base.json 2> /dev/null; echo "código de salida: $?"
pkill -f 'http.server 81'
```

```salida
abiertos: [8131]
nuevos: [] · cerrados: []
código de salida: 0
abiertos: [8131, 8177]
nuevos: [8177] · cerrados: []
código de salida: 1
```

El **código de salida** es el idioma entre programas: 0 es «todo bien» y cualquier otro número, «revisa». Con eso, una tarea programada puede avisarte sin que nadie lea la pantalla.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `settimeout` | Pone techo a cada intento | Un puerto filtrado bloquea todo |
| 50 hilos | Espera en paralelo | Minutos en vez de segundos |
| Lista `PERMITIDAS` | Impide salir del alcance | Un error de dedo toca a un tercero |
| Código de salida | Lo entiende otro programa | Alguien tiene que leer siempre |

#### Comprueba que funciona

1. Rompe y comprueba: cambia `max_workers=50` por `1` y el límite por `0.001`. Puede dejar de ver servicios que sí están: un límite demasiado corto produce falsos «cerrados». Restaura los valores.

**Si no ves eso:** si aparecen otros puertos, tienes programas usándolos. Es justo lo que hace un inventario: averigua cuáles son.

### Tema 2: Auditor de cabeceras con pruebas · Aplicación · 50 min

#### Explicación

El servidor puede pedirle al navegador que se proteja con unas pocas cabeceras. Revisarlas a mano en veinte sitios es lento y se olvida alguna.

**Para qué sirve:** comprobar en segundos si una aplicación da esas instrucciones, y si las da **bien**. Una cabecera presente con un valor flojo no protege.

**Cómo se hace:** el auditor pide la página, compara cada cabecera con una regla y explica por qué falla. La parte que decide va en una función separada, sin red, para poder probarla.

**Por qué funciona:** una herramienta de seguridad que se equivoca es peor que no tenerla, porque da confianza falsa. Las **pruebas automáticas** le dan casos conocidos, buenos y malos, y verifican que distinga unos de otros.

#### Ejemplos

```animacion
ciber3-audit
```

**Ejemplo 1 · El auditor**

`herramientas/cabeceras.py`

```python
"""cabeceras.py <url>: revisa las cabeceras de seguridad y su contenido."""
import re, sys, urllib.request

def _hsts(v):
    m = re.search(r"max-age=(\d+)", v)
    return None if m and int(m[1]) >= 15552000 else "max-age menor de 180 días"

def _csp(v):
    return "permite scripts en línea" if re.search(r"script-src[^;]*'unsafe-inline'", v) else None

def _nosniff(v):
    return None if v.strip().lower() == "nosniff" else "el único valor válido es nosniff"

REGLAS = {   # cabecera: (función que devuelve el problema o None, qué pasa si falta)
    "Strict-Transport-Security": (_hsts, "se puede forzar una conexión sin cifrar"),
    "Content-Security-Policy": (_csp, "un script inyectado se ejecuta sin freno"),
    "X-Content-Type-Options": (_nosniff, "el navegador adivina tipos de archivo"),
}

def revisar(cabeceras):
    """Recibe un diccionario y devuelve [(cabecera, estado, detalle)]. No usa la red: así se puede probar."""
    presentes = {k.lower(): v for k, v in cabeceras.items()}
    informe = []
    for nombre, (regla, consecuencia) in REGLAS.items():
        valor = presentes.get(nombre.lower())
        if valor is None:
            informe.append((nombre, "FALTA", consecuencia))
        else:
            problema = regla(valor)
            informe.append((nombre, "DÉBIL" if problema else "BIEN", problema or valor))
    return informe

if __name__ == "__main__":
    with urllib.request.urlopen(sys.argv[1], timeout=5) as r:
        informe = revisar(dict(r.headers.items()))
    for nombre, estado, detalle in informe:
        print(f"{estado:5s} {nombre}: {detalle}")
    sys.exit(any(e != "BIEN" for _, e, _ in informe))
```

`herramientas/sitio.py`

```python
"""Sitio de laboratorio: / no tiene protección, /debil la tiene mal puesta y /bien, correcta."""
from http.server import BaseHTTPRequestHandler, HTTPServer
CABECERAS = {
    "/": {},
    # max-age corto y 'unsafe-inline' debilitan HSTS y CSP y permiten scripts inyectados
    "/debil": {"Strict-Transport-Security": "max-age=60", "X-Content-Type-Options": "nosniff",
               "Content-Security-Policy": "script-src 'self' 'unsafe-inline'"},
    "/bien": {"Strict-Transport-Security": "max-age=31536000; includeSubDomains", "X-Content-Type-Options": "nosniff",
              "Content-Security-Policy": "default-src 'self'"},
}
class Sitio(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        for nombre, valor in CABECERAS.get(self.path, {}).items():
            self.send_header(nombre, valor)
        self.end_headers()
        self.wfile.write(b"hola")
    def log_message(self, *args): pass
# Enlazar solo a 127.0.0.1 evita exponer el laboratorio fuera del equipo local
HTTPServer(("127.0.0.1", 8141), Sitio).serve_forever()
```

```bash
(python3 sitio.py > /dev/null 2>&1 &) ; sleep 1
for ruta in '' debil bien; do echo "[/$ruta]"; python3 cabeceras.py "http://127.0.0.1:8141/$ruta"; done
pkill -f sitio.py
```

```salida
[/]
FALTA Strict-Transport-Security: se puede forzar una conexión sin cifrar
FALTA Content-Security-Policy: un script inyectado se ejecuta sin freno
FALTA X-Content-Type-Options: el navegador adivina tipos de archivo
[/debil]
DÉBIL Strict-Transport-Security: max-age menor de 180 días
DÉBIL Content-Security-Policy: permite scripts en línea
BIEN  X-Content-Type-Options: nosniff
[/bien]
BIEN  Strict-Transport-Security: max-age=31536000; includeSubDomains
BIEN  Content-Security-Policy: default-src 'self'
BIEN  X-Content-Type-Options: nosniff
```

El caso del medio es el importante. Una herramienta que solo mire si la cabecera existe lo daría por bueno.

**Ejemplo 2 · Prueba la herramienta antes de confiar en ella**

`herramientas/test_cabeceras.py`

```python
import unittest
from cabeceras import revisar

BUENAS = {"Strict-Transport-Security": "max-age=31536000", "Content-Security-Policy": "default-src 'self'",
          "X-Content-Type-Options": "nosniff"}

def estado(cabeceras, nombre):
    return next(e for n, e, _ in revisar(cabeceras) if n == nombre)

class Pruebas(unittest.TestCase):
    def test_todo_correcto(self):
        self.assertTrue(all(e == "BIEN" for _, e, _ in revisar(BUENAS)))

    def test_sin_cabeceras_falta_todo(self):
        self.assertTrue(all(e == "FALTA" for _, e, _ in revisar({})))

    def test_hsts_de_un_minuto_no_basta(self):
        self.assertEqual(estado({**BUENAS, "Strict-Transport-Security": "max-age=60"}, "Strict-Transport-Security"), "DÉBIL")

    def test_no_distingue_mayusculas(self):          # HTTP permite escribirlas de cualquier forma
        self.assertEqual(estado({"x-content-type-options": "NoSniff"}, "X-Content-Type-Options"), "BIEN")

if __name__ == "__main__":
    unittest.main()
```

```bash
python3 -m unittest -v test_cabeceras 2>&1 | grep -E '\.\.\.|^Ran|^OK|^FAILED' | sed -E 's/ \(.*\)//; s/ in .*//'
```

```salida
test_hsts_de_un_minuto_no_basta ... ok
test_no_distingue_mayusculas ... ok
test_sin_cabeceras_falta_todo ... ok
test_todo_correcto ... ok
Ran 4 tests
OK
```

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Revisar el valor | Detecta protecciones flojas | «Presente» se confunde con «protegido» |
| Función sin red | Se prueba en milisegundos | Necesitas un servidor para cada caso |
| Casos malos conocidos | Demuestran que detecta | Una herramienta que siempre dice «bien» |
| Consecuencia en el texto | Explica por qué importa | El informe es una lista sin sentido |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. `/debil` debe mostrar dos `DÉBIL` y `/bien`, todo `BIEN`.
2. Ejecuta el Ejemplo 2. Deben pasar las cuatro pruebas.
3. Rompe y comprueba: en `_hsts` cambia `15552000` por `1` y repite las pruebas. `test_hsts_de_un_minuto_no_basta` falla y te avisa del error. Restaura el valor.

**Si no ves eso:** si Python no encuentra `cabeceras`, no estás dentro de la carpeta `herramientas`.

### Tema 3: Vigilante de archivos: saber qué cambió · Aplicación · 45 min

#### Explicación

Un intruso casi siempre toca archivos: agrega una cuenta, cambia una página, deja un programa. Un **monitor de integridad** compara el estado actual con uno que sabías bueno.

**Para qué sirve:** enterarte de un cambio que nadie anunció en carpetas que casi nunca cambian, como `/etc` o el sitio web.

**Cómo se hace:** se calcula la huella **SHA-256** de cada archivo, se guarda como referencia y se vuelve a calcular después. También se guardan los permisos, porque hacer legible una clave no cambia su contenido.

**Por qué funciona:** la huella depende de cada byte. Cambiar una letra da otra completamente distinta, y no se conoce forma práctica de fabricar dos archivos con el mismo SHA-256. La fecha y el tamaño, en cambio, se falsifican con una orden.

#### Ejemplos

```animacion
ciber3-vigilante
```

**Ejemplo 1 · Crea la referencia**

`herramientas/vigilante.py`

```python
"""vigilante.py guardar|revisar <carpeta> <referencia.json>"""
import hashlib, json, pathlib, stat, sys

def foto(carpeta):
    estado = {}
    for p in sorted(pathlib.Path(carpeta).rglob("*")):
        # Se ignoran enlaces simbólicos para no salir de la carpeta ni alterar el hash base
        if p.is_file() and not p.is_symlink():
            estado[str(p.relative_to(carpeta))] = {
                "sha256": hashlib.sha256(p.read_bytes()).hexdigest(),
                # Guardar permisos detecta escaladas de acceso aunque el contenido no varíe
                "permisos": stat.filemode(p.stat().st_mode),
            }
    return estado

def comparar(antes, ahora):
    for n in sorted(antes.keys() | ahora.keys()):
        if n not in ahora: yield f"BORRADO     {n}"
        elif n not in antes: yield f"NUEVO       {n}"
        elif antes[n]["sha256"] != ahora[n]["sha256"]: yield f"MODIFICADO  {n}"
        elif antes[n]["permisos"] != ahora[n]["permisos"]:
            yield f"PERMISOS    {n}: {antes[n]['permisos']} -> {ahora[n]['permisos']}"

if __name__ == "__main__":
    accion, carpeta, referencia = sys.argv[1:4]
    if accion == "guardar":
        estado = foto(carpeta)
        pathlib.Path(referencia).write_text(json.dumps(estado, indent=1))
        print(f"{len(estado)} archivos en la referencia")
    else:
        cambios = list(comparar(json.loads(pathlib.Path(referencia).read_text()), foto(carpeta)))
        print("\n".join(cambios) or "sin cambios")
        sys.exit(bool(cambios))
```

```bash
rm -rf sitio && mkdir -p sitio/config
echo '<h1>Aurora</h1>' > sitio/index.html; echo 'modo=normal' > sitio/config/app.conf; echo 'clave' > sitio/config/llave.key
chmod 600 sitio/config/llave.key; chmod 644 sitio/index.html sitio/config/app.conf
python3 vigilante.py guardar sitio informes/referencia.json
python3 vigilante.py revisar sitio informes/referencia.json
```

```salida
3 archivos en la referencia
sin cambios
```

**Ejemplo 2 · Cuatro cambios, y uno intenta esconderse**

```bash
touch -r sitio/config/app.conf informes/fecha
echo 'modo=abierto' > sitio/config/app.conf && touch -r informes/fecha sitio/config/app.conf
echo 'prueba' > sitio/extra.php
chmod 644 sitio/config/llave.key
rm sitio/index.html
python3 vigilante.py revisar sitio informes/referencia.json; echo "código de salida: $?"
```

```salida
MODIFICADO  config/app.conf
PERMISOS    config/llave.key: -rw------- -> -rw-r--r--
NUEVO       extra.php
BORRADO     index.html
código de salida: 1
```

**Nombres que aparecen aquí por primera vez:**

- `touch`: crea un archivo vacío o cambia su fecha.

A `app.conf` se le devolvió la fecha original para disimular. La huella lo delata igual.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| SHA-256 del contenido | Detecta cualquier cambio | Una fecha falsificada te engaña |
| Permisos | Ve lo que no cambia el contenido | Una clave queda abierta sin aviso |
| Referencia guardada aparte | Es la versión en la que confías | Quien entra la reescribe también |
| Archivos nuevos | Detecta lo que dejaron | Solo vigilas lo que ya conocías |

#### Comprueba que funciona

1. Rompe y comprueba: después de los cambios corre `guardar` y luego `revisar`. Dice `sin cambios`: quien puede reescribir la referencia borra su rastro. Por eso se guarda en otro equipo o firmada, como harás en el Módulo 19.

**Si no ves eso:** en carpetas de Windows montadas en WSL (`/mnt/c`) los permisos no se comportan igual. Trabaja dentro de tu carpeta personal de Ubuntu.

**Para ir más allá:** [socket en Python](https://docs.python.org/es/3/library/socket.html) · [unittest](https://docs.python.org/es/3/library/unittest.html) · [Cabeceras seguras (OWASP)](https://owasp.org/www-project-secure-headers/) · [AIDE, monitor de integridad](https://aide.github.io/)

## Autoevaluación del capítulo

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

```practica
id: cy3-timeout
pregunta: ¿Por qué se pone un tiempo límite a cada conexión en un inventario de puertos?
opciones:
- Para que el puerto se cierre
- [x] Para que un puerto que no responde no detenga toda la herramienta
- Para cifrar la conexión
- Para ocultar el escaneo
pista: Piensa en un puerto filtrado, que nunca contesta.
paso: Sin límite, el programa espera el tiempo que decida el sistema.
paso: Con medio segundo por intento, el recorrido completo termina en un tiempo previsible.
```

```practica
id: cy3-integridad
pregunta: Un archivo cambió, pero conserva su fecha y su tamaño. ¿Qué lo detecta?
opciones:
- La fecha de modificación
- El tamaño
- [x] Su huella SHA-256
- El nombre
pista: ¿Qué depende de cada byte?
paso: La fecha se cambia con una orden y el tamaño se puede igualar.
paso: La huella cambia por completo con un solo byte distinto.
```
