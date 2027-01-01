# Módulo 1: Redes para ciberseguridad: IP, MAC, DNS, puertos, TCP/UDP y HTTP/HTTPS
**Vienes de:** [Módulo 0: Fundamentos del computador, Linux esencial y laboratorio aislado desde cero](/curso/ciberseguridad/0).

**Sigues con:** [Módulo 2: La web por dentro: peticiones HTTP, cookies, sesiones, APIs y bases de datos](/curso/ciberseguridad/2).

**Objetivo:** ver con tus ojos lo que viaja por una red. Capturarás una consulta de nombres, una conexión TCP y una contraseña enviada sin cifrar, y comprobarás qué cambia con HTTPS.

**Punto de partida:** Docker y la carpeta `~/labs/ciberseguridad/aurora-cyber` (Módulo 0). Todo se crea en la subcarpeta `redes`, dentro de una red privada tuya.

**Para practicar:** `cliente`, `servidor` y las capturas reales que genera `tcpdump`, la herramienta que graba el tráfico de una red.

## Aprende construyendo

### Tema 1: Direcciones: nombre, IP y MAC · Fundamentos · 45 min

#### Explicación

![Modelo TCP/IP de cuatro capas para análisis defensivo de tráfico y puertos](/content/figures/sw-editorial/ciber-m1-capas-red.svg)

Un equipo tiene varias direcciones a la vez. El **nombre** es para las personas, la **IP** sirve para llegar desde cualquier red y la **MAC** identifica la tarjeta dentro de la red local.

**Para qué sirve:** cuando algo falla o parece sospechoso, saber en qué nivel mirar. ¿Se resolvió el nombre? ¿Hay camino hasta la IP? ¿Responde la tarjeta correcta?

**Cómo se hace:** el **DNS** traduce el nombre en una IP: el registro `A` da una IPv4 y el `AAAA`, una IPv6. Después, para entregar el mensaje en la red local, el equipo pregunta con **ARP** quién tiene esa IP y recibe una MAC.

**Por qué funciona:** cada nivel resuelve un problema y le entrega el resultado al siguiente. También explica varios engaños: si alguien responde con mentiras en el DNS o en ARP, el resto del camino funciona perfecto, pero hacia el lugar equivocado.

#### Ejemplos

```animacion
ciber1-direcciones
```

**Ejemplo 1 · Levanta la red**

`redes/maquina/Dockerfile`

```dockerfile
FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends \
      iproute2 iputils-ping dnsutils tcpdump nmap curl ca-certificates openssl nginx-light nftables
# Un formulario de acceso falso y una página, solo por IPv4
RUN sed -i '/\[::\]:80/d' /etc/nginx/sites-available/default && echo 'Aurora' > /var/www/html/index.html
```

**Nombres que aparecen aquí por primera vez:**

- `nginx`: un servidor web.
- `openssl`: herramienta para cifrar, firmar y crear certificados.

`redes/compose.yaml`

```yaml
name: aurora-redes
x-maquina: &maquina
  image: aurora-redes:1
  cap_add: [NET_ADMIN, NET_RAW]    # capturar tráfico y cambiar el firewall, solo dentro
  volumes: ["./conf:/conf:ro"]
  init: true
services:
  servidor:
    <<: *maquina
    build: ./maquina
    hostname: servidor
    command: nginx -g 'daemon off;'
    networks: { red: { ipv4_address: 10.77.1.10 } }
  cliente:
    <<: *maquina
    hostname: cliente
    command: sleep infinity
    networks: { red: { ipv4_address: 10.77.1.30 } }
networks:
  red: { ipam: { config: [{ subnet: 10.77.1.0/24 }] } }
```

```bash
cd ~/labs/ciberseguridad/aurora-cyber/redes && mkdir -p conf informes
docker compose build --quiet > informes/arranque.log 2>&1
docker compose up -d >> informes/arranque.log 2>&1
sleep 2
docker compose exec -T cliente dig +noall +answer servidor A
docker compose exec -T cliente ip -4 -brief address show eth0 | sed -E 's/@if[0-9]+//; s/ +/ /g'
```

```salida
servidor.		600	IN	A	10.77.1.10
eth0 UP 10.77.1.30/24 
```

**Ejemplo 2 · Mira las preguntas mientras ocurren**

`redes/conf/capturar.sh`

