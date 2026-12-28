# Módulo 6: Redes desde la terminal: puertos, DNS, HTTP con curl y diagnóstico

**Objetivo:** saber qué escucha, qué responde y cómo se resuelve un nombre.

**Vienes de:** [Módulo 5: Gestión de paquetes, discos, montaje y archivos comprimidos (tar)](/curso/linux/5).

**Sigues con:** [Módulo 7: SSH profesional: llaves Ed25519, ~/.ssh/config, SCP/rsync y túneles seguros](/curso/linux/7).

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

### Tema 1: Puertos en escucha (ss / lsof) e interfaces de red (ip addr) · Aplicación · 40 min

#### Explicación

Una dirección **IP** identifica la máquina y un **puerto**, el programa. `ip addr` muestra las interfaces y `ss -ltnp` qué programas **escuchan**.

`127.0.0.1` solo acepta conexiones de la propia máquina. `0.0.0.0` acepta desde cualquier interfaz.

Una base de datos casi nunca debe escuchar en `0.0.0.0`.

#### Ejemplos

```animacion
lxv06-puertos
```

`aurora-sys/scripts/14_puertos_red.sh`

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory datos > logs/web.log 2>&1 & WEB=$!; sleep 1
ip -brief addr show lo | awk '{print $1, $3}'
ss -ltnH sport = :8080 | awk '{print $1, $4}'
kill $WEB; sleep 0.5
ss -ltnH sport = :8080 | wc -l
```

```bash
bash scripts/14_puertos_red.sh
```

```salida
lo 127.0.0.1/8
LISTEN 127.0.0.1:8080
0
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: al matar el programa, el puerto queda libre.
2. **Rompe y comprueba · 2 min:** arranca dos veces el servidor en 8080. El segundo dice `Address already in use`.

**Si no ves eso:** usa otro puerto si el 8080 ya está ocupado.

### Tema 2: Depurar APIs, cabeceras, TLS y tiempos de respuesta con curl · Aplicación · 45 min

#### Explicación

`curl URL` hace una petición HTTP. `-i` muestra cabeceras, `-v` todo el diálogo, `-s` calla el progreso y `-f` hace que un error HTTP dé código de salida distinto de cero.

`-w` imprime datos de la respuesta: código, tiempo total. `-o` guarda el cuerpo.

`200` es correcto, `404` no existe y `500` falló el servidor.

#### Ejemplos

```animacion
lxv06-curl
```

