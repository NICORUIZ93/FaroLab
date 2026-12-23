# Módulo 11: Hardening de servidores Linux: firewall (ufw/nftables), fail2ban y auditoría

**Vienes de:** [Módulo 10: Automatización periódica: cron, systemd timers y respaldos sin solapamientos](/curso/linux/10).

**Sigues con:** [Módulo 12: Control de acceso obligatorio: SELinux y AppArmor](/curso/linux/12).

## Aprende construyendo

### Tema 1: Firewall en Linux (ufw y nftables): política «denegar todo por defecto» · Avanzado · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- permitir ssh antes de activar ufw (`sudo ufw allow openssh && sudo ufw enable`): Si activas el firewall sin permitir SSH primero, te quedas fuera del servidor
- abrir solo `80/tcp` y `443/tcp` para tráfico web: Todo puerto interno (`3000`, `5432`, `6379`) queda bloqueado desde fuera
- recordar que docker manipula `iptables` directo al publicar `-p 5432:5432`: Por eso siempre enlaza a `127.0.0.1:5432:5432` o usa redes internas

**Problema real:** Alguien arranca Redis (`6379`) o PostgreSQL (`5432`) en un VPS sin firewall y en 15 minutos bots automatizados lo comprometen.

**Modelo mental:** Un firewall con política `default deny incoming` es una puerta cerrada con llave donde solo abres 2 o 3 ventanillas autorizadas.

#### Cómo funciona

```mermaid
flowchart LR
  Net["Internet"] --> FW["UFW / nftables (default deny incoming)"]
  FW -->|"Permitir solo 22, 80, 443"| Srv["Servidor seguro"]
```

1. **Permitir SSH ANTES de activar UFW (`sudo ufw allow OpenSSH && sudo ufw enable`):** Si activas el firewall sin permitir SSH primero, te quedas fuera del servidor.
2. **Abrir solo `80/tcp` y `443/tcp` para tráfico web:** Todo puerto interno (`3000`, `5432`, `6379`) queda bloqueado desde fuera.
3. **Recordar que Docker manipula `iptables` directo al publicar `-p 5432:5432`:** Por eso siempre enlaza a `127.0.0.1:5432:5432` o usa redes internas.

#### Conceptos clave
- **UFW / nftables:** Herramientas de firewall del kernel Linux (`nftables` es el motor moderno; `ufw` su interfaz sencilla en Ubuntu/Debian).
- **Default Deny:** Postura de seguridad donde todo tráfico entrante no permitido explícitamente queda bloqueado.

#### Míralo en vivo

```animacion
lx11-firewall
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `docs/hardening-firewall.md`:

```markdown
# Endurecimiento base de firewall (UFW)
1. `sudo ufw default deny incoming`
2. `sudo ufw default allow outgoing`
3. `sudo ufw allow OpenSSH` (¡SIEMPRE ANTES DE ENABLE!)
4. `sudo ufw allow 80/tcp && sudo ufw allow 443/tcp`
5. `sudo ufw enable && sudo ufw status verbose`
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f docs/hardening-firewall.md && echo "Guia firewall lista"
```

Cinco comandos que elevan drásticamente la seguridad de cualquier servidor Linux nuevo.

**Salida esperada:**
```text
Guia firewall lista
```

> **Trampa común:** Ejecutar `sudo ufw enable` antes de `sudo ufw allow OpenSSH`: te desconectas de tu propio servidor en la nube.

**Si algo falla:**
- **En AWS/GCP/Azure:** Combina Security Groups / Cloud Firewall en la nube con UFW local como doble capa.

#### Ejercicio verificable 1
Al configurar `ufw` por SSH en un servidor remoto, ¿qué regla debes agregar obligatoriamente ANTES de ejecutar `sudo ufw enable`?

**Respuesta esperada:** sudo ufw allow OpenSSH (o el puerto SSH configurado) para no bloquearte el acceso al servidor

</details>

### Tema 2: Auditoría de seguridad local: permisos débiles, servicios sobrantes y logs · Avanzado · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- detectar archivos sensibles con permisos demasiado abiertos: Comprueba `datos/secreto.env` en `aurora-sys`
- desactivar servicios innecesarios (`systemctl list-unit-files --state=enabled`): Todo daemon que no usas es superficie de ataque gratuita
- revisar accesos fallidos en `/var/log/auth.log` o `journalctl -u ssh`: Visibilidad ante escaneos

**Problema real:** Un archivo `.env` queda con permiso `644` (legible por cualquier usuario del sistema) durante meses sin que nadie lo note.

**Modelo mental:** Un pequeño script de auditoría revisa automáticamente que ningún archivo `*.env` tenga permisos para grupo u otros (`go=`).

#### Cómo funciona

```mermaid
flowchart LR
  Aud["Auditoría periódica"] --> P1["Permisos de *.env (solo 600)"]
  Aud --> P2["Puertos mínimos + parches"]
```

1. **Detectar archivos sensibles con permisos demasiado abiertos:** Comprueba `datos/secreto.env` en `aurora-sys`.
2. **Desactivar servicios innecesarios (`systemctl list-unit-files --state=enabled`):** Todo daemon que no usas es superficie de ataque gratuita.
3. **Revisar accesos fallidos en `/var/log/auth.log` o `journalctl -u ssh`:** Visibilidad ante escaneos.

#### Conceptos clave
- **Superficie de ataque:** Suma de todos los puertos, servicios, usuarios y archivos expuestos que un atacante podría explotar.
- **`Lynis`:** Herramienta open-source de auditoría de seguridad que evalúa configuraciones de hardening en Linux.

#### Míralo en vivo

```animacion
lx11-auditoria
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/22_auditoria_permisos.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
malos=$(find datos -name "*.env" -perm /077 2>/dev/null || true)
if [[ -n "$malos" ]]; then
  echo "ALERTA permisos inseguros en: $malos" >&2
  exit 1
