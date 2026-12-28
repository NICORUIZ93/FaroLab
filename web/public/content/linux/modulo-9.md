# Módulo 9: systemd, servicios en producción y logs centralizados con journalctl

**Objetivo:** ejecutar un programa como servicio, leer sus logs y ponerle límites.

**Vienes de:** [Módulo 8: Scripting Bash profesional: variables, funciones, bucles y modo estricto](/curso/linux/8).

**Sigues con:** [Módulo 10: Automatización periódica: cron, systemd timers y respaldos sin solapamientos](/curso/linux/10).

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

### Tema 1: Anatomía de un servicio systemd (.service) y comandos systemctl · Experto · 45 min

#### Explicación

**systemd** es el primer proceso del sistema y administra los **servicios**: los arranca al encender y los reinicia si caen.

Un archivo `.service` tiene `[Unit]` (qué es), `[Service]` (cómo se ejecuta) e `[Install]` (cuándo arranca).

`daemon-reload` relee los archivos, `enable` lo activa al arranque, `start` lo arranca ahora y `status` dice cómo está.

#### Ejemplos

```animacion
lxv09-servicio
```

Necesita un Linux con systemd (WSL con systemd activado, una máquina virtual o un servidor) y administrador.

`aurora-sys/scripts/19b_servicio.sh`

```bash
cp datos/productos.csv /srv/ 
cat > /etc/systemd/system/aurora-api.service <<'FIN'
[Unit]
Description=API de Tienda Aurora
After=network.target

[Service]
ExecStart=/usr/bin/python3 -u -m http.server 8080 --bind 127.0.0.1 --directory /srv
DynamicUser=yes
Restart=on-failure
RestartSec=1
NoNewPrivileges=yes
ProtectSystem=strict
MemoryMax=100M
CPUQuota=50%

[Install]
WantedBy=multi-user.target
FIN
systemctl daemon-reload
systemctl enable --now -q aurora-api
sleep 1
echo "estado: $(systemctl is-active aurora-api) / arranque: $(systemctl is-enabled aurora-api)"
curl -s http://127.0.0.1:8080/productos.csv | head -n 2
PID=$(systemctl show -p MainPID --value aurora-api)
kill -9 "$PID"; sleep 3
NUEVO=$(systemctl show -p MainPID --value aurora-api)
[ "$PID" != "$NUEVO" ] && echo "PID nuevo: systemd lo reinició ($(systemctl is-active aurora-api))"
```

```bash
bash scripts/19b_servicio.sh
```

```salida
estado: active / arranque: enabled
id,nombre,categoria,precio,stock
1,Teclado,Tecnologia,90,12
PID nuevo: systemd lo reinició (active)
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y revisa `systemctl status aurora-api`.
2. Detén con `systemctl stop` y confirma que **no** se reinicia: fue a propósito.
3. **Rompe y comprueba · 2 min:** cambia `Restart=on-failure` a `Restart=no` en `/etc/systemd/system/aurora-api.service`, corre `systemctl daemon-reload` y mata el `MainPID` con `kill -9`: tras tres segundos `systemctl is-active aurora-api` reporta `failed` sin levantarse de nuevo; restaura `Restart=on-failure`, ejecuta `systemctl daemon-reload` y `systemctl restart aurora-api` para volver a `active`.

**Si no ves eso:** tras editar la unidad repite `daemon-reload`.

### Tema 2: Investigar incidentes en segundos con journalctl · Experto · 40 min

#### Explicación

La salida de los servicios va al **journal**. `journalctl -u nombre` filtra por servicio.

`-n 20` muestra las últimas, `-f` sigue en vivo, `--since "10 min ago"` acota el tiempo y `-p err` deja solo errores.

`logger` escribe tus propios mensajes en el mismo registro.

#### Ejemplos

```animacion
lxv09-journal
```

`aurora-sys/scripts/19c_journal.sh`

```bash
systemctl is-active -q aurora-api || systemctl start aurora-api; sleep 1
curl -s http://127.0.0.1:8080/nada >/dev/null
logger -t aurora -p user.info "pedido 1002 creado"
logger -t aurora -p user.err  "pago rechazado pedido 1001"
sleep 1
journalctl -u aurora-api --since "1 min ago" -o cat | grep -oE '"GET /nada[^"]*" 404'
journalctl -t aurora -p err -o cat --since "1 min ago"
```

```bash
bash scripts/19c_journal.sh
```

```salida
"GET /nada HTTP/1.1" 404
pago rechazado pedido 1001
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Abre `journalctl -u aurora-api -f` en otra terminal y haz peticiones.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Investigar incidentes en segundos con journalctl», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** ejecuta antes el tema 1, que crea el servicio.

### Tema 3: Límites de recursos (MemoryMax, CPUQuota) y archivos abiertos en systemd · Experto · 35 min

#### Explicación

Sin límites, un programa con una fuga puede dejar sin memoria a todo el servidor.

`MemoryMax=` corta al proceso que se pase; `CPUQuota=50%` limita a media CPU; `LimitNOFILE=` sube o baja los archivos y conexiones abiertos.

`systemd-run` permite probar un límite sin escribir una unidad.

#### Ejemplos

```animacion
lxv09-limites
```

`aurora-sys/scripts/20_limites_shell.sh`

```bash
echo "archivos abiertos en este shell: $(ulimit -n)"
systemctl show aurora-api -p MemoryMax -p CPUQuotaPerSecUSec
systemd-run --wait --unit=gloton -q -p MemoryMax=50M -p MemorySwapMax=0 python3 -c 'x = bytearray(200*1024*1024)'
echo "salida: $?"
systemctl show gloton -p Result -p ExecMainStatus
```

```bash
bash scripts/20_limites_shell.sh
```

```salida
archivos abiertos en este shell: 20000
CPUQuotaPerSecUSec=500ms
MemoryMax=104857600
salida: 255
Result=signal
ExecMainStatus=9
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el estado 9 es SIGKILL. Según el sistema, `Result` dice `oom-kill` o `signal`.
2. Sube `MemoryMax` a `300M` y termina bien.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Límites de recursos (MemoryMax, CPUQuota) y archivos abiertos en systemd», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** limpia el intento anterior con `systemctl reset-failed`.

## Autoevaluación del capítulo

```practica
id: lx09-reload
pregunta: ¿Qué subcomando de systemctl relee las unidades tras editarlas?
texto: daemon-reload
paso: Va antes de reiniciar el servicio.
paso: Respuesta: daemon-reload.
```

```practica
id: lx09-u
pregunta: ¿Qué opción de journalctl filtra por servicio?
texto: -u
paso: Viene de *unit*.
paso: Respuesta: -u.
```

## Qué sigue

En el [módulo 10](/curso/linux/10) programas tareas periódicas.
