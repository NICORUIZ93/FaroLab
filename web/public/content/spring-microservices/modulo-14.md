# Módulo 14: Decisiones de arquitectura (ADR) y diagramas C4 en Git

**Objetivo:** dejar por escrito el porqué de cada decisión técnica de `reparto-ms` con **ADRs inmutables** y diagramas **C4 como código (Mermaid)**, versionados en Git junto al código y revisados en los mismos Pull Requests, verificando todo con comandos `git` reales.

**Vienes de:** [Módulo 13: Contenedores y Docker Compose](/curso/spring-microservices/13).

**Sigues con:** [Módulo 15: Fitness Functions en CI con ArchUnit](/curso/spring-microservices/15).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

Un año después de construir `reparto-ms`, nadie recordará por qué cada servicio tiene su propia base de datos ni por qué se eligió Outbox en lugar de publicar directo en Kafka. Sin esa memoria, los equipos repiten debates ya resueltos o deshacen decisiones críticas sin conocer sus consecuencias.

Un **ADR** (*Architecture Decision Record*) es un archivo Markdown corto, guardado en `docs/adr/` dentro del mismo repositorio, que registra **contexto, decisión y consecuencias** de una decisión concreta.

#### Ejemplos

**Recorrido interactivo — por qué sobrescribir un ADR borra la memoria del equipo:**

```animacion
ms13-adr-c4
```

**Entiende cada pieza antes de escribir el primer ADR:**

| Pieza | Por qué existe | Qué se rompe si falta |
|---|---|---|
| Carpeta `docs/adr/` en Git | Versiona las decisiones junto al código | La documentación vive en una wiki que nadie actualiza |
| Numeración secuencial (`0001-`, `0002-`) | Da orden cronológico y referencias estables | No se sabe qué decisión vino primero ni cuál está vigente |
| Estado (`Aceptado`, `Superseded by ADR-0002`) | Indica si la decisión sigue vigente | Se aplican decisiones ya reemplazadas |

```bash
mkdir -p docs/adr && ls -1 docs/adr
```

```salida
(carpeta docs/adr creada y vacía, lista para el primer ADR)
```

#### Comprueba que funciona

1. Crea la carpeta `docs/adr/` en la raíz de tu repositorio `reparto-ms`. **Debes ver:** la carpeta creada y vacía.
2. Confirma que la carpeta no está en `.gitignore` con `git check-ignore docs/adr` (no debe imprimir nada).
3. **Si no ves eso:** revisa que estás en la raíz del repositorio con `git rev-parse --show-toplevel`.

---

### Tema 2: Anatomía de un ADR y regla de inmutabilidad · Experto · 20 min

#### Explicación

Un ADR tiene cuatro secciones: **Estado** (Propuesto, Aceptado, Superseded), **Contexto** (qué problema obliga a decidir), **Decisión** (qué se eligió, en una frase clara) y **Consecuencias** (qué ganas y qué pagas por esa elección, incluidos los costes).

La regla que da valor al archivo es la **inmutabilidad**: una vez aceptado, el texto de contexto y decisión no se reescribe. Si la arquitectura cambia, creas un ADR nuevo que lo reemplaza y solo cambias el campo **Estado** del anterior a `Superseded by ADR-000N`.

#### Ejemplos

**Recorrido interactivo — estructura de un ADR y qué sí se puede editar después:**

```animacion
ms13-adr-c4
```

**Archivo — `docs/adr/0001-database-per-service.md`**

```markdown
# ADR-0001: Database per Service en reparto-ms

- **Estado:** Aceptado
- **Contexto:** pedidos-service y conductores-service deben desplegar y escalar sin bloquearse entre sí.
- **Decisión:** cada microservicio es dueño exclusivo de su esquema PostgreSQL; se prohíben los JOIN entre servicios.
- **Consecuencias:** autonomía de despliegue; la consistencia entre servicios se resuelve con Outbox y Sagas.
```

```bash
cat docs/adr/0001-database-per-service.md
```

```salida
# ADR-0001: Database per Service en reparto-ms

- **Estado:** Aceptado
- **Contexto:** pedidos-service y conductores-service deben desplegar y escalar sin bloquearse entre sí.
- **Decisión:** cada microservicio es dueño exclusivo de su esquema PostgreSQL; se prohíben los JOIN entre servicios.
- **Consecuencias:** autonomía de despliegue; la consistencia entre servicios se resuelve con Outbox y Sagas.
```