fi
echo "Permisos de secretos auditados: OK (sin acceso a grupo/otros)"
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/22_auditoria_permisos.sh
```

El script confirma que `datos/secreto.env` conserva permisos estrictos (`600`) sin fuga hacia grupo u otros.

**Salida esperada:**
```text
Permisos de secretos auditados: OK (sin acceso a grupo/otros)
```

> **Trampa común:** Dejar cuentas de prueba o llaves SSH de ex-empleados en `~/.ssh/authorized_keys`.

**Si algo falla:**
- **Nota de compatibilidad:** En macOS BSD `find`, `-perm +077` o `stat -f %Lp` realiza la misma comprobación.

#### Ejercicio verificable 2
¿Por qué debes deshabilitar servicios del sistema que no utilizas en un servidor Linux de producción?

**Respuesta esperada:** Para reducir la superficie de ataque y liberar memoria y puertos innecesarios

</details>

### Tema 3: Diagnóstico profundo de fallos: strace, dmesg y logs del kernel · Avanzado · 40 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- usar `strace -e trace=openat` para detectar archivos faltantes o permisos: Ahorra horas de adivinanzas
- revisar `dmesg -t | grep -i -e "oom|killed|error"` tras caídas misteriosas: Confirma si el kernel intervino
- nunca dejar `strace` pegado a un proceso de producción de alto tráfico: Añade sobrecarga; úsalo brevemente o en staging

**Problema real:** Un binario responde solo «Error de configuración» y nadie sabe qué ruta exacta intentó abrir.

**Modelo mental:** `strace -e trace=openat ./programa` muestra cada archivo que el programa intenta abrir y el código exacto del kernel (`ENOENT`, `EACCES`); y `dmesg -T` muestra si el kernel mató un proceso por OOM (`Out of memory`).

#### Cómo funciona

```mermaid
flowchart LR
  Bin["Binario falla sin mensaje"] -->|"strace -e openat"| Path["Muestra ruta exacta ENOENT / EACCES"]
  Kernel["dmesg -T"] --> OOM["Detecta OOM killer o fallos de disco"]
```

1. **Usar `strace -e trace=openat` para detectar archivos faltantes o permisos:** Ahorra horas de adivinanzas.
2. **Revisar `dmesg -T | grep -i -E "oom|killed|error"` tras caídas misteriosas:** Confirma si el kernel intervino.
3. **Nunca dejar `strace` pegado a un proceso de producción de alto tráfico:** Añade sobrecarga; úsalo brevemente o en staging.

#### Conceptos clave
- **`strace`:** Herramienta de diagnóstico de Linux que intercepta y muestra las llamadas al sistema (*syscalls*) de un proceso.
- **`dmesg`:** Muestra el búfer de mensajes del kernel (hardware, discos, red y OOM killer).

#### Míralo en vivo

```animacion
lx11-diagnostico
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `docs/diagnostico-kernel.md`:

```markdown
# Herramientas de diagnóstico profundo en Linux
- Qué archivos intenta abrir un proceso: `strace -f -e trace=openat,connect <comando>`
- Detectar OOM killer del kernel: `sudo dmesg -T | grep -i -E "out of memory|killed process"`
- Archivos abiertos por un PID: `lsof -p <PID>`
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f docs/diagnostico-kernel.md && echo "Guia diagnostico kernel lista"
```

Estas 3 herramientas son el recurso definitivo cuando los logs normales de aplicación no bastan.

**Salida esperada:**
```text
Guia diagnostico kernel lista
```

**Trampa común:** Asumir un bug de tu código cuando el verdadero culpable fue el OOM killer del kernel (visible en `dmesg`).

**Si algo falla:**
- **Alternativa moderna en kernels nuevos:** Herramientas basadas en **eBPF** (`bpftrace`) permiten observar syscalls en producción con sobrecarga mínima.

#### Ejercicio verificable 3
En Linux, ¿qué comando te permite ver si el kernel mató un proceso por falta de memoria (*OOM killer*)?

**Respuesta esperada:** dmesg (por ejemplo dmesg -T | grep -i oom)

</details>

#### Detecta el error
Un script Bash usa `rm -rf $DIR/*` cuando `$DIR` quedó vacío, intentando borrar `/*`. ¿Por qué `"${DIR:?}"` y `set -euo pipefail` protegen contra eso?

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: lxm11-ufw
pregunta: `ufw` y `nftables` sirven para…
opciones:
- [x] configurar el firewall (reglas de red)
- editar texto
- gestionar usuarios
- comprimir archivos
pista: Muro de fuego.
solucion: Controlan qué tráfico de red se permite o bloquea.
```

```practica
id: lxm11-f2b
pregunta: `fail2ban` protege contra…
opciones:
- [x] ataques de fuerza bruta bloqueando IPs tras intentos fallidos
- virus de correo
- discos llenos
- puertos cerrados
pista: Banea a los insistentes.
solucion: Lee logs y bloquea IPs con demasiados intentos fallidos.
```
