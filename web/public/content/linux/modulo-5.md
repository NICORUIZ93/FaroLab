# Módulo 5: Gestión de paquetes, discos, montaje y archivos comprimidos (tar)

**Objetivo:** respaldar con verificación, instalar software y montar un disco.

**Vienes de:** [Módulo 4: Procesos, señales, memoria y monitoreo en tiempo real](/curso/linux/4).

**Sigues con:** [Módulo 6: Redes desde la terminal: puertos, DNS, HTTP con curl y diagnóstico](/curso/linux/6).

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

### Tema 1: Empaquetar y verificar respaldos con tar y huellas SHA-256 · Aplicación · 40 min

#### Explicación

![Capas de almacenamiento en Linux: discos físicos, RAID, volúmenes LVM, sistema de archivos y punto de montaje](/content/figures/sw-editorial/linux-m5-almacenamiento-lvm.svg)

`tar` junta muchos archivos en uno y `-z` lo comprime. `c` crea, `t` lista, `x` extrae y `f` indica el archivo.

Una **huella SHA-256** cambia si cambia un solo byte. Guárdala y comprueba con `sha256sum -c`.

Un respaldo solo cuenta si lo has restaurado y comparado.

#### Ejemplos

```animacion
lxv05-tar
```

`aurora-sys/scripts/13_backup_checksum.sh`

```bash
mkdir -p backups
tar -czf backups/aurora.tar.gz datos logs
tar -tzf backups/aurora.tar.gz | sort
(cd backups && sha256sum aurora.tar.gz > aurora.tar.gz.sha256 && sha256sum -c aurora.tar.gz.sha256)
rm -rf /tmp/prueba && mkdir /tmp/prueba
tar -xzf backups/aurora.tar.gz -C /tmp/prueba
diff -r datos /tmp/prueba/datos && echo "restauración idéntica"
```

```bash
bash scripts/13_backup_checksum.sh
```

```salida
datos/
datos/productos.csv
logs/
logs/aurora.log
aurora.tar.gz: OK
restauración idéntica
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. **Rompe y comprueba · 2 min:** añade un byte con `echo x >> backups/aurora.tar.gz` y repite `sha256sum -c`. Debe decir `FAILED`.

**Si no ves eso:** ejecuta `sha256sum -c` desde la carpeta `backups`.

### Tema 2: Gestión de paquetes en Linux (apt, dnf) y actualizaciones seguras · Aplicación · 40 min

#### Explicación

Un **gestor de paquetes** instala software firmado desde repositorios. Debian y Ubuntu usan `apt`; Fedora y Red Hat, `dnf`.

`apt-get update` actualiza la lista, `apt-get upgrade` aplica novedades e `install` añade programas. Con `-s` **simula** sin cambiar nada: úsalo antes en un servidor.

`dpkg -S` dice qué paquete trajo un archivo.

#### Ejemplos

```animacion
lxv05-apt
```

Ejecuta como administrador. Para este ejemplo quitamos `tree` y lo volvemos a simular.

`aurora-sys/scripts/13b_paquetes.sh`

```bash
apt-get remove -y -qq tree > /dev/null
apt-get install -s tree | grep ^Inst | cut -d' ' -f1,2
command -v tree || echo "tree sigue sin instalar"
dpkg -S /usr/bin/curl
```

```bash
bash scripts/13b_paquetes.sh
```

```salida
Inst tree
tree sigue sin instalar
curl: /usr/bin/curl
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y después instala de verdad con `apt-get install -y tree`.
2. Mira la versión disponible con `apt-cache policy tree`.

**Si no ves eso:** ejecuta antes `apt-get update`.

### Tema 3: Discos, particiones, montaje y /etc/fstab sin bloquear el arranque · Aplicación · 40 min

#### Explicación

Un disco se **formatea** con un sistema de archivos y se **monta** en una carpeta. `lsblk` lista discos, `findmnt` los montajes.

`/etc/fstab` los monta al arrancar. Usa `UUID=` (el nombre `/dev/sdb` puede cambiar) y `nofail` para que un disco ausente no detenga el arranque.

Practica con un **disco de mentira** dentro de un archivo: `mkfs` borra lo que formatea.

#### Ejemplos

