# Módulo 11: Informe profesional de pentest y comunicación de hallazgos
**Vienes de:** [Módulo 10: Post-explotación y escalada de privilegios en Linux](/curso/ciberseguridad/10).

**Sigues con:** [Módulo 12: Logs y telemetría (Blue Team): el diario del sistema Linux y Windows](/curso/ciberseguridad/12).

**Objetivo:** convertir todo lo encontrado en un informe que de verdad se arregle. Vas a dar forma a un hallazgo completo y comprobar que no le falta nada, generar un resumen ejecutivo sin jerga a partir de los hallazgos, y llevar un retest que mide cuánto se cerró de verdad. Todo con scripts en Python que producen el informe.

**Punto de partida:** los Módulos 5 a 10, con Python 3. Un hallazgo sin pasos reproducibles ni remediación rebota entre equipos y el fallo sigue abierto meses: el informe es lo que cierra el trabajo.

**Para practicar:** una estructura de hallazgo con su validador, un generador de resumen ejecutivo y un seguimiento de retest, todo en Python. Cada salida se ejecutó de verdad.

## Aprende construyendo

### Tema 1: La anatomía de un hallazgo completo · Integración · 40 min

#### Explicación

![Estructura de un informe profesional de seguridad: resumen ejecutivo, evidencia reproducible y remediación verificable](/content/figures/sw-editorial/ciber-m11-informe-hallazgo.svg)

Un reporte que solo dice «hay SQLi en el login» no se arregla: falta cómo reproducirlo, qué activo afecta, la evidencia y la solución. Un hallazgo incompleto es trabajo para quien lo recibe.

**Para qué sirve:** asegurar que cada hallazgo trae todo lo necesario para entenderlo, reproducirlo y cerrarlo, antes de publicar el informe.

**Cómo se hace:** se define qué campos son obligatorios (id, título, activo, severidad CVSS, pasos, evidencia, remediación) y un validador comprueba que ninguno falte. Si falta alguno, el hallazgo no es publicable.

**Por qué funciona:** los pasos reproducibles y la evidencia convierten una afirmación en un hecho que ingeniería puede verificar en dos minutos; la remediación les dice qué cambiar. Validar antes de publicar evita el ida y vuelta que deja los fallos abiertos.

#### Ejemplos

```animacion
ciber11-hallazgo
```

**Ejemplo 1 · El validador de hallazgos**

`hallazgo.py`

```python
CAMPOS = ["id", "titulo", "activo", "cvss", "pasos", "evidencia", "remediacion"]

H1 = {
    "id": "H-01",
    "titulo": "Inyección SQL en el login",
    "activo": "app-web (127.0.0.1:8085)",
    "cvss": 9.8,
    "pasos": ["enviar ' OR '1'='1 en el campo clave", "el login devuelve el usuario admin"],
    "evidencia": "salidas/sqli-01.txt",
    "remediacion": "usar consultas parametrizadas (marcadores ?)",
}

H2 = {"id": "H-02", "titulo": "Cookie de sesión sin flag Secure", "activo": "app-web", "cvss": 5.3}

# Exigir pasos, evidencia y remediación garantiza hallazgos reproducibles antes de publicar
def faltantes(h):
    return [c for c in CAMPOS if not h.get(c)]

if __name__ == "__main__":
    print("H-01 faltan:", faltantes(H1) or "nada, publicable")
    print("H-02 faltan:", faltantes(H2))
```

```bash
python3 hallazgo.py
```

```salida
H-01 faltan: nada, publicable
H-02 faltan: ['pasos', 'evidencia', 'remediacion']
```

El `H-01` está completo y es publicable. El `H-02` tiene título y severidad, pero le faltan los pasos, la evidencia y la remediación: así no sirve.

**Ejemplo 2 · Dar forma a un hallazgo en Markdown**

`formato.py`

```python
from hallazgo import H1

def a_markdown(h):
    lineas = [
        f"### {h['id']} · {h['titulo']} (CVSS {h['cvss']})",
        f"**Activo:** {h['activo']}",
        "**Pasos para reproducir:**",
    ]
    for i, paso in enumerate(h["pasos"], 1):
        lineas.append(f"{i}. {paso}")
    lineas.append(f"**Evidencia:** {h['evidencia']}")
    lineas.append(f"**Remediación:** {h['remediacion']}")
    return "\n".join(lineas)

if __name__ == "__main__":
    print(a_markdown(H1))
```

