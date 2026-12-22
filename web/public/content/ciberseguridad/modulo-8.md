# Módulo 8: Análisis de vulnerabilidades: CVE, CVSS y validación antes de explotar
**Vienes de:** [Módulo 7: Escaneo de puertos y enumeración de servicios con Nmap](/curso/ciberseguridad/7).

**Sigues con:** [Módulo 9: Explotación controlada: inyección de comandos, SQL y credenciales débiles](/curso/ciberseguridad/9).

**Objetivo:** convertir una versión de software en una decisión de riesgo. Vas a calcular la severidad de una vulnerabilidad con la fórmula real de CVSS, priorizar hallazgos combinando esa nota con la exposición, y cruzar las versiones que encontraste con una base de CVE para separar lo explotable de los falsos positivos.

**Punto de partida:** los Módulos 5 a 7, con Python 3. Aquí no se explota nada todavía: se analiza y se prioriza, que es lo que separa un informe útil de una lista de alarmas sin filtrar.

**Para practicar:** una calculadora de CVSS, un priorizador por riesgo efectivo y un cruzador de versiones contra una base de CVE local, todo en Python. Cada salida se ejecutó de verdad.

## Aprende construyendo

### Tema 1: La escala CVSS y de dónde sale la nota · Aplicación · 45 min

#### Explicación

«Esto es crítico» no es un argumento. CVSS pone un número de 0.1 a 10.0 a cada vulnerabilidad a partir de métricas concretas, para que la urgencia no dependa del nervio de quien reporta.

**Para qué sirve:** justificar con una fórmula por qué un hallazgo es crítico y otro no, y poder comparar dos vulnerabilidades con la misma vara.

**Cómo se hace:** la nota base sale de dos grupos de métricas. La **explotabilidad** (cómo de fácil es: vector de ataque, complejidad, privilegios, interacción) y el **impacto** (qué se pierde en confidencialidad, integridad y disponibilidad). Un vector como `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H` resume todo eso en texto.

**Por qué funciona:** al descomponer la severidad en métricas medibles, dos analistas distintos llegan al mismo número para la misma vulnerabilidad. El `Scope` (alcance) es la métrica más sutil: cuando un fallo permite saltar del componente vulnerable a otro, el impacto cuenta más.

#### Ejemplos

```animacion
ciber8-cvss
```

**Ejemplo 1 · La calculadora de CVSS base**

`cvss.py`

```python
import math, sys

AV = {"N": 0.85, "A": 0.62, "L": 0.55, "P": 0.2}
AC = {"L": 0.77, "H": 0.44}
UI = {"N": 0.85, "R": 0.62}
PR_U = {"N": 0.85, "L": 0.62, "H": 0.27}
PR_C = {"N": 0.85, "L": 0.68, "H": 0.5}
CIA = {"H": 0.56, "L": 0.22, "N": 0.0}

def redondea(x):
    entero = int(round(x * 100000))
    if entero % 10000 == 0:
        return entero / 100000.0
    return (math.floor(entero / 10000) + 1) / 10.0

def base(vector):
    m = dict(par.split(":") for par in vector.split("/"))
    cambia = m["S"] == "C"
    pr = (PR_C if cambia else PR_U)[m["PR"]]
    explot = 8.22 * AV[m["AV"]] * AC[m["AC"]] * pr * UI[m["UI"]]
    iss = 1 - (1 - CIA[m["C"]]) * (1 - CIA[m["I"]]) * (1 - CIA[m["A"]])
    if cambia:
        impacto = 7.52 * (iss - 0.029) - 3.25 * (iss - 0.02) ** 15
    else:
        impacto = 6.42 * iss
    if impacto <= 0:
        return 0.0
    bruto = min((1.08 if cambia else 1.0) * (impacto + explot), 10)
    return redondea(bruto)

if __name__ == "__main__":
    v = sys.argv[1]
    print(f"{v} -> {base(v)}")
```

```bash
python3 cvss.py AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H
```

```salida
AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H -> 9.8
```