```bash
#!/bin/bash
# capturar.sh <interfaz> <filtro> <orden>: graba el tráfico mientras corre una orden y lo muestra
tcpdump -i "$1" -n -t -l "$2" > /tmp/captura.txt 2> /dev/null &
sleep 1
bash -c "$3" > /dev/null 2>&1
sleep 1
pkill tcpdump; sleep 0.5
cat /tmp/captura.txt
```

**Nombres que aparecen aquí por primera vez:**

- `cat`: muestra el contenido de un archivo.
- `pkill`: detiene los programas cuyo nombre coincide.

```bash
docker compose exec -T cliente ip neigh flush all
docker compose exec -T cliente bash /conf/capturar.sh eth0 'arp or icmp' 'ping -c 1 servidor' | grep -E '10.77.1.10' | head -4
docker compose exec -T cliente ip neigh show 10.77.1.10 | awk '{print "tabla de vecinos:", $1, "->", $5}'
```

```salida
ARP, Request who-has 10.77.1.10 tell 10.77.1.30, length 28
ARP, Reply 10.77.1.10 is-at 36:d0:75:04:19:88, length 28
IP 10.77.1.30 > 10.77.1.10: ICMP echo request, id 32262, seq 1, length 64
IP 10.77.1.10 > 10.77.1.30: ICMP echo reply, id 32262, seq 1, length 64
tabla de vecinos: 10.77.1.10 -> 36:d0:75:04:19:88
```

**Nombres que aparecen aquí por primera vez:**

- `grep`: muestra solo las líneas que contienen un texto.

Antes de hablar, el cliente preguntó a toda la red quién tenía `10.77.1.10`. El servidor respondió con su MAC y solo entonces salió el mensaje. La respuesta queda guardada en la tabla de vecinos.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| DNS | Convierte nombres en IP | Hay red, pero nada «carga» |
| IP | Llega a cualquier red | No sales de tu casa |
| ARP y MAC | Entrega dentro de la red local | El mensaje no encuentra la tarjeta |
| `/24` | Dice qué IP son vecinas | El equipo no sabe si usar el router |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. `servidor` debe resolver a `10.77.1.10`.
2. Ejecuta el Ejemplo 2. Debes ver `who-has`, `is-at` y después los dos mensajes de `ping`.
3. Rompe y comprueba: repite el Ejemplo 2 sin vaciar la tabla (`ip neigh flush`). La pregunta ARP ya no aparece, porque la respuesta estaba guardada.

**Si no ves eso:** si la captura sale vacía, falta `NET_RAW` en `compose.yaml`. Si la subred ya está en uso, cámbiala en el archivo.

### Tema 2: Puertos y el saludo de TCP · Fundamentos · 45 min

#### Explicación

Una IP lleva al equipo; el **puerto**, un número de 0 a 65535, lleva al programa. El 22 suele ser SSH, el 80 la web y el 443 la web cifrada.

**Para qué sirve:** entender qué dice un escáner. Un puerto puede estar **abierto**, **cerrado** o **filtrado**, y cada respuesta significa algo distinto.

**Cómo se hace:** TCP empieza con tres mensajes: **SYN** (¿hablamos?), **SYN-ACK** (sí) y **ACK** (listo). Si no hay ningún programa en ese puerto, el equipo responde **RST**. Si un firewall descarta el mensaje, no responde nadie.

**Por qué funciona:** el saludo confirma que los dos lados reciben, y por eso TCP garantiza entrega y orden. **UDP** no saluda: es más rápido y no confirma. Lo usan DNS y las llamadas, donde repetir tarda más que perder un dato.

#### Ejemplos

```animacion
ciber1-tcp
```

**Ejemplo 1 · Los tres mensajes, uno por uno**

```bash
docker compose exec -T cliente bash /conf/capturar.sh eth0 'tcp port 80' 'curl -s http://servidor/' | head -3 | sed -E 's/, (seq|win|options).*//'
```

```salida
IP 10.77.1.30.54948 > 10.77.1.10.80: Flags [S]
IP 10.77.1.10.80 > 10.77.1.30.54948: Flags [S.]
IP 10.77.1.30.54948 > 10.77.1.10.80: Flags [.], ack 1
```

`[S]` es SYN, `[S.]` es SYN-ACK y `[.]` es ACK. El puerto alto del cliente se elige al azar en cada conexión.

**Ejemplo 2 · Abierto, cerrado y filtrado**

```bash
docker compose exec -T servidor bash -c 'nft add table inet lab && nft add chain inet lab entrada "{ type filter hook input priority 0; policy accept; }" && nft add rule inet lab entrada tcp dport 8443 drop'
docker compose exec -T cliente nmap -n -Pn --reason -p 80,8080,8443 servidor | grep -E '^[0-9]+/tcp' | sed -E 's/ ttl [0-9]+//; s/ +/ /g'
```

