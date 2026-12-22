# Módulo 9: Explotación controlada: inyección de comandos, SQL y credenciales débiles
**Vienes de:** [Módulo 8: Análisis de vulnerabilidades: CVE, CVSS y validación antes de explotar](/curso/ciberseguridad/8).

**Sigues con:** [Módulo 10: Post-explotación y escalada de privilegios en Linux](/curso/ciberseguridad/10).

**Objetivo:** reproducir de forma segura, en tu propio equipo, las tres puertas de entrada más comunes de la web, y cerrar cada una. Para cada fallo verás el ataque que lo aprovecha y, al lado, la corrección que lo elimina. Nada de esto se lanza contra sistemas ajenos: solo contra apps mínimas y vulnerables que tú mismo escribes.

**Punto de partida:** los Módulos 5 a 8, con Python 3. El objetivo de aprender a atacar es saber defender: cada ejemplo termina con la versión corregida y una prueba de que el ataque ya no funciona.

**Para practicar:** tres apps de laboratorio escritas por ti (un diagnóstico, un login y un verificador de credenciales), cada una en su versión vulnerable y en su versión segura. Cada salida se ejecutó de verdad.

## Aprende construyendo

### Tema 1: Inyección de comandos y su corrección · Aplicación · 45 min

#### Explicación

Concatenar texto del usuario dentro de un comando del sistema convierte una herramienta inofensiva en ejecución de código arbitrario.

**Para qué sirve:** reconocer el patrón que causa este fallo y aplicar la corrección que lo cierra de raíz.

**Cómo se hace:** el fallo nace de pasar la entrada por una shell (`shell=True`). Caracteres como `;`, `&&` o `$()` encadenan un segundo comando. La corrección combina dos cosas: validar la entrada con una lista blanca estricta (solo lo que debe ser) y ejecutar **sin shell**, pasando el comando como una lista de argumentos.

**Por qué funciona:** sin shell de por medio, el sistema operativo trata la entrada como un solo argumento literal, no como algo que interpretar. La lista blanca, además, rechaza de entrada cualquier cosa que no tenga la forma esperada. Escapar comillas a mano no basta, como verás.

#### Ejemplos

```animacion
ciber9-comandos
```

**Ejemplo 1 · El fallo: la entrada llega a la shell**

`diagnostico.py`

```python
import subprocess, re

def ping_vulnerable(entrada):
    # INSEGURO: la entrada se interpreta en una shell
    return subprocess.run(f"echo verificando {entrada}", shell=True,
                          capture_output=True, text=True).stdout

def ping_seguro(entrada):
    if not re.fullmatch(r"\d{1,3}(\.\d{1,3}){3}", entrada):
        return "entrada rechazada: no es una IP válida\n"
    return subprocess.run(["echo", "verificando", entrada],
                          capture_output=True, text=True).stdout

def ping_ingenuo(entrada):
    # Intento ingenuo: solo borra el ';'
    limpia = entrada.replace(";", "")
    return subprocess.run(f"echo verificando {limpia}", shell=True,
                          capture_output=True, text=True).stdout
```

```bash
python3 -c "from diagnostico import ping_vulnerable as p; print(p('127.0.0.1; echo COMPROMETIDO'), end='')"
```

```salida
verificando 127.0.0.1
COMPROMETIDO
```

La herramienta debía solo «verificar» una IP, pero el `;` encadenó un segundo comando y se ejecutó `echo COMPROMETIDO`. En un caso real, ese segundo comando abriría una shell al atacante.

**Ejemplo 2 · La corrección: lista blanca y sin shell**

```bash
python3 -c "from diagnostico import ping_seguro as p; print(p('127.0.0.1; echo COMPROMETIDO'), end=''); print(p('127.0.0.1'), end='')"
```

```salida
entrada rechazada: no es una IP válida
verificando 127.0.0.1
```

La versión segura rechaza la entrada con el `;` por no ser una IP, y con una IP válida funciona con normalidad. El segundo comando ya no tiene por dónde colarse.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `shell=True` | (el fallo) interpreta la entrada | Cualquier `;` o `$()` ejecuta código |
| Lista blanca con regex | Acepta solo lo que debe ser | Entra texto inesperado |
| Lista de argumentos | Ejecuta sin shell intermedia | La entrada se vuelve a interpretar |
| `re.fullmatch` | Exige que **toda** la cadena encaje | Un prefijo válido cuela el resto |

**Ejemplo 3 · Rompe y comprueba: el parche ingenuo no basta**

```bash
python3 -c "from diagnostico import ping_ingenuo as p; print(p('127.0.0.1 \$(echo IGUAL_COMPROMETIDO)'), end='')"
```

```salida
verificando 127.0.0.1 IGUAL_COMPROMETIDO
```

