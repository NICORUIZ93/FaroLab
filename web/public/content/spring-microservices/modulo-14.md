# Módulo 14: Decisiones de arquitectura (ADR) y diagramas C4 en Git

**Objetivo:** dejar por escrito por qué `reparto-ms` está hecho así, con un archivo por decisión y dos diagramas, guardados en Git junto al código.

**Para practicar:** el proyecto `reparto-ms` como quedó en el capítulo 13, con `git` y Docker Compose instalados. Todos los comandos se ejecutan desde la carpeta `reparto-ms`. No hace falta encender los contenedores.

**Vienes de:** [Módulo 13: Contenedores y Docker Compose](/curso/spring-microservices/13).

**Sigues con:** [Módulo 15: Fitness Functions en CI con ArchUnit](/curso/spring-microservices/15).

## Aprende construyendo

### Tema 1: Dónde estamos · Fundamentos · 10 min

#### Explicación

El código dice **qué** hace el sistema, pero no **por qué** se hizo así. ¿Por qué tres bases de datos? ¿Por qué el evento pasa por una tabla antes de llegar a Kafka? Quien llegue en un año no lo sabrá y puede deshacer algo importante.

Un **ADR** (*Architecture Decision Record*, registro de decisión de arquitectura) es un archivo corto que responde eso. Vive en el repositorio, al lado del código.

#### Ejemplos

```animacion
ms14-adr-inicio
```

Si tu proyecto todavía no es un repositorio, créalo. El `.gitignore` deja fuera lo compilado y las llaves:

```bash
git init -b main
printf 'build/\n.gradle/\ncerts/\n' > .gitignore
git add -A
git commit -m "reparto-ms tal como quedó en el capítulo 13"
mkdir -p docs/adr docs/arquitectura .github
git log --oneline | wc -l
```

```salida
$ git log --oneline | wc -l
1
```

Si ya tenías repositorio, verás más de un commit: está bien.

#### Comprueba que funciona

1. Ejecuta `git status --short`. Debes ver: nada, porque no hay cambios sin guardar.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Dónde estamos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si aparece `fatal: not a git repository`, repite `git init` en la carpeta `reparto-ms`. Si `git commit` pide tu nombre, configura `git config user.name` y `user.email`.

### Tema 2: Anatomía de un ADR y regla de inmutabilidad · Aplicación · 20 min

#### Explicación

Un ADR tiene cuatro partes. **Estado** dice si la decisión sigue vigente. **Contexto** cuenta el problema. **Decisión** dice qué se eligió, en una frase. **Consecuencias** anota lo que ganas y lo que pagas.

La regla que le da valor es la **inmutabilidad**: un ADR aceptado no se reescribe. Es la foto de lo que sabías ese día.

Se numeran en orden (`0001`, `0002`) para poder citarlos.

#### Ejemplos

```animacion
ms14-adr-estructura
```

Estas dos decisiones ya están en tu código desde capítulos anteriores. Crea los archivos:

`docs/adr/0001-una-base-por-servicio.md`

```markdown
# ADR-0001: Una base de datos por servicio

- **Estado:** Aceptado
- **Contexto:** pedidos, conductores y pagos cambian y se despliegan por separado.
- **Decisión:** cada servicio tiene su propio PostgreSQL y nadie lee la base de otro.
- **Consecuencias:** no hay JOIN entre servicios; lo que cruza dos bases se coordina con la saga.
```

`docs/adr/0002-eventos-con-outbox.md`

```markdown
# ADR-0002: Publicar eventos con Outbox y Debezium

- **Estado:** Aceptado
- **Contexto:** guardar el pedido y publicar en Kafka son dos escrituras; una puede fallar sola.
- **Decisión:** pedidos-service escribe el evento en outbox_events y Debezium lo lleva a Kafka.
- **Consecuencias:** no se pierden eventos; hay que operar Kafka Connect y un evento puede repetirse.
```

```bash
git add docs
git commit -m "docs(adr): base por servicio y outbox"
```

