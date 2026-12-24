# Módulo 4: Procesos, señales, memoria y monitoreo en tiempo real

**Vienes de:** [Módulo 3: Usuarios, grupos y permisos Linux: rwx, chmod, chown y principio de mínimo privilegio](/curso/linux/3).

**Sigues con:** [Módulo 5: Gestión de paquetes, discos, montaje y archivos comprimidos (tar)](/curso/linux/5).

## Aprende construyendo

### Tema 1: Procesos, PID, PPID y señales (SIGTERM vs SIGKILL) · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- ver tus procesos con `ps -ef` o `ps aux`: Muestra usuario, PID, %CPU, %MEM y comando
- buscar pids por nombre con `pgrep -fl`: Más limpio que `ps aux | grep`
- lanzar un proceso breve en segundo plano (`sleep 5 &`), ver su pid `$!` y enviarlo a cierre limpio: Práctica segura y verificable

**Problema real:** Un operador siempre usa `kill -9` (`SIGKILL`) por costumbre, corrompiendo archivos abiertos y cortando transacciones.

**Modelo mental:** `kill <PID>` envía **`SIGTERM` (15)** («por favor guarda tus cosas y cierra limpio»); `kill -9 <PID>` envía **`SIGKILL` (9)** (desenchufar el cable de la pared, solo último recurso si el proceso está congelado).

#### Cómo funciona

```mermaid
flowchart LR
  Soft["kill PID (SIGTERM 15)"] -->|"Cierra limpio"| End["Salida ordenada"]
  Hard["kill -9 PID (SIGKILL 9)"] -->|"Último recurso"| Crash["Muerte inmediata"]
```

1. **Ver tus procesos con `ps -ef` o `ps aux`:** Muestra usuario, PID, %CPU, %MEM y comando.
2. **Buscar PIDs por nombre con `pgrep -fl`:** Más limpio que `ps aux | grep`.
3. **Lanzar un proceso breve en segundo plano (`sleep 5 &`), ver su PID `$!` y enviarlo a cierre limpio:** Práctica segura y verificable.

#### Conceptos clave
- **`SIGTERM` (15) vs `SIGKILL` (9):** `SIGTERM` puede ser capturada por el programa para cerrar limpio; `SIGKILL` termina el proceso desde el kernel inmediatamente.
- **`$!`:** Variable especial de Bash que guarda el PID del último proceso lanzado en segundo plano.

#### Míralo en vivo

```animacion
lx04-procesos
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/11_proceso_senal.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
sleep 30 &
PID=$!
ps -p "$PID" -o pid,comm
kill -TERM "$PID"
wait "$PID" 2>/dev/null || true
echo "Proceso $PID detenido limpiamente con SIGTERM"
```

**Nombres que aparecen aquí por primera vez:**

- `wait`: espera a que termine un programa que corre de fondo.

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/11_proceso_senal.sh
```

Creaste un proceso real, leíste su PID exacto, lo detuviste con `SIGTERM` y esperaste su cierre.

**Salida esperada:**
```text
PID  COMM
...  sleep
Proceso ... detenido limpiamente con SIGTERM
```

> **Trampa común:** Usar `kill -9` sobre una base de datos como PostgreSQL: obliga a recuperación de crash al reiniciar.

**Si algo falla:**
- **¿Qué es `SIGHUP` (1)?** Muchos servicios (como Nginx) recargan su configuración sin caerse al recibir `kill -HUP <PID>`.

#### Ejercicio verificable 1
¿Por qué debes intentar `kill -TERM <PID>` antes de recurrir a `kill -9 <PID>`?

**Respuesta esperada:** Porque SIGTERM permite que la aplicación cierre conexiones y guarde estado limpiamente, mientras SIGKILL la mata al instante

</details>

### Tema 2: Diagnóstico rápido de CPU, memoria RAM y espacio en disco (df, du, uptime) · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- revisar carga del sistema con `uptime`: Si load average > número de núcleos sostenidamente, hay cola de CPU o I/O
- medir uso de disco legible (`df -h .`) y tamaño de tus carpetas (`du -sh *`): Diagnóstico instantáneo
- recordar revisar inodos (`df -i`) ante errores misteriosos de «sin espacio»: Conocimiento clásico de sysadmin senior

**Problema real:** Un servidor falla con `No space left on device` pero `df -h` muestra 40 % libre: se agotaron los **inodos** (`df -i`) por millones de archivos diminutos.

**Modelo mental:** `uptime` muestra la carga media (*load average*), `df -h` el espacio libre por disco, `df -i` los inodos y `du -sh *` qué carpeta exacta está comiéndose el espacio.

#### Cómo funciona

```mermaid
flowchart LR
  Slow["Servidor lento"] --> C["uptime / top (CPU y carga)"]
  Slow --> D["df -h + df -i (disco e inodos)"]
  Slow --> S["du -sh * (carpeta culpable)"]
