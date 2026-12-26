# Módulo 7: SSH profesional: llaves Ed25519, ~/.ssh/config, SCP/rsync y túneles seguros

**Vienes de:** [Módulo 6: Redes desde la terminal: puertos, DNS, HTTP con curl y diagnóstico](/curso/linux/6).

**Sigues con:** [Módulo 8: Scripting Bash profesional: variables, funciones, bucles y modo estricto](/curso/linux/8).

**Si usas Mac:** al pegar comandos, la Terminal no ignora lo que va después de `#` y lo trata como parte del comando. Antes de empezar, ejecuta `setopt interactivecomments` en cada ventana que abras; así los comentarios no se ejecutan.

## Aprende construyendo

### Tema 1: Configuración profesional de ~/.ssh/config y endurecimiento de sshd · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- configurar permisos estrictos (`chmod 700 ~/.ssh && chmod 600 ~/.ssh/config`): SSH exige permisos privados
- validar cambios en `/etc/ssh/sshd_config` con `sudo sshd -t` antes de reiniciar: Y deja siempre una sesión SSH abierta mientras pruebas otra nueva para nunca bloquearte fuera
- guardar tu plantilla limpia en `docs/ssh_config.example`: Lista para adaptar a tus servidores

**Problema real:** Servidores en la nube con acceso SSH por contraseña para `root` reciben miles de intentos de fuerza bruta cada hora.

**Modelo mental:** Endurecer SSH son 3 reglas: solo llaves `Ed25519`, `PasswordAuthentication no` y `PermitRootLogin no` en `/etc/ssh/sshd_config`.

#### Cómo funciona

```mermaid
flowchart LR
  Alias["ssh aurora-prod"] --> Cfg["~/.ssh/config (Host, User, IdentityFile)"] --> Srv["Servidor endurecido (sin password, sin root)"]
```

1. **Configurar permisos estrictos (`chmod 700 ~/.ssh && chmod 600 ~/.ssh/config`):** SSH exige permisos privados.
2. **Validar cambios en `/etc/ssh/sshd_config` con `sudo sshd -t` ANTES de reiniciar:** Y deja siempre una sesión SSH abierta mientras pruebas otra nueva para nunca bloquearte fuera.
3. **Guardar tu plantilla limpia en `docs/ssh_config.example`:** Lista para adaptar a tus servidores.

#### Conceptos clave
- **`sshd -t`:** Prueba la sintaxis de `/etc/ssh/sshd_config` sin reiniciar el servicio todavía.
- **`ProxyJump` (`-J`):** Salta de forma segura a un servidor privado a través de un bastión sin copiar tu llave privada al bastión.

#### Míralo en vivo

```animacion
lx07-sshconfig
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `docs/ssh_config.example`:

```text
Host aurora-prod
  HostName 203.0.113.10
  User deploy
  IdentityFile ~/.ssh/id_ed25519_aurora
  IdentitiesOnly yes
  ServerAliveInterval 60
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f docs/ssh_config.example && echo "Plantilla SSH lista"
```

`IdentitiesOnly yes` evita el error `Too many authentication failures` cuando tienes varias llaves SSH en tu portátil.

**Salida esperada:**
```text
Plantilla SSH lista
```

> **Trampa común:** Reiniciar `sshd` tras cambiar el puerto o firewall sin dejar una segunda terminal abierta de respaldo.

**Si algo falla:**
- **Nunca copies tu llave privada al servidor bastión:** Usa `ProxyJump bastión` en `~/.ssh/config`.

#### Ejercicio verificable 1
Al endurecer `/etc/ssh/sshd_config` en un servidor remoto, ¿qué comando valida la sintaxis antes de reiniciar `sshd` y qué precaución debes tomar?

**Respuesta esperada:** Ejecutar sudo sshd -t y mantener abierta tu sesión SSH actual mientras pruebas conectar desde una segunda terminal

</details>

### Tema 2: Sincronización incremental ultrarrápida con rsync · Intermedio · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- probar siempre primero con `--dry-run` cuando uses `--delete`: Evita borrar archivos destino por una barra `/` mal puesta
- entender la diferencia entre `datos/` (contenido) y `datos` (la carpeta entera): Detalle clásico de `rsync`
- sincronizar `datos/` hacia `backups/sync_datos/` localmente: Verificación real en tu carpeta viva

**Problema real:** Subir 2 GB de archivos estáticos con `scp` tras cambiar una sola línea CSS tarda 10 minutos.

**Modelo mental:** `rsync -avz --dry-run origen/ destino/` te muestra primero en seco qué cambiará (`-n` / `--dry-run`) y luego sincroniza en segundos conservando permisos y fechas.

#### Cómo funciona

```mermaid
flowchart LR
  Src["datos/"] -->|"rsync -av (solo diferencias)"| Dst["copia_sync/"]