```salida
$ git commit -m "docs(adr): base por servicio y outbox"
[main eda8721] docs(adr): base por servicio y outbox
 2 files changed, 12 insertions(+)
 create mode 100644 docs/adr/0001-una-base-por-servicio.md
 create mode 100644 docs/adr/0002-eventos-con-outbox.md
```

El código entre corchetes (`eda8721` en esta ejecución) identifica el commit. El tuyo será distinto.

#### Comprueba que funciona

1. Ejecuta `git log --oneline -- docs/adr`. Debes ver: el commit `docs(adr): base por servicio y outbox`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Anatomía de un ADR y regla de inmutabilidad», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si no aparece, los archivos quedaron fuera de `docs/adr`: revisa con `git status`.

### Tema 3: Reemplazar una decisión: el ADR nuevo y el estado reemplazado · Aplicación · 20 min

#### Explicación

Las decisiones cambian. En capítulos anteriores montaste `config-server` para centralizar la configuración. En el capítulo 13 quedó fuera de Compose: cada contenedor recibe sus direcciones como variables de entorno.

Eso no se arregla editando el ADR viejo. Se escribe uno nuevo que diga a cuál reemplaza, y en el viejo solo cambia la línea **Estado**.

#### Ejemplos

```animacion
ms14-adr-reemplazo
```

**Ejemplo 1 · La decisión original**

`docs/adr/0003-configuracion-central.md`

```markdown
# ADR-0003: Configuración central con Config Server

- **Estado:** Aceptado
- **Contexto:** varios servicios repiten la misma configuración en su application.yml.
- **Decisión:** la configuración común vive en config/ y la entrega config-server.
- **Consecuencias:** un solo lugar para cambiarla; un servicio más que arrancar.
```

```bash
git add docs
git commit -m "docs(adr): configuración central"
```

```salida
$ git commit -m "docs(adr): configuración central"
[main f5d0443] docs(adr): configuración central
 1 file changed, 6 insertions(+)
 create mode 100644 docs/adr/0003-configuracion-central.md
```

**Ejemplo 2 · La que la reemplaza**

`docs/adr/0004-configuracion-por-entorno.md`

```markdown
# ADR-0004: Configuración por variables de entorno

- **Estado:** Aceptado
- **Reemplaza:** ADR-0003
- **Contexto:** con Compose, lo único que cambia entre entornos son direcciones; ningún servicio usa el cliente de Config Server.
- **Decisión:** cada contenedor recibe sus direcciones como variables de entorno en compose.yaml.
- **Consecuencias:** un contenedor menos; la configuración común se repite en cada servicio.
```

Ahora cambia una sola línea del 0003 y guarda los dos archivos en el mismo commit:

```bash
sed -i.bak 's/^- \*\*Estado:\*\* Aceptado$/- **Estado:** Reemplazado por ADR-0004/' docs/adr/0003-configuracion-central.md
rm docs/adr/0003-configuracion-central.md.bak
git add docs
git commit -m "docs(adr): ADR-0004 reemplaza a ADR-0003"
git show -U0 --format='%h %s' HEAD -- docs/adr/0003-configuracion-central.md
grep -H 'Estado' docs/adr/*.md
```

```salida
$ git show -U0 --format='%h %s' HEAD -- docs/adr/0003-configuracion-central.md
af7544e docs(adr): ADR-0004 reemplaza a ADR-0003
diff --git a/docs/adr/0003-configuracion-central.md b/docs/adr/0003-configuracion-central.md
index 5ce5fdd..47aee5a 100644
--- a/docs/adr/0003-configuracion-central.md
+++ b/docs/adr/0003-configuracion-central.md
@@ -3 +3 @@
-- **Estado:** Aceptado
+- **Estado:** Reemplazado por ADR-0004
$ grep -H 'Estado' docs/adr/*.md
docs/adr/0001-una-base-por-servicio.md:- **Estado:** Aceptado
docs/adr/0002-eventos-con-outbox.md:- **Estado:** Aceptado
docs/adr/0003-configuracion-central.md:- **Estado:** Reemplazado por ADR-0004
docs/adr/0004-configuracion-por-entorno.md:- **Estado:** Aceptado
```

