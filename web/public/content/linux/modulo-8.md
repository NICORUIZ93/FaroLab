# Módulo 8: Scripting Bash profesional: variables, funciones, bucles y modo estricto

**Vienes de:** [Módulo 7: SSH profesional: llaves Ed25519, ~/.ssh/config, SCP/rsync y túneles seguros](/curso/linux/7).

**Sigues con:** [Módulo 9: systemd, servicios en producción y logs centralizados con journalctl](/curso/linux/9).

## Aprende construyendo

### Tema 1: Modo estricto (set -euo pipefail) y entrecomillado seguro "$var" · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- entrecomillar siempre expansiones (`"$archivo"`, `"$@"`): Evita roturas con espacios o asteriscos (*word splitting*)
- validar sintaxis antes de correr con `bash -n script.sh`: Atrapa `fi`/`done` faltantes sin ejecutar nada
- usar `shellcheck` en ci y tu editor: El mejor linter existente para Bash

**Problema real:** Un comando `cd /ruta/inexistente` falla silenciosamente y la siguiente línea `rm -rf *` borra tu carpeta actual.

**Modelo mental:** Encabezar todo script con `#!/usr/bin/env bash` y `set -euo pipefail` activa 3 frenos de emergencia: `-e` detiene ante cualquier error, `-u` detiene ante variables no definidas y `-o pipefail` detecta fallos dentro de tuberías `|`.

#### Cómo funciona

```mermaid
flowchart LR
  Head["set -euo pipefail"] --> E["-e: para al 1er error"]
  Head --> U["-u: prohíbe $VAR indefinida"]
  Head --> P["pipefail: detecta fallos en |"]
```

1. **Entrecomillar SIEMPRE expansiones (`"$archivo"`, `"$@"`):** Evita roturas con espacios o asteriscos (*word splitting*).
2. **Validar sintaxis antes de correr con `bash -n script.sh`:** Atrapa `fi`/`done` faltantes sin ejecutar nada.
3. **Usar `shellcheck` en CI y tu editor:** El mejor linter existente para Bash.

#### Conceptos clave
- **`set -euo pipefail`:** Modo estricto no oficial de Bash que falla rápido ante errores, variables vacías y tuberías rotas.
- **Word splitting:** División indeseada de una variable sin comillas cuando contiene espacios en blanco.

#### Míralo en vivo

```animacion
lx08-estricto
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/17_reporte_aurora.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

archivo="${1:-datos/productos.csv}"
if [[ ! -f "$archivo" ]]; then
  echo "Error: no existe $archivo" >&2
  exit 1
fi
total=$(( $(wc -l < "$archivo") - 1 ))
echo "Archivo validado: $archivo ($total productos)"
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash -n scripts/17_reporte_aurora.sh && bash scripts/17_reporte_aurora.sh
```

Nota `${1:-datos/productos.csv}` (valor por defecto seguro compatible con `set -u`) y `>&2` para enviar errores al canal `stderr`.

**Salida esperada:**
```text
Archivo validado: datos/productos.csv (4 productos)
```

> **Trampa común:** Escribir `[ $var = "ok" ]` sin comillas: si `$var` está vacía da error de sintaxis; usa siempre `[[ "$var" == "ok" ]]`.

**Si algo falla:**
- **Diferencia entre `[ ]` y `[[ ]]`:** En Bash prefiere siempre `[[ ... ]]`: es más seguro con espacios, soporta `&&`/`||` y regex `=~`.

#### Ejercicio verificable 1
¿Qué hace cada una de las 3 banderas de `set -euo pipefail` en un script Bash?

**Respuesta esperada:** -e detiene el script ante el primer error, -u falla si usas una variable no definida y pipefail propaga fallos dentro de tuberías con |

</details>

### Tema 2: Bucles seguros, funciones reutilizables y limpieza automática con trap · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- encapsular lógica en funciones con variables `local`: Evita contaminar variables globales
- crear temporales seguros con `mktemp` + `trap ... exit`: Cero archivos temporales olvidados
- iterar líneas de archivo con `while ifs= read -r linea`: Conserva espacios y barras invertidas intactos

**Problema real:** Un bucle `for f in $(ls *.csv)` explota en cuanto aparece un archivo llamado `ventas marzo.csv`.

**Modelo mental:** Usa `mktemp` para temporales + `trap 'rm -rf "$tmp"' EXIT` para limpieza garantizada, y recorre archivos con `for f in datos/*.csv; do ... done` (nunca parseando `ls`).

#### Cómo funciona

```mermaid
flowchart LR
  Tmp["tmp=$(mktemp)"] --> Trap["trap 'rm -f $tmp' EXIT"] --> Work["Trabajo seguro"] --> Clean["Limpieza garantizada"]
```

1. **Encapsular lógica en funciones con variables `local`:** Evita contaminar variables globales.
2. **Crear temporales seguros con `mktemp` + `trap ... EXIT`:** Cero archivos temporales olvidados.
3. **Iterar líneas de archivo con `while IFS= read -r linea`:** Conserva espacios y barras invertidas intactos.

