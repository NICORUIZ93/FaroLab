# Módulo 12: Control de acceso obligatorio: SELinux y AppArmor

**Objetivo:** entender el control de acceso obligatorio y diagnosticar un acceso denegado.

**Vienes de:** [Módulo 11: Hardening de servidores Linux: firewall (ufw/nftables), fail2ban y auditoría](/curso/linux/11).

**Sigues con:** [Módulo 13: Proyecto final master Linux: suite operativa completa de administración de servidor](/curso/linux/13).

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

### Tema 1: SELinux: contextos de seguridad, getenforce/sestatus y modos · Experto · 30 min

#### Explicación

Los permisos `rwx` los decide el dueño. El **control obligatorio** (MAC) añade una política que ni `root` se salta sin cambiarla.

**SELinux** (Fedora, RHEL) pone una **etiqueta** a cada proceso y archivo, y solo permite las combinaciones de la política.

Modos: `enforcing` bloquea, `permissive` solo registra y `disabled` está apagado. Se consultan con `getenforce` y `sestatus`; las etiquetas, con `ls -Z` y `ps -Z`.

**Aviso:** las órdenes de SELinux de este capítulo no se ejecutaron al preparar el curso, porque requieren una máquina con SELinux. Por eso no verás salidas.

#### Ejemplos

```animacion
lxv12-capas
```

`aurora-sys/scripts/22c_mac.sh`

```bash
mount -t securityfs none /sys/kernel/security 2>/dev/null || true
tr ',' '\n' < /sys/kernel/security/lsm; echo
command -v getenforce || echo "getenforce no está: este sistema no usa SELinux"
```

```bash
bash scripts/22c_mac.sh
```

```salida
lockdown
capability
landlock
bpf
getenforce no está: este sistema no usa SELinux
```

En una máquina Fedora o Rocky con SELinux ejecuta: `getenforce`, `sestatus`, `ls -Z /var/www/html` y `ps -eZ | grep httpd`.

#### Comprueba que funciona

1. Ejecuta el ejemplo y busca `apparmor` o `selinux` en la lista.
2. En una máquina virtual con Fedora, anota el modo que da `getenforce`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «SELinux: contextos de seguridad, getenforce/sestatus y modos», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** la lista depende del kernel de tu máquina.

### Tema 2: AppArmor: perfiles por ruta y ciclo complain -> enforce · Experto · 30 min

#### Explicación

**AppArmor** (Ubuntu, Debian, SUSE) limita cada programa con un **perfil** que nombra las rutas que puede usar.

En modo `complain` registra lo que habría bloqueado: así se afina el perfil. En `enforce` bloquea.

SELinux etiqueta los objetos; AppArmor describe rutas, y suele ser más fácil de leer.

**Aviso:** no se ejecutaron al preparar el curso; necesitan una máquina Ubuntu con AppArmor activo.

#### Ejemplos

```animacion
lxv12-perfil
```

`aurora-sys/scripts/22d_apparmor.sh`

```bash
command -v aa-status || echo "aa-status no está: instala apparmor y apparmor-utils en una máquina virtual"
```

```bash
bash scripts/22d_apparmor.sh
```

```salida
aa-status no está: instala apparmor y apparmor-utils en una máquina virtual
```

En una máquina virtual Ubuntu: `sudo apt install apparmor-utils`, `sudo aa-status`, `sudo aa-complain /usr/sbin/nginx`, prueba la aplicación, revisa `sudo journalctl -k | grep -i apparmor` y aplica `sudo aa-enforce /usr/sbin/nginx`.

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. En la máquina virtual, confirma con `aa-status` cuántos perfiles están en `enforce`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «AppArmor: perfiles por ruta y ciclo complain -> enforce», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** dentro de un contenedor AppArmor lo controla el equipo anfitrión.

### Tema 3: Diagnosticar un 403 causado por contexto SELinux, no por permisos · Experto · 30 min

#### Explicación

Síntoma: el servidor web responde **403** y los permisos `rwx` son correctos.

Orden de diagnóstico: 1) permisos de toda la ruta con `namei -l`; 2) modo con `getenforce`; 3) etiqueta con `ls -Z`; 4) denegaciones con `ausearch -m avc -ts recent`.

El arreglo es **etiquetar bien** (`semanage fcontext` y `restorecon`), no desactivar SELinux. `permissive` sirve solo para confirmar la causa.

#### Ejemplos

```animacion
lxv12-403
```

`aurora-sys/scripts/22e_ruta.sh`

```bash
mkdir -p /srv/web && echo hola > /srv/web/index.html
chmod 700 /srv/web
id web >/dev/null 2>&1 || useradd -r web
namei -l /srv/web/index.html
runuser -u web -- cat /srv/web/index.html
chmod 755 /srv/web
runuser -u web -- cat /srv/web/index.html
```

```bash
bash scripts/22e_ruta.sh
```

```salida
f: /srv/web/index.html
drwxr-xr-x root root /
drwxr-xr-x root root srv
drwx------ root root web
-rw-r--r-- root root index.html
cat: /srv/web/index.html: Permission denied
hola
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: aquí la causa sí son los permisos de una carpeta.
2. Si tras esto sigue el 403 en un sistema con SELinux, sigue con los pasos 2 a 4.
3. **Rompe y comprueba · 2 min:** sustituye `chmod 755 /srv/web` por `chmod 744 /srv/web` en `scripts/22e_ruta.sh` y corre el script: aunque otros tienen lectura, sin el bit `x` no pueden atravesar la carpeta y la última orden falla con `Permission denied`; restaura `chmod 755 /srv/web` y verifica la salida `hola`.

**Si no ves eso:** `namei` viene en el paquete `util-linux`.

## Autoevaluación del capítulo

```practica
id: lx12-permissive
pregunta: ¿Qué modo de SELinux registra sin bloquear?
texto: permissive
paso: Sirve para confirmar la causa.
paso: Respuesta: permissive.
```

```practica
id: lx12-enforce
pregunta: ¿Qué modo de AppArmor bloquea de verdad?
texto: enforce
paso: complain solo registra.
paso: Respuesta: enforce.
```

## Qué sigue

En el [módulo 13](/curso/linux/13) juntas todo en un proyecto.