Ese vector describe un fallo explotable por red, sin privilegios ni interacción, con impacto total: la calculadora le da la nota más alta de la franja crítica.

**Ejemplo 2 · El mismo fallo, pero cambiando el alcance**

```bash
python3 cvss.py AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H
python3 cvss.py AV:L/AC:H/PR:L/UI:R/S:U/C:L/I:L/A:N
```

```salida
AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H -> 10.0
AV:L/AC:H/PR:L/UI:R/S:U/C:L/I:L/A:N -> 3.3
```

El primero, con `S:C` (el fallo salta a otro componente), sube hasta el tope de 10.0. El segundo, un fallo local, difícil, con privilegios e interacción y poco impacto, cae a la franja baja. La misma fórmula ordena los dos extremos.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Explotabilidad | Mide cómo de fácil es el ataque | La nota ignora la barrera de entrada |
| Impacto (C/I/A) | Mide qué se pierde | No se distingue una fuga de un borrado |
| `S` (alcance) | Marca si el fallo salta de componente | Se subestima un escape de sandbox |
| `redondea` | Redondeo oficial hacia arriba | Las notas no coinciden con el NVD |

**Ejemplo 3 · Rompe y comprueba: sin impacto no hay severidad**

```bash
python3 cvss.py AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N
```

```salida
AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N -> 0.0
```

Si las tres métricas de impacto son `N` (nada se pierde), el impacto es cero y la nota baja a `0.0`, por fácil que sea el ataque. Una vulnerabilidad sin consecuencias no es una vulnerabilidad: CVSS lo refleja.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: el vector seguido de `-> 9.8`.
2. Ejecuta el Ejemplo 2. Debes ver: el primero en `10.0` y el segundo en la franja baja (entre `0.1` y `3.9`).
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `-> 0.0`.

**Si no ves eso:** si la nota sale distinta, revisa los pesos de las tablas (`AV`, `AC`, etc.) contra la especificación 3.1. Si da error al partir el vector, confirma que escribiste las ocho métricas separadas por `/`.

### Tema 2: Priorización por riesgo efectivo · Aplicación · 35 min

#### Explicación

La nota CVSS mide el fallo en abstracto. El riesgo real también depende de dónde está: un 9.8 en un puerto interno bloqueado puede ser menos urgente que un 7.5 expuesto a Internet.

**Para qué sirve:** ordenar los hallazgos por lo que de verdad hay que arreglar primero, no solo por su número.

**Cómo se hace:** a cada hallazgo se le añade si está expuesto a Internet, y se ordena primero por exposición y luego por CVSS. A cada franja se le asigna una ventana de remediación.

**Por qué funciona:** reportar cien alarmas sin orden destruye la credibilidad del auditor. Una lista corta y priorizada, que dice qué arreglar esta semana y qué puede esperar, es lo que un equipo puede ejecutar de verdad.

#### Ejemplos

```animacion
ciber8-prioridad
```

**Ejemplo 1 · El priorizador por exposición y CVSS**

`triaje.py`

```python
HALLAZGOS = [
    {"id": "H-01", "titulo": "Command Injection en /api/ping", "cvss": 9.8, "expuesto": True},
    {"id": "H-02", "titulo": "Puerto MySQL abierto solo en LAN", "cvss": 9.1, "expuesto": False},
    {"id": "H-03", "titulo": "Robo de sesión por cookie sin flags", "cvss": 7.5, "expuesto": True},
    {"id": "H-04", "titulo": "Cabecera Server revela versión", "cvss": 3.1, "expuesto": True},
]

def nivel(score):
    if score >= 9.0: return "CRITICA"
    if score >= 7.0: return "ALTA"
    if score >= 4.0: return "MEDIA"
    return "BAJA"

def triaje(hallazgos):
    for h in sorted(hallazgos, key=lambda x: (x["expuesto"], x["cvss"]), reverse=True):
        zona = "INTERNET" if h["expuesto"] else "INTERNO"
        print(f"{h['id']} | {nivel(h['cvss']):7s} {h['cvss']:4} | {zona:8s} | {h['titulo']}")

if __name__ == "__main__":
    triaje(HALLAZGOS)
```