`git show` confirma que del 0003 solo cambió el estado. El razonamiento de entonces sigue intacto.

#### Comprueba que funciona

1. Ejecuta el `grep` de estados. Debes ver: tres `Aceptado` y un `Reemplazado por ADR-0004`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Reemplazar una decisión: el ADR nuevo y el estado reemplazado», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el 0003 sigue en `Aceptado`, la línea no coincidía exactamente: edítala a mano.

### Tema 4: Diagramas C4 como código con Mermaid · Aplicación · 25 min

#### Explicación

El modelo **C4** dibuja un sistema con distintos niveles de acercamiento. El nivel 1, **contexto**, muestra tu sistema y quién lo usa. El nivel 2, **contenedores**, muestra cada programa y base de datos que se ejecuta. Aquí bastan esos dos.

Con **Mermaid** el diagrama es texto: cambia en el mismo Pull Request que el código y GitHub lo dibuja. Y como es texto, puedes comprobar con un comando que no le falte ninguna pieza.

#### Ejemplos

```animacion
ms14-adr-c4
```

**Ejemplo 1 · Contexto**

`docs/arquitectura/c4-contexto.md`

````markdown
# C4 nivel 1: contexto

```mermaid
flowchart LR
    cliente["Cliente<br/>(pide un domicilio)"] -->|"crea y sigue pedidos"| reparto["reparto-ms"]
    reparto -->|"cobra"| pasarela["Pasarela de pagos<br/>(sistema externo)"]
```
````

```bash
grep -c -- '-->' docs/arquitectura/c4-contexto.md
```

```salida
$ grep -c -- '-->' docs/arquitectura/c4-contexto.md
2
```

**Ejemplo 2 · Contenedores, primer intento**

`docs/arquitectura/c4-contenedores.md`

````markdown
# C4 nivel 2: contenedores

```mermaid
flowchart TB
    cliente["Cliente"] -->|"HTTP + token"| gateway
    cliente -->|"pide token"| auth-service
    gateway -->|"/api/pedidos"| pedidos-service
    gateway -->|"GET /api/conductores"| conductores-service
    gateway -->|"límite de peticiones"| redis[("redis")]
    gateway -->|"pregunta direcciones"| eureka-server
    pedidos-service -->|"reserva y libera"| conductores-service
    pedidos-service -->|"cobra"| pagos-service
    pagos-service -->|"HTTP"| pasarela
    pedidos-service --> postgres-pedidos[("postgres-pedidos")]
    conductores-service --> postgres-conductores[("postgres-conductores")]
    pagos-service --> postgres-pagos[("postgres-pagos")]
    connect["connect (Debezium)"] -->|"lee la outbox"| postgres-pedidos
    connect -->|"publica"| kafka
    registrar-conector -->|"crea el conector"| connect
    kafka -->|"eventos de pedidos"| notificaciones-service
```
````

Compara el diagrama con lo que de verdad arranca Compose:

```bash
for s in $(docker compose config --services); do
  grep -qw -- "$s" docs/arquitectura/c4-contenedores.md || echo "FALTA en el diagrama: $s"
done
```

```salida
$ for s in $(docker compose config --services); do … done
FALTA en el diagrama: jaeger
FALTA en el diagrama: prometheus
```

Faltaba la observabilidad. Agrega estas líneas antes de cerrar el bloque Mermaid:

```text
    prometheus -->|"lee métricas"| gateway
    prometheus --> pedidos-service
    prometheus --> conductores-service
    gateway -->|"trazas"| jaeger
    pedidos-service --> jaeger
    conductores-service --> jaeger
```

Repite el comando y guarda:

```salida
$ for s in $(docker compose config --services); do … done
$ git add docs
$ git commit -m "docs(arquitectura): diagramas C4"
[main e3f58e3] docs(arquitectura): diagramas C4
 2 files changed, 34 insertions(+)
 create mode 100644 docs/arquitectura/c4-contenedores.md
 create mode 100644 docs/arquitectura/c4-contexto.md
```

