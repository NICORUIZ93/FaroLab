# Módulo 1: Tuberías (pipes), redirecciones y la filosofía Unix

**Vienes de:** [Módulo 0: Tu primer contacto con la terminal Linux: sin miedo a la pantalla negra](/curso/linux/0).

**Sigues con:** [Módulo 2: Filtrar y transformar texto como un cirujano: grep, sed y awk](/curso/linux/2).

## Aprende construyendo

### Tema 1: stdin (0), stdout (1) y stderr (2): redirigir salidas y errores · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- diferenciar `>` (sobrescribe) de `>>` (añade al final): Evita perder archivos existentes
- descartar ruido enviándolo a `/dev/null`: El «agujero negro» oficial de Linux
- guardar un reporte en `logs/resumen.txt`: Redirección limpia verificada

**Problema real:** Un script redirige con `>` pensando que guarda los errores, pero los errores se escapan por pantalla o sobrescriben el archivo anterior.

#### Cómo funciona

```mermaid
flowchart LR
  Cmd["Comando"] -->|"1> salida.txt"| Out["stdout"]
  Cmd -->|"2> errores.txt"| Err["stderr"]
```

1. **Diferenciar `>` (sobrescribe) de `>>` (añade al final):** Evita perder archivos existentes.
2. **Descartar ruido enviándolo a `/dev/null`:** El «agujero negro» oficial de Linux.
3. **Guardar un reporte en `logs/resumen.txt`:** Redirección limpia verificada.

#### Conceptos clave
- **`stdout` / `stderr`:** Canales estándar de salida normal (descriptor 1) y mensajes de error (descriptor 2).
- **`/dev/null`:** Dispositivo especial que descarta silenciosamente todo lo que se le escribe.

#### Míralo en vivo

```animacion
lx01-redirecciones
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/02_redirecciones.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
echo "Reporte generado:" > logs/resumen.txt
wc -l datos/productos.csv >> logs/resumen.txt
cat logs/resumen.txt
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/02_redirecciones.sh
```

La primera línea crea limpio `logs/resumen.txt` con `>` y la segunda añade el conteo debajo con `>>`.

**Salida esperada:**
```text
Reporte generado:
5 datos/productos.csv
```

> **Trampa común:** Hacer `sort datos.txt > datos.txt` sobre el mismo archivo: el shell trunca `datos.txt` a 0 bytes ANTES de que `sort` lo lea, vaciándolo por completo.

**Si algo falla:**
- **Solución segura al ordenar un archivo sobre sí mismo:** Usa `sort -o datos.txt datos.txt` o un archivo temporal.

#### Ejercicio verificable 1
¿Qué diferencia hay entre `echo hola > a.txt` y `echo hola >> a.txt`?

**Respuesta esperada:** > sobrescribe completamente el archivo desde cero, mientras >> añade la línea al final conservando el contenido anterior

</details>

### Tema 2: Conectar herramientas en cadena con pipes (|), cut, sort y uniq · Básico · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- saltar la cabecera csv con `tail -n +2`: Evita contar la palabra `categoria` como dato
- extraer la columna 3 con `cut -d, -f3`: Separador coma, campo 3
- ordenar siempre antes de `uniq -c`: `uniq` solo agrupa líneas adyacentes iguales

**Problema real:** Alguien intenta usar `uniq` directamente sobre un archivo desordenado y se pregunta por qué siguen apareciendo duplicados.

#### Cómo funciona

```mermaid
flowchart LR
  CSV["productos.csv"] -->|"tail -n +2"| Cut["cut -d, -f3"] -->|"|"| Sort["sort"] -->|"|"| Uniq["uniq -c"]
```

1. **Saltar la cabecera CSV con `tail -n +2`:** Evita contar la palabra `categoria` como dato.
2. **Extraer la columna 3 con `cut -d, -f3`:** Separador coma, campo 3.
3. **Ordenar siempre antes de `uniq -c`:** `uniq` solo agrupa líneas adyacentes iguales.

#### Conceptos clave
- **Pipe (`|`):** Conecta `stdout` de un comando directamente al `stdin` del siguiente en memoria sin archivos temporales.
- **`sort | uniq -c`:** Combinación clásica para contar frecuencias de valores en texto o logs.

#### Míralo en vivo

