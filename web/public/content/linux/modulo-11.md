# Módulo 11: Hardening de servidores Linux: firewall (ufw/nftables), fail2ban y auditoría

**Objetivo:** cerrar lo que sobra, auditar permisos y diagnosticar fallos a fondo.

**Vienes de:** [Módulo 10: Automatización periódica: cron, systemd timers y respaldos sin solapamientos](/curso/linux/10).

**Sigues con:** [Módulo 12: Control de acceso obligatorio: SELinux y AppArmor](/curso/linux/12).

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

### Tema 1: Firewall en Linux (ufw y nftables): política «denegar todo por defecto» · Experto · 40 min

#### Explicación

Un **firewall** decide qué conexiones entran. La política segura es negar todo lo entrante y abrir solo lo necesario.

`ufw` es la forma sencilla de configurar el filtro del kernel (nftables).

**Antes** de activarlo en un servidor remoto, permite SSH. Si no, te quedas fuera.

#### Ejemplos

```animacion
lxv11-firewall
```

Hazlo en una máquina de práctica y como administrador.

`aurora-sys/scripts/21c_firewall.sh`

```bash
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ufw >/dev/null 2>&1
ufw default deny incoming >/dev/null
ufw allow 22/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable
ufw status verbose | grep -E 'Status|Default|ALLOW'
ufw --force disable
```

```bash
bash scripts/21c_firewall.sh
```

```salida
Firewall is active and enabled on system startup
Status: active
Default: deny (incoming), allow (outgoing), deny (routed)
22/tcp                     ALLOW IN    Anywhere                  
443/tcp                    ALLOW IN    Anywhere                  
Firewall stopped and disabled on system startup
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Añade `ufw allow from 10.0.0.0/8 to any port 5432` y mira el estado.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Firewall en Linux (ufw y nftables): política «denegar todo por defecto»», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** un contenedor sin privilegios no puede cambiar el firewall.

### Tema 2: Auditoría de seguridad local: permisos débiles, servicios sobrantes y logs · Experto · 40 min

#### Explicación

Auditar es responder: ¿qué secretos puede leer cualquiera?, ¿qué escucha en la red?, ¿quién puede ser administrador?

`find -perm /077` encuentra archivos accesibles a grupo u otros. `ss -ltn` lista lo expuesto. En `/etc/passwd`, solo root debe tener UID 0.

Un guion de auditoría termina con código distinto de cero si encuentra algo.

#### Ejemplos

```animacion
lxv11-auditoria
```

`aurora-sys/scripts/22_auditoria_permisos.sh`

```bash
set -euo pipefail
malos=$(find datos -name "*.env" -perm /077)
if [[ -n "$malos" ]]; then
  echo "ALERTA permisos inseguros: $malos" >&2
  exit 1
fi
awk -F: '$3 == 0 {print "UID 0: " $1}' /etc/passwd
echo "auditoría OK"
```

```bash
bash scripts/22_auditoria_permisos.sh || true
```

```salida
UID 0: root
auditoría OK
```

Crea un secreto mal protegido, audita, corrige y vuelve a auditar:

```bash
echo TOKEN=1 > datos/secreto.env; chmod 644 datos/secreto.env
bash scripts/22_auditoria_permisos.sh; echo "código $?"
chmod 600 datos/secreto.env
bash scripts/22_auditoria_permisos.sh; echo "código $?"
```

```salida
ALERTA permisos inseguros: datos/secreto.env
código 1
UID 0: root
auditoría OK
código 0
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: primero código 1, después 0.
2. Añade al guion una revisión de puertos en `0.0.0.0` con `ss`.
3. **Rompe y comprueba · 2 min:** deja `datos/secreto.env` en modo `644`, cambia `-perm /077` por `-perm /022` en `scripts/22_auditoria_permisos.sh` y ejecútalo: la auditoría devuelve `auditoría OK` con código `0` aunque cualquier usuario puede leer el secreto, porque `022` ignora el bit de lectura; restaura `-perm /077` y comprueba la alerta con código `1`.

