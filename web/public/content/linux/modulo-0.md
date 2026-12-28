# Módulo 0: Tu primer contacto con la terminal Linux: sin miedo a la pantalla negra

**Objetivo:** moverte, manejar archivos y leerlos sin miedo.

**Sigues con:** [Módulo 1: Tuberías (pipes), redirecciones y la filosofía Unix](/curso/linux/1).

## Punto de partida

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#term)**.

La **terminal** es una ventana donde escribes órdenes y lees la respuesta. Instala Linux según tu equipo:

| Sistema | Qué hacer |
|---|---|
| **Windows 10/11** (PowerShell como administrador) | `wsl --install -d Ubuntu`, reinicia y abre Ubuntu |
| **macOS** | instala Docker Desktop y abre un Ubuntu con el comando de abajo |
| **Linux** | ya lo tienes: abre la aplicación Terminal |

En macOS, desde la app Terminal (se guarda tu trabajo en la carpeta `labs`):

`docker run -it --rm -v "$HOME/labs:/root/labs" ubuntu:24.04 bash`

Dentro de ese Ubuntu eres administrador. Instala las herramientas del curso (en WSL o Linux antepón `sudo`):

`apt-get update && apt-get install -y curl iproute2 procps tree openssl jq dnsutils netcat-openbsd nano rsync cron tmux openssh-client openssh-server strace less file`

Los temas de `systemd`, firewall y control obligatorio necesitan WSL, una máquina virtual o un servidor: un contenedor normal no los incluye.

## Tu carpeta de trabajo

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

### Tema 1: Qué es la terminal y cómo saber siempre dónde estás (pwd, ls, cd) · Fundamentos · 35 min

#### Explicación

El programa que lee tus órdenes se llama **shell** (aquí, Bash). El texto antes del cursor se llama *prompt*.

Los archivos forman un árbol que empieza en `/`. Tu carpeta personal se abrevia `~`.

`pwd` dice dónde estás, `ls` lista y `cd` cambia de carpeta. Una ruta que empieza por `/` es **absoluta**; si no, es **relativa** a donde estás. `..` es la carpeta de arriba.

#### Ejemplos

```animacion
lxv00-ubicacion
```

```bash
pwd
cd datos && pwd
cd .. && pwd
touch .env
ls -a
```

```salida
/root/labs/linux/aurora-sys
/root/labs/linux/aurora-sys/datos
/root/labs/linux/aurora-sys
.
..
.env
backups
datos
docs
lab.sh
logs
scripts
```

#### Comprueba que funciona

1. Ejecuta las órdenes una por una y predice cada `pwd` antes de pulsar Enter.
2. Escribe `cd /` y `ls`; vuelve con `cd ~/labs/linux/aurora-sys`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Qué es la terminal y cómo saber siempre dónde estás (pwd, ls, cd)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** los nombres distinguen mayúsculas. Pulsa `Tab` para autocompletar.

### Tema 2: Crear, copiar, mover y borrar archivos con seguridad (touch, cp, mv, rm) · Fundamentos · 40 min

#### Explicación

`mkdir` crea carpetas, `touch` crea un archivo vacío, `cp` copia, `mv` mueve o renombra y `rm` borra.

`rm` **no tiene papelera**. Antes de borrar con comodines (`*`), ejecuta `ls` con el mismo patrón.

`cp` y `mv` sobrescriben sin preguntar. Con `-i` preguntan antes y con `-n` no sobrescriben.

#### Ejemplos

```animacion
lxv00-archivos
```

```bash
cp datos/productos.csv datos/copia.csv
mv datos/copia.csv datos/respaldo.csv
ls datos
ls datos/res*        # mira antes de borrar
rm datos/res*
ls datos
```

```salida
productos.csv
respaldo.csv
datos/respaldo.csv
productos.csv
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y explica cada listado.
2. **Rompe y comprueba · 2 min:** ejecuta `rm datos/noexiste`. Verás `No such file or directory`.

**Si no ves eso:** repite `bash lab.sh` para recuperar los datos.

### Tema 3: Leer archivos grandes y obtener ayuda oficial (cat, head, tail, less, man) · Fundamentos · 40 min

#### Explicación

`cat` imprime todo el archivo. Para archivos largos usa `head -n` (principio), `tail -n` (final) o `less` (paginador; `q` sale).

`tail -f` se queda mirando y muestra lo nuevo: así se sigue un log en vivo. Se corta con `Ctrl+C`.

`wc -l` cuenta líneas. La ayuda está en `man orden` y en `orden --help`. La imagen mínima de Docker no trae los manuales: usa `--help`.

#### Ejemplos

```animacion
lxv00-leer
```

```bash
head -n 2 logs/aurora.log
tail -n 1 logs/aurora.log
wc -l logs/aurora.log
head --help | head -n 3
```

```salida
2026-01-10 08:00:01 INFO servidor iniciado
2026-01-10 08:05:12 WARN disco al 81%
2026-01-10 08:12:55 ERROR sin stock producto=4
5 logs/aurora.log
Usage: head [OPTION]... [FILE]...
Print the first 10 lines of each FILE to standard output.
With more than one FILE, precede each with a header giving the file name.
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Abre `less datos/productos.csv`, busca con `/Silla` y sal con `q`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Leer archivos grandes y obtener ayuda oficial (cat, head, tail, less, man)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si la terminal parece bloqueada dentro de `less`, pulsa `q`.

## Autoevaluación del capítulo

```practica
id: lx00-pwd
pregunta: ¿Qué orden imprime la carpeta donde estás?
texto: pwd
paso: Viene de *print working directory*.
paso: Respuesta: pwd.
```

```practica
id: lx00-tailf
pregunta: ¿Qué opción de tail muestra las líneas nuevas en vivo?
texto: -f
paso: Es la inicial de *follow*.
paso: Respuesta: -f.
```

## Qué sigue

En el [módulo 1](/curso/linux/1) conectas órdenes entre sí.