```animacion
lx01-pipes
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/03_pipeline_categorias.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
tail -n +2 datos/productos.csv | cut -d, -f3 | sort | uniq -c | sort -nr
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/03_pipeline_categorias.sh
```

En una sola línea sin programar nada obtuviste el conteo de productos por categoría ordenado de mayor a menor.

**Salida esperada:**
```text
2 Tecnologia
1 Hogar
1 Bebidas
```

> **Trampa común:** Olvidar `sort` antes de `uniq`: si `Tecnologia` aparece en la línea 1 y en la línea 5, `uniq` no las agrupa.

**Si algo falla:**
- **`sort -n` vs `sort` normal:** Sin `-n`, `10` se ordena antes que `2` (orden alfabético); `-n` ordena numéricamente y `-r` invierte.

#### Ejercicio verificable 2
¿Por qué casi siempre debemos ejecutar `sort` justo antes de `uniq` en una tubería de Linux?

**Respuesta esperada:** Porque uniq solo detecta y agrupa líneas repetidas cuando están inmediatamente contiguas

</details>

### Tema 3: Buscar archivos por nombre, tamaño y antigüedad con find y xargs · Básico · 35 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- filtrar por tipo (`-type f` archivos, `-type d` carpetas) y patrón (`-name "*.csv"`): Búsqueda instantánea
- usar `-print0 | xargs -0` cuando puedan existir espacios en nombres de archivo: Regla profesional que evita roturas por espacios
- comprobar cuántos archivos `.sh` creaste hasta ahora en tu proyecto: Verificación directa en `aurora-sys`

**Problema real:** Buscar carpetas una por una a mano en un incidente de disco lleno toma demasiado tiempo.

#### Cómo funciona

```mermaid
flowchart LR
  Find["find . -type f -name '*.sh'"] -->|"xargs"| Action["wc -l / inspección masiva"]
```

1. **Filtrar por tipo (`-type f` archivos, `-type d` carpetas) y patrón (`-name "*.csv"`):** Búsqueda instantánea.
2. **Usar `-print0 | xargs -0` cuando puedan existir espacios en nombres de archivo:** Regla profesional que evita roturas por espacios.
3. **Comprobar cuántos archivos `.sh` creaste hasta ahora en tu proyecto:** Verificación directa en `aurora-sys`.

#### Conceptos clave
- **`find`:** Utilidad estándar para localizar archivos y directorios por nombre, tamaño (`-size`), permisos o fecha (`-mtime`).
- **`xargs`:** Construye y ejecuta comandos usando líneas recibidas por entrada estándar.

#### Míralo en vivo

```animacion
lx01-find
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/04_buscar_archivos.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
find . -maxdepth 2 -type f ( -name "*.csv" -o -name "*.log" ) | sort
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/04_buscar_archivos.sh
```

Localiza limpiamente todos tus archivos `.csv` y `.log` dentro del árbol de `aurora-sys`.

**Salida esperada:**
```text
./datos/productos.csv
./logs/aurora.log
```

**Trampa común:** Olvidar comillas alrededor de `"*.log"` en `find`: el shell expande el asterisco antes de pasarlo a `find` y produce errores raros.

**Si algo falla:**
- **Buscar archivos mayores a 100 MB en producción:** `find /var/log -type f -size +100M 2>/dev/null`.

#### Ejercicio verificable 3
¿Por qué se recomienda combinar `find ... -print0 | xargs -0` al procesar archivos automáticamente?

**Respuesta esperada:** Porque separa las rutas con el carácter nulo evitando que nombres de archivo con espacios rompan los argumentos

</details>

#### Detecta el error
Un servicio falla al arrancar y en lugar de revisar `journalctl -u servicio` o `systemctl status`, se reinicia la máquina a ciegas.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: lxm1-pipe
pregunta: ¿Qué símbolo conecta la salida de un comando con la entrada del siguiente?
opciones:
- [x] La barra vertical `
- ` (pipe)
- El `&`
- El `#`
- El `@`
pista: Se llama «tubería».
solucion: `cmd1 | cmd2` pasa la salida de cmd1 como entrada de cmd2.
```

```practica
id: lxm1-unix
pregunta: La filosofía Unix propone…
opciones:
- [x] programas pequeños que hacen una cosa bien y se combinan
- un solo programa gigante que lo hace todo
- evitar la terminal
- no usar archivos
pista: «Do one thing well».
solucion: Herramientas simples combinables con pipes.
```
