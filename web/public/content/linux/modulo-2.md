# Módulo 2: Filtrar y transformar texto como un cirujano: grep, sed y awk

**Objetivo:** buscar, transformar y sumar texto sin abrir un editor.

**Vienes de:** [Módulo 1: Tuberías (pipes), redirecciones y la filosofía Unix](/curso/linux/1).

**Sigues con:** [Módulo 3: Usuarios, grupos y permisos Linux: rwx, chmod, chown y principio de mínimo privilegio](/curso/linux/3).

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

### Tema 1: Buscar patrones en logs y código con grep y expresiones regulares · Fundamentos · 40 min

#### Explicación

`grep patrón archivo` imprime las líneas que coinciden. `-n` añade el número de línea, `-c` cuenta, `-i` ignora mayúsculas, `-v` **invierte** y `-r` busca en carpetas.

Una **expresión regular** describe formas: `^` es el inicio, `$` el final, `[0-9]+` uno o más dígitos y `a|b` una cosa u otra. Para `+` y `|` usa `-E`.

#### Ejemplos

```animacion
lxv02-grep
```

`aurora-sys/scripts/05_grep_errores.sh`

```bash
grep -En 'ERROR|WARN' logs/aurora.log
echo "-- cuántos ERROR:"; grep -c ERROR logs/aurora.log
echo "-- sin INFO:";      grep -vc INFO logs/aurora.log
echo "-- solo pedidos:";  grep -oE 'pedido=[0-9]+' logs/aurora.log
```

```bash
bash scripts/05_grep_errores.sh
```

```salida
2:2026-01-10 08:05:12 WARN disco al 81%
3:2026-01-10 08:07:40 ERROR pago rechazado pedido=1001
5:2026-01-10 08:12:55 ERROR sin stock producto=4
-- cuántos ERROR:
2
-- sin INFO:
3
-- solo pedidos:
pedido=1001
pedido=1002
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** quita `-E` de la primera orden. No encuentra nada: busca el texto literal `ERROR|WARN`.

**Si no ves eso:** pon el patrón entre comillas simples.

### Tema 2: Transformar y limpiar flujos de texto con sed · Fundamentos · 40 min

#### Explicación

`sed` edita texto línea a línea. `s/viejo/nuevo/` sustituye la primera aparición de cada línea; con `g` al final, todas.

`/patrón/d` borra líneas y `-n '2,3p'` imprime solo ese rango.

Sin `-i` **no modifica el archivo**: solo imprime. Usa `-i.bak` para editar dejando copia.

#### Ejemplos

```animacion
lxv02-sed
```

`aurora-sys/scripts/06_sed_limpieza.sh`

```bash
sed 's/Tecnologia/Tech/g' datos/productos.csv | head -n 3
echo "-- el archivo sigue igual:"; grep -c Tecnologia datos/productos.csv
echo "-- líneas 2 y 3:"; sed -n '2,3p' datos/productos.csv
sed -i.bak 's/Oficina/Office/' datos/productos.csv
ls datos/*.bak; grep -c Office datos/productos.csv
mv datos/productos.csv.bak datos/productos.csv
```

```bash
bash scripts/06_sed_limpieza.sh
```

```salida
id,nombre,categoria,precio,stock
1,Teclado,Tech,90,12
2,Mouse,Tech,40,30
-- el archivo sigue igual:
2
-- líneas 2 y 3:
1,Teclado,Tecnologia,90,12
2,Mouse,Tecnologia,40,30
datos/productos.csv.bak
2
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Borra la cabecera al vuelo con `sed '1d' datos/productos.csv`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Transformar y limpiar flujos de texto con sed», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** en macOS `sed -i` tiene otra sintaxis; practica en el Ubuntu del curso.

### Tema 3: Extraer columnas, filtrar y sumar números con awk · Fundamentos · 45 min

#### Explicación

`awk` separa cada línea en campos: `$1`, `$2`, … y `-F,` indica que el separador es la coma.

La forma es `condición { acción }`. `NR` es el número de línea y el bloque `END` corre al terminar, ideal para totales.

El programa va entre comillas **simples** para que el shell no interprete `$4`.

#### Ejemplos

```animacion
lxv02-awk
```

`aurora-sys/scripts/07_awk_inventario.sh`

```bash
awk -F, 'NR > 1 { unidades += $5; valor += $4 * $5 }
END { printf "Unidades: %d | Valor total: $%d\n", unidades, valor }' datos/productos.csv
awk -F, 'NR > 1 && $5 == 0 { print "Agotado:", $2 }' datos/productos.csv
```

```bash
bash scripts/07_awk_inventario.sh
```

```salida
Unidades: 55 | Valor total: $3510
Agotado: Lampara
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y comprueba el valor del teclado: 90 × 12 = 1080.
2. **Rompe y comprueba · 2 min:** cambia las comillas simples del segundo `awk` por dobles. El shell reemplaza `$2` y `$5` y el programa falla.

**Si no ves eso:** sin `-F,` cada línea es un solo campo.

## Autoevaluación del capítulo

```practica
id: lx02-v
pregunta: ¿Qué opción de grep muestra las líneas que NO coinciden?
texto: -v
paso: Invierte la búsqueda.
paso: Respuesta: -v.
```

```practica
id: lx02-nr
pregunta: ¿Qué variable de awk es el número de línea?
texto: NR
paso: Por eso se usa NR > 1 para saltar la cabecera.
paso: Respuesta: NR.
```

## Qué sigue

En el [módulo 3](/curso/linux/3) controlas quién puede leer y ejecutar.