```bash
python3 formato.py
```

```salida
### H-01 · Inyección SQL en el login (CVSS 9.8)
**Activo:** app-web (127.0.0.1:8085)
**Pasos para reproducir:**
1. enviar ' OR '1'='1 en el campo clave
2. el login devuelve el usuario admin
**Evidencia:** salidas/sqli-01.txt
**Remediación:** usar consultas parametrizadas (marcadores ?)
```

El mismo hallazgo, ya con forma de informe: título con severidad, activo, pasos numerados, evidencia y remediación. Cualquiera puede reproducirlo y cerrarlo con esto.

**Ejemplo 3 · Rompe y comprueba: un hallazgo sin pasos no es publicable**

```bash
python3 -c "from hallazgo import H1, faltantes; h=dict(H1); h['pasos']=[]; print('faltan:', faltantes(h))"
```

```salida
faltan: ['pasos']
```

Al quitarle los pasos al `H-01`, el validador lo marca como incompleto: sin pasos reproducibles, un hallazgo no se puede publicar por crítico que sea.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 3. Debes ver: `faltan: ['pasos']`.

**Si no ves eso:** si `H-02` sale como publicable, revisa que `faltantes` usa `not h.get(c)` para campos ausentes o vacíos. Si falla la importación, confirma que `hallazgo.py` está en la misma carpeta.

### Tema 2: El resumen ejecutivo sin jerga · Integración · 35 min

#### Explicación

Dirección no lee los pasos de reproducción: quiere saber qué riesgo hay y qué se arregla primero. El resumen ejecutivo traduce lo técnico a decisiones.

**Para qué sirve:** generar, a partir de los hallazgos, un resumen corto con el conteo por severidad y una frase de riesgo que cualquiera entienda.

**Cómo se hace:** se agrupan los hallazgos por franja de severidad (según su CVSS) y se redacta una frase que resume el estado. El detalle técnico queda en el cuerpo del informe; el resumen va primero y sin jerga.

**Por qué funciona:** separar los dos lectores (dirección e ingeniería) hace que cada uno encuentre lo suyo. Un resumen que dice «2 hallazgos críticos exponen datos de clientes» mueve a la acción mejor que una tabla de CVSS.

#### Ejemplos

```animacion
ciber11-resumen
```

**Ejemplo 1 · El resumen por severidad**

`resumen.py`

```python
HALLAZGOS = [
    {"id": "H-01", "cvss": 9.8},
    {"id": "H-02", "cvss": 7.5},
    {"id": "H-03", "cvss": 9.1},
    {"id": "H-04", "cvss": 4.2},
    {"id": "H-05", "cvss": 3.1},
]

# Agrupar por franja CVSS traduce métricas técnicas en plazos de remediación para gestión
def franja(cvss):
    if cvss >= 9.0: return "critica"
    if cvss >= 7.0: return "alta"
    if cvss >= 4.0: return "media"
    return "baja"

def resumen(hallazgos):
    conteo = {"critica": 0, "alta": 0, "media": 0, "baja": 0}
    for h in hallazgos:
        conteo[franja(h["cvss"])] += 1
    print(f"Hallazgos: {len(hallazgos)} "
          f"({conteo['critica']} críticos, {conteo['alta']} altos, "
          f"{conteo['media']} medios, {conteo['baja']} bajos)")
    if conteo["critica"]:
        print(f"Riesgo: {conteo['critica']} hallazgos críticos requieren acción en 24-48 horas.")
    else:
        print("Riesgo: sin hallazgos críticos; remediación programable.")

if __name__ == "__main__":
    resumen(HALLAZGOS)
```

```bash
python3 resumen.py
```

```salida
Hallazgos: 5 (2 críticos, 1 altos, 1 medios, 1 bajos)
Riesgo: 2 hallazgos críticos requieren acción en 24-48 horas.
```

El resumen cuenta por franja y escribe la frase de riesgo: dos críticos piden acción inmediata. Dirección lee esto y decide, sin tocar un solo CVSS.