```animacion
lxv05-disco
```

Necesita administrador y una máquina (o contenedor con `--privileged`) que permita montar.

`aurora-sys/scripts/13c_disco.sh`

```bash
truncate -s 64M disco.img
mkfs.ext4 -q -F disco.img
mkdir -p /mnt/datos && mount -o loop disco.img /mnt/datos
findmnt -no TARGET,FSTYPE /mnt/datos
UUID=$(blkid -s UUID -o value disco.img)
echo "UUID=$UUID /mnt/datos ext4 defaults,nofail 0 2" > docs/fstab.ejemplo
cut -d' ' -f2- docs/fstab.ejemplo
umount /mnt/datos && rm disco.img && echo "desmontado"
```

```bash
bash scripts/13c_disco.sh
```

```salida
/mnt/datos ext4
/mnt/datos ext4 defaults,nofail 0 2
desmontado
```

#### Comprueba que funciona

1. Ejecuta el ejemplo y abre `docs/fstab.ejemplo`.
2. En un servidor real, valida `/etc/fstab` con `findmnt --verify` antes de reiniciar.

**Si no ves eso:** `mount: permission denied` indica que no eres administrador o que el contenedor no lo permite.

### Tema 4: Volúmenes lógicos (LVM) y arreglos RAID por software (mdadm) · Aplicación · 45 min

#### Explicación

Una partición fija cuesta ampliarla cuando el disco se llena. **LVM** (*Logical Volume Manager*) agrupa discos físicos (*PV*, con `pvcreate`) en un grupo (*VG*, con `vgcreate`) y reparte volúmenes lógicos (*LV*, con `lvcreate`) que crecen en caliente con `lvextend`.

**RAID** por software (`mdadm`) combina discos para tolerar fallos: RAID 1 duplica todo en espejo y RAID 5 usa paridad. RAID da disponibilidad si muere un disco, pero nunca sustituye a un respaldo porque un borrado accidental se replica al instante.

#### Ejemplos

```animacion
lxv05-lvm-raid
```

Requiere Linux con permisos de administrador, paquetes `lvm2` y `mdadm`, y acceso a dispositivos `loop` y módulos `dm_mod`/`md` del kernel (en contenedores sin privilegios de kernel, `losetup` devuelve `Permission denied` y este guion no puede ejecutarse localmente).

`aurora-sys/scripts/13d_lvm_raid.sh`

```bash
truncate -s 64M pv1.img pv2.img
L1=$(losetup --find --show pv1.img)
L2=$(losetup --find --show pv2.img)
pvcreate -q "$L1" "$L2"
vgcreate -q vg_aurora "$L1" "$L2"
lvcreate -q -L 40M -n lv_datos vg_aurora
lvextend -L +20M /dev/vg_aurora/lv_datos
lvs --noheadings -o lv_name,vg_name,lv_size vg_aurora
lvremove -f -q vg_aurora/lv_datos && vgremove -q vg_aurora
losetup -d "$L1" "$L2" && rm pv1.img pv2.img
```

```bash
sudo bash scripts/13d_lvm_raid.sh
```

```salida
  Size of logical volume vg_aurora/lv_datos changed from 40.00 MiB (10 extents) to 60.00 MiB (15 extents).
  Logical volume vg_aurora/lv_datos successfully resized.
  lv_datos vg_aurora 60.00m
```

Para crear un espejo RAID 1 en dos discos de prueba (`L3` y `L4`) y revisar su estado en `/proc/mdstat`:

```bash
truncate -s 64M r1.img r2.img
L3=$(sudo losetup --find --show r1.img)
L4=$(sudo losetup --find --show r2.img)
sudo mdadm --create /dev/md0 --run --level=1 --raid-devices=2 "$L3" "$L4"
cat /proc/mdstat
sudo mdadm --stop /dev/md0
sudo losetup -d "$L3" "$L4" && rm r1.img r2.img
```

```salida
Personalities : [raid1]
md0 : active raid1 loop3[1] loop2[0]
      64512 blocks super 1.2 [2/2] [UU]
```

`--run` hace que `mdadm` cree el espejo sin detenerse a preguntar `Continue creating array?`. Los nombres `loopN` cambian según tu equipo, y justo después de crearlo puede salir una línea `resync`: los dos discos se están igualando.

