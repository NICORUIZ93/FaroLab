# Módulo 7: SSH profesional: llaves Ed25519, ~/.ssh/config, SCP/rsync y túneles seguros

**Objetivo:** conectarte, copiar y alcanzar servicios privados con SSH.

**Vienes de:** [Módulo 6: Redes desde la terminal: puertos, DNS, HTTP con curl y diagnóstico](/curso/linux/6).

**Sigues con:** [Módulo 8: Scripting Bash profesional: variables, funciones, bucles y modo estricto](/curso/linux/8).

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

### Tema 1: Configuración profesional de ~/.ssh/config y endurecimiento de sshd · Integración · 40 min

#### Explicación

**SSH** abre una terminal cifrada en otro equipo. La **llave privada** se queda contigo; la **pública** se copia al servidor en `~/.ssh/authorized_keys`.

`~/.ssh/config` da un alias a cada servidor. En el servidor, `sshd_config` define qué se permite: sin contraseñas y sin entrar como root.

Antes de reiniciar, valida con `sshd -t` y **no cierres** tu sesión actual.

Aquí practicas conectándote a tu propia máquina.

#### Ejemplos

```animacion
lxv07-config
```

Haz esto en una máquina o contenedor de práctica: crea una llave sin frase de paso solo para el laboratorio.

`aurora-sys/scripts/15b_ssh.sh`

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
[ -f ~/.ssh/aurora ] || ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/aurora
cp ~/.ssh/aurora.pub ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys
cat > ~/.ssh/config <<'FIN'
Host aurora-local
  HostName 127.0.0.1
  User root
  IdentityFile ~/.ssh/aurora
  IdentitiesOnly yes
  StrictHostKeyChecking accept-new
FIN
chmod 600 ~/.ssh/config
mkdir -p /run/sshd && /usr/sbin/sshd -p 22 2>/dev/null; sleep 1
ssh aurora-local 'echo "conectado como $(whoami)"'
printf 'PasswordAuthentication no\nPermitRootLogin prohibit-password\n' > docs/sshd_config.example
sshd -t -f docs/sshd_config.example && echo "configuración válida"
echo "PasswrdAuthentication no" > /tmp/mal.conf
sshd -t -f /tmp/mal.conf
```

```bash
bash scripts/15b_ssh.sh
```

```salida
Warning: Permanently added '127.0.0.1' (ED25519) to the list of known hosts.
conectado como root
configuración válida
/tmp/mal.conf: line 1: Bad configuration option: PasswrdAuthentication
/tmp/mal.conf: terminating, 1 bad configuration options
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: la última orden muestra el error de una opción mal escrita.
2. **Rompe y comprueba · 3 min:** borra `~/.ssh/authorized_keys` y repite `ssh aurora-local`: pide contraseña o rechaza.

**Si no ves eso:** `ssh -v aurora-local` explica en qué paso falla.

### Tema 2: Sincronización incremental ultrarrápida con rsync · Integración · 40 min

#### Explicación

`rsync` copia **solo lo que cambió**, en local o por SSH.

`-a` conserva permisos y fechas, `-v` muestra lo copiado, `-n` **simula** y `--delete` borra en destino lo que ya no existe en origen.

La barra final importa: `datos/` copia el contenido; `datos` copia la carpeta. Simula siempre antes de `--delete`.

#### Ejemplos

```animacion
lxv07-rsync
```

`aurora-sys/scripts/16_rsync_incremental.sh`

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
[ -f ~/.ssh/aurora ] || ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/aurora
cp ~/.ssh/aurora.pub ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys
cat > ~/.ssh/config <<'FIN'
Host aurora-local
  HostName 127.0.0.1
  User root
  IdentityFile ~/.ssh/aurora
  IdentitiesOnly yes
  StrictHostKeyChecking accept-new
FIN
chmod 600 ~/.ssh/config
mkdir -p /run/sshd && /usr/sbin/sshd -p 22 2>/dev/null; sleep 1
echo TOKEN=1 > datos/secreto.env
rm -rf /tmp/copia
rsync -a --out-format='%n' --exclude=secreto.env datos/ aurora-local:/tmp/copia/
echo "sin cambios: $(rsync -ai --exclude=secreto.env datos/ aurora-local:/tmp/copia/ | grep -c '^<f')"
touch /tmp/copia/sobrante.txt
rsync -an --delete --out-format='%o %n' --exclude=secreto.env datos/ aurora-local:/tmp/copia/
```

```bash
bash scripts/16_rsync_incremental.sh
```

```salida
./
productos.csv
sin cambios: 0
del. sobrante.txt
send ./
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: la última orden solo **simula** el borrado.
2. Quita la `n` y vuelve a listar `/tmp/copia`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Sincronización incremental ultrarrápida con rsync», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `rsync` debe estar instalado en los dos extremos.