**Ejemplo 2 · Rompe y comprueba: sin críticos cambia el mensaje**

```bash
python3 -c "from resumen import resumen; resumen([{'id':'H-1','cvss':5.0},{'id':'H-2','cvss':3.0}])"
```

```salida
Hallazgos: 2 (0 críticos, 0 altos, 1 medios, 1 bajos)
Riesgo: sin hallazgos críticos; remediación programable.
```

Con hallazgos pero ninguno crítico, la frase de riesgo cambia a «remediación programable»: el mensaje se ajusta a la gravedad real en vez de alarmar siempre igual.

#### Comprueba que funciona

1. Confirma que el conteo suma 5 y coincide con los CVSS de la lista.
2. Rompe y comprueba: ejecuta el Ejemplo 2. Debes ver: `Riesgo: sin hallazgos críticos; remediación programable.`

**Si no ves eso:** si el conteo no cuadra, revisa los umbrales de `franja`. Si la frase no cambia, confirma que el mensaje depende de `conteo["critica"]`.

### Tema 3: El retest y la tasa de cierre · Integración · 35 min

#### Explicación

El informe no termina cuando se entrega: termina cuando los fallos se cierran. El retest vuelve a probar cada hallazgo y mide cuánto se arregló de verdad.

**Para qué sirve:** llevar el estado de cada hallazgo (abierto o cerrado) y calcular la tasa de cierre, que es la métrica que dice si el trabajo sirvió.

**Cómo se hace:** cada hallazgo guarda su estado tras el retest. Un script cuenta cuántos se cerraron y calcula el porcentaje. Un hallazgo solo pasa a «cerrado» si el retest confirma que ya no se reproduce.

**Por qué funciona:** «lo arreglamos» no es evidencia; volver a ejecutar los pasos y no reproducir el fallo, sí. La tasa de cierre convierte el seguimiento en un número que dirección puede exigir y verificar.

#### Ejemplos

```animacion
ciber11-retest
```

**Ejemplo 1 · La tasa de cierre tras el retest**

`retest.py`

```python
def tasa_cierre(hallazgos):
    cerrados = sum(1 for h in hallazgos if h["estado"] == "cerrado")
    total = len(hallazgos)
    # El resguardo evita división por cero cuando un retest no contiene hallazgos
    pct = round(100 * cerrados / total) if total else 0
    for h in hallazgos:
        print(f"{h['id']}: {h['estado']}")
    print(f"cierre: {cerrados}/{total} ({pct}%)")
    return pct

RETEST = [
    {"id": "H-01", "estado": "cerrado"},
    {"id": "H-02", "estado": "cerrado"},
    {"id": "H-03", "estado": "abierto"},
    {"id": "H-04", "estado": "cerrado"},
]

if __name__ == "__main__":
    tasa_cierre(RETEST)
```

```bash
python3 retest.py
```

```salida
H-01: cerrado
H-02: cerrado
H-03: abierto
H-04: cerrado
cierre: 3/4 (75%)
```

Tres de cuatro hallazgos se cerraron: 75 % de cierre. El `H-03` sigue abierto y es lo único que queda por rematar. El número dice exactamente dónde está el trabajo.

**Ejemplo 2 · Rompe y comprueba: un cierre sin evidencia se reabre**

```bash
python3 -c "from retest import tasa_cierre; r=[{'id':'H-03','estado':'abierto'},{'id':'H-05','estado':'cerrado'}]; tasa_cierre(r)"
```

```salida
H-03: abierto
H-05: cerrado
cierre: 1/2 (50%)
```

Si el retest no reproduce el fallo, el hallazgo queda cerrado; si lo reproduce, vuelve a «abierto» y cuenta como no cerrado. Aquí uno de los dos sigue abierto, así que el cierre es del 50 %: la métrica solo sube con evidencia real.

#### Comprueba que funciona

1. Rompe y comprueba: ejecuta el Ejemplo 2. Debes ver: `cierre: 1/2 (50%)`.

**Si no ves eso:** si el porcentaje sale mal, revisa la división `100 * cerrados / total` y el redondeo. Si cuenta un abierto como cerrado, confirma que compara con la cadena `"cerrado"`.

