# Módulo 12: Control de acceso obligatorio: SELinux y AppArmor

**Vienes de:** [Módulo 11: Hardening de servidores Linux: firewall (ufw/nftables), fail2ban y auditoría](/curso/linux/11).

**Sigues con:** [Módulo 13: Proyecto final master Linux: suite operativa completa de administración de servidor](/curso/linux/13).

Los permisos `rwx` del módulo 3 son **control de acceso discrecional** (DAC): el dueño de un archivo decide quién entra. El **control de acceso obligatorio** (MAC) va más allá: el sistema impone una política que ni siquiera `root` puede saltarse por descuido. Las dos implementaciones son **SELinux** (Red Hat/Fedora) y **AppArmor** (Ubuntu/Debian/SUSE).

> **Nota:** este módulo se practica en un servidor con SELinux o AppArmor activos. En un contenedor sin ellos, los comandos `getenforce`/`aa-status` no existen; las salidas mostradas son de un host configurado y sirven de referencia.

**Si usas Mac:** al pegar comandos, la Terminal no ignora lo que va después de `#` y lo trata como parte del comando. Antes de empezar, ejecuta `setopt interactivecomments` en cada ventana que abras; así los comentarios no se ejecutan.

## Aprende construyendo

### Tema 1: SELinux: contextos, modos y por qué root no basta · Avanzado · 40 min

#### Objetivos
Al terminar sabrás:
- leer el modo actual de SELinux con `getenforce` y `sestatus`.
- ver el **contexto de seguridad** de un archivo o proceso con `ls -Z` y `ps -Z`.
- entender la diferencia entre los modos `enforcing`, `permissive` y `disabled`.

#### Cómo funciona

```mermaid
flowchart LR
  P["Proceso (contexto httpd_t)"] --> Q{"¿la política permite httpd_t -> este archivo?"}
  Q -->|sí| OK["acceso concedido"]
  Q -->|no| X["denegado + registrado en audit.log"]
```

SELinux etiqueta cada proceso y cada archivo con un **contexto** (por ejemplo `httpd_t` para el servidor web, `httpd_sys_content_t` para su contenido). La política define qué contexto puede tocar a cuál. Aunque un proceso corra como root, si su contexto no tiene permiso sobre un archivo, SELinux lo **niega**. Hay tres modos: `enforcing` (aplica y bloquea), `permissive` (solo registra, no bloquea, útil para depurar) y `disabled`.

#### Conceptos clave
- **DAC vs MAC:** DAC son los permisos del dueño (`rwx`); MAC es una política global que el sistema impone por encima.
- **Contexto de seguridad:** la etiqueta `usuario:rol:tipo:nivel` que SELinux asigna a procesos y archivos; el **tipo** es lo que más se usa.

#### Implementación paso a paso

```bash
# modo actual y estado
getenforce
sestatus | grep -i "mode"
# contexto de un archivo y de un proceso
ls -Z /var/www/html/index.html
ps -eZ | grep httpd | head -1
# cambiar a permissive en caliente para depurar (sin reiniciar)
sudo setenforce 0 && getenforce
```

```text
Enforcing
Current mode:                   enforcing
unconfined_u:object_r:httpd_sys_content_t:s0 /var/www/html/index.html
system_u:system_r:httpd_t:s0     1234 ?  00:00:00 httpd
Permissive
```

#### Ejercicio verificable 1
En un host con SELinux, ejecuta `getenforce`. Debes ver `Enforcing` (o `Permissive`). Luego `ls -Z` sobre un archivo de `/var/www/html` y confirma que su tipo es `httpd_sys_content_t`. Si una web da 403 pese a permisos `rwx` correctos, ejecuta `sudo ausearch -m avc -ts recent` y verás la negación de SELinux: la causa es el contexto, no los permisos.

### Tema 2: AppArmor: perfiles por ruta · Avanzado · 35 min

#### Objetivos
Al terminar sabrás:
- ver el estado de AppArmor y sus perfiles con `aa-status`.
- entender un perfil basado en **rutas** (a diferencia de los tipos de SELinux).
- poner un perfil en modo `complain` (registra) o `enforce` (bloquea).

#### Cómo funciona

```mermaid
flowchart LR
  A["Perfil de /usr/sbin/nginx"] --> R["lista de rutas permitidas y su modo (r, w, k...)"]
  R --> D{"nginx toca una ruta fuera del perfil"}
  D -->|enforce| X["denegado"]
  D -->|complain| L["permitido pero registrado"]
```

AppArmor confina un programa con un **perfil**: una lista de rutas que puede leer/escribir y con qué permisos. A diferencia de SELinux (que etiqueta por tipo), AppArmor razona por **ruta de archivo**, lo que lo hace más fácil de leer y escribir. Cada perfil está en `enforce` (bloquea lo no permitido) o `complain` (solo registra, para afinarlo sin romper el servicio).

#### Conceptos clave
- **Perfil (profile):** archivo en `/etc/apparmor.d/` que lista las rutas y permisos de un programa.
- **enforce vs complain:** aplicar y bloquear, o solo registrar para depurar antes de activar.

#### Implementación paso a paso

```bash
# estado y perfiles cargados
sudo aa-status | head -4
# poner un perfil en modo complain (registra, no bloquea) para afinarlo
sudo aa-complain /usr/sbin/nginx
# y luego aplicarlo
sudo aa-enforce /usr/sbin/nginx
# ver denegaciones recientes
sudo journalctl -k | grep -i apparmor | tail -2
```

```text
apparmor module is loaded.
30 profiles are loaded.
28 profiles are in enforce mode.
2 profiles are in complain mode.
Setting /usr/sbin/nginx to complain mode.
Setting /usr/sbin/nginx to enforce mode.
```

#### Ejercicio verificable 2
En un host con AppArmor (Ubuntu), ejecuta `sudo aa-status`. Debes ver cuántos perfiles están en `enforce` y cuántos en `complain`. Pon un perfil en `complain`, usa el servicio, revisa `journalctl -k | grep apparmor` para ver qué rutas pediría bloquear, ajusta el perfil y pásalo a `enforce`. Ese ciclo complain→ajuste→enforce es cómo se endurece un servicio sin romperlo.

## Qué sigue

En el **Módulo 13** cierras el curso: la suite operativa completa que junta logs, inventario, backup verificado y chequeo de salud, ahora sobre un servidor endurecido con firewall, auditoría y control de acceso obligatorio.

## Autoevaluación interactiva

```practica
id: lxm12-mac
pregunta: SELinux y AppArmor implementan…
opciones:
- [x] control de acceso obligatorio (MAC)
- un antivirus
- un firewall de red
- un gestor de paquetes
pista: MAC, más allá de rwx.
solucion: Imponen políticas que ni root puede saltarse fácilmente, por encima de los permisos normales.
```

```practica
id: lxm12-min
pregunta: El principio de mínimo privilegio dice…
opciones:
- [x] dar solo los permisos estrictamente necesarios
- dar todo a todos
- usar siempre root
- desactivar permisos
pista: Lo mínimo para funcionar.
solucion: Cada proceso/usuario recibe solo lo justo que necesita.
```
