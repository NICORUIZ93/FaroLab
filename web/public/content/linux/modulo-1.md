# Módulo 1: Tuberías (pipes), redirecciones y la filosofía Unix

**Objetivo:** combinar programas pequeños para responder preguntas sobre archivos.

**Vienes de:** [Módulo 0: Tu primer contacto con la terminal Linux: sin miedo a la pantalla negra](/curso/linux/0).

**Sigues con:** [Módulo 2: Filtrar y transformar texto como un cirujano: grep, sed y awk](/curso/linux/2).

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

### Tema 1: stdin (0), stdout (1) y stderr (2): redirigir salidas y errores · Fundamentos · 40 min

#### Explicación

Cada programa tiene tres canales: **stdin** (0, entrada), **stdout** (1, resultado) y **stderr** (2, errores).

![Canales estándar stdin, stdout, stderr y tuberías en Linux](/content/figures/editorial/linux-pipes-canales.svg)

Observa que el pipe (|) conecta únicamente stdout (1) con el stdin (0) del siguiente comando; los errores viajan aparte por stderr (2).

`>` manda el resultado a un archivo y **lo sobrescribe**; `>>` añade al final. `2>` hace lo mismo con los errores y `2>&1` los une al resultado.

`/dev/null` descarta lo que recibe. El **código de salida** (`echo $?`) es 0 si todo fue bien.

#### Ejemplos

```animacion
lxv01-canales
```

`aurora-sys/scripts/02_redirecciones.sh`

```bash
ls datos nada > logs/ok.txt 2> logs/mal.txt
echo "código de salida: $?"
echo "-- ok.txt";  cat logs/ok.txt
echo "-- mal.txt"; cat logs/mal.txt
echo "primera"  > logs/nota.txt
echo "segunda" >> logs/nota.txt
cat logs/nota.txt
```

```bash
bash scripts/02_redirecciones.sh
```

```salida
código de salida: 2
-- ok.txt
datos:
productos.csv
-- mal.txt
ls: cannot access 'nada': No such file or directory
primera
segunda
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y di qué terminó en cada archivo.
2. **Rompe y comprueba · 2 min:** cambia `>>` por `>`. Solo queda `segunda`.

**Si no ves eso:** nunca hagas `sort a.txt > a.txt`: el archivo se vacía antes de leerse. Usa `sort -o a.txt a.txt`.

### Tema 2: Conectar herramientas en cadena con pipes (|), cut, sort y uniq · Fundamentos · 45 min

#### Explicación

Un **pipe** (`|`) pasa la salida de un programa como entrada del siguiente, sin archivos intermedios.

`cut -d, -f3` toma la tercera columna, `sort` ordena y `uniq -c` cuenta líneas **iguales y seguidas**: por eso va después de `sort`.

`tail -n +2` salta la cabecera del CSV. Construye la cadena de a un paso y mira cada salida.

#### Ejemplos

```animacion
lxv01-pipe
```

`aurora-sys/scripts/03_pipeline_categorias.sh`

```bash
tail -n +2 datos/productos.csv | cut -d, -f3 | sort | uniq -c | sort -nr
```

```bash
bash scripts/03_pipeline_categorias.sh
```

```salida
      2 Tecnologia
      2 Oficina
      1 Hogar
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y quita programas del final para ver los pasos intermedios.
2. **Rompe y comprueba · 2 min:** quita el primer `sort`. `uniq` deja de agrupar las categorías separadas.

**Si no ves eso:** `cut` necesita el separador `-d,`.

### Tema 3: Buscar archivos por nombre, tamaño y antigüedad con find y xargs · Fundamentos · 35 min

#### Explicación

`find` recorre carpetas y filtra: `-name` por nombre, `-type f` solo archivos, `-size +1M` por tamaño, `-mtime -7` modificados en los últimos 7 días.

`xargs` convierte esas líneas en argumentos de otra orden.

Los nombres con espacios rompen la cadena: usa `-print0` junto a `xargs -0`.

#### Ejemplos

```animacion
lxv01-find
```

`aurora-sys/scripts/04_buscar_archivos.sh`

```bash
cp datos/productos.csv "datos/ventas enero.csv"
find . -type f \( -name "*.csv" -o -name "*.log" \) | sort
echo "-- sin -print0"
find datos -name "*.csv" | xargs wc -l 2>&1 | sort
echo "-- con -print0"
find datos -name "*.csv" -print0 | xargs -0 wc -l | sort
```

```bash
bash scripts/04_buscar_archivos.sh
```

```salida
./datos/productos.csv
./datos/ventas enero.csv
./logs/aurora.log
-- sin -print0
  6 datos/productos.csv
  6 total
wc: datos/ventas: No such file or directory
wc: enero.csv: No such file or directory
-- con -print0
  6 datos/productos.csv
  6 datos/ventas enero.csv
 12 total
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: sin `-print0`, `wc` recibe `datos/ventas` y `enero.csv` por separado y falla.
2. Busca archivos de más de 0 bytes con `-size +0`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Buscar archivos por nombre, tamaño y antigüedad con find y xargs», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** las comillas en `"*.csv"` evitan que el shell expanda el patrón antes que `find`.

## Autoevaluación del capítulo

```practica
id: lx01-append
pregunta: ¿Qué símbolo añade al final de un archivo sin borrarlo?
texto: >>
paso: Un solo mayor que sobrescribe.
paso: Respuesta: >>.
```

```practica
id: lx01-null
pregunta: ¿Qué opción de xargs acompaña a find -print0?
texto: -0
paso: Ambas usan el carácter nulo.
paso: Respuesta: -0.
```

## Qué sigue

En el [módulo 2](/curso/linux/2) filtras y transformas texto.