```bash
python3 triaje.py
```

```salida
H-01 | CRITICA  9.8 | INTERNET | Command Injection en /api/ping
H-03 | ALTA     7.5 | INTERNET | Robo de sesión por cookie sin flags
H-04 | BAJA     3.1 | INTERNET | Cabecera Server revela versión
H-02 | CRITICA  9.1 | INTERNO  | Puerto MySQL abierto solo en LAN
```

El Command Injection expuesto va primero. Fíjate en que el MySQL con CVSS 9.1 queda por debajo del robo de sesión 7.5: la exposición a Internet pesa más que medio punto de severidad.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `expuesto` | Dice si el fallo da a Internet | Se prioriza solo por el número |
| Orden por dos claves | Exposición primero, CVSS después | Lo interno tapa lo expuesto |
| `nivel` | Traduce el número a una franja | Cuesta leer la urgencia de un vistazo |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: cuatro líneas, con `H-01` arriba y `H-02` el último de los expuestos... observa el orden completo.
2. Confirma que los tres expuestos (`INTERNET`) salen antes que el interno (`INTERNO`), aunque el interno tenga CVSS 9.1.
3. Rompe y comprueba: cambia `"expuesto": False` del `H-02` a `True` y vuelve a ejecutar. Ahora el `H-02` (9.1) sube por encima del `H-03` (7.5).

**Si no ves eso:** si el orden no cambia, revisa que ordenas por la tupla `(expuesto, cvss)` con `reverse=True`. Si las columnas se desalinean, es solo el ancho del texto, no afecta el orden.

### Tema 3: Falsos positivos y cruce con la base de CVE · Aplicación · 40 min

#### Explicación

Un escáner que ve «nginx 1.18» y grita «¡vulnerable!» suele equivocarse: muchas distribuciones parchean sin cambiar el número de versión. Reportar sin validar quema la credibilidad.

**Para qué sirve:** cruzar la versión detectada con el rango afectado de cada CVE, para quedarte solo con lo que de verdad aplica.

**Cómo se hace:** una base de CVE local guarda, por producto, el rango de versiones afectadas. Un cruzador compara la versión detectada con ese rango y marca solo las que caen dentro. La comparación se hace por números de versión, no por texto.

**Por qué funciona:** comparar `1.18.0` con un rango `[0.6.18, 1.20.0)` como texto fallaría (`"1.9" > "1.18"` alfabéticamente). Convertir cada versión a una tupla de números ordena bien. Aun así, un acierto es un candidato: el backporting puede hacer que una versión «afectada» ya esté parcheada, y eso se confirma en el changelog del paquete.

#### Ejemplos

```animacion
ciber8-cve
```

**Ejemplo 1 · La base de CVE y el cruzador por versión**

`cvedb.json`

```json
[
  {"cve": "CVE-2021-23017", "producto": "nginx", "desde": "0.6.18", "hasta": "1.20.1", "cvss": 7.7},
  {"cve": "CVE-2019-11043", "producto": "php-fpm", "desde": "7.1.0", "hasta": "7.3.11", "cvss": 9.8},
  {"cve": "CVE-2014-0160", "producto": "openssl", "desde": "1.0.1", "hasta": "1.0.1g", "cvss": 7.5}
]
```

`cruzar.py`

```python
import json, re, sys

def tupla(v):
    numeros = re.findall(r"\d+", v)
    letras = re.findall(r"[a-z]", v)
    return tuple(int(n) for n in numeros) + (letras[0] if letras else "",)

def afecta(version, desde, hasta):
    return tupla(desde) <= tupla(version) < tupla(hasta)

def cruzar(producto, version, base):
    for cve in base:
        if cve["producto"] == producto and afecta(version, cve["desde"], cve["hasta"]):
            print(f"{cve['cve']} (CVSS {cve['cvss']}) afecta a {producto} {version} -> VALIDAR en changelog")

if __name__ == "__main__":
    base = json.load(open("cvedb.json"))
    cruzar(sys.argv[1], sys.argv[2], base)
    print("fin")
```

