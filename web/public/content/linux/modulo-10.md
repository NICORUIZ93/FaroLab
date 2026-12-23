# Módulo 10: Automatización periódica: cron, systemd timers y respaldos sin solapamientos

**Vienes de:** [Módulo 9: systemd, servicios en producción y logs centralizados con journalctl](/curso/linux/9).

**Sigues con:** [Módulo 11: Hardening de servidores Linux: firewall (ufw/nftables), fail2ban y auditoría](/curso/linux/11).

## Aprende construyendo

### Tema 1: Sintaxis cron y los 3 errores clásicos que hacen fallar tus cron jobs · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- leer los 5 campos: `min (0-59) hora (0-23) día_mes (1-31) mes (1-12) día_sem (0-6)`: Ejemplo: `0 3 * * 0` = domingos a las 03:00
- definir `path` explícito o rutas absolutas dentro del script: Evita `command not found` en cron
- evitar superposición si la tarea anterior tarda demasiado usando `flock -n`: Impide que dos backups corran a la vez y saturen el disco

**Problema real:** Un script funciona perfecto cuando lo pruebas a mano, pero en `crontab` falla silenciosamente cada madrugada.

**Modelo mental:** Reglas de oro en `cron`: usa **rutas absolutas**, guarda salida y errores en log (`>> /var/log/backup.log 2>&1`) y evita ejecuciones superpuestas con `flock`.

#### Cómo funciona

```mermaid
flowchart LR
  Cron["30 2 * * * (02:30 diario)"] --> Flock["flock -n (evita solaparse)"] --> Job["backup.sh >> log 2>&1"]
```

1. **Leer los 5 campos: `min (0-59) hora (0-23) día_mes (1-31) mes (1-12) día_sem (0-6)`:** Ejemplo: `0 3 * * 0` = domingos a las 03:00.
2. **Definir `PATH` explícito o rutas absolutas dentro del script:** Evita `command not found` en cron.
3. **Evitar superposición si la tarea anterior tarda demasiado usando `flock -n`:** Impide que dos backups corran a la vez y saturen el disco.

#### Conceptos clave
- **`crontab -e`:** Abre de forma segura la tabla de tareas programadas del usuario actual.
- **`flock -n`:** Adquiere un bloqueo no bloqueante sobre un archivo lock para impedir ejecuciones concurrentes de un mismo cron.

#### Míralo en vivo

```animacion
lx10-cron
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `docs/cron-ejemplos.txt`:

```text
# minuto hora dia_mes mes dia_sem comando
# Todos los dias a las 02:30 con proteccion flock:
30 2 * * * /usr/bin/flock -n /tmp/aurora-backup.lock /srv/aurora/scripts/backup.sh >> /var/log/aurora-backup.log 2>&1
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f docs/cron-ejemplos.txt && echo "Cron seguro documentado"
```

Este patrón con `flock -n` + rutas absolutas + `2>&1` elimina las 3 causas principales de fallos en cron.

**Salida esperada:**
```text
Cron seguro documentado
```

> **Trampa común:** Programar una tarea cada minuto (`* * * * *`) que a veces tarda 3 minutos sin `flock`: a la hora hay 40 copias corriendo a la vez tumbando el servidor.

**Si algo falla:**
- **Nota en cron:** El carácter `%` es especial en crontabs (se interpreta como salto de línea); escápalo como `\%` o pon la lógica dentro de un archivo `.sh`.

#### Ejercicio verificable 1
¿Para qué se antepone `/usr/bin/flock -n /tmp/tarea.lock` a un comando dentro de `crontab`?

**Respuesta esperada:** Para impedir que una nueva ejecución comience si la ejecución anterior todavía no ha terminado

</details>

### Tema 2: systemd timers: la alternativa moderna y observable a cron · Avanzado · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- declarar `oncalendar=*-*-* 02:30:00` y `persistent=true`: Si el servidor estaba apagado, lo ejecuta apenas encienda
- añadir `randomizeddelaysec=10m` cuando 50 servidores hacen backup a la misma hora: Evita saturar tu almacenamiento central al mismo segundo
- listar próximas ejecuciones con `systemctl list-timers --all`: Visibilidad total sin cálculos mentales

**Problema real:** Un servidor estuvo apagado a las 02:30 y `cron` se saltó el backup semanal entero sin avisar.

**Modelo mental:** Un timer son dos archivos parejos: `aurora-backup.service` (`Type=oneshot`, qué hacer) + `aurora-backup.timer` (cuándo hacerlo).

#### Cómo funciona

```mermaid
flowchart LR
  T["aurora-backup.timer (OnCalendar=02:30 + Persistent=true)"] --> S["aurora-backup.service (Type=oneshot)"] --> J["Logs en journalctl"]