El comando no imprimió nada: los 17 servicios están en el dibujo. No revisa las flechas; esas las revisa una persona. Así debe verse:

```mermaid
flowchart TB
    cliente["Cliente"] -->|"HTTP + token"| gateway
    cliente -->|"pide token"| auth-service
    gateway -->|"/api/pedidos"| pedidos-service
    gateway -->|"GET /api/conductores"| conductores-service
    gateway -->|"límite de peticiones"| redis[("redis")]
    gateway -->|"pregunta direcciones"| eureka-server
    pedidos-service -->|"reserva y libera"| conductores-service
    pedidos-service -->|"cobra"| pagos-service
    pagos-service -->|"HTTP"| pasarela
    pedidos-service --> postgres-pedidos[("postgres-pedidos")]
    conductores-service --> postgres-conductores[("postgres-conductores")]
    pagos-service --> postgres-pagos[("postgres-pagos")]
    connect["connect (Debezium)"] -->|"lee la outbox"| postgres-pedidos
    connect -->|"publica"| kafka
    registrar-conector -->|"crea el conector"| connect
    kafka -->|"eventos de pedidos"| notificaciones-service
    prometheus -->|"lee métricas"| gateway
    prometheus --> pedidos-service
    prometheus --> conductores-service
    gateway -->|"trazas"| jaeger
    pedidos-service --> jaeger
    conductores-service --> jaeger
```

#### Comprueba que funciona

1. Ejecuta el bucle. Debes ver: ninguna línea `FALTA`.
2. Abre el archivo en la vista previa de Markdown. Debes ver: cajas y flechas.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Diagramas C4 como código con Mermaid», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el bucle no encuentra `docker`, instala Docker Compose. Si ves texto en lugar de un dibujo, tu editor necesita soporte de Mermaid; GitHub ya lo trae.

### Tema 5: El historial: quién decidió qué y cuándo · Aplicación · 15 min

#### Explicación

Git ya guarda la fecha y el autor de cada cambio, así que el ADR no necesita repetirlos.

Falta que el equipo se acuerde de escribirlos. Una **plantilla de Pull Request** agrega a cada revisión las preguntas que no quieres olvidar.

#### Ejemplos

```animacion
ms14-adr-historial
```

`.github/pull_request_template.md`

```markdown
## Arquitectura
- [ ] Si cambió una decisión, agregué un ADR nuevo (no reescribí uno aceptado)
- [ ] Si agregué o quité un contenedor, actualicé docs/arquitectura
```

```bash
git add .github
git commit -m "docs: plantilla de pull request"
git log --oneline -- docs
git log --format='%h %as %an: %s' -- docs/adr/0003-configuracion-central.md
```

```salida
$ git log --oneline -- docs
e3f58e3 docs(arquitectura): diagramas C4
af7544e docs(adr): ADR-0004 reemplaza a ADR-0003
f5d0443 docs(adr): configuración central
eda8721 docs(adr): base por servicio y outbox
$ git log --format='%h %as %an: %s' -- docs/adr/0003-configuracion-central.md
af7544e 2026-12-25 Estudiante: docs(adr): ADR-0004 reemplaza a ADR-0003
f5d0443 2026-12-25 Estudiante: docs(adr): configuración central
```

El segundo comando cuenta la vida del ADR-0003: cuándo nació y cuándo fue reemplazado.

#### Comprueba que funciona

1. Ejecuta `git log --oneline -- docs`. Debes ver: cuatro commits, uno por paso.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «El historial: quién decidió qué y cuándo», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si ves menos, juntaste cambios en un solo commit o te saltaste un `git add`.

### Tema 6: El error más común: reescribir o borrar un ADR aceptado · Aplicación · 15 min

#### Explicación

El error típico es «actualizar» un ADR viejo para que describa el presente, o borrarlo porque ya no aplica. En ambos casos desaparece el porqué.

