# Módulo 4: Procesos, señales, memoria y monitoreo en tiempo real

**Objetivo:** ver qué se está ejecutando, detenerlo bien y medir los recursos.

**Vienes de:** [Módulo 3: Usuarios, grupos y permisos Linux: rwx, chmod, chown y principio de mínimo privilegio](/curso/linux/3).

**Sigues con:** [Módulo 5: Gestión de paquetes, discos, montaje y archivos comprimidos (tar)](/curso/linux/5).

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

### Tema 1: Procesos, PID, PPID y señales (SIGTERM vs SIGKILL) · Aplicación · 40 min

#### Explicación

Un **proceso** es un programa en ejecución. Tiene un número (**PID**) y el de su padre (**PPID**). `ps` los lista y `&` lanza uno en segundo plano; `$!` es su PID.

Las **señales** son avisos. `SIGTERM` (`kill PID`) pide terminar y el programa puede guardar antes de salir. `SIGKILL` (`kill -9`) lo corta sin avisarle.

Prueba siempre TERM primero.

#### Ejemplos

```animacion
lxv04-senales
```

`aurora-sys/scripts/11_proceso_senal.sh`

```bash
servicio() { trap 'echo "guardando antes de salir"; exit 0' TERM; while true; do sleep 0.2; done; }

servicio & PID=$!
sleep 1; ps -o pid,ppid,stat,comm -p $PID | awk '{print $3, $4}'
kill -TERM $PID; wait $PID; echo "código $?"

servicio & PID=$!
sleep 1; kill -KILL $PID; wait $PID 2>/dev/null; echo "código $?"
```

```bash
bash scripts/11_proceso_senal.sh
```

```salida
STAT COMMAND
SN bash
guardando antes de salir
código 0
código 137
```

#### Comprueba que funciona

1. Ejecuta el ejemplo. 137 es 128 + 9, el número de SIGKILL.
2. Lanza `sleep 100 &`, mira `jobs` y detenlo con `kill %1`.
3. **Rompe y comprueba · 2 min:** reemplaza el primer `kill -TERM $PID` por `kill -KILL $PID` en `scripts/11_proceso_senal.sh` y ejecuta `bash scripts/11_proceso_senal.sh`: ya no verás `guardando antes de salir` y el código subirá a `137` porque el kernel corta el proceso sin disparar el `trap`; restaura `kill -TERM $PID` y confirma `código 0`.

**Si no ves eso:** `kill` sobre un PID ajeno requiere ser administrador.

### Tema 2: Diagnóstico rápido de CPU, memoria RAM y espacio en disco (df, du, uptime) · Aplicación · 40 min

#### Explicación

`uptime` muestra la **carga**: procesos que quieren CPU en promedio de 1, 5 y 15 minutos. Compárala con `nproc`.

`free -h` muestra la memoria; mira la columna `available`, no `free`, porque Linux usa memoria libre como caché.

`df -h` dice cuánto queda en cada disco y `du -sh` cuánto ocupa una carpeta.

#### Ejemplos

```animacion
lxv04-recursos
```

`aurora-sys/scripts/12_diagnostico_recursos.sh`

```bash
echo "CPUs: $(nproc)"
uptime
free -h | head -n 2
df -h . | tail -n 1
head -c 3000000 /dev/zero > logs/grande.log
du -sh datos logs scripts | sort -h
rm logs/grande.log
```

```bash
bash scripts/12_diagnostico_recursos.sh
```

```salida
CPUs: 2
 09:30:13 up  6:34,  0 user,  load average: 0.10, 0.34, 0.63
               total        used        free      shared  buff/cache   available
Mem:           7.8Gi       671Mi       6.6Gi        16Mi       874Mi       7.2Gi
overlay         252G   62G   11G  86% /
8.0K	datos
12K	scripts
2.9M	logs
```

#### Comprueba que funciona

1. Ejecuta el ejemplo. Tus cifras serán distintas: lo importante es saber leerlas.
2. Busca la carpeta más pesada de tu `~` con `du -sh ~/* | sort -h`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Diagnóstico rápido de CPU, memoria RAM y espacio en disco (df, du, uptime)», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un disco al 100 % hace fallar escrituras aunque haya memoria.

### Tema 3: Sesiones persistentes con tmux y lectura de /proc · Aplicación · 40 min

#### Explicación

Si cierras la conexión SSH, los programas de esa terminal reciben una señal y mueren. **tmux** crea una sesión que sigue viva en el servidor.

`tmux new -s nombre` entra, `Ctrl+b` y luego `d` sale sin cerrar, y `tmux attach -t nombre` vuelve.

`/proc` es una carpeta virtual: `/proc/PID/` expone el estado de cada proceso.

#### Ejemplos

```animacion
lxv04-tmux
```

`aurora-sys/scripts/12b_tmux.sh`

```bash
tmux new-session -d -s tarea 'for i in 1 2 3; do echo "paso $i"; done; sleep 30'
sleep 1
tmux ls | cut -d: -f1
tmux capture-pane -p -t tarea | head -n 3
grep -E '^(Name|State)' /proc/$$/status
tmux kill-session -t tarea
```

```bash
bash scripts/12b_tmux.sh
```

```salida
tarea
paso 1
paso 2
paso 3
Name:	bash
State:	S (sleeping)
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y después repítelo a mano con `tmux new -s practica`.
2. Sal con `Ctrl+b d` y vuelve con `tmux attach -t practica`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Sesiones persistentes con tmux y lectura de /proc», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** instala `tmux` con el comando del módulo 0.

## Autoevaluación del capítulo

```practica
id: lx04-term
pregunta: ¿Qué señal pide terminar y permite limpiar?
texto: SIGTERM
paso: Es la que envía kill sin opciones.
paso: Respuesta: SIGTERM.
```

```practica
id: lx04-mem
pregunta: ¿Qué columna de free indica la memoria que puedes usar?
texto: available
paso: La caché se libera cuando hace falta.
paso: Respuesta: available.
```

## Qué sigue

En el [módulo 5](/curso/linux/5) instalas paquetes, empaquetas y montas discos.
