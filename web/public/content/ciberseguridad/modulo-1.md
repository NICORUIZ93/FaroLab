# Módulo 1: Redes para ciberseguridad: IP, MAC, DNS, puertos, TCP/UDP y HTTP/HTTPS
**Vienes de:** [Módulo 0: Fundamentos del computador, Linux esencial y laboratorio aislado desde cero](/curso/ciberseguridad/0).

**Sigues con:** [Módulo 2: La web por dentro: peticiones HTTP, cookies, sesiones, APIs y bases de datos](/curso/ciberseguridad/2).

## Objetivos de aprendizaje
- Diferenciar direcciones IP, direcciones MAC, resolución DNS y puertos TCP/UDP.
- Visualizar el 3-way handshake TCP y cómo viaja una petición HTTPS de extremo a extremo.
- Consultar registros DNS reales con `dig` y analizar puertos abiertos en el laboratorio interactivo.

## Aprende construyendo

### Tema 1: IP, MAC y DNS: del nombre legible a la dirección física · Básico · 35 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Muchos confunden dominio, IP pública, IP privada y dirección MAC, lo que impide diagnosticar firewalls, NAT o ataques en red local.

**Modelo mental:** El **DNS** es la agenda telefónica que traduce `example.com` a una **IP** (la dirección postal del edificio). Dentro del edificio (red local), la **MAC** identifica la tarjeta de red exacta de cada equipo.

#### Cómo funciona

Cuando escribes un dominio, tu sistema consulta al resolver DNS por el registro `A` (IPv4) o `AAAA` (IPv6). En tu LAN doméstica o corporativa usas IPs privadas (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) que salen a Internet a través de un router con NAT.

```mermaid
flowchart LR
  User["Navegador: example.com"] --> DNS["Resolver DNS"]
  DNS -->|"Registro A: 93.184.216.34"| User
  User -->|"Paquete IP destino"| Router["Router NAT (IP privada -> pública)"]
  Router --> Server["Servidor destino :443"]
```

> **Trampa común:** Confundir DNS (capa aplicación, puerto 53) con DHCP (asignación automática de IP en la red local).

#### Conceptos clave
- **DNS (Domain Name System):** Sistema jerárquico que traduce nombres de dominio legibles a direcciones IP.
- **Loopback (127.0.0.1):** Interfaz virtual interna del propio equipo; inaccesible desde otros dispositivos de la red.

#### Míralo en vivo

```animacion
ciber1-dns
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea y ejecuta `src/dns_check.py` para resolver nombres de forma reproducible:**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > src/dns_check.py
import socket

for host in ["localhost", "example.com"]:
    try:
        ip = socket.gethostbyname(host)
        print(f"{host:15s} -> {ip}")
    except socket.gaierror as err:
        print(f"{host:15s} -> sin resolución ({err})")
EOF
python3 src/dns_check.py
```
*(Si tienes `dig` instalado, prueba también `dig +noall +answer example.com A`.)*

#### Ejercicio verificable 1

¿A qué dirección IPv4 resuelve siempre `localhost`, y qué registro DNS devuelve una dirección IPv6?

**Respuesta esperada:** `localhost` resuelve a `127.0.0.1` (IPv4) o `::1` (IPv6). El registro DNS para IPv6 es `AAAA`.

</details>

### Tema 2: Puertos TCP/UDP, 3-way handshake y el laboratorio visual de red · Básico · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Un mismo servidor corre SSH, HTTP, HTTPS y base de datos al mismo tiempo; sin entender puertos y el handshake TCP es imposible interpretar Nmap o firewalls.

**Modelo mental:** La IP es el **edificio**; el **puerto** (0–65535) es el **número de apartamento**. Cada servicio escucha en su puerta: `22` (SSH), `53` (DNS), `80` (HTTP), `443` (HTTPS), `5432` (PostgreSQL).

#### Cómo funciona

TCP garantiza entrega ordenada abriendo cada conexión con un apretón de manos de tres pasos (**SYN → SYN-ACK → ACK**). Si el puerto está cerrado, el servidor devuelve **RST**; si un firewall descarta el paquete en silencio, no hay respuesta y el escáner lo marca como **filtered**. UDP, en cambio, envía datagramas sin handshake (más rápido, usado en DNS y streaming).

```mermaid
sequenceDiagram
  participant C as Cliente
  participant S as Servidor (:443)
  C->>S: SYN (¿podemos hablar?)
  S-->>C: SYN-ACK (sí, puerto abierto)
  C->>S: ACK (conexión establecida)
  Note over C,S: Intercambio TLS + HTTP cifrado
```

[Laboratorio visual interactivo: DNS, Escáner de Puertos y Firewall UFW](/visuals/temas/ciberseguridad/pentest-soc-lab.html)

> **Trampa común:** Pensar que cambiar SSH del puerto 22 al 2222 "hace invisible" al servidor: ayuda contra ruido básico, pero nunca sustituye llaves SSH ni Fail2ban.

#### Conceptos clave
- **3-way handshake:** Secuencia SYN, SYN-ACK y ACK con la que TCP establece una conexión fiable.
- **Puerto filtrado:** Puerto cuyos paquetes de prueba son bloqueados por un firewall sin devolver respuesta.

#### Míralo en vivo

```animacion
ciber1-tcp
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea un servidor y cliente TCP local autocontenido en `src/tcp_banner_local.py` (sin depender de internet):**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > src/tcp_banner_local.py
import socket, threading

def servidor(puerto_list):
    with socket.socket() as srv:
        srv.bind(("127.0.0.1", 0))
        puerto_list.append(srv.getsockname()[1])
        srv.listen(1)
        conn, _ = srv.accept()
        with conn:
            conn.sendall(b"Aurora-Service 1.0 (Lab Local)\n")

puerto = []
t = threading.Thread(target=servidor, args=(puerto,), daemon=True)
t.start()
while not puerto:
    pass

with socket.create_connection(("127.0.0.1", puerto[0]), timeout=2) as cli:
    banner = cli.recv(128).decode().strip()
    print(f"Conectado a 127.0.0.1:{puerto[0]} -> Banner: {banner}")
t.join(timeout=1)
EOF
python3 src/tcp_banner_local.py
```

#### Ejercicio verificable 2

Ejecuta `python3 src/tcp_banner_local.py`. ¿Qué banner devuelve el servidor local y qué paquete TCP indicó que el puerto estaba abierto?

**Respuesta esperada:** Devuelve `Aurora-Service 1.0 (Lab Local)`. El paquete que confirma puerto abierto en el handshake TCP es **`SYN-ACK`**.

</details>

## Bibliografía recomendada para profundizar
- **Hacking ético de redes y comunicaciones — Curso práctico** — Cap. 1–2 (Arquitectura TCP/IP, puertos y protocolos).
- **El Libro Blanco del Hacker (2ª ed.)** — Pablo Gutiérrez Salazar, Cap. 3 (Redes TCP/IP y servicios).

#### Detecta el error
Una regla de firewall permite entrada abierta a puertos administrativos (SSH/RDP) desde cualquier IP sin VPN ni autenticación por clave.

## Práctica rápida

Comprueba lo esencial de este capítulo:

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
