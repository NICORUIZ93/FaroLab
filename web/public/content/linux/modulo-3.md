# Módulo 3: Usuarios, grupos y permisos Linux: rwx, chmod, chown y principio de mínimo privilegio

**Objetivo:** decidir quién puede leer, escribir y ejecutar cada archivo.

**Vienes de:** [Módulo 2: Filtrar y transformar texto como un cirujano: grep, sed y awk](/curso/linux/2).

**Sigues con:** [Módulo 4: Procesos, señales, memoria y monitoreo en tiempo real](/curso/linux/4).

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

### Tema 1: Entender rwx y el sistema octal (644, 600, 755) de una vez por todas · Aplicación · 45 min

#### Explicación

Cada archivo tiene permisos para tres grupos: **dueño**, **grupo** y **otros**. `r` leer (4), `w` escribir (2), `x` ejecutar o entrar en carpetas (1).

Se suman por grupo: `600` = el dueño lee y escribe; `644` = los demás solo leen; `755` = todos ejecutan.

`chmod` los cambia. `777` deja escribir a cualquiera: no lo uses.

[Calculadora visual de permisos](/visuals/temas/linux/permisos-chmod-pipes.html)

#### Ejemplos

```animacion
lxv03-chmod
```

`aurora-sys/scripts/08_permisos_seguros.sh`

```bash
echo "TOKEN_DEMO=aurora_123" > datos/secreto.env
stat -c '%A %a %n' datos/secreto.env
chmod 600 datos/secreto.env
stat -c '%A %a %n' datos/secreto.env
printf 'echo hola\n' > scripts/hola.sh
./scripts/hola.sh
chmod 755 scripts/hola.sh
./scripts/hola.sh
```

```bash
bash scripts/08_permisos_seguros.sh
```

```salida
-rw-r--r-- 644 datos/secreto.env
-rw------- 600 datos/secreto.env
scripts/08_permisos_seguros.sh: line 6: ./scripts/hola.sh: Permission denied
hola
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: antes del `chmod 755` la ejecución da `Permission denied`.
2. ¿Qué número es `rwxr-x---`? Compruébalo con `chmod` y `stat`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Entender rwx y el sistema octal (644, 600, 755) de una vez por todas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `bash archivo.sh` no necesita `x`; `./archivo.sh` sí.

### Tema 2: Propietarios, grupos, sudo y principio de mínimo privilegio · Aplicación · 40 min

#### Explicación

`id` muestra tu usuario y grupos. **root** es el administrador y salta los permisos: por eso el trabajo diario se hace sin él.

`sudo orden` ejecuta una sola orden como administrador. `chown usuario:grupo archivo` cambia el dueño.

**Mínimo privilegio:** cada programa corre con un usuario propio que solo alcanza sus archivos.

#### Ejemplos

```animacion
lxv03-usuario
```

Este ejemplo crea un usuario de práctica y necesita ser administrador (en WSL o Linux: `sudo bash`).

`aurora-sys/scripts/09_identidad.sh`

```bash
groupadd -f ventas
id ana >/dev/null 2>&1 || useradd -m -G ventas ana
id ana
mkdir -p /srv/aurora && echo "clave=123" > /srv/aurora/clave
chmod 600 /srv/aurora/clave
runuser -u ana -- cat /srv/aurora/clave
chgrp ventas /srv/aurora/clave && chmod 640 /srv/aurora/clave
runuser -u ana -- cat /srv/aurora/clave
```

```bash
bash scripts/09_identidad.sh
```

```salida
uid=1001(ana) gid=1002(ana) groups=1002(ana),1001(ventas)
cat: /srv/aurora/clave: Permission denied
clave=123
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: primero falla y después lee.
2. **Rompe y comprueba · 2 min:** prueba `runuser -u ana -- sh -c 'echo x >> /srv/aurora/clave'`. El grupo solo tiene lectura.

**Si no ves eso:** al terminar puedes borrar el usuario con `userdel -r ana`.

### Tema 3: Enlaces simbólicos (ln -s) y cómo se usan en despliegues Blue-Green · Aplicación · 35 min

#### Explicación

Un **enlace simbólico** es un acceso directo que apunta a una ruta. `ln -s destino nombre` lo crea y `readlink` dice adónde apunta.

En un despliegue, `current` apunta a la versión activa. Publicar es mover el enlace y volver atrás es moverlo otra vez.

Con carpetas usa `ln -sfn`: sin `-n`, `ln` crea el enlace **dentro** de la carpeta apuntada.

#### Ejemplos

```animacion
lxv03-enlace
```

`aurora-sys/scripts/10_symlink_deploy.sh`

```bash
mkdir -p releases/v1 releases/v2
echo v1.0 > releases/v1/version.txt
echo v2.0 > releases/v2/version.txt
ln -sfn releases/v1 current; echo "$(cat current/version.txt) -> $(readlink current)"
ln -sfn releases/v2 current; echo "$(cat current/version.txt) -> $(readlink current)"
ln -sfn releases/v1 current; echo "$(cat current/version.txt) -> $(readlink current)"
```

```bash
bash scripts/10_symlink_deploy.sh
```

```salida
v1.0 -> releases/v1
v2.0 -> releases/v2
v1.0 -> releases/v1
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: el último cambio es el *rollback*.
2. **Rompe y comprueba · 3 min:** quita la `n` del segundo `ln`. `current` sigue en v1 y aparece un enlace dentro de `releases/v1`.

**Si no ves eso:** borra `current` y repite.

## Autoevaluación del capítulo

```practica
id: lx03-600
pregunta: ¿Qué permisos en octal dejan leer y escribir solo al dueño?
texto: 600
paso: Lectura 4 más escritura 2.
paso: Respuesta: 600.
```

```practica
id: lx03-n
pregunta: ¿Qué letra se añade a ln -sf para reemplazar un enlace que apunta a una carpeta?
texto: n
paso: Evita entrar en la carpeta apuntada.
paso: Respuesta: n.
```

## Qué sigue

En el [módulo 4](/curso/linux/4) observas y detienes procesos.