Antes de guardar, mira qué cambió en `docs/adr`. En un ADR aceptado solo debe aparecer la línea **Estado**.

#### Ejemplos

```animacion
ms14-adr-error
```

**Ejemplo 1 · Una reescritura, atrapada antes del commit**

```bash
sed -i.bak 's/nadie lee la base de otro/pedidos puede leer la base de conductores/' docs/adr/0001-una-base-por-servicio.md
rm docs/adr/0001-una-base-por-servicio.md.bak
git diff -U0 -- docs/adr
git restore docs/adr
```

```salida
$ git diff -U0 -- docs/adr
diff --git a/docs/adr/0001-una-base-por-servicio.md b/docs/adr/0001-una-base-por-servicio.md
index 9e80d6d..ccb312b 100644
--- a/docs/adr/0001-una-base-por-servicio.md
+++ b/docs/adr/0001-una-base-por-servicio.md
@@ -5 +5 @@
-- **Decisión:** cada servicio tiene su propio PostgreSQL y nadie lee la base de otro.
+- **Decisión:** cada servicio tiene su propio PostgreSQL y pedidos puede leer la base de conductores.
```

Cambió la **Decisión**: eso pide un ADR nuevo. `git restore` descarta la edición.

**Ejemplo 2 · Un borrado, recuperado**

```bash
git rm -q docs/adr/0003-configuracion-central.md
git commit -m "limpieza: borrar ADR viejo"
git log --diff-filter=D --format='%h %s' -- docs/adr
```

```salida
$ git log --diff-filter=D --format='%h %s' -- docs/adr
0612d89 limpieza: borrar ADR viejo
$ ls -1 docs/adr
0001-una-base-por-servicio.md
0002-eventos-con-outbox.md
0004-configuracion-por-entorno.md
```

Usa el código de **tu** salida. El `^` significa «el commit anterior a ese»:

```bash
git checkout 0612d89^ -- docs/adr/0003-configuracion-central.md
git commit -m "docs(adr): restaurar ADR-0003"
```

```salida
$ ls -1 docs/adr
0001-una-base-por-servicio.md
0002-eventos-con-outbox.md
0003-configuracion-central.md
0004-configuracion-por-entorno.md
```

#### Comprueba que funciona

1. Ejecuta `ls -1 docs/adr`. Debes ver: los cuatro archivos.

**Rompe y comprueba · 2 min:** borra `docs/adr/0003-configuracion-central.md` (ya confirmado en git) y ejecuta `ls -1 docs/adr` y `git status`: quedan tres archivos y git marca el cuarto como `deleted`. Recupéralo con `git restore docs/adr/0003-configuracion-central.md`.

**Si no ves eso:** si `checkout` dice `pathspec did not match`, olvidaste el `^` o usaste otro código.

**Para ir más allá:** el artículo que propuso los [ADR](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) y el sitio del [modelo C4](https://c4model.com/).

## Autoevaluación del capítulo

```practica
id: ms14-adr
pregunta: Una decisión aceptada ya no vale. ¿Qué haces?
opciones:
- Reescribes el ADR para que diga lo nuevo
- [x] Escribes un ADR nuevo y marcas el anterior como reemplazado
- Borras el ADR viejo
- No documentas nada, el código ya lo dice
pista: Piensa en lo que pasó con config-server.
paso: El ADR viejo explica por qué se decidió así en su momento.
paso: El nuevo explica el cambio y a cuál reemplaza.
```

```practica
id: ms14-c4
pregunta: ¿Qué muestra el nivel 2 (contenedores) del modelo C4?
opciones:
- Las clases de cada servicio
- [x] Los programas y bases de datos que se ejecutan y cómo se comunican
- Solo el sistema y sus usuarios
- El historial de commits
pista: Es un nivel más de acercamiento que el contexto.
paso: El nivel 1 muestra el sistema como una sola caja.
paso: El nivel 2 la abre en sus piezas ejecutables.
```
