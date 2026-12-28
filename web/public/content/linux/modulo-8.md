# Módulo 8: Scripting Bash profesional: variables, funciones, bucles y modo estricto

**Objetivo:** escribir guiones que fallan de forma clara y limpian lo que crean.

**Vienes de:** [Módulo 7: SSH profesional: llaves Ed25519, ~/.ssh/config, SCP/rsync y túneles seguros](/curso/linux/7).

**Sigues con:** [Módulo 9: systemd, servicios en producción y logs centralizados con journalctl](/curso/linux/9).

## Punto de partida

Trabaja en una terminal de Linux (en macOS o Windows, el Ubuntu del [módulo 0](/curso/linux/0)). Este punto de partida recrea los archivos del proyecto; puedes repetirlo cuando quieras.

```bash
mkdir -p ~/labs/linux/aurora-sys && cd ~/labs/linux/aurora-sys
```

`aurora-sys/lab.sh`

```bash
#!/usr/bin/env bash
mkdir -p datos logs scripts docs backups
printf '%s\n' 'id,nombre,categoria,precio,stock' '1,Teclado,Tecnologia,90,12' '2,Mouse,Tecnologia,40,30' '3,Silla,Oficina,150,5' '4,Lampara,Oficina,35,0' '5,Cafetera,Hogar,60,8' > datos/productos.csv
printf '%s\n' '2026-01-10 08:00:01 INFO servidor iniciado' '2026-01-10 08:05:12 WARN disco al 81%' '2026-01-10 08:07:40 ERROR pago rechazado pedido=1001' '2026-01-10 08:09:03 INFO pedido=1002 creado' '2026-01-10 08:12:55 ERROR sin stock producto=4' > logs/aurora.log
echo "lista"
```

```bash
bash lab.sh
```

```salida
lista
```

## Aprende construyendo

### Tema 1: Modo estricto (set -euo pipefail) y entrecomillado seguro "$var" · Integración · 45 min

#### Explicación

Por defecto Bash **sigue** después de un error. `set -e` detiene el guion al fallar una orden, `-u` al usar una variable no definida y `-o pipefail` hace que un pipe falle si falla cualquiera de sus partes.

Sin comillas, `$var` se parte en palabras y expande comodines. Escribe siempre `"$var"`.

`bash -n` revisa la sintaxis sin ejecutar.

#### Ejemplos

```animacion
lxv08-estricto
```

`aurora-sys/scripts/17_reporte_aurora.sh`

```bash
false | true; echo "sin pipefail: $?"
set -o pipefail
false | true; echo "con pipefail: $?"
archivo="ventas enero.csv"; touch "$archivo"
ls $archivo 2>&1
ls "$archivo"
set -u
echo "$no_definida"
echo "esto no se imprime"
```

```bash
bash scripts/17_reporte_aurora.sh
```

```salida
sin pipefail: 0
con pipefail: 1
ls: cannot access 'ventas': No such file or directory
ls: cannot access 'enero.csv': No such file or directory
ventas enero.csv
scripts/17_reporte_aurora.sh: line 8: no_definida: unbound variable
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el guion se corta en la variable no definida.
2. Pon `set -euo pipefail` en la primera línea y observa dónde se detiene ahora.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Modo estricto (set -euo pipefail) y entrecomillado seguro "$var"», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** revisa la sintaxis con `bash -n archivo.sh`.

### Tema 2: Bucles seguros, funciones reutilizables y limpieza automática con trap · Integración · 45 min

#### Explicación

Una **función** agrupa órdenes; sus argumentos son `$1`, `$2`. Declara `local` para no pisar variables.

Para recorrer líneas usa `while IFS= read -r linea`, no `for` sobre `cat`.

`trap 'orden' EXIT` se ejecuta al salir, bien o mal: ideal para borrar temporales.

#### Ejemplos

```animacion
lxv08-trap
```

`aurora-sys/scripts/18_funciones_trap.sh`

```bash
set -euo pipefail
tmp=$(mktemp)
trap 'rm -f "$tmp"; echo "temporal borrado"' EXIT

agotados() {
  local archivo=$1
  while IFS=, read -r id nombre categoria precio stock; do
    [[ $stock == 0 ]] && echo "agotado: $nombre"
  done < <(tail -n +2 "$archivo")
  return 0
}

