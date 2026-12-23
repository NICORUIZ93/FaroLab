# Módulo 15: OWASP Top 10 en profundidad

**Vienes de:** [Módulo 14: Hardening, defensa en profundidad, Zero Trust y auditoría con Lynis](/curso/ciberseguridad/14).

**Sigues con:** [Módulo 16: Seguridad en la nube y en contenedores](/curso/ciberseguridad/16).

El **OWASP Top 10** es la lista de referencia de los riesgos más críticos en aplicaciones web, mantenida por la comunidad OWASP. Ya tocaste varios riesgos sueltos en módulos anteriores; aquí los organizas de forma **sistemática** para auditar cualquier aplicación con un método, no por corazonadas. Veremos las categorías con un ejemplo ejecutable de las dos más clásicas: inyección y control de acceso roto.

## Aprende construyendo

### Tema 1: Las diez categorías y cómo se auditan · Avanzado · 35 min

#### Objetivos
Al terminar sabrás:
- nombrar las categorías del OWASP Top 10 y qué defiende cada una.
- usarlas como **lista de verificación** al revisar una aplicación.
- priorizar: no todas pesan igual en cada aplicación.

#### Cómo funciona

```mermaid
flowchart TD
  A["A01 Control de acceso roto"] --> R["Revisión sistemática"]
  B["A02 Mala configuración"] --> R
  C["A04 Fallos criptográficos"] --> R
  D["A05 Inyección (SQLi, XSS)"] --> R
  E["A07 Fallos de autenticación"] --> R
  R --> INF["Informe priorizado por riesgo"]
```

El Top 10 agrupa los riesgos por **causa**, no por tecnología. Auditar es recorrer la lista categoría por categoría y preguntar si tu aplicación cumple cada defensa. No todas pesan igual: prioriza según los datos que maneja y lo que está expuesto.

La edición vigente es la **2025**. Estas son sus diez categorías:

| Código | Categoría | Qué revisar primero |
|---|---|---|
| **A01** | Control de acceso roto (incluye SSRF) | ¿El servidor comprueba el permiso sobre cada recurso? |
| **A02** | Mala configuración de seguridad | ¿Hay modo debug o credenciales por defecto? |
| **A03** | Fallos en la cadena de suministro de software | ¿Sabes de dónde viene cada dependencia y cómo se construye? |
| **A04** | Fallos criptográficos | ¿Los datos sensibles viajan y se guardan protegidos? |
| **A05** | Inyección (SQLi, XSS) | ¿La entrada va separada de las instrucciones? |
| **A06** | Diseño inseguro | ¿Se pensaron los abusos antes de programar? |
| **A07** | Fallos de autenticación | ¿Hay límite de intentos y MFA? |
| **A08** | Fallos de integridad de software o datos | ¿Se verifica lo que se descarga o se deserializa? |
| **A09** | Fallos de registro y alertas | ¿Alguien se entera cuando algo sale mal? |
| **A10** | Mal manejo de condiciones excepcionales | ¿Un error deja la aplicación cerrada o abierta? |

> **Si vienes de la edición 2021:** Inyección pasó de A03 a A05, Fallos criptográficos de A02 a A04 y Mala configuración de A05 a A02. En un informe escribe siempre el año, por ejemplo `A05:2025`.

#### Conceptos clave
- **A01 Control de acceso roto:** fallar al comprobar *qué* puede hacer un usuario ya autenticado (p. ej. cambiar un id en la URL y ver datos de otro).
- **A05 Inyección:** entrada del usuario que el sistema interpreta como instrucción (consulta SQL, HTML, comando de shell).
- **Modelo de amenazas:** antes de auditar, listar activos, entradas y confianza; el Top 10 es el catálogo con el que se cruzan.

#### Implementación paso a paso
Recorre esta lista mínima sobre cualquier endpoint que revises:

```text
[ ] A01  ¿Comprueba el servidor que ESTE usuario puede ver/editar ESTE recurso?
[ ] A02  ¿Están desactivados debug, cabeceras reveladoras y credenciales por defecto?
[ ] A04  ¿Viajan y se guardan protegidos los datos sensibles (TLS, hash de contraseñas)?
[ ] A05  ¿Toda entrada que llega a SQL/HTML/shell va parametrizada o escapada?
[ ] A07  ¿Hay límite de intentos, MFA y tokens de sesión seguros?
```

#### Ejercicio verificable 1
Toma una aplicación que conozcas (o la de prácticas) y recorre las cinco casillas de arriba sobre un solo endpoint (por ejemplo "ver mi factura"). Para cada casilla escribe "cumple" o "no cumple + por qué". El entregable verificable es esa tabla de 5 filas: es un mini-informe de auditoría real.

### Tema 2: Inyección (A05) en vivo: concatenar vs parametrizar · Avanzado · 40 min

#### Objetivos
Al terminar sabrás:
- por qué concatenar entrada del usuario en una consulta SQL permite inyección.
- cómo una consulta **parametrizada** neutraliza el ataque.
- extrapolar la misma idea a XSS y a inyección de comandos.

#### Cómo funciona

```mermaid
flowchart LR
  U["Entrada: x' OR '1'='1"] --> C{"¿se concatena o se parametriza?"}
  C -->|concatena| V["el motor lee OR 1=1 como lógica -> devuelve TODO"]
  C -->|parametriza| S["el motor trata la entrada como texto -> no coincide nada"]
```

Cuando concatenas la entrada dentro del texto de la consulta, el motor no distingue tus datos de tu código: una entrada como `x' OR '1'='1` cierra la comilla y agrega lógica que siempre es verdadera, devolviendo toda la tabla. Al **parametrizar** (usar `?` o `:nombre` y pasar la entrada aparte), el motor trata la entrada como un valor literal: nunca la interpreta como SQL.

#### Conceptos clave
- **Consulta parametrizada / preparada:** el SQL y los datos viajan por canales separados; la entrada no puede cambiar la estructura de la consulta.
- **Defensa equivalente en XSS:** escapar/codificar la salida en HTML; en inyección de comandos: no construir la línea de shell concatenando entrada.

#### Implementación paso a paso

```python
import sqlite3
c = sqlite3.connect(':memory:'); cur = c.cursor()
cur.execute('CREATE TABLE usuarios(id INT, nombre TEXT, rol TEXT)')
cur.executemany('INSERT INTO usuarios VALUES(?,?,?)',
                [(1,'ana','user'),(2,'admin','admin')])

entrada = "x' OR '1'='1"

# VULNERABLE: concatenación
q = "SELECT nombre,rol FROM usuarios WHERE nombre='" + entrada + "'"
print('concatenada  ->', cur.execute(q).fetchall())

# SEGURA: parametrizada
r = cur.execute('SELECT nombre,rol FROM usuarios WHERE nombre=?', (entrada,)).fetchall()
print('parametrizada->', r)
```

```salida
concatenada  -> [('ana', 'user'), ('admin', 'admin')]
parametrizada-> []
```

La versión concatenada devolvió **toda** la tabla (la inyección funcionó); la parametrizada devolvió vacío porque buscó un usuario que literalmente se llama `x' OR '1'='1`, que no existe.

#### Ejercicio verificable 2
Reproduce el script. Confirma que la consulta concatenada devuelve las dos filas y la parametrizada devuelve `[]`. Luego cambia `entrada` por un nombre normal (`'ana'`): ambas versiones devuelven solo a ana. Eso demuestra que parametrizar no cambia el comportamiento legítimo, solo cierra la inyección.

## Qué sigue

En el **Módulo 16** subes la auditoría a la infraestructura moderna: seguridad en la **nube** (IAM, buckets, grupos de seguridad) y en **contenedores** (imágenes, secretos, superficie del contenedor), donde reaparecen varias categorías del Top 10 a otra escala.

## Práctica rápida

Comprueba lo esencial de este capítulo:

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