```salida
80/tcp open http syn-ack
8080/tcp closed http-proxy reset
8443/tcp filtered https-alt no-response
```

La última columna da el motivo. `syn-ack`: hay un programa. `reset`: el equipo existe y ahí no hay nada. `no-response`: algo se tragó el mensaje, y eso delata un firewall.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Puerto | Dirige al programa correcto | Un equipo ofrecería un solo servicio |
| SYN-ACK | Prueba que hay alguien | No distingues abierto de filtrado |
| RST | Dice «aquí no hay nada» | El cliente espera hasta cansarse |
| `--reason` | Muestra la evidencia de Nmap | Aceptas el resultado sin saber por qué |

Para repasar sin terminal, usa el [simulador visual de puertos y firewall](/visuals/temas/ciberseguridad/pentest-soc-lab.html). Es una simulación en la página: no envía tráfico.

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Deben salir `[S]`, `[S.]` y `[.]`, en ese orden.
2. Ejecuta el Ejemplo 2. Debes ver un puerto de cada tipo.
3. Rompe y comprueba: cambia la regla por `reject with tcp reset` en vez de `drop` y repite. El 8443 pasa a `closed`: desde fuera ya no se nota que hay un firewall.

**Si no ves eso:** si la regla dice que ya existe, borra la tabla con `nft delete table inet lab` dentro del servidor.

### Tema 3: Qué protege HTTPS, visto en el cable · Fundamentos · 50 min

#### Explicación

HTTP viaja como texto. Quien esté en medio (el dueño del wifi, un equipo comprometido) lo lee sin esfuerzo. HTTPS es el mismo HTTP dentro de **TLS**, que cifra la conversación.

**Para qué sirve:** saber qué queda oculto y qué no, y por qué nunca se ignora un aviso de certificado.

**Cómo se hace:** el servidor muestra un **certificado**, un documento que une su nombre con su llave pública y que firma una **autoridad**. El cliente confía en una lista de autoridades. Si la firma y el nombre coinciden, acuerdan una clave y cifran.

**Por qué funciona:** TLS aporta tres cosas: confidencialidad (nadie lee), integridad (nadie cambia) y autenticidad (es quien dice ser). La tercera es la que se pierde al aceptar un certificado inválido: la conversación va cifrada, pero quizá con un impostor.

#### Ejemplos

```animacion
ciber1-tls
```

**Ejemplo 1 · Una contraseña sin cifrar**

`redes/conf/capturar_datos.sh`

```bash
#!/bin/bash
# capturar_datos.sh <puerto> <orden>: graba el contenido de los paquetes y busca la contraseña
tcpdump -i eth0 -n -A "tcp port $1" > /tmp/datos.txt 2> /dev/null &
sleep 1; bash -c "$2" > /dev/null 2>&1; sleep 1; pkill tcpdump; sleep 0.5
echo "paquetes con datos legibles de la clave: $(grep -c 'clave=' /tmp/datos.txt)"
grep -o 'usuario=.*' /tmp/datos.txt | head -1
exit 0
```

**Nombres que aparecen aquí por primera vez:**

- `exit`: termina el programa; `0` significa que salió bien.

```bash
docker compose exec -T cliente bash /conf/capturar_datos.sh 80 "curl -s -d 'usuario=ana&clave=Laboratorio-1' http://servidor/entrar"
```

```salida
paquetes con datos legibles de la clave: 1
usuario=ana&clave=Laboratorio-1
```

**Ejemplo 2 · La misma petición con TLS**

`redes/conf/tls.sh`

```bash
#!/bin/bash
# Crea una autoridad de laboratorio, un certificado para «servidor» y activa HTTPS en nginx
set -e
mkdir -p /pki && cd /pki
openssl req -x509 -newkey ed25519 -nodes -days 30 -subj '/CN=Autoridad Aurora' -keyout ca.key -out ca.crt 2> /dev/null
openssl req -newkey ed25519 -nodes -subj '/CN=servidor' -keyout servidor.key -out servidor.csr 2> /dev/null
openssl x509 -req -in servidor.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 30 \
  -extfile <(echo 'subjectAltName=DNS:servidor') -out servidor.crt 2> /dev/null
cat > /etc/nginx/conf.d/tls.conf <<'EOF'
server {
  listen 443 ssl;
  server_name servidor;
  root /var/www/html;
  ssl_certificate /pki/servidor.crt;
  ssl_certificate_key /pki/servidor.key;
  ssl_protocols TLSv1.2 TLSv1.3;
}
EOF
nginx -t 2> /dev/null && nginx -s reload 2> /dev/null
```