### Tema 3: Túneles SSH (Local Port Forwarding) para bases de datos privadas · Experto · 40 min

#### Explicación

Un **túnel local** abre un puerto en tu equipo y lleva la conexión, cifrada, hasta un servicio que el servidor ve pero internet no.

`ssh -N -L 15432:127.0.0.1:5432 servidor`: `-N` no ejecuta órdenes y `-L` es `puerto_local:destino:puerto_destino`.

Así consultas una base privada sin abrir su puerto en el firewall. Aquí usamos un servidor web como sustituto.

#### Ejemplos

```animacion
lxv07-tunel
```

`aurora-sys/scripts/16b_tunel.sh`

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
[ -f ~/.ssh/aurora ] || ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/aurora
cp ~/.ssh/aurora.pub ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys
cat > ~/.ssh/config <<'FIN'
Host aurora-local
  HostName 127.0.0.1
  User root
  IdentityFile ~/.ssh/aurora
  IdentitiesOnly yes
  StrictHostKeyChecking accept-new
FIN
chmod 600 ~/.ssh/config
mkdir -p /run/sshd && /usr/sbin/sshd -p 22 2>/dev/null; sleep 1
python3 -m http.server 8080 --bind 127.0.0.1 --directory datos >/dev/null 2>&1 & WEB=$!; sleep 1
ssh -M -S /tmp/tunel -f -N -L 9000:127.0.0.1:8080 aurora-local
echo "por el túnel: $(curl -s http://127.0.0.1:9000/productos.csv | sed -n 2p)"
ssh -S /tmp/tunel -O exit aurora-local 2>/dev/null
curl -s http://127.0.0.1:9000/ >/dev/null || echo "túnel cerrado"
kill $WEB
```

```bash
bash scripts/16b_tunel.sh
```

```salida
por el túnel: 1,Teclado,Tecnologia,90,12
túnel cerrado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Explica qué viaja cifrado y en qué tramo no hay cifrado añadido.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Túneles SSH (Local Port Forwarding) para bases de datos privadas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** el puerto local 9000 debe estar libre.

### Tema 4: Compartir carpetas en red con NFS y Samba (SMB) · Experto · 40 min

#### Explicación

Cuando varios equipos necesitan leer y escribir la misma carpeta en red, Linux ofrece dos estándares. **NFS** es nativo entre servidores Linux: se declara en `/etc/exports`, se aplica con `exportfs -ra` y se monta como cualquier disco local.

**Samba** implementa el protocolo **SMB** para compartir carpetas con clientes Windows, macOS y Linux desde un único archivo `smb.conf`. Antes de reiniciar `smbd`, `testparm -s` valida la sintaxis y muestra los parámetros efectivos.

#### Ejemplos

```animacion
lxv07-nfs-samba
```

Instala las herramientas de validación (`sudo apt-get install -y samba-common-bin`). Primero documenta una exportación NFS restringida a tu subred local y luego valida el recurso Samba con `testparm`.

`aurora-sys/docs/exports.ejemplo`

```conf
/srv/aurora 192.168.50.0/24(rw,sync,no_subtree_check)
```

`aurora-sys/docs/smb-aurora.conf`

```ini
[global]
   workgroup = AURORA
   server string = Servidor Aurora
   security = user

[compartida]
   path = /srv/aurora
   browsable = yes
   read only = no
```

```bash
testparm -s docs/smb-aurora.conf
```

```salida
Load smb config files from docs/smb-aurora.conf
Loaded services file OK.
Server role: ROLE_STANDALONE

# Global parameters
[global]
	security = USER
	server string = Servidor Aurora
	workgroup = AURORA
	idmap config * : backend = tdb


[compartida]
	path = /srv/aurora
	read only = No
```

#### Comprueba que funciona

1. Ejecuta `testparm -s docs/smb-aurora.conf` y verifica `Loaded services file OK.` y la sección `[compartida]`.
2. **Rompe y comprueba · 2 min:** cambia `read only = no` por `read onlys = no` en una copia `docs/smb-roto.conf` y ejecuta `testparm -s docs/smb-roto.conf`. Debe avisar `Unknown parameter encountered: "read onlys"`.

**Si no ves eso:** instala `samba-common-bin`; los avisos sobre `/run/samba` son normales cuando solo validas un archivo local sin haber iniciado el demonio `smbd`.

## Autoevaluación del capítulo

```practica
id: lx07-t
pregunta: ¿Qué opción de sshd valida la configuración sin reiniciar?
texto: -t
paso: Viene de *test*.
paso: Respuesta: -t.
```

```practica
id: lx07-n
pregunta: ¿Qué opción de rsync simula sin cambiar nada?
texto: -n
paso: También se llama --dry-run.
paso: Respuesta: -n.
```

## Qué sigue

En el [módulo 8](/curso/linux/8) escribes scripts robustos.