#### Conceptos clave
- **`trap "..." EXIT`:** Registra un comando de limpieza que Bash ejecuta automáticamente al salir del script por éxito, error o señal.
- **`local`:** Restringe el alcance de una variable al interior de una función Bash.

#### Míralo en vivo

```animacion
lx08-trap
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/18_funciones_trap.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT

contar_errores() {
  local archivo="$1"
  grep -c "ERROR" "$archivo" || true
}

n=$(contar_errores "logs/aurora.log")
echo "errores=$n" > "$tmp"
cat "$tmp"
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/18_funciones_trap.sh
```

El archivo temporal en `/tmp` se crea seguro con `mktemp` y desaparece solo al terminar el script gracias a `trap`.

**Salida esperada:**
```text
errores=2
```

> **Trampa común:** Con `set -e`, `grep -c "ERROR"` devuelve código `1` cuando hay `0` coincidencias y aborta el script si olvidas añadir `|| true`.

**Si algo falla:**
- **Depurar un script línea por línea:** Ejecútalo con `bash -x scripts/18_funciones_trap.sh` para ver cada comando expandido.

#### Ejercicio verificable 2
¿Por qué `grep` dentro de un script con `set -e` puede detener el script inesperadamente cuando no encuentra coincidencias?

**Respuesta esperada:** Porque grep devuelve código de salida 1 al encontrar cero coincidencias y set -e interpreta cualquier código distinto de 0 como error

</details>

### Tema 3: Procesar JSON real en terminal con jq y códigos de salida claros · Intermedio · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- devolver siempre códigos de salida explícitos (`exit 0` / `exit 1`): Vital para CI, `systemd` y `cron`
- escribir mensajes de error hacia `stderr` (`>&2`): No contamina `stdout` cuando otro comando lee tu salida por pipe
- conocer filtros básicos de `jq` (`.campo`, `.items[] | .sku`, `-r` sin comillas): Herramienta diaria de todo ingeniero DevOps

**Problema real:** Un cambio de orden en las claves de un JSON rompe un script hecho con `grep` y `cut`.

**Modelo mental:** Convenciones de salida: devolver `0` significa éxito y `1..255` significa fallo; y combinar `curl -sf` con `jq -r ".estado"` extrae datos de cualquier API en una línea limpia.

#### Cómo funciona

```mermaid
flowchart LR
  JSON["JSON estructurado"] -->|"jq / awk"| Val["Valor exacto listo para Bash"]
```

1. **Devolver siempre códigos de salida explícitos (`exit 0` / `exit 1`):** Vital para CI, `systemd` y `cron`.
2. **Escribir mensajes de error hacia `stderr` (`>&2`):** No contamina `stdout` cuando otro comando lee tu salida por pipe.
3. **Conocer filtros básicos de `jq` (`.campo`, `.items[] | .sku`, `-r` sin comillas):** Herramienta diaria de todo ingeniero DevOps.

#### Conceptos clave
- **Código de salida (`$?`):** Entero `0` (éxito) o distinto de `0` (error) que devuelve cada proceso al terminar.
- **`jq`:** Procesador de línea de comandos para filtrar, transformar y generar JSON de forma segura.

#### Míralo en vivo

```animacion
lx08-salida
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/19_codigos_salida.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
verificar_archivo() {
  [[ -s "$1" ]] || { echo "Archivo vacio o faltante: $1" >&2; return 1; }
}
verificar_archivo "datos/productos.csv"
echo "Verificacion terminada con codigo 0"
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/19_codigos_salida.sh
```

`[[ -s "$1" ]]` verifica en una sola prueba que el archivo existe Y tiene tamaño mayor a 0 bytes.

**Salida esperada:**
```text
Verificacion terminada con codigo 0
```

**Trampa común:** Imprimir mensajes de log en `stdout` dentro de una función cuyo resultado se captura con `valor=$(mi_funcion)`.

**Si algo falla:**
- **Truco:** En funciones que devuelven texto por `stdout`, envía todos los logs de diagnóstico a `>&2`.

#### Ejercicio verificable 3
En Bash, ¿qué verifica la condición `[[ -s "$archivo" ]]` frente a `[[ -f "$archivo" ]]`?

**Respuesta esperada:** -s verifica que el archivo existe y además no está vacío (tamaño mayor a cero bytes)

</details>

#### Detecta el error
Un script Bash usa `rm -rf $DIR/*` cuando `$DIR` quedó vacío, intentando borrar `/*`. ¿Por qué `"${DIR:?}"` y `set -euo pipefail` protegen contra eso?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: lxm8-strict
pregunta: El «modo estricto» de un script Bash robusto es…
opciones:
- [x] set -euo pipefail
- set +x
- shopt -u
- umask 777
pista: Falla temprano y claro.
solucion: `set -euo pipefail` corta ante errores, variables sin definir y fallos en pipes.
```

```practica
id: lxm8-var
pregunta: En Bash, para usar el valor de una variable `x` escribes…
opciones:
- [x] $x
- x
- &x
- *x
pista: Prefijo dólar.
solucion: `$x` (o `${x}`) expande su valor.
```