**Para ir más allá:** [Guía de reporte de la OWASP WSTG](https://owasp.org/www-project-web-security-testing-guide/) · [Estándar de ejecución de pentest (PTES): informe](http://www.pentest-standard.org/index.php/Reporting) · [NIST SP 800-115: pruebas de seguridad](https://csrc.nist.gov/publications/detail/sp/800-115/final) · [Plantillas de informe de pentest](https://github.com/juliocesarfort/public-pentesting-reports)

### Tema 4: Mapa de certificaciones en ciberseguridad y ruta profesional · Integración · 30 min

#### Explicación

Las certificaciones no sustituyen a la práctica, pero ayudan a ordenar el estudio y a demostrar conocimientos ante reclutadores. Elegir mal cuesta dinero y meses estudiando contenido que no encaja con tu rol.

Divide el camino por especialidad: **SOC / Blue Team** (CompTIA Security+, BTL1, CySA+, GCIH), **Pentest** (eJPT, PNPT/CPTS, OSCP) y **AppSec** (BSCP, OSWE). Prioriza exámenes prácticos con laboratorio e informe escrito sobre la memorización de bancos de preguntas.

#### Ejemplos

```animacion
ciber11-certificaciones
```

`ruta_certificaciones.py`

```python
RUTAS = {
    "soc": [("Inicial", "CompTIA Security+ (opcion multiple)"), ("Intermedio", "BTL1 / CySA+ (practico y analisis)"), ("Avanzado", "GCIH / CCD (respuesta a incidentes)")],
    "pentest": [("Inicial", "eJPT (practico en laboratorio)"), ("Intermedio", "PNPT / CPTS (informe y AD)"), ("Avanzado", "OSCP (24h practico + informe)")],
    "appsec": [("Inicial", "CompTIA Security+"), ("Intermedio", "Burp Suite BSCP (practico web)"), ("Avanzado", "OSWE (auditoria de codigo)")],
}

def recomendar(rol):
    if rol not in RUTAS:
        raise ValueError(f"Rol desconocido: {rol}. Validos: {', '.join(RUTAS)}")
    return [f"{nivel}: {cert}" for nivel, cert in RUTAS[rol]]

for linea in recomendar("soc"):
    print(linea)
try:
    recomendar("espacial")
except ValueError as e:
    print("ERROR:", e)
```

```bash
python3 ruta_certificaciones.py
```

```salida
Inicial: CompTIA Security+ (opcion multiple)
Intermedio: BTL1 / CySA+ (practico y analisis)
Avanzado: GCIH / CCD (respuesta a incidentes)
ERROR: Rol desconocido: espacial. Validos: soc, pentest, appsec
```

#### Comprueba que funciona

1. Ejecuta `python3 ruta_certificaciones.py` y prueba cambiar `"soc"` por `"pentest"` o `"appsec"`.
2. **Rompe y comprueba · 2 min:** pasa un rol fuera de la tabla (como `"espacial"`). El programa debe lanzar `ValueError` listando los roles válidos.

**Si no ves eso:** revisa que el nombre del rol esté en minúsculas y coincida con las claves de `RUTAS`.

## Autoevaluación del capítulo

```practica
id: cy11-ejecutivo
pregunta: El resumen ejecutivo de un informe de pentest debe estar escrito para...
opciones:
- Otros hackers, con toda la jerga técnica
- [x] Directivos sin perfil técnico: riesgo e impacto al negocio, sin jerga
- El compilador
- Nadie, es opcional
pista: Lo leen quienes deciden presupuesto, no técnicos.
paso: El detalle técnico va en el cuerpo del informe.
paso: El resumen ejecutivo traduce el riesgo a impacto de negocio, sin jerga.
```

```practica
id: cy11-retest
pregunta: ¿Qué es el "retest" tras un pentest?
opciones:
- Repetir todo el pentest desde cero
- [x] Volver a probar los hallazgos para confirmar que las correcciones funcionaron
- Borrar el informe
- Un nuevo contrato
pista: Verifica que lo reportado quedó cerrado.
paso: El cliente corrige los hallazgos reportados.
paso: El retest comprueba que esas correcciones realmente cerraron la vulnerabilidad.
```