#### Comprueba que funciona

1. En una máquina virtual Linux con `lvm2` y `mdadm`, ejecuta `sudo bash scripts/13d_lvm_raid.sh` y comprueba que `lv_datos` crece de 40 MiB a 60 MiB sin desmontar nada.
2. **Rompe y comprueba · 2 min:** pide más espacio del que existe con `sudo lvextend -L +200M /dev/vg_aurora/lv_datos` antes de borrar el volumen. LVM detiene el cambio con `Insufficient free space` sin dañar los datos.

**Si no ves eso:** `losetup: cannot find an unused loop device: Permission denied` significa que estás en un contenedor sin acceso a dispositivos de bloque; pruébalo en una máquina virtual Ubuntu o Debian.

### Tema 5: Compilar software desde el código fuente (configure, make, install) · Aplicación · 35 min

#### Explicación

A veces necesitas una versión más nueva que la del repositorio o una opción desactivada en el paquete oficial. Compilar desde el código fuente sigue tres pasos: `./configure` revisa el compilador y fija la ruta con `--prefix`, `make` compila solo lo necesario y `make install` copia el binario.

Instalar con `--prefix="$PWD/local"` te permite probar sin tocar `/usr/bin` ni usar `sudo`, y desinstalar borrando una sola carpeta.

#### Ejemplos

```animacion
lxv05-compilar
```

Necesitas `gcc` y `make` (`sudo apt-get install -y build-essential`). Crea la carpeta `fuente` con un programa mínimo en C, su `configure` y su `Makefile`.

`aurora-sys/fuente/saludo.c`

```c
#include <stdio.h>
int main(void) {
    printf("aurora-cli 1.0 listo\n");
    return 0;
}
```

`aurora-sys/fuente/configure`

```bash
#!/usr/bin/env bash
set -e
PREFIX="/usr/local"
for arg in "$@"; do
  case "$arg" in
    --prefix=*) PREFIX="${arg#*=}" ;;
  esac
done
command -v gcc >/dev/null || { echo "falta gcc"; exit 1; }
printf "PREFIX=%s\n" "$PREFIX" > config.mk
echo "Configurado con PREFIX=$PREFIX"
```

`aurora-sys/fuente/Makefile`

```makefile
include config.mk

aurora-cli: saludo.c
	gcc -O2 -Wall -o aurora-cli saludo.c

install: aurora-cli
	mkdir -p $(PREFIX)/bin
	cp aurora-cli $(PREFIX)/bin/aurora-cli

clean:
	rm -f aurora-cli
```

```bash
cd fuente && chmod +x configure
./configure --prefix="$PWD/local" && make && make install
./local/bin/aurora-cli
```

```salida
Configurado con PREFIX=/tmp/aurora-sys/fuente/local
gcc -O2 -Wall -o aurora-cli saludo.c
mkdir -p /tmp/aurora-sys/fuente/local/bin
cp aurora-cli /tmp/aurora-sys/fuente/local/bin/aurora-cli
aurora-cli 1.0 listo
```

#### Comprueba que funciona

1. Ejecuta el ciclo completo y verifica que `./local/bin/aurora-cli` imprime `aurora-cli 1.0 listo`.
2. **Rompe y comprueba · 2 min:** quita el `;` de `return 0;` en `saludo.c` y ejecuta `make`. Debe detenerse con `error: expected ';' before '}' token` y `make: *** [Makefile:4: aurora-cli] Error 1`.

**Si no ves eso:** en `Makefile`, las líneas debajo de cada objetivo deben llevar una tabulación real, nunca espacios (`missing separator`).

## Autoevaluación del capítulo

```practica
id: lx05-t
pregunta: ¿Qué letra de tar lista el contenido sin extraer?
texto: t
paso: Viene de *table of contents*.
paso: Respuesta: t.
```

```practica
id: lx05-nofail
pregunta: ¿Qué opción de fstab evita que un disco ausente detenga el arranque?
texto: nofail
paso: Se añade a las opciones de montaje.
paso: Respuesta: nofail.
```

## Qué sigue

En el [módulo 6](/curso/linux/6) diagnosticas la red.