El parche que solo borra `;` deja pasar `$(...)`, que también ejecuta un comando. Por eso no se filtran caracteres «malos» uno a uno: se valida contra una lista blanca de lo permitido y se ejecuta sin shell.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `verificando 127.0.0.1` y, en una línea aparte, `COMPROMETIDO`.
2. Ejecuta el Ejemplo 2. Debes ver: `entrada rechazada: no es una IP válida` y luego `verificando 127.0.0.1`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `verificando 127.0.0.1 IGUAL_COMPROMETIDO`, señal de que el parche ingenuo falló.

**Si no ves eso:** si el Ejemplo 1 no muestra `COMPROMETIDO`, revisa que `ping_vulnerable` usa `shell=True`. Si el Ejemplo 3 no inyecta, confirma que el `$()` llegó literal (en el comando va escapado como `\$()`).

### Tema 2: Inyección SQL y consultas parametrizadas · Aplicación · 45 min

#### Explicación

Un login que arma su consulta pegando el texto del usuario deja que ese texto cambie la lógica de la consulta. Es la puerta clásica para entrar sin contraseña.

**Para qué sirve:** ver por qué el `' OR '1'='1` funciona y cómo una consulta parametrizada lo vuelve inofensivo.

**Cómo se hace:** el fallo está en construir el SQL con concatenación de cadenas. La corrección usa parámetros (`?`): la base de datos recibe la consulta y los valores por separado, y nunca interpreta el valor como parte de la consulta.

**Por qué funciona:** con parámetros, el texto `' OR '1'='1` se guarda y se compara como una contraseña literal, que no coincide con ninguna. La base de datos jamás lo ve como lógica. Es el mismo principio del Tema 1: separar los datos de las instrucciones.

#### Ejemplos

```animacion
ciber9-sql
```

**Ejemplo 1 · El fallo: la consulta se arma con concatenación**

`login.py`

```python
import sqlite3

def base():
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE usuarios (usuario TEXT, clave TEXT)")
    con.execute("INSERT INTO usuarios VALUES ('admin', 'S3cr3t0-f4ro')")
    return con

def login_vulnerable(con, usuario, clave):
    sql = f"SELECT usuario FROM usuarios WHERE usuario='{usuario}' AND clave='{clave}'"
    fila = con.execute(sql).fetchone()
    return fila[0] if fila else None

def login_seguro(con, usuario, clave):
    sql = "SELECT usuario FROM usuarios WHERE usuario=? AND clave=?"
    fila = con.execute(sql, (usuario, clave)).fetchone()
    return fila[0] if fila else None
```

```bash
python3 -c "from login import base, login_vulnerable as l; c=base(); print('entró como:', l(c, 'admin', \"' OR '1'='1\"))"
```

```salida
entró como: admin
```

Sin saber la contraseña, el texto `' OR '1'='1` hace que la condición siempre sea verdadera, y el login devuelve al usuario `admin`. Se entró sin credenciales.

**Ejemplo 2 · La corrección: parámetros en vez de concatenación**

```bash
python3 -c "from login import base, login_seguro as l; c=base(); print('con el truco:', l(c, 'admin', \"' OR '1'='1\")); print('con la real:', l(c, 'admin', 'S3cr3t0-f4ro'))"
```

```salida
con el truco: None
con la real: admin
```

Con la consulta parametrizada, el mismo truco devuelve `None` (acceso denegado), y la contraseña real sí entra. El payload se trató como una contraseña literal, no como lógica.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Concatenar en el SQL | (el fallo) mezcla datos y consulta | El texto cambia la lógica |
| Marcador `?` | Separa la consulta de los valores | Vuelve la inyección posible |
| Pasar una tupla de valores | La base los trata como literales | Se interpretan como SQL |
| `fetchone` | Devuelve la fila si hubo coincidencia | — |

**Ejemplo 3 · Rompe y comprueba: mira el SQL que se arma**

```bash
python3 -c "u='admin'; c=\"' OR '1'='1\"; print(f\"SELECT usuario FROM usuarios WHERE usuario='{u}' AND clave='{c}'\")"
```

```salida
SELECT usuario FROM usuarios WHERE usuario='admin' AND clave='' OR '1'='1'
```

Al imprimir la consulta concatenada se ve el problema: el `clave=''` se cierra y queda un `OR '1'='1'` que siempre es verdadero. La versión parametrizada nunca arma esta cadena, por eso es inmune.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `entró como: admin`.
2. Ejecuta el Ejemplo 2. Debes ver: `con el truco: None` y `con la real: admin`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver la consulta con `OR '1'='1'` dentro.

**Si no ves eso:** si el Ejemplo 1 devuelve `None`, revisa que `login_vulnerable` concatena y no usa parámetros. Si el Ejemplo 2 deja entrar el truco, confirma que `login_seguro` pasa la tupla `(usuario, clave)` como segundo argumento.

### Tema 3: Credenciales débiles y cómo frenarlas · Aplicación · 40 min

#### Explicación

La inyección no es la única puerta. Una contraseña débil se adivina con una lista corta en segundos, y sin un freno, el atacante prueba miles por minuto.

**Para qué sirve:** ver por qué una contraseña débil cae y cómo un bloqueo tras varios intentos detiene la fuerza bruta.