```bash
python3 cruzar.py nginx 1.18.0
```

```salida
CVE-2021-23017 (CVSS 7.7) afecta a nginx 1.18.0 -> VALIDAR en changelog
fin
```

La versión `1.18.0` cae dentro del rango de `CVE-2021-23017`, así que el cruzador la marca como candidata a validar. No dice «vulnerable» a secas: dice «revisa el changelog», porque el backporting puede haberla parcheado.

**Ejemplo 2 · Una versión fuera de rango no genera hallazgo**

```bash
python3 cruzar.py nginx 1.21.0
python3 cruzar.py php-fpm 7.2.0
```

```salida
fin
CVE-2019-11043 (CVSS 9.8) afecta a php-fpm 7.2.0 -> VALIDAR en changelog
fin
```

La `nginx 1.21.0` queda por encima del rango y no produce ninguna línea: no es un falso positivo que reportar. La `php-fpm 7.2.0`, en cambio, sí cae dentro de su CVE y se marca.

Entiende cada pieza antes de seguir:

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `cvedb.json` | Rango afectado por cada CVE | Hay que buscar a mano cada versión |
| `tupla` | Compara versiones como números | `1.9` saldría mayor que `1.18` |
| rango `[desde, hasta)` | Marca solo lo que de verdad aplica | Falsos positivos en versiones parcheadas |
| «VALIDAR en changelog» | Recuerda el backporting | Se reporta un fallo ya corregido |

**Ejemplo 3 · Rompe y comprueba: comparar versiones como texto**

```bash
python3 -c "print('como texto:', '1.9.0' < '1.18.0'); print('como numeros:', (1,9,0) < (1,18,0))"
```

```salida
como texto: False
como numeros: True
```

Como texto, `1.9.0` sale *mayor* que `1.18.0` (porque `9` va después de `1`), lo que haría fallar el rango. Como tupla de números, el orden es correcto. Por eso el cruzador convierte cada versión antes de compararla.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver: `CVE-2021-23017 (CVSS 7.7) afecta a nginx 1.18.0 -> VALIDAR en changelog`.
2. Ejecuta el Ejemplo 2. Debes ver: que `nginx 1.21.0` no genera ninguna línea de CVE, y que `php-fpm 7.2.0` sí marca `CVE-2019-11043`.
3. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `como texto: False` y `como numeros: True`.

**Si no ves eso:** si una versión dentro de rango no se marca, revisa que `tupla` extrae bien los números con la expresión regular. Si `cruzar.py` no abre la base, confirma que `cvedb.json` está en la misma carpeta y es JSON válido.

**Para ir más allá:** [Calculadora oficial de CVSS 3.1](https://www.first.org/cvss/calculator/3.1) · [Base de datos nacional de vulnerabilidades (NVD)](https://nvd.nist.gov/) · [Lista CVE de MITRE](https://cve.mitre.org/) · [CWE: tipos de debilidad](https://cwe.mitre.org/)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy8-cvss
pregunta: ¿En qué rango va la nota base de CVSS?
opciones:
- 0 a 1
- [x] 0.0 a 10.0
- 1 a 100
- A, B, C
pista: Diez es lo más crítico.
paso: CVSS puntúa la severidad de una vulnerabilidad.
paso: Su escala base va de 0.0 (nula) a 10.0 (crítica).
```

```practica
id: cy8-riesgo
pregunta: Una CVE con CVSS 9.8 pero en un servicio NO expuesto y sin datos sensibles...
opciones:
- Siempre es la máxima prioridad
- [x] Puede tener menor riesgo EFECTIVO que una 7.0 expuesta a internet con datos críticos
- No se reporta
- Es un falso positivo seguro
pista: El contexto (exposición, impacto real) ajusta la prioridad.
paso: CVSS mide severidad teórica, no el contexto del activo.
paso: El riesgo efectivo pondera exposición e impacto real, y puede reordenar prioridades.
```
