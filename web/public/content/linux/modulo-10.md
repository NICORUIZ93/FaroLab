# Módulo 10: Automatización periódica: cron, systemd timers y respaldos sin solapamientos

**Objetivo:** programar tareas que no se solapan y conservar los respaldos justos.

**Vienes de:** [Módulo 9: systemd, servicios en producción y logs centralizados con journalctl](/curso/linux/9).

**Sigues con:** [Módulo 11: Hardening de servidores Linux: firewall (ufw/nftables), fail2ban y auditoría](/curso/linux/11).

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

### Tema 1: Sintaxis cron y los 3 errores clásicos que hacen fallar tus cron jobs · Integración · 40 min

#### Explicación

**cron** ejecuta órdenes a horas fijas. Cinco campos: minuto, hora, día del mes, mes y día de la semana. `30 2 * * *` es «todos los días a las 02:30».

Los errores típicos: cron usa `/bin/sh` y **no carga tu perfil** (usa rutas completas), no empieza en tu carpeta (usa `cd`) y la salida se pierde si no la rediriges.

`flock -n` impide que una ejecución se monte sobre otra.

#### Ejemplos

```animacion
lxv10-cron
```

Este ejemplo programa una tarea cada minuto, espera a que corra y la elimina.

`aurora-sys/scripts/20b_cron.sh`

```bash
systemctl start cron
echo '* * * * * cd /tmp && env > cron-env.txt' | crontab -
crontab -l
sleep 62
grep -E '^(PATH|SHELL|HOME)=' /tmp/cron-env.txt | sort
crontab -r
flock -n /tmp/tarea.lock sleep 2 &
sleep 0.5
flock -n /tmp/tarea.lock echo "entró" || echo "ocupado: no se solapa"
wait
```

```bash
bash scripts/20b_cron.sh
```

```salida
* * * * * cd /tmp && env > cron-env.txt
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin
SHELL=/bin/sh
ocupado: no se solapa
```

#### Comprueba que funciona

1. Ejecuta el ejemplo (tarda algo más de un minuto).
2. Compara esas variables con las de tu terminal (`env`).


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Sintaxis cron y los 3 errores clásicos que hacen fallar tus cron jobs», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** si el servicio `cron` no está activo, nada se ejecuta.

### Tema 2: systemd timers: la alternativa moderna y observable a cron · Experto · 40 min

#### Explicación

Un **timer** son dos unidades: un `.service` que hace el trabajo y un `.timer` que dice cuándo.

`OnCalendar=*-*-* 02:30:00` es la hora. `Persistent=true` ejecuta lo perdido si el equipo estaba apagado.

La ventaja: la salida queda en el journal y `systemctl list-timers` muestra la próxima ejecución.

#### Ejemplos

```animacion
lxv10-timer
```

`aurora-sys/scripts/20c_timer.sh`

```bash
cat > scripts/21_backup_fechado.sh <<'FIN'
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
destino="backups/aurora-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czf "$destino" datos logs
tar -tzf "$destino" > /dev/null                       # verificar ANTES de borrar
ls -1t backups/aurora-*.tar.gz | tail -n +8 | xargs -r rm   # conservar 7
echo "backup: $destino"
FIN
chmod +x scripts/21_backup_fechado.sh
cat > /etc/systemd/system/aurora-backup.service <<FIN
[Service]
Type=oneshot
ExecStart=$PWD/scripts/21_backup_fechado.sh
FIN
cat > /etc/systemd/system/aurora-backup.timer <<'FIN'
[Timer]
OnCalendar=*-*-* 02:30:00
Persistent=true

[Install]
WantedBy=timers.target
FIN
systemctl daemon-reload
systemctl enable --now -q aurora-backup.timer
systemd-analyze calendar '*-*-* 02:30:00' | grep 'Normalized'
systemctl is-active aurora-backup.timer
systemctl start aurora-backup.service
journalctl -u aurora-backup -o cat | grep '^backup:'
systemctl disable --now -q aurora-backup.timer
```

```bash
bash scripts/20c_timer.sh
```

```salida
Normalized form: *-*-* 02:30:00
active
backup: backups/aurora-20261226-093534.tar.gz
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Activa de nuevo el timer y míralo con `systemctl list-timers`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «systemd timers: la alternativa moderna y observable a cron», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el timer activa la unidad que tiene su mismo nombre.

### Tema 3: Rotación de backups (retención 7 días) con script verificable · Experto · 40 min

#### Explicación

Sin rotación, los respaldos llenan el disco. La **retención** decide cuántos conservar.

El orden importa: **crear, verificar y solo entonces borrar**. Con `set -e`, si el backup falla no se borra nada.

El script del tema anterior conserva los 7 más nuevos. Pruébalo con archivos de mentira.

#### Ejemplos

```animacion
lxv10-retencion
```

`aurora-sys/scripts/21b_retencion.sh`

```bash
cat > scripts/21_backup_fechado.sh <<'FIN'
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
destino="backups/aurora-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czf "$destino" datos logs
tar -tzf "$destino" > /dev/null                       # verificar ANTES de borrar
ls -1t backups/aurora-*.tar.gz | tail -n +8 | xargs -r rm   # conservar 7
echo "backup: $destino"
FIN
chmod +x scripts/21_backup_fechado.sh
rm -f backups/aurora-*
for d in 01 02 03 04 05 06 07 08 09; do touch -d "2026-01-$d" backups/aurora-202601$d.tar.gz; done
echo "antes: $(ls backups/aurora-*.tar.gz | wc -l)"
scripts/21_backup_fechado.sh | sed 's/[0-9]\{8\}-[0-9]\{6\}/FECHA/'
echo "quedan: $(ls backups/aurora-*.tar.gz | wc -l)"
ls backups/aurora-202601*.tar.gz | head -n 1
```

```bash
bash scripts/21b_retencion.sh
```

```salida
antes: 9
backup: backups/aurora-FECHA.tar.gz
quedan: 7
backups/aurora-20260104.tar.gz
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: hay 9, se crea uno y se borran los 3 más viejos.
2. **Rompe y comprueba · 2 min:** renombra `datos` un momento. El backup falla y no se borra ningún archivo.