#### Comprueba que funciona

1. Crea el archivo con las cuatro secciones. **Debes ver:** el contenido impreso por `cat` con Estado, Contexto, Decisión y Consecuencias.
2. Verifica que la decisión cabe en una sola frase: si necesitas un párrafo, probablemente son dos decisiones y deben ser dos ADRs.
3. **Si no ves eso:** revisa que el archivo termina en `.md` y usa el patrón `NNNN-titulo-en-kebab-case.md`.

---

### Tema 3: Reemplazar una decisión: ADR-0002 y estado Superseded · Experto · 20 min

#### Explicación

Supón que un año después decides pasar a **un solo PostgreSQL con un esquema por servicio** (más barato de operar). No editas el ADR-0001: creas `0002-schema-per-service.md`, indicas que reemplaza al anterior y solo actualizas el **Estado** del ADR-0001 a `Superseded by ADR-0002`.

Así, quien lea el repositorio dentro de dos años entiende qué se decidió, cuándo cambió y por qué, sin perder el razonamiento original. Git conserva además el historial de cada archivo.

#### Ejemplos

**Recorrido interactivo — reemplazar sin borrar el historial:**

```animacion
ms13-adr-c4
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  A1["ADR-0001: Database per Service (Superseded)"] -->|"reemplazado por"| A2["ADR-0002: Schema per Service (Aceptado)"]
```

**Archivo — `docs/adr/0002-schema-per-service.md`**

```markdown
# ADR-0002: Schema per Service en un solo PostgreSQL

- **Estado:** Aceptado
- **Reemplaza:** ADR-0001
```

```bash
cat docs/adr/0001-database-per-service.md
```

```salida
# ADR-0001: Database per Service
- Estado: Superseded by ADR-0002
```

#### Comprueba que funciona

1. Crea `0002-schema-per-service.md` y cambia solo la línea de **Estado** del ADR-0001. **Debes ver:** `Estado: Superseded by ADR-0002` en el archivo antiguo.
2. Comprueba que ambos archivos siguen existiendo: reemplazar nunca significa borrar.
3. **Si no ves eso:** verifica que el ADR nuevo menciona explícitamente a cuál reemplaza.

---

### Tema 4: Diagramas C4 como código con Mermaid · Experto · 20 min

#### Explicación

El modelo **C4** describe una arquitectura en niveles: **Contexto** (tu sistema y quién lo usa), **Contenedores** (aplicaciones y bases de datos desplegables), **Componentes** y **Código**. Para `reparto-ms` los dos primeros niveles bastan para orientar a cualquier persona nueva.

Si el diagrama es texto (Mermaid) dentro de Git, se revisa en el mismo Pull Request que el código y no se desactualiza en una herramienta externa de dibujo que nadie abre.

#### Ejemplos

**Recorrido interactivo — nivel de contenedores de `reparto-ms` como código:**

```animacion
ms13-adr-c4
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Cliente["Cliente (app o portal)"] -->|"HTTPS"| GW["gateway-service :8080"]
  GW --> Ped["pedidos-service :8082"]
  GW --> Cond["conductores-service :8081"]
  Ped -->|"Outbox + Kafka"| Pag["pagos-service :8083"]
  Ped --> DB1[("PostgreSQL pedidos")]
  Cond --> DB2[("PostgreSQL conductores")]
```

**Archivo — `docs/arquitectura/c4-contenedores.md`**

```markdown
# C4 nivel 2: contenedores de reparto-ms

Ver el diagrama Mermaid en este mismo archivo; se actualiza en cada Pull Request que cambie un servicio.
```

```bash
git add docs/ && git commit -m "docs(arquitectura): ADRs y diagrama C4 de contenedores"
```

```salida
[main 7d1fa84] docs(arquitectura): ADRs y diagrama C4 de contenedores
```

#### Comprueba que funciona

1. Valida que tu diagrama renderiza en la vista previa de Markdown de tu IDE o de GitHub. **Debes ver:** cajas y flechas, no texto plano.
2. Revisa que cada servicio nuevo del repositorio aparece también en el diagrama.
3. **Si no ves eso:** comprueba que las etiquetas con caracteres especiales van entre comillas dentro del nodo.