```

1. **Revisar carga del sistema con `uptime`:** Si load average > número de núcleos sostenidamente, hay cola de CPU o I/O.
2. **Medir uso de disco legible (`df -h .`) y tamaño de tus carpetas (`du -sh *`):** Diagnóstico instantáneo.
3. **Recordar revisar inodos (`df -i`) ante errores misteriosos de «sin espacio»:** Conocimiento clásico de sysadmin senior.

#### Conceptos clave
- **Load Average:** Promedio de procesos ejecutándose o esperando CPU/I/O en los últimos 1, 5 y 15 minutos.
- **Inodo:** Estructura que almacena los metadatos de cada archivo; si un disco llega al 100 % de inodos no puede crear más archivos aunque sobren GB.

#### Míralo en vivo

```animacion
lx04-recursos
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/12_diagnostico_recursos.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
uptime
df -h . | tail -n 1
du -sh datos logs scripts
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/12_diagnostico_recursos.sh
```

Tienes un mini panel de diagnóstico de servidor portable entre Linux y macOS.

**Salida esperada:**
```text
load averages + línea de disco libre + tamaño de datos, logs y scripts
```

> **Trampa común:** Asustarte al ver poca memoria «free» en Linux: Linux usa RAM libre como **caché de disco** (*buff/cache*) y la libera al instante; mira siempre la columna **`available`** en `free -h`.

**Si algo falla:**
- **Encontrar las 10 carpetas más pesadas:** `du -xh --max-depth=1 /var | sort -hr | head -n 10`.

#### Ejercicio verificable 2
En el comando `free -h` de Linux, ¿qué columna indica realmente cuánta RAM está disponible para nuevas aplicaciones sin hacer swap?

**Respuesta esperada:** available (ya que la memoria en buff/cache es recuperable al instante por el kernel)

</details>

### Tema 3: Sesiones persistentes con tmux y lectura de /proc · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- conocer los 4 atajos esenciales de `tmux`: `tmux new -s ops`, `Ctrl+b d` (desconectar sin cerrar), `tmux ls`, `tmux attach -t ops`
- conocer el sistema de archivos virtual `/proc` en linux: `/proc/cpuinfo`, `/proc/meminfo` y `/proc/<PID>/fd` exponen el estado vivo del kernel
- documentar la chuleta operativa en `docs/chuleta-procesos.md`: Referencia rápida para emergencias

**Problema real:** Una migración de 20 minutos se corta al minuto 18 porque se desconectó el Wi-Fi del portátil.

**Modelo mental:** `tmux` es una pantalla remota que sigue encendida dentro del servidor aunque apagues tu portátil: te reconectas por SSH, escribes `tmux attach` y sigues exactamente donde estabas.

#### Cómo funciona

```mermaid
flowchart LR
  SSH["Tu portátil (se cae Wi-Fi)"] -.->|"tmux attach"| Tmux["Sesión tmux viva en servidor"]
```

1. **Conocer los 4 atajos esenciales de `tmux`:** `tmux new -s ops`, `Ctrl+b d` (desconectar sin cerrar), `tmux ls`, `tmux attach -t ops`.
2. **Conocer el sistema de archivos virtual `/proc` en Linux:** `/proc/cpuinfo`, `/proc/meminfo` y `/proc/<PID>/fd` exponen el estado vivo del kernel.
3. **Documentar la chuleta operativa en `docs/chuleta-procesos.md`:** Referencia rápida para emergencias.

#### Conceptos clave
- **`tmux`:** Multiplexor de terminal que mantiene sesiones persistentes en el servidor y permite paneles divididos.
- **`/proc`:** Sistema de archivos virtual en RAM donde el kernel de Linux expone información en vivo de procesos y hardware.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Prepara la carpeta o dependencia** (ejecuta en tu terminal):

```bash
mkdir -p docs
```

**Paso 2 — Escribe `docs/chuleta-procesos.md`** dentro de `~/labs/linux/aurora-sys`:

```markdown
# Chuleta de Procesos y tmux
- `tmux new -s migracion` -> crear sesión persistente
- `Ctrl+b` luego `d` -> desconectar dejando vivo el proceso
- `tmux attach -t migracion` -> volver a conectarse
- `lsof -i :8080` o `ss -tulpn` -> ver qué proceso ocupa el puerto 8080
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f docs/chuleta-procesos.md && echo "Chuleta de procesos lista"
```

**Nombres que aparecen aquí por primera vez:**

- `test`: comprueba una condición, como si un archivo existe.

Dominar `tmux` y diagnóstico de puertos te salva literalmente en tareas críticas sobre servidores remotos.

**Salida esperada:**
```text
Chuleta de procesos lista
```

**Trampa común:** Lanzar migraciones largas directamente en una sesión SSH normal sin `tmux` ni `nohup`.

**Si algo falla:**
- **Nota:** En Linux moderno usa `ss -tulpn` (sucesor rápido de `netstat`).

#### Ejercicio verificable 3
¿Para qué sirve ejecutar una migración larga dentro de una sesión `tmux` cuando te conectas por SSH a un servidor?

**Respuesta esperada:** Para que el proceso continúe ejecutándose en el servidor incluso si se corta tu conexión SSH y puedas reconectarte después con tmux attach

</details>

#### Detecta el error
Un servicio falla al arrancar y en lugar de revisar `journalctl -u servicio` o `systemctl status`, se reinicia la máquina a ciegas.

## Autoevaluación interactiva

```practica
id: lxm4-term
pregunta: ¿Qué señal pide a un proceso terminar de forma ordenada?
opciones:
- [x] SIGTERM (15)
- SIGKILL (9)
- SIGSTOP
- SIGHUP
pista: La «amable», no la brutal.
solucion: SIGTERM pide cerrar limpio; SIGKILL (9) fuerza sin avisar.
```

```practica
id: lxm4-top
pregunta: ¿Qué comando clásico muestra procesos y uso de CPU en tiempo real?
texto: top
pista: Tres letras.
solucion: `top` (o `htop`) muestra procesos en vivo.
```