```

1. **Declarar `OnCalendar=*-*-* 02:30:00` y `Persistent=true`:** Si el servidor estaba apagado, lo ejecuta apenas encienda.
2. **Añadir `RandomizedDelaySec=10m` cuando 50 servidores hacen backup a la misma hora:** Evita saturar tu almacenamiento central al mismo segundo.
3. **Listar próximas ejecuciones con `systemctl list-timers --all`:** Visibilidad total sin cálculos mentales.

#### Conceptos clave
- **`systemd timer`:** Unidad de calendario de systemd que dispara un servicio `oneshot` con trazabilidad completa en `journalctl`.
- **`RandomizedDelaySec`:** Retraso aleatorio (jitter) que evita tormentas sincronizadas de tareas en múltiples servidores.

#### Míralo en vivo

```animacion
lx10-timer
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `systemd/aurora-backup.timer`:

```ini
[Unit]
Description=Backup diario de Tienda Aurora

[Timer]
OnCalendar=*-*-* 02:30:00
RandomizedDelaySec=5m
Persistent=true

[Install]
WantedBy=timers.target
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f systemd/aurora-backup.timer && echo "Systemd timer listo"
```

Un archivo de 10 líneas te da calendario legible, jitter automático, recuperación tras apagón y trazabilidad en `journalctl`.

**Salida esperada:**
```text
Systemd timer listo
```

> **Trampa común:** Olvidar habilitar el `.timer` (`systemctl enable --now aurora-backup.timer`) y habilitar por error el `.service` directamente.

**Si algo falla:**
- **Validar expresión `OnCalendar` en Linux:** `systemd-analyze calendar "*-*-* 02:30:00"` te muestra las próximas fechas exactas.

#### Ejercicio verificable 2
¿Qué hace `Persistent=true` en un `systemd timer` si el servidor estuvo apagado a la hora programada?

**Respuesta esperada:** Ejecuta automáticamente la tarea pendiente tan pronto como el servidor vuelva a encenderse

</details>

### Tema 3: Rotación de backups (retención 7 días) con script verificable · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- nombrar archivos con fecha iso (`aurora-2026-03-01.tar.gz`): Se ordenan cronológicamente solos
- rotar archivos viejos con `find backups -name "aurora-*.tar.gz" -mtime +7 -delete`: Limpieza automática predecible
- probar la creación fechada en `aurora-sys`: Verificación real sin destruir datos

**Problema real:** Los backups diarios acumulan 365 archivos hasta dejar sin espacio el servidor.

**Modelo mental:** Una política simple «conserva los últimos 7 respaldos diarios» mantiene el uso de disco constante para siempre.

#### Cómo funciona

```mermaid
flowchart LR
  Bkp["Crear backup con fecha"] --> Check["Verificar SHA-256"] --> Prune["Conservar últimos 7 (borrar antiguos)"]
```

1. **Nombrar archivos con fecha ISO (`aurora-2026-03-01.tar.gz`):** Se ordenan cronológicamente solos.
2. **Rotar archivos viejos con `find backups -name "aurora-*.tar.gz" -mtime +7 -delete`:** Limpieza automática predecible.
3. **Probar la creación fechada en `aurora-sys`:** Verificación real sin destruir datos.

#### Conceptos clave
- **Política de retención:** Regla que define cuántos respaldos diarios, semanales o mensuales se conservan antes de purgar antiguos.
- **Regla 3-2-1 de backups:** 3 copias de tus datos, en 2 medios distintos y al menos 1 copia fuera del sitio/región principal.

#### Míralo en vivo

```animacion
lx10-retencion
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/21_backup_fechado.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
mkdir -p backups
fecha=$(date +%Y%m%d-%H%M%S)
destino="backups/aurora-$fecha.tar.gz"
tar -czf "$destino" datos logs
ls -1 "$destino"
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/21_backup_fechado.sh
```

Generaste un respaldo fechado reproducible dentro de `backups/` listo para ser disparado por `systemd timer`.

**Salida esperada:**
```text
backups/aurora-2026....tar.gz
```

**Trampa común:** Borrar respaldos viejos ANTES de verificar que el respaldo nuevo de hoy se creó correctamente y no está vacío.

**Si algo falla:**
- **Orden correcto:** 1) Crear nuevo backup -> 2) Verificar checksum/tamaño -> 3) Recién ahí purgar los mayores a N días.

#### Ejercicio verificable 3
En un script de backup con retención, ¿por qué debes verificar el backup nuevo ANTES de borrar los backups antiguos?

**Respuesta esperada:** Para evitar quedarte sin ningún respaldo válido si el backup de hoy falló o quedó vacío

</details>

#### Detecta el error
Un servicio falla al arrancar y en lugar de revisar `journalctl -u servicio` o `systemctl status`, se reinicia la máquina a ciegas.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: lxm10-cron
pregunta: ¿Cuántos campos de tiempo tiene una línea cron clásica (antes del comando)?
respuesta: 5
pista: minuto hora díaMes mes díaSemana.
solucion: Son 5: `m h dom mon dow comando`.
```

```practica
id: lxm10-why
pregunta: Un timer de systemd frente a cron aporta…
opciones:
- [x] dependencias, logs integrados y reintentos
- menos seguridad
- que no deja registro
- que no se puede programar
pista: Integrado con systemd.
solucion: Los timers se integran con units, journald y dependencias.
```