**Si no ves eso:** sin `secreto.env` la auditoría pasa desde el principio.

### Tema 3: Diagnóstico profundo de fallos: strace, dmesg y logs del kernel · Experto · 40 min

#### Explicación

`strace` muestra las **llamadas al sistema** de un programa: qué archivos intenta abrir y qué error recibe.

`ENOENT` significa que no existe y `EACCES`, que no hay permiso.

`dmesg` y `journalctl -k` muestran los mensajes del kernel; ahí queda cuando el **OOM killer** mata un proceso por falta de memoria.

#### Ejemplos

```animacion
lxv11-strace
```

`aurora-sys/scripts/22b_strace.sh`

```bash
printf 'cat /etc/aurora.conf 2>/dev/null || echo "error al iniciar"\n' > app.sh
bash app.sh
strace -f -e trace=openat bash app.sh 2>&1 | grep -o 'openat(.*aurora.*' 
```

```bash
bash scripts/22b_strace.sh
```

```salida
error al iniciar
openat(AT_FDCWD, "/etc/aurora.conf", O_RDONLY) = -1 ENOENT (No such file or directory)
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el mensaje genérico esconde el archivo que falta; `strace` lo nombra.
2. En tu servidor busca muertes por memoria con `journalctl -k | grep -i 'out of memory'`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Diagnóstico profundo de fallos: strace, dmesg y logs del kernel», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** instala `strace`; en contenedores puede necesitar permisos extra.

### Tema 4: Aprovisionamiento inicial de servidores con cloud-init · Experto · 35 min

#### Explicación

Al lanzar una máquina virtual Linux en la nube o en un hipervisor local, no quieres entrar a mano a crear usuarios, instalar paquetes y abrir el firewall. **cloud-init** lee un archivo `user-data` en el primer arranque y deja el servidor listo antes del primer SSH.

El archivo debe empezar en la primera línea por `#cloud-config` seguido de YAML válido. Antes de subirlo a un proveedor, `cloud-init schema --config-file` comprueba que cada sección cumpla el esquema oficial.

#### Ejemplos

```animacion
lxv11-cloud-init
```

Instala `cloud-init` (`sudo apt-get install -y cloud-init`). Sustituye la llave pública de ejemplo por tu propia `~/.ssh/id_ed25519.pub` antes de usarlo en una máquina real.

`aurora-sys/docs/user-data.yaml`

```yaml
#cloud-config
users:
  - name: deploy
    groups: sudo
    shell: /bin/bash
    ssh_authorized_keys:
      - ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleKeyForLabOnly deploy@aurora
packages:
  - curl
  - ufw
write_files:
  - path: /etc/aurora.conf
    content: |
      env=produccion
runcmd:
  - ufw allow 22/tcp
```

```bash
cloud-init schema --config-file docs/user-data.yaml
```

```salida
Valid schema docs/user-data.yaml
```

#### Comprueba que funciona

1. Ejecuta `cloud-init schema --config-file docs/user-data.yaml` y comprueba que responde `Valid schema docs/user-data.yaml`.
2. **Rompe y comprueba · 2 min:** cambia la sección `packages:` por `packages: 123` en una copia `docs/user-data-roto.yaml` y repite la validación. Debe fallar con `Error: Cloud config schema errors: packages: 123 is not of type 'array'`.

**Si no ves eso:** revisa que `#cloud-config` esté en la línea 1 sin espacios delante; si falta, `cloud-init` no reconoce el archivo como configuración declarativa.

## Autoevaluación del capítulo

```practica
id: lx11-ssh
pregunta: Antes de activar ufw en un servidor remoto, ¿qué puerto hay que permitir? Responde con el número.
texto: 22
paso: Es el de SSH.
paso: Respuesta: 22.
```

```practica
id: lx11-enoent
pregunta: ¿Qué error de strace indica que un archivo no existe?
texto: ENOENT
paso: EACCES es falta de permiso.
paso: Respuesta: ENOENT.
```

## Qué sigue

En el [módulo 12](/curso/linux/12) añades control de acceso obligatorio.