**Nombres que aparecen aquí por primera vez:**

- `set`: cambia cómo se comporta el guion; `-e` hace que se detenga al primer error.

```bash
docker compose exec -T servidor bash /conf/tls.sh
docker compose exec -T servidor cat /pki/ca.crt | docker compose exec -T cliente tee /tmp/ca.crt > /dev/null
sleep 1
docker compose exec -T cliente bash /conf/capturar_datos.sh 443 "curl -s --cacert /tmp/ca.crt -d 'usuario=ana&clave=Laboratorio-1' https://servidor/entrar"
```

```salida
paquetes con datos legibles de la clave: 0
```

La contraseña ya no se ve. Sigue siendo visible con quién hablas (la IP y, por lo general, el nombre del sitio), cuándo y cuántos datos envías.

**Ejemplo 3 · Rompe y comprueba: tres certificados, un solo bueno**

```bash
docker compose exec -T cliente curl -s -o /dev/null -w 'autoridad conocida: HTTP %{http_code}\n' --cacert /tmp/ca.crt https://servidor/
docker compose exec -T cliente curl -sS -o /dev/null https://servidor/ 2>&1 | grep -oE 'SSL certificate problem.*'
docker compose exec -T cliente curl -sS -o /dev/null --cacert /tmp/ca.crt https://10.77.1.10/ 2>&1 | grep -oE 'no alternative certificate subject name.*'
```

```salida
autoridad conocida: HTTP 200
SSL certificate problem: unable to get local issuer certificate
no alternative certificate subject name matches target host name '10.77.1.10'
```

El segundo falla porque nadie de confianza firmó; el tercero, porque el certificado es para otro nombre. La opción `-k` de `curl` calla los dos avisos, y con ellos la única defensa contra un impostor.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Cifrado | Oculta el contenido | Cualquiera en el camino lo lee |
| Autoridad | Responde por la identidad | Aceptas a cualquiera |
| Nombre en el certificado | Lo ata a un sitio | Sirve el certificado de otro |
| TLS 1.2 o superior | Evita versiones rotas | Se puede forzar un cifrado débil |

#### Comprueba que funciona

1. Al terminar, apaga todo con `docker compose down`.

**Si no ves eso:** si el Ejemplo 2 no captura nada ni conecta, revisa que `tls.sh` terminó sin errores. Si el certificado sale vencido, comprueba la hora de tu equipo.

**Para ir más allá:** [Cómo funciona TLS 1.3 (RFC 8446)](https://www.rfc-editor.org/rfc/rfc8446) · [tcpdump](https://www.tcpdump.org/manpages/tcpdump.1.html) · [Wireshark](https://www.wireshark.org/docs/) · [DNS explicado](https://www.cloudflare.com/learning/dns/what-is-dns/)

## Autoevaluación del capítulo

```practica
id: cy1-tcp
pregunta: ¿Qué protocolo de la familia TCP/IP garantiza entrega fiable y ordenada de los datos?
opciones:
- UDP
- [x] TCP
- ICMP
- ARP
pista: El que hace handshake (SYN, SYN-ACK, ACK).
paso: UDP es rápido pero sin garantías de entrega ni orden.
paso: TCP establece conexión y confirma cada segmento: entrega fiable y ordenada.
```

```practica
id: cy1-filtrado
pregunta: Un puerto no responde nada, ni SYN-ACK ni RST. ¿Qué es lo más probable?
opciones:
- Está abierto
- Está cerrado
- [x] Un firewall descarta los mensajes
- El equipo no tiene IP
pista: Un puerto cerrado también contesta.
paso: Abierto responde SYN-ACK y cerrado responde RST.
paso: El silencio indica que algo descartó el mensaje en el camino.
```

```practica
id: cy1-certificado
pregunta: El navegador avisa que el certificado es de otro nombre y decides continuar. ¿Qué pierdes?
opciones:
- El cifrado
- [x] La certeza de con quién estás hablando
- La velocidad
- Nada, si hay candado
pista: La conversación puede ir cifrada hacia un impostor.
paso: El cifrado puede seguir funcionando.
paso: Lo que falla es la autenticidad, que depende del nombre y de la firma.
```