**Si no ves eso:** devuelve el nombre a la carpeta `datos`.

### Tema 4: Rotación automática de registros con logrotate · Experto · 30 min

#### Explicación

Un servicio que escribe sin parar en un `.log` termina llenando el disco y deteniendo toda la máquina. **logrotate** automatiza la limpieza: cuando el archivo supera un tamaño o cumple un periodo, lo renombra, lo comprime y borra las copias más antiguas que `rotate N`.

La opción `copytruncate` copia el contenido al archivo rotado y vacía el original sin cambiar su descriptor, útil cuando el programa no sabe reabrir el archivo tras renombrarlo.

#### Ejemplos

```animacion
lxv10-logrotate
```

Instala `logrotate` (`sudo apt-get install -y logrotate`). El guion crea un registro de 4 KB, aplica la regla con `-f` (forzar) usando un archivo de estado propio y muestra el tamaño final.

`aurora-sys/docs/logrotate-aurora.conf`

```conf
/tmp/aurora-sys/logs-rotar/aurora.log {
    size 1k
    rotate 3
    compress
    copytruncate
    missingok
    notifempty
}
```

```bash
mkdir -p /tmp/aurora-sys/logs-rotar
dd if=/dev/zero bs=1024 count=4 2>/dev/null | tr '\0' 'A' > /tmp/aurora-sys/logs-rotar/aurora.log
logrotate -f -s /tmp/lr.state docs/logrotate-aurora.conf
ls -la /tmp/aurora-sys/logs-rotar | awk '{print $5, $9}' | grep aurora
```

```salida
0 aurora.log
40 aurora.log.1.gz
```

#### Comprueba que funciona

1. Ejecuta los comandos y comprueba que `aurora.log` queda en `0` bytes y aparece `aurora.log.1.gz` comprimido.
2. **Rompe y comprueba · 2 min:** sustituye `rotate 3` por `rotar 3` en una copia `docs/logrotate-roto.conf` y prueba en modo depuración con `logrotate -d -s /tmp/lr.state docs/logrotate-roto.conf`. Debe avisar `unknown option 'rotar'`.

**Si no ves eso:** usa una ruta absoluta en el encabezado del bloque de `logrotate-aurora.conf` que coincida exactamente con el archivo creado.

### Tema 5: Automatización declarativa de servidores con Ansible · Experto · 45 min

#### Explicación

Repetir comandos por SSH en diez servidores acaba dejando cada máquina distinta. **Ansible** conecta por SSH sin instalar agentes en los destinos y aplica un archivo YAML (*playbook*) que describe el estado deseado: carpetas, paquetes, archivos y servicios.

Su propiedad clave es la **idempotencia**: si la carpeta y el archivo ya existen con el contenido exacto, la segunda ejecución no modifica nada (`changed=0`). Además, `--check` simula los cambios antes de tocar producción.

#### Ejemplos

```animacion
lxv10-ansible
```

Instala `ansible-core` (`sudo apt-get install -y ansible-core`). Con `ansible_connection=local` puedes probar el playbook en tu propia máquina sin configurar SSH.

`aurora-sys/ansible-lab/inventory.ini`

```ini
[local]
localhost ansible_connection=local
```

`aurora-sys/ansible-lab/site.yml`

```yaml
- name: Preparar servicio Aurora
  hosts: local
  gather_facts: false
  tasks:
    - name: Crear carpeta de configuracion
      ansible.builtin.file:
        path: /tmp/aurora-ansible
        state: directory
        mode: "0755"

    - name: Escribir archivo de entorno
      ansible.builtin.copy:
        dest: /tmp/aurora-ansible/app.env
        content: "APP_ENV=produccion\nPORT=8080\n"
        mode: "0644"
```

```bash
cd ansible-lab
ansible-playbook -i inventory.ini site.yml
ansible-playbook -i inventory.ini site.yml
```

```salida
PLAY [Preparar servicio Aurora] ************************************************
TASK [Crear carpeta de configuracion] ******************************************
changed: [localhost]
TASK [Escribir archivo de entorno] *********************************************
changed: [localhost]
PLAY RECAP *********************************************************************
localhost                  : ok=2    changed=2    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0

localhost                  : ok=2    changed=0    unreachable=0    failed=0    skipped=0    rescued=0    ignored=0
```

#### Comprueba que funciona

1. Ejecuta `ansible-playbook -i inventory.ini site.yml` dos veces y comprueba que pasa de `changed=2` a `changed=0`.
2. **Rompe y comprueba · 2 min:** borra `/tmp/aurora-ansible/app.env` y ejecuta `ansible-playbook -i inventory.ini site.yml --check`. Debe reportar `changed=1` sin volver a crear el archivo.

**Si no ves eso:** verifica la indentación de 2 espacios en `site.yml`; YAML rechaza tabulaciones.

## Autoevaluación del capítulo

```practica
id: lx10-flock
pregunta: ¿Qué orden impide que dos ejecuciones de cron se solapen?
texto: flock
paso: Usa un archivo como candado.
paso: Respuesta: flock.
```

```practica
id: lx10-persist
pregunta: ¿Qué opción del timer ejecuta una tarea perdida por estar apagado?
texto: Persistent=true
paso: Va en la sección Timer.
paso: Respuesta: Persistent=true.
```

## Qué sigue

En el [módulo 11](/curso/linux/11) endureces el servidor.