**Cómo se hace:** un atacante prueba contraseñas de un diccionario contra el login. La defensa tiene dos partes: exigir contraseñas fuertes (que no están en los diccionarios) y bloquear la cuenta tras unos pocos intentos fallidos, para que probar miles deje de ser posible.

**Por qué funciona:** las listas de contraseñas filtradas tienen millones de entradas comunes; si la tuya está ahí, la complejidad del login no importa. Y un bloqueo tras cinco intentos convierte un ataque de un minuto en uno de años.

#### Ejemplos

```animacion
ciber9-credenciales
```

**Ejemplo 1 · El fallo: una contraseña débil cae al diccionario**

`fuerza.py`

```python
DICCIONARIO = ["123456", "password", "qwerty", "admin", "S3cr3t0-f4ro", "iloveyou"]

def adivinar(clave_real, diccionario):
    for intento, candidata in enumerate(diccionario, 1):
        if candidata == clave_real:
            return intento, candidata
    return None, None

class Login:
    def __init__(self, clave, max_intentos=5):
        self.clave = clave
        self.max_intentos = max_intentos
        self.fallos = 0
        self.bloqueado = False

    def probar(self, candidata):
        if self.bloqueado:
            return "BLOQUEADO"
        if candidata == self.clave:
            return "OK"
        self.fallos += 1
        if self.fallos >= self.max_intentos:
            self.bloqueado = True
        return "FALLO"

if __name__ == "__main__":
    import sys
    intento, clave = adivinar(sys.argv[1], DICCIONARIO)
    if clave:
        print(f"contraseña adivinada en el intento {intento}: {clave}")
    else:
        print("no estaba en el diccionario")
```

```bash
python3 fuerza.py 123456
```

```salida
contraseña adivinada en el intento 1: 123456
```

La contraseña `123456` aparece en la primera posición del diccionario: cae al primer intento. Una contraseña común no resiste ni un segundo.

**Ejemplo 2 · Una contraseña fuerte no está en la lista**

```bash
python3 fuerza.py "G7#kappa-91!zorro"
```

```salida
no estaba en el diccionario
```

Una contraseña larga y sin palabras comunes no está en el diccionario, así que el ataque por lista no la encuentra. La fortaleza de la contraseña es la primera defensa.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Diccionario | La lista de claves comunes a probar | — |
| Contraseña fuerte | No aparece en las listas filtradas | Se adivina en segundos |
| Contador de fallos | Cuenta los intentos seguidos | La fuerza bruta no tiene freno |
| Bloqueo por umbral | Detiene tras varios fallos | Se prueban miles por minuto |

**Ejemplo 3 · Rompe y comprueba: el bloqueo detiene la fuerza bruta**

```bash
python3 -c "from fuerza import Login; L=Login('clave-buena', max_intentos=3); print([L.probar(x) for x in ['a','b','c','d','clave-buena']])"
```

```salida
['FALLO', 'FALLO', 'FALLO', 'BLOQUEADO', 'BLOQUEADO']
```

Tras tres fallos la cuenta queda `BLOQUEADO`, y el intento siguiente ni siquiera se comprueba: aunque llegara la contraseña correcta, ya no se acepta hasta desbloquear. El atacante se queda sin intentos.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `contraseña adivinada en el intento 1: 123456`.
2. Ejecuta el Ejemplo 2. Debes ver: `no estaba en el diccionario`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `['FALLO', 'FALLO', 'FALLO', 'BLOQUEADO', 'BLOQUEADO']`.

**Si no ves eso:** si la contraseña fuerte aparece como adivinada, revisa que no esté en el `DICCIONARIO`. Si el bloqueo no salta, confirma que `max_intentos` es 3 y que `probar` incrementa `self.fallos`.

**Para ir más allá:** [OWASP Top 10](https://owasp.org/www-project-top-ten/) · [Inyección SQL (OWASP)](https://owasp.org/www-community/attacks/SQL_Injection) · [Inyección de comandos (OWASP)](https://owasp.org/www-community/attacks/Command_Injection) · [Hoja de referencia de autenticación (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy9-sqli
pregunta: ¿Cuál es la defensa correcta contra la inyección SQL?
texto: consultas parametrizadas
texto: prepared statements
pista: Nunca concatenar la entrada en el SQL.
paso: Concatenar la entrada del usuario permite inyectar SQL.
paso: Las consultas parametrizadas envían los datos aparte, no como código SQL.
```

```practica
id: cy9-credenciales
pregunta: Ante credenciales débiles, ¿qué medida las frena mejor?
opciones:
- Cambiar el puerto
- [x] Políticas de contraseña fuerte, bloqueo por intentos y MFA
- Ocultar el formulario
- Usar HTTP
pista: Dificultar el adivinado y el ataque por fuerza bruta.
paso: Una contraseña débil se adivina o se fuerza fácil.
paso: Contraseñas fuertes, bloqueo por intentos y MFA cierran esa vía.
```