```

1. **Probar siempre primero con `--dry-run` cuando uses `--delete`:** Evita borrar archivos destino por una barra `/` mal puesta.
2. **Entender la diferencia entre `datos/` (contenido) y `datos` (la carpeta entera):** Detalle clásico de `rsync`.
3. **Sincronizar `datos/` hacia `backups/sync_datos/` localmente:** Verificación real en tu carpeta viva.

#### Conceptos clave
- **`rsync -avz`:** Sincronización incremental en modo archivo (`-a`), detallado (`-v`) y comprimido en tránsito (`-z`).
- **`--dry-run` (`-n`):** Simula exactamente qué copiaría o borraría `rsync` sin tocar ningún archivo real.

#### Míralo en vivo

```animacion
lx07-rsync
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/16_rsync_incremental.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
mkdir -p backups/sync_datos
rsync -av --exclude='secreto.env' datos/ backups/sync_datos/
ls -1 backups/sync_datos/
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/16_rsync_incremental.sh
```

Sincronizaste `datos/` excluyendo `secreto.env` de forma incremental y reproducible.

**Salida esperada:**
```text
productos.csv
```

> **Trampa común:** Usar `rsync --delete` sin `--dry-run` y con la ruta invertida: borra todos tus archivos fuente.

**Si algo falla:**
- **Sobre SSH:** `rsync -avz datos/ aurora-prod:/srv/aurora/datos/`.

#### Ejercicio verificable 2
¿Por qué conviene ejecutar primero `rsync` con `--dry-run` cuando incluyes la bandera `--delete`?

**Respuesta esperada:** Para previsualizar exactamente qué archivos se eliminarían en el destino antes de borrar nada de verdad

</details>

### Tema 3: Túneles SSH (Local Port Forwarding) para bases de datos privadas · Avanzado · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar `-l puerto_local:host_destino:puerto_destino`: Nunca abras puertos de bases de datos a internet
- añadir `-n` (sin abrir shell interactivo): Mantiene el túnel limpio solo para reenvío de puertos
- cerrar el túnel con `ctrl+c` al terminar tu diagnóstico: Exposición temporal mínima

**Problema real:** Un equipo abre el puerto `5432` de PostgreSQL al mundo entero (`0.0.0.0/0`) solo para poder conectarse desde DBeaver.

**Modelo mental:** `ssh -N -L 15432:127.0.0.1:5432 aurora-prod` tiende un túnel cifrado desde tu puerto local `15432` directo al `5432` privado del servidor.

#### Cómo funciona

```mermaid
flowchart LR
  Local["Tu portátil localhost:15432"] -->|"Túnel SSH cifrado"| Srv["aurora-prod -> 127.0.0.1:5432 (Postgres privado)"]
```

1. **Usar `-L puerto_local:host_destino:puerto_destino`:** Nunca abras puertos de bases de datos a internet.
2. **Añadir `-N` (sin abrir shell interactivo):** Mantiene el túnel limpio solo para reenvío de puertos.
3. **Cerrar el túnel con `Ctrl+C` al terminar tu diagnóstico:** Exposición temporal mínima.

#### Conceptos clave
- **Local Port Forwarding (`-L`):** Reenvío de un puerto local hacia un servicio interno remoto a través de una conexión SSH cifrada.
- **Bastion / Jump Host:** Servidor endurecido único por el que entran las conexiones SSH hacia una red privada.

#### Míralo en vivo

```animacion
lx07-tunel
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `docs/tunel-ssh.md`:

```markdown
# Túnel SSH seguro hacia PostgreSQL privado
```bash
ssh -N -L 15432:127.0.0.1:5432 aurora-prod
# Ahora conecta tu cliente SQL local a localhost:15432
```
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f docs/tunel-ssh.md && echo "Guia tunel SSH lista"
```

Con una sola línea accedes seguro a cualquier base de datos o dashboard interno (Prometheus/Grafana) sin exponerlo públicamente.

**Salida esperada:**
```text
Guia tunel SSH lista
```

**Trampa común:** Dejar `GatewayPorts yes` sin necesidad, exponiendo tu túnel local a otros equipos de tu Wi-Fi.

**Si algo falla:**
- **Nota:** Si tu servidor está detrás de AWS SSM o Tailscale, aplican exactamente el mismo principio de cero puertos públicos.

#### Ejercicio verificable 3
¿Cómo te permite `ssh -N -L 15432:127.0.0.1:5432 aurora-prod` consultar una base PostgreSQL privada sin abrir el puerto `5432` en el firewall?

**Respuesta esperada:** Reenvía el tráfico desde localhost:15432 en tu equipo por dentro de la conexión SSH cifrada hasta el puerto 5432 interno del servidor

</details>

#### Detecta el error
Un servicio falla al arrancar y en lugar de revisar `journalctl -u servicio` o `systemctl status`, se reinicia la máquina a ciegas.

## Autoevaluación interactiva

```practica
id: lxm7-key
pregunta: Tipo de llave SSH recomendado hoy por seguridad y tamaño:
opciones:
- [x] Ed25519
- RSA de 512 bits
- DSA
- Ninguna, mejor contraseña
pista: Curva elíptica moderna.
solucion: Ed25519 es rápida y segura; se genera con `ssh-keygen -t ed25519`.
```

```practica
id: lxm7-rsync
pregunta: `rsync` sirve para…
opciones:
- [x] copiar/sincronizar archivos de forma eficiente (solo lo que cambió)
- borrar usuarios
- abrir puertos
- ver logs
pista: Sincroniza diferencias.
solucion: Copia incremental local o por SSH, solo los cambios.
```
