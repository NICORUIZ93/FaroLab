# Módulo 0: Tu primer contacto con la terminal Linux: sin miedo a la pantalla negra

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** **Es dueño único de Linux y shell.**

**Sigues con:** [Módulo 1: Tuberías (pipes), redirecciones y la filosofía Unix](/curso/linux/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#term)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso **es** la terminal: ahí escribes todos los comandos, y los scripts (`.sh`) los editas en un editor como VS Code. Lo que debes instalar está más abajo en este módulo.

## Aprende construyendo

### Tema 1: Qué es la terminal y cómo saber siempre dónde estás (pwd, ls, cd) · Básico · 35 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- consultar tu ubicación actual con `pwd`: Significa *Print Working Directory*
- listar archivos detallados y ocultos con `ls -la`: En Linux cualquier archivo que empieza por punto (`.env`) es oculto
- crear la estructura de trabajo `datos/`, `logs/`, `scripts/`: Todo el curso vivirá dentro de `~/labs/linux/aurora-sys`

**Problema real:** Quien abre una terminal por primera vez se siente perdido porque no ve íconos ni botones y no sabe en qué carpeta está.

#### Cómo funciona

```mermaid
flowchart TD
  Root["/ (raíz)"] --> Home["/home o /Users (tu casa ~)"] --> Lab["~/labs/linux/aurora-sys"]
```

1. **Consultar tu ubicación actual con `pwd`:** Significa *Print Working Directory*.
2. **Listar archivos detallados y ocultos con `ls -la`:** En Linux cualquier archivo que empieza por punto (`.env`) es oculto.
3. **Crear la estructura de trabajo `datos/`, `logs/`, `scripts/`:** Todo el curso vivirá dentro de `~/labs/linux/aurora-sys`.

#### Conceptos clave
- **Shell (Bash/Zsh):** Programa intérprete que lee tus comandos escritos en terminal y se los pide al sistema operativo.
- **Ruta absoluta vs relativa:** Absoluta empieza desde `/` (ej. `/etc/hosts`); relativa parte de tu carpeta actual (ej. `./datos`).

#### Instalación del ambiente desde cero (Windows, macOS y Linux)

No damos por instalada ninguna herramienta en tu equipo. Instala **Terminal UNIX (WSL2 Ubuntu en Windows, Terminal en macOS o terminal nativa en Linux)** según tu sistema operativo:

| Sistema Operativo | Comando oficial de instalación |
|---|---|
| **Windows 11/10** (PowerShell) | `wsl --install -d Ubuntu   # Reinicia Windows y abre Ubuntu desde el menú Inicio` |
| **macOS** (Terminal + Homebrew) | `brew install coreutils grep gawk tree   # macOS ya incluye zsh/bash nativo` |
| **Linux** (Ubuntu / Debian) | `sudo apt update && sudo apt install -y curl tree htop net-tools` |

**Si usas Mac:** varios comandos de este curso (`ss`, `free`, `apt`, `useradd`) son propios de Linux y en macOS no existen. Practica dentro de un Ubuntu con Docker Desktop. Este comando abre uno y guarda tu trabajo en la carpeta `labs` de tu Mac:

```bash
docker run -it --rm -v "$HOME/labs:/root/labs" ubuntu:24.04 bash
```

Ya dentro, instala las herramientas (hay que repetirlo cada vez que abras un contenedor nuevo):

```bash
apt-get update && apt-get install -y curl iproute2 procps tree zip unzip openssl git jq netcat-openbsd dnsutils iputils-ping sudo nano rsync cron
```

Dentro ya eres administrador. Los temas de servicios del sistema, SELinux y AppArmor necesitan una máquina virtual con Linux, porque un contenedor no los incluye.

**Verificación rápida en tu terminal:**
```bash
uname -a && bash --version | head -n 1
```

**Nombres que aparecen aquí por primera vez:**

- `uname`: dice qué sistema operativo es.

**Si la terminal dice "comando no encontrado" (`PATH`):** cierra y abre una terminal nueva tras instalar; en Windows verifica *Variables de entorno → Path*, y en macOS Apple Silicon comprueba que `/opt/homebrew/bin` esté cargado en `~/.zshrc`.

[Laboratorio visual interactivo: Calculadora visual de permisos chmod (rwx y octal)](/visuals/temas/linux/permisos-chmod-pipes.html)

#### Míralo en vivo

```animacion
lx00-ubicacion
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea la carpeta del proyecto** (solo la primera vez):

```bash
mkdir -p ~/labs/linux/aurora-sys && cd ~/labs/linux/aurora-sys
```

**Nombres que aparecen aquí por primera vez:**

- `mkdir`: crea carpetas; con `-p` crea también las intermedias.

**Paso 2 — Crea el archivo `01_entorno.sh`** dentro de `~/labs/linux/aurora-sys`:

```bash
#!/usr/bin/env bash
set -euo pipefail
mkdir -p datos logs scripts
pwd
ls -la
```

**Nombres que aparecen aquí por primera vez:**

- `set`: cambia cómo se comporta el guion; `-e` hace que se detenga al primer error.

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash 01_entorno.sh
```

Acabas de crear las 3 carpetas de Tienda Aurora Sys (`datos/`, `logs/`, `scripts/`) que usarás en todo el curso.

**Salida esperada:**
```text
Ruta actual + carpetas datos, logs y scripts listadas
```

> **Trampa común:** Escribir `cd /datos` (con barra inicial) cuando querías entrar a `datos` dentro de tu carpeta actual: `/datos` busca en la raíz del disco.

**Si algo falla:**
- **Autocompletar con `Tab`:** Nunca escribas rutas largas letra por letra; pulsa `Tab` para autocompletar y evitar errores tipográficos.

#### Ejercicio verificable 1
¿Qué comando imprime la ruta absoluta completa de la carpeta donde estás ubicado actualmente?

**Respuesta esperada:** pwd

</details>

### Tema 2: Crear, copiar, mover y borrar archivos con seguridad (touch, cp, mv, rm) · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- crear `datos/productos.csv` con datos reales de tienda aurora: Será la base de tus filtros y scripts siguientes
- sacar una copia de respaldo con `cp` y renombrarla con `mv`: Verás que `mv` sirve tanto para mover como para renombrar
- borrar el archivo temporal de prueba con `rm`: Mantiene limpia tu carpeta

**Problema real:** Un principiante corre `rm -rf` con un espacio mal puesto y borra archivos importantes sin poder deshacerlo.

#### Cómo funciona

```mermaid
flowchart LR
  T["touch / echo"] --> CP["cp (copiar)"] --> MV["mv (mover/renombrar)"] --> RM["rm (borrar definitivo)"]
```

1. **Crear `datos/productos.csv` con datos reales de Tienda Aurora:** Será la base de tus filtros y scripts siguientes.
2. **Sacar una copia de respaldo con `cp` y renombrarla con `mv`:** Verás que `mv` sirve tanto para mover como para renombrar.
3. **Borrar el archivo temporal de prueba con `rm`:** Mantiene limpia tu carpeta.

#### Conceptos clave
- **`cp -r`:** Copia carpetas completas de forma recursiva.
- **`mv origen destino`:** Mueve un archivo a otra carpeta o cambia su nombre si ambos están en el mismo directorio.

#### Míralo en vivo

```animacion
lx00-archivos
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `datos/productos.csv`:

```text
sku,nombre,categoria,precio,stock
CAF-001,Cafe Origen,Bebidas,14.90,40
TAZ-002,Taza Ceramica,Hogar,29.90,15
TEC-003,Teclado Mecanico,Tecnologia,89.90,8
RAT-004,Raton Inalambrico,Tecnologia,34.50,22
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
cp datos/productos.csv datos/copia.csv && mv datos/copia.csv datos/respaldo.csv && rm datos/respaldo.csv && ls -1 datos/
```

Creaste `datos/productos.csv` (real y reutilizado en el resto del curso) y practicaste `cp`, `mv` y `rm`.

**Salida esperada:**
```text
productos.csv
```

> **Trampa común:** Ejecutar `rm -rf *` sin comprobar primero en qué carpeta estás con `pwd`.

**Si algo falla:**
- **Protegerte contra borrados accidentales:** Prueba primero el patrón con `ls *.tmp` antes de correr `rm *.tmp`.

#### Ejercicio verificable 2
¿Qué comando se utiliza en Linux tanto para mover un archivo a otra carpeta como para cambiarle el nombre?

**Respuesta esperada:** mv

</details>

### Tema 3: Leer archivos grandes y obtener ayuda oficial (cat, head, tail, less, man) · Básico · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- crear `logs/aurora.log` simulando registros reales de servidor: Nos servirá para `grep`, `awk` y diagnóstico
- inspeccionar inicio con `head -n 2` y final con `tail -n 2`: Lectura instantánea
- contar líneas y palabras con `wc -l`: Métrica instantánea de tamaño

**Problema real:** Abrir un log de 2 GB con un editor gráfico congela toda la computadora.

#### Cómo funciona

```mermaid
flowchart LR
  File["logs/aurora.log"] --> H["head (inicio)"]
  File --> T["tail -f (en vivo)"]
  File --> L["less (navegar)"]
```

1. **Crear `logs/aurora.log` simulando registros reales de servidor:** Nos servirá para `grep`, `awk` y diagnóstico.
2. **Inspeccionar inicio con `head -n 2` y final con `tail -n 2`:** Lectura instantánea.
3. **Contar líneas y palabras con `wc -l`:** Métrica instantánea de tamaño.

#### Conceptos clave
- **`tail -f <archivo>`:** Sigue un archivo de log en tiempo real mostrando cada línea nueva apenas aparece.
- **`wc -l`:** Cuenta el número exacto de líneas de un archivo o flujo de texto.

#### Míralo en vivo

```animacion
lx00-leer
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `logs/aurora.log`:

```text
2026-03-01 10:00:01 INFO  GET /api/productos 200 12ms
2026-03-01 10:00:02 INFO  POST /api/pedidos 201 45ms
2026-03-01 10:00:05 ERROR POST /api/pagos 503 1502ms timeout
2026-03-01 10:00:07 WARN  GET /api/stock 429 3ms rate_limit
2026-03-01 10:00:09 ERROR POST /api/pagos 500 88ms db_error
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
head -n 2 logs/aurora.log && echo "---" && tail -n 2 logs/aurora.log && wc -l logs/aurora.log
```

Ya tienes un log realista de Tienda Aurora listo para filtrar y analizar en los módulos siguientes.

**Salida esperada:**
```text
2 primeras líneas --- 2 últimas líneas + 5 logs/aurora.log
```

**Trampa común:** Usar `cat` sobre archivos de cientos de megabytes en un servidor por SSH.

**Si algo falla:**
- **Salir de `less` o `man`:** Presiona la tecla `q`. Para buscar dentro de `less`, pulsa `/`, escribe la palabra y `Enter`.

#### Ejercicio verificable 3
¿Qué comando te permite ver en tiempo real las nuevas líneas que un servidor va escribiendo al final de `logs/aurora.log`?

**Respuesta esperada:** tail -f logs/aurora.log

</details>

#### Detecta el error
Un script ejecuta `chmod 777 config.env` para 'que funcione rápido', exponiendo secretos de lectura/escritura a cualquier usuario del sistema.