---

### Tema 5: Prueba en caliente: `git log` y verificación de la carpeta `docs/adr` · Experto · 15 min

#### Explicación

Verifiquemos todo en una terminal real, igual que lo hará quien revise tu portafolio: crea el repositorio, confirma ambos ADRs con commits separados y comprueba que el historial cuenta la decisión sin ambigüedad. Esta es la salida real obtenida al ejecutar esos comandos en un repositorio de prueba.

#### Ejemplos

**Recorrido interactivo — leer el historial de decisiones con `git log`:**

```animacion
ms13-adr-c4
```

```bash
ls -1 docs/adr && git log --oneline -- docs/adr
```

```salida
0001-database-per-service.md
0002-schema-per-service.md
25e9120 (HEAD -> main) docs(adr): ADR-0002 reemplaza a ADR-0001
7d1fa84 docs(adr): ADR-0001 database-per-service
```

#### Comprueba que funciona

1. Ejecuta los dos comandos en tu repositorio. **Debes ver:** los dos archivos y dos commits distintos, uno por decisión.
2. Abre cada commit con `git show <hash>` y comprueba que cuenta una sola decisión.
3. **Si no ves eso:** revisa que hiciste commit de cada ADR por separado y no los mezclaste con cambios de código.

---

### Tema 6: El error más común: editar ADRs aceptados o mantener diagramas fuera de Git · Experto · 15 min

#### Explicación

Dos hábitos destruyen el valor de la documentación de arquitectura. El primero es **editar un ADR aceptado** para que «refleje la realidad actual»: pierdes el motivo original y nadie sabe por qué antes se pensaba distinto. El segundo es **mantener el diagrama en una herramienta externa**: en semanas deja de coincidir con el código y la gente deja de confiar en él.

La regla práctica: la documentación que cambia con el código vive en el mismo repositorio y se revisa en el mismo Pull Request.

#### Ejemplos

**Recorrido interactivo — el costo de perder el contexto histórico:**

```animacion
ms13-adr-c4
```

```bash
git log --oneline -- docs/adr
```

```salida
25e9120 (HEAD -> main) docs(adr): ADR-0002 reemplaza a ADR-0001
7d1fa84 docs(adr): ADR-0001 database-per-service
```

#### Comprueba que funciona

1. Revisa que ningún Pull Request reescribe el Contexto o la Decisión de un ADR ya aceptado; solo se permite cambiar el Estado.
2. Añade a tu plantilla de Pull Request la pregunta «¿esta decisión necesita un ADR nuevo?».
3. **Si no ves eso:** agrega esa casilla a `.github/pull_request_template.md`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si borras `docs/adr/0001-database-per-service.md` y haces commit, ¿qué verás en `git log -- docs/adr` y qué información se perdió realmente?
2. **Comprueba:** Git conserva el borrado en el historial, pero el archivo ya no está en la rama actual y quien clone el proyecto no verá la decisión original; restáuralo con `git checkout HEAD~1 -- docs/adr/0001-database-per-service.md`.

**Para ir más allá:** consulta el artículo original de [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) y el sitio del [modelo C4](https://c4model.com/).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms14-adr
pregunta: ¿Qué es un ADR (Architecture Decision Record)?
opciones:
- Un diagrama de base de datos
- [x] Un documento corto que registra una decisión de arquitectura, su contexto y sus consecuencias
- Una prueba automática
- Un endpoint
pista: Deja por escrito POR QUÉ se decidió algo.
paso: Las decisiones se olvidan y se cuestionan después.
paso: Un ADR las registra con contexto y consecuencias, versionado en Git.
```

```practica
id: ms14-c4
pregunta: El modelo C4 sirve para...
opciones:
- Cifrar servicios
- [x] Diagramar la arquitectura en niveles (Contexto, Contenedores, Componentes, Código)
- Medir latencia
- Desplegar
pista: Son 4 niveles de zoom, de lo general a lo detallado.
paso: Un solo diagrama no sirve para todas las audiencias.
paso: C4 ofrece 4 niveles de detalle según quién lo lea.
```