`aurora-sys/scripts/14b_curl.sh`

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory datos > logs/web.log 2>&1 & WEB=$!; sleep 1
curl -sI http://127.0.0.1:8080/productos.csv | grep -iE '^(HTTP|content-type)'
curl -s -o /dev/null -w 'productos.csv %{http_code}\n' http://127.0.0.1:8080/productos.csv
curl -s -o /dev/null -w 'nada %{http_code}\n' http://127.0.0.1:8080/nada
curl -sf http://127.0.0.1:8080/nada; echo "salida de curl -f: $?"
kill $WEB
```

```bash
bash scripts/14b_curl.sh
```

```salida
HTTP/1.0 200 OK
Content-type: text/csv
productos.csv 200
nada 404
salida de curl -f: 22
```

#### Comprueba que funciona

1. Ejecuta el ejemplo: con `-f` el 404 produce el código 22.
2. Mide el tiempo con `-w '%{time_total}\n'`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Depurar APIs, cabeceras, TLS y tiempos de respuesta con curl», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** con HTTPS, un certificado inválido da error; no lo ocultes con `-k` en producción.

### Tema 3: Resolución DNS (dig, /etc/hosts) y diagnóstico de rutas · Aplicación · 35 min

#### Explicación

**DNS** traduce nombres a direcciones IP. Antes de preguntar fuera, Linux suele mirar `/etc/hosts`.

`getent hosts nombre` resuelve como lo haría un programa. `dig nombre` pregunta directamente a un servidor DNS e ignora `/etc/hosts`.

Diagnostica en orden: ¿resuelve?, ¿responde la IP?, ¿escucha el puerto?, ¿contesta la aplicación?

#### Ejemplos

```animacion
lxv06-dns
```

Editar `/etc/hosts` requiere administrador; el ejemplo lo deja como estaba.

`aurora-sys/scripts/15_dns_local.sh`

```bash
cp /etc/hosts /tmp/hosts.bak
getent hosts tienda.test || echo "no resuelve"
echo "127.0.0.1 tienda.test" >> /etc/hosts
getent hosts tienda.test
cat /tmp/hosts.bak > /etc/hosts
getent hosts tienda.test || echo "no resuelve"
```

```bash
bash scripts/15_dns_local.sh
```

```salida
no resuelve
127.0.0.1       tienda.test
no resuelve
```

#### Comprueba que funciona

1. Ejecuta el ejemplo.
2. Con internet, compara `getent hosts example.com` y `dig +short example.com`.


**Rompe y comprueba · 2 min:** modifica o quita temporalmente la pieza central de «Resolución DNS (dig, /etc/hosts) y diagnóstico de rutas», vuelve a ejecutar la verificación y observa el error exacto antes de restaurarla.

**Si no ves eso:** `.test` está reservado para pruebas, así que nunca existe en internet.

### Tema 4: Asignación automática de red con DHCP (dnsmasq) · Aplicación · 35 min

#### Explicación

**DHCP** entrega automáticamente IP, máscara, puerta de enlace y DNS a cada equipo nuevo sin configurarlo a mano. El intercambio sigue cuatro pasos (**DORA**): el cliente envía *Discover*, el servidor responde *Offer*, el cliente confirma *Request* y el servidor sella la concesión con *Ack*.

Con `dnsmasq` declaras en un solo archivo el rango dinámico (`dhcp-range`), las opciones de red (`dhcp-option`) y las reservas fijas por dirección MAC (`dhcp-host`) para servidores cuya IP nunca debe cambiar.

#### Ejemplos

```animacion
lxv06-dhcp
```

Instala `dnsmasq` (`sudo apt-get install -y dnsmasq`) y valida el archivo con `--test` antes de tocar el servicio real.

`aurora-sys/docs/dhcp-aurora.conf`

```ini
interface=eth0
dhcp-range=192.168.50.100,192.168.50.200,12h
dhcp-option=option:router,192.168.50.1
dhcp-option=option:dns-server,192.168.50.1
dhcp-host=52:54:00:12:34:56,servidor-db,192.168.50.10
```

```bash
dnsmasq --test -C docs/dhcp-aurora.conf
```

```salida
dnsmasq: syntax check OK.
```

#### Comprueba que funciona

1. Ejecuta `dnsmasq --test -C docs/dhcp-aurora.conf` y verifica `syntax check OK.`.
2. **Rompe y comprueba · 2 min:** cambia `192.168.50.200` por `192.168.50.999` en una copia `docs/dhcp-roto.conf` y repite `dnsmasq --test -C docs/dhcp-roto.conf`. Debe fallar con `dnsmasq: bad dhcp-range at line 2 of docs/dhcp-roto.conf`.

**Si no ves eso:** instala `dnsmasq`; validar con `--test` no abre puertos ni requiere reiniciar el servicio de red.

### Tema 5: Sincronización de reloj con NTP y chrony · Aplicación · 30 min

#### Explicación

Si el reloj de un servidor se adelanta o atrasa unos segundos, fallan los certificados TLS, caducan tokens JWT antes de tiempo y los registros de dos máquinas dejan de coincidir. **NTP** sincroniza la hora contra servidores de referencia organizados por estratos.

En Linux moderno el servicio estándar es **chrony** (`chronyd` + `chronyc`). Corrige pequeñas desviaciones acelerando o frenando el reloj poco a poco (*slew*) para no romper temporizadores, y solo da un salto (*step*) si el desfase supera `makestep` al arrancar.

#### Ejemplos

```animacion
lxv06-ntp
```

Instala `chrony` (`sudo apt-get install -y chrony`). La opción `-p` analiza el archivo y muestra las directivas efectivas sin modificar el reloj del sistema.

`aurora-sys/docs/chrony-aurora.conf`

```conf
pool pool.ntp.org iburst
makestep 1.0 3
driftfile /var/lib/chrony/chrony.drift
```

```bash
chronyd -p -f docs/chrony-aurora.conf
```

```salida
pool pool.ntp.org iburst
makestep 1.0 3
driftfile /var/lib/chrony/chrony.drift
```

En un servidor Linux con `systemd` (no dentro de un contenedor sin permiso `CAP_SYS_TIME`), consulta el estado real del reloj con `chronyc tracking` y las fuentes activas con `chronyc sources -v`.

#### Comprueba que funciona

1. Ejecuta `chronyd -p -f docs/chrony-aurora.conf` y comprueba que imprime las tres líneas sin errores.
2. **Rompe y comprueba · 2 min:** escribe `piscina pool.ntp.org` en `docs/chrony-roto.conf` y ejecuta `chronyd -p -f docs/chrony-roto.conf`. Debe abortar con `Fatal error : Invalid directive at line 1`.

**Si no ves eso:** instala el paquete `chrony`; si ejecutas `chronyc tracking` en un contenedor, verás `506 Cannot talk to daemon` porque el reloj lo controla el anfitrión.

## Autoevaluación del capítulo

```practica
id: lx06-local
pregunta: ¿Qué dirección solo acepta conexiones de la propia máquina?
texto: 127.0.0.1
paso: Es la interfaz lo.
paso: Respuesta: 127.0.0.1.
```

```practica
id: lx06-f
pregunta: ¿Qué opción de curl hace que un 404 falle?
texto: -f
paso: Viene de *fail*.
paso: Respuesta: -f.
```

## Qué sigue

En el [módulo 7](/curso/linux/7) te conectas a otros equipos con SSH.