agotados datos/productos.csv > "$tmp"
cat "$tmp"
cat no-existe.txt
echo "no llega aquí"
```

```bash
bash scripts/18_funciones_trap.sh
```

```salida
agotado: Lampara
cat: no-existe.txt: No such file or directory
temporal borrado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: falla a propósito y aun así limpia.
2. **Rompe y comprueba · 2 min:** borra `return 0` y deja el último producto con stock: la función termina en 1 y `set -e` aborta.

**Si no ves eso:** comillas simples en `trap` para expandir al salir.

### Tema 3: Procesar JSON real en terminal con jq y códigos de salida claros · Integración · 45 min

#### Explicación

**jq** lee y filtra JSON sin trucos de texto. `.pedidos[]` recorre una lista, `select()` filtra y `-r` imprime sin comillas.

El **código de salida** comunica el resultado: `0` correcto, otro número, el tipo de fallo. `jq -e` falla si el resultado es vacío o falso.

Los errores van a stderr: `>&2`.

#### Ejemplos

```animacion
lxv08-jq
```

`aurora-sys/scripts/19_codigos_salida.sh`

```bash
set -euo pipefail
echo '[{"id":1,"estado":"PAGADO","total":200},{"id":2,"estado":"ANULADO","total":90},{"id":3,"estado":"PAGADO","total":50}]' > datos/pedidos.json
jq -r '.[] | select(.estado == "PAGADO") | "pedido \(.id): \(.total)"' datos/pedidos.json
echo "total pagado: $(jq '[.[] | select(.estado=="PAGADO") | .total] | add' datos/pedidos.json)"
if ! jq -e 'any(.estado == "DEVUELTO")' datos/pedidos.json >/dev/null; then
  echo "sin devoluciones" >&2
  exit 3
fi
```

```bash
bash scripts/19_codigos_salida.sh; echo "código: $?"
```

```salida
pedido 1: 200
pedido 3: 50
total pagado: 250
sin devoluciones
código: 3
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y lee el código final.
2. Añade un pedido `DEVUELTO` y el código pasa a 0.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Procesar JSON real en terminal con jq y códigos de salida claros», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** instala `jq` con el comando del módulo 0.

### Tema 4: Control de versiones en terminal con Git · Integración · 40 min

#### Explicación

Editar guiones de servidor sin historial hace imposible saber qué cambió antes de una caída. **Git** guarda instantáneas (*commits*) en un repositorio local: modificas en tu carpeta de trabajo, seleccionas cambios con `git add` y los sellas con `git commit`.

Para probar un ajuste sin romper la rama principal (`main`), creas una rama ligera con `git switch -c`, verificas el cambio y luego integras con `git merge`. Si dos ramas tocaron la misma línea, Git se detiene y marca el conflicto para que decidas a mano.

#### Ejemplos

```animacion
lxv08-git
```

`aurora-sys/scripts/16d_git_flujo.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail
rm -rf repo-ops && mkdir repo-ops && cd repo-ops
git init -b main -q
git config user.name "Admin Aurora"
git config user.email "admin@aurora.local"
echo "puerto=8080" > app.conf
git add app.conf && git commit -q -m "config inicial"
git switch -q -c ajuste-puerto
echo "puerto=9090" > app.conf
git commit -q -am "cambiar puerto a 9090"
git switch -q main && git merge -q ajuste-puerto
git log --oneline
```

```bash
bash scripts/16d_git_flujo.sh
```

```salida
dc6036d cambiar puerto a 9090
c54f48c config inicial
```

#### Comprueba que funciona

1. Ejecuta `bash scripts/16d_git_flujo.sh` y comprueba los dos commits en `git log --oneline` (los hashes cortos cambian según la hora).
2. **Rompe y comprueba · 2 min:** dentro de `repo-ops`, crea `rama-a` con `puerto=7000`, vuelve a `main`, pon `puerto=8000` en un nuevo commit y ejecuta `git merge rama-a`. Git debe detenerse con `CONFLICT (content): Merge conflict in app.conf`.

**Si no ves eso:** asegúrate de tener `git` instalado y de hacer `commit` en ambas ramas antes de lanzar `git merge`.

## Autoevaluación del capítulo

```practica
id: lx08-u
pregunta: ¿Qué opción de set detiene el guion al usar una variable no definida?
texto: -u
paso: Viene de *unset*.
paso: Respuesta: -u.
```

```practica
id: lx08-exit
pregunta: ¿Qué condición de trap se ejecuta siempre al salir?
texto: EXIT
paso: Vale tanto para éxito como para error.
paso: Respuesta: EXIT.
```

## Qué sigue

En el [módulo 9](/curso/linux/9) conviertes un programa en un servicio.
