# Módulo 12: Logs y telemetría (Blue Team): el diario del sistema Linux y Windows
**Vienes de:** [Módulo 11: Informe profesional de pentest y comunicación de hallazgos](/curso/ciberseguridad/11).

**Sigues con:** [Módulo 13: Detección moderna: IDS, SIEM, reglas de correlación y MITRE ATT&CK](/curso/ciberseguridad/13).

**Objetivo:** encontrar actividad sospechosa en registros reales de Linux, de un servidor web y de Windows, y conservarlos en otra máquina para que nadie pueda borrar su rastro.

**Punto de partida:** Docker y Python 3 (Módulo 0) y la carpeta `~/labs/ciberseguridad/aurora-cyber`. No necesitas archivos de otros módulos: todo se crea en la subcarpeta `registros`.

**Para practicar:** cuatro máquinas en una red privada. `servidor` ofrece SSH y web, `central` guarda copias, `oficina` es un usuario legítimo y `externo` es un equipo que toca puertas. Los registros los escriben los programas de verdad; no hay líneas inventadas.

## Aprende construyendo

### Tema 1: Dónde viven los registros y cómo se leen · Integración · 45 min

#### Explicación

Un **registro** (o log) es una línea que un programa escribe cuando pasa algo: alguien entró, falló o pidió una página. Son las cámaras del sistema, con una diferencia: hay que saber dónde están y qué dice cada campo.

**Para qué sirve:** responder quién, desde dónde, cuándo y con qué resultado. Sin eso no hay investigación, solo suposiciones.

**Cómo se hace:** en Linux los programas entregan sus mensajes a un servicio que los clasifica. En servidores suele ser `rsyslog`, que escribe en `/var/log`. En equipos con `systemd` también los tienes con `journalctl -u ssh`. Los accesos van a `/var/log/auth.log` en Debian y Ubuntu, y a `/var/log/secure` en Red Hat.

**Por qué funciona:** cada línea tiene una estructura fija: fecha, máquina, programa con su número de proceso y mensaje. Esa forma repetida es lo que permite buscar y contar con herramientas, en vez de leer miles de líneas.

#### Ejemplos

![Detección de intentos de acceso y copia central conservada después de borrar el registro local](./figures/m12-registros.png)

Este es el resultado al que llegarás al final del módulo.

```animacion
ciber12-lectura
```

**Ejemplo 1 · Monta las cuatro máquinas**

`registros/maquina/Dockerfile`

```dockerfile
FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends \
      openssh-server openssh-client rsyslog nginx-light curl python3 \
    && mkdir -p /run/sshd && useradd -m -s /bin/bash devops
# imklog lee mensajes del kernel, que en un contenedor pertenecen al anfitrión: se desactiva
RUN sed -i '/imklog/s/^/#/' /etc/rsyslog.conf
# nginx solo por IPv4, para que arranque también donde no hay IPv6
RUN sed -i '/\[::\]:80/d' /etc/nginx/sites-available/default
```

`registros/conf/servidor.sh`

```bash
#!/bin/bash
# Arranca los servicios del servidor: primero el que registra, para no perder ningún mensaje
rsyslogd
nginx
exec /usr/sbin/sshd -D
```

`registros/compose.yaml`

```yaml
name: aurora-registros
x-maquina: &maquina            # base común de las cuatro máquinas
  image: aurora-registros:12
  volumes: ["./conf:/conf:ro"]
  command: sleep infinity
  init: true                   # recoge los procesos terminados al reiniciar servicios
services:
  servidor:
    <<: *maquina
    build: ./maquina
    hostname: servidor
    command: bash /conf/servidor.sh
    networks: { red: { ipv4_address: 10.77.12.10 } }
  central:
    <<: *maquina
    hostname: central
    networks: { red: { ipv4_address: 10.77.12.20 } }
  oficina:
    <<: *maquina
    hostname: oficina
    networks: { red: { ipv4_address: 10.77.12.30 } }
  externo:
    <<: *maquina
    hostname: externo
    networks: { red: { ipv4_address: 10.77.12.66 } }
networks:
  red:
    ipam: { config: [{ subnet: 10.77.12.0/24 }] }
```

```bash
cd ~/labs/ciberseguridad/aurora-cyber/registros && mkdir -p conf informes
docker compose build --quiet > informes/arranque.log 2>&1
docker compose up -d >> informes/arranque.log 2>&1
sleep 3
docker compose ps --format '{{.Service}} {{.State}}' | sort
```

```salida
central running
externo running
oficina running
servidor running
```

**Ejemplo 2 · Un día normal y una visita rara**

`registros/conf/oficina.sh`

```bash
#!/bin/bash
# Actividad legítima: una entrada con llave y tres páginas que existen
ssh -o BatchMode=yes -o LogLevel=ERROR devops@servidor 'echo "sesión de $(whoami)"'
for i in 1 2 3; do curl -s -o /dev/null http://servidor/; done
```

`registros/conf/externo.sh`

```bash
#!/bin/bash
# Alguien toca puertas: usuarios que no existen y páginas que no debería buscar
for usuario in admin oracle prueba postgres git soporte; do
  ssh -o BatchMode=yes -o StrictHostKeyChecking=no -o LogLevel=QUIET "$usuario@servidor" true
done
for ruta in /.env /admin /backup.zip /config.php; do curl -s -o /dev/null "http://servidor$ruta"; done
exit 0
```

```bash
docker compose exec -T oficina ssh-keygen -q -t ed25519 -N '' -f /root/.ssh/id_ed25519
docker compose exec -T servidor install -d -m 700 -o devops -g devops /home/devops/.ssh
docker compose exec -T oficina cat /root/.ssh/id_ed25519.pub | docker compose exec -T servidor bash -c 'cat > /home/devops/.ssh/authorized_keys && chown devops:devops /home/devops/.ssh/authorized_keys && chmod 600 /home/devops/.ssh/authorized_keys'
docker compose exec -T oficina bash -c 'ssh-keyscan -t ed25519 servidor > ~/.ssh/known_hosts 2>/dev/null; bash /conf/oficina.sh'
docker compose exec -T externo bash /conf/externo.sh
docker compose exec -T servidor bash -c 'wc -l < /var/log/nginx/access.log'
```

```salida
sesión de devops
7
```

**Ejemplo 3 · Lee una línea campo por campo**

```bash
docker compose exec -T servidor grep -m1 'Accepted' /var/log/auth.log
docker compose exec -T servidor grep -m1 'Invalid user' /var/log/auth.log
docker compose exec -T servidor grep -m1 '.env' /var/log/nginx/access.log
```

```salida
2026-12-23T22:31:55.018086+00:00 servidor sshd[32]: Accepted publickey for devops from 10.77.12.30 port 43496 ssh2: ED25519 SHA256:XcR/8p6DYcquiGFHARtHwtj1HiHB9JRISAHePw7MdDU
2026-12-23T22:31:55.506593+00:00 servidor sshd[46]: Invalid user admin from 10.77.12.66 port 58192
10.77.12.66 - - [23/Dec/2026:22:31:56 +0000] "GET /.env HTTP/1.1" 404 162 "-" "curl/8.5.0"
```

La primera línea es una entrada correcta: dice el usuario, la IP y la huella de la llave usada, que identifica a la persona aunque varias compartan la cuenta. La segunda es un usuario que no existe. La tercera viene de `nginx`: IP, fecha, petición, código de respuesta (404, no encontrado) y programa que preguntó.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Fecha con zona (`+00:00`) | Permite ordenar eventos de varias máquinas | La línea de tiempo no cuadra |
| `sshd[123]` | Une las líneas de una misma conexión | No sabes qué mensajes van juntos |
| Huella `SHA256:` | Dice qué llave entró | Solo sabes la cuenta, no la persona |
| Código 404 | Separa lo que existe de lo que buscan | Un sondeo parece una visita |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver `sesión de devops` y 7 peticiones web registradas.
2. Ejecuta el Ejemplo 3. La entrada correcta viene de `10.77.12.30` y las sospechosas de `10.77.12.66`.
3. Rompe y comprueba: detén el registro con `docker compose exec -T servidor pkill rsyslogd`, repite `externo.sh` y cuenta las líneas de `auth.log`: no aumentan. Lo que pasó mientras no había registro no se puede recuperar. Vuelve a encenderlo con `docker compose exec -T servidor rsyslogd`.

**Si no ves eso:** si `auth.log` no existe, `rsyslog` no arrancó antes que SSH; reinicia el servicio con `docker compose restart servidor`. Si `oficina` no entra, busca `Authentication refused` en `auth.log`: SSH ignora la llave cuando otros pueden escribir en `authorized_keys`. Por eso se le pone permiso 600.

### Tema 2: Cazar en los registros con tuberías y Python · Integración · 50 min

#### Explicación

Un intento fallido es una persona que se equivocó. Seis usuarios distintos desde la misma IP en un segundo es otra cosa. **Cazar** es buscar ese patrón, no la línea suelta.

**Para qué sirve:** pasar de miles de líneas a una respuesta corta, como «esta IP probó seis cuentas y no entró en ninguna».

**Cómo se hace:** las tuberías filtran (`grep`), extraen (`awk`) y cuentan (`sort | uniq -c`). Alcanzan para una pregunta rápida. Cuando importa el **tiempo**, se usa un programa con una ventana deslizante: cuántos eventos de una IP caben en los últimos N segundos.

**Por qué funciona:** el total engaña. Cincuenta fallos en un año no son nada; cincuenta en un minuto son un ataque. La ventana mide ritmo. Y como el ritmo se puede esconder yendo despacio, se vigilan dos ventanas, una corta y una larga.

#### Ejemplos

```animacion
ciber12-caza
```

**Ejemplo 1 · Tres preguntas con una línea cada una**

```bash
echo 'Usuarios inexistentes por IP:'
docker compose exec -T servidor grep 'Invalid user' /var/log/auth.log | awk '{print $(NF-2)}' | sort | uniq -c
echo 'Entradas correctas por IP:'
docker compose exec -T servidor grep 'Accepted' /var/log/auth.log | awk '{print $(NF-5)}' | sort | uniq -c
echo 'Respuestas 404 por IP:'
docker compose exec -T servidor awk '$9 == 404 {print $1}' /var/log/nginx/access.log | sort | uniq -c
```

```salida
Usuarios inexistentes por IP:
      6 10.77.12.66
Entradas correctas por IP:
      1 10.77.12.30
Respuestas 404 por IP:
      4 10.77.12.66
```

La misma IP aparece en los dos registros. Cruzar fuentes es lo que convierte una sospecha en un caso: no es alguien que olvidó su usuario, está explorando el servidor completo.

**Ejemplo 2 · Un detector que mide el ritmo**

`registros/cazar.py`

```python
"""cazar.py <auth.log> <ventana_segundos> <umbral>: avisa cuando una IP supera el umbral dentro de la ventana."""
import re, sys
from collections import defaultdict, deque
from datetime import datetime

FALLO = re.compile(r"^(\S+) \S+ sshd\[\d+\]: Invalid user (\S*) from (\S+) port")
ENTRADA = re.compile(r"^(\S+) \S+ sshd\[\d+\]: Accepted \S+ for (\S+) from (\S+) port")

archivo, ventana, umbral = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
recientes = defaultdict(deque)   # por IP: fallos que aún están dentro de la ventana
peor = {}                        # por IP: el momento con más fallos juntos
alertadas = set()

for linea in open(archivo, encoding="utf-8", errors="replace"):
    if m := FALLO.match(linea):
        cuando, usuario, ip = datetime.fromisoformat(m[1]), m[2], m[3]
        cola = recientes[ip]
        cola.append((cuando, usuario))
        while (cuando - cola[0][0]).total_seconds() > ventana:
            cola.popleft()       # sale lo que ya quedó viejo
        if len(cola) > peor.get(ip, (0, 0))[0]:
            peor[ip] = (len(cola), len({u for _, u in cola}))
        if len(cola) >= umbral:
            alertadas.add(ip)
    elif (m := ENTRADA.match(linea)) and m[3] in alertadas:
        print(f"CRÍTICO {m[3]}: entró como {m[2]} después de los fallos")

for ip, (fallos, usuarios) in sorted(peor.items()):
    estado = "ALERTA" if ip in alertadas else "normal"
    print(f"{estado} {ip}: {fallos} fallos y {usuarios} usuarios en {ventana} s")
```

```bash
docker compose exec -T servidor cat /var/log/auth.log > informes/auth.log
python3 cazar.py informes/auth.log 60 5
```

```salida
ALERTA 10.77.12.66: 6 fallos y 6 usuarios en 60 s
```

El detector también guarda un caso peor: una IP que falla muchas veces y luego **entra**. Ese aviso es `CRÍTICO` porque ya no es un intento, es un posible acceso.

**Ejemplo 3 · Rompe y comprueba: el que va despacio no se ve**

`registros/lento.py`

```python
"""Genera un registro de PRUEBA: la misma IP intenta una cuenta cada 10 minutos."""
from datetime import datetime, timedelta, timezone
inicio = datetime(2026, 12, 23, 1, 0, tzinfo=timezone.utc)
for i in range(12):
    # Espaciar 10 minutos simula fuerza bruta lenta que evade umbrales por minuto
    hora = (inicio + timedelta(minutes=10 * i)).isoformat()
    print(f"{hora} servidor sshd[{900 + i}]: Invalid user cuenta{i} from 10.77.12.99 port {40000 + i}")
```

```bash
python3 lento.py > informes/lento.log
echo 'ventana de 1 minuto:'; python3 cazar.py informes/lento.log 60 5
echo 'ventana de 6 horas:'; python3 cazar.py informes/lento.log 21600 10
```

```salida
ventana de 1 minuto:
normal 10.77.12.99: 1 fallos y 1 usuarios en 60 s
ventana de 6 horas:
ALERTA 10.77.12.99: 12 fallos y 12 usuarios en 21600 s
```

Con una sola ventana corta este caso pasa por «normal». La ventana larga con un umbral más alto lo encuentra. Por eso un equipo de seguridad mantiene las dos.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Ventana deslizante | Mide ritmo, no total | Falsas alarmas o ataques invisibles |
| Usuarios distintos | Separa un olvido de un barrido | Alertas por cada despiste |
| Entrada tras fallos | Detecta el acceso conseguido | Celebras el bloqueo de quien ya entró |
| Dos ventanas | Atrapa lo rápido y lo lento | Basta con ir despacio para esconderse |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 3. La misma actividad debe salir `normal` con una ventana y `ALERTA` con la otra.

**Si no ves eso:** si `cazar.py` no imprime nada, tu sistema escribe la fecha en el formato antiguo (`Dec 23 22:10:01`), sin año ni zona. Ubuntu 24.04 ya usa el formato nuevo; en uno anterior hay que adaptar `fromisoformat`.

### Tema 3: Copia central: que nadie borre su rastro · Integración · 50 min

#### Explicación

Quien toma el control de un servidor puede borrar sus registros. Si la única copia estaba ahí, la historia termina. La solución es enviar cada línea a otra máquina en el momento en que se escribe.

**Para qué sirve:** conservar la evidencia, y buscar en un solo lugar lo que pasó en muchas máquinas.

**Cómo se hace:** `rsyslog` reenvía por TCP a `central`, que guarda un archivo por máquina. El servidor usa una **cola**: si `central` está apagada, los mensajes esperan y se entregan después.

**Por qué funciona:** el servidor puede enviar líneas a `central`, pero no tiene permiso para cambiar ni borrar lo que ya envió. Comprometer el servidor no da acceso a la copia. Todas las máquinas deben tener la hora sincronizada con NTP; si una va cinco minutos adelantada, el orden de los hechos sale al revés.

#### Ejemplos

```animacion
ciber12-central
```

**Ejemplo 1 · Configura el envío**

`registros/conf/central.conf`

```text
# En central: recibe por TCP y guarda un archivo por máquina de origen
module(load="imtcp")
input(type="imtcp" port="6514" ruleset="remoto")
template(name="porMaquina" type="string" string="/var/log/remoto/%HOSTNAME%.log")
ruleset(name="remoto") { action(type="omfile" dynaFile="porMaquina" fileCreateMode="0640" dirCreateMode="0750") }
```

`registros/conf/envio.conf`

```text
# En el servidor: vigila el registro de nginx, que no pasa por syslog, y lo suma al envío
module(load="imfile")
input(type="imfile" File="/var/log/nginx/access.log" Tag="nginx:" Facility="local6")
# Envía todo a central; la cola en disco guarda lo pendiente si central no responde
action(type="omfwd" target="central" port="6514" protocol="tcp"
       template="RSYSLOG_ForwardFormat"
       queue.type="LinkedList" queue.filename="central" queue.saveOnShutdown="on"
       action.resumeRetryCount="-1" action.resumeInterval="2")
```

```bash
docker compose exec -T central bash -c 'install -d -o syslog -g adm -m 750 /var/log/remoto && cp /conf/central.conf /etc/rsyslog.d/10-central.conf && rsyslogd -N1 2>&1 | tail -1 && rsyslogd'
docker compose exec -T servidor bash -c 'usermod -aG adm syslog; cp /conf/envio.conf /etc/rsyslog.d/60-envio.conf && rsyslogd -N1 2>&1 | tail -1; pkill rsyslogd; while pgrep rsyslogd >/dev/null; do sleep 0.2; done; rsyslogd'
sleep 2
docker compose exec -T externo bash /conf/externo.sh
sleep 3
docker compose exec -T central bash -c 'ls /var/log/remoto; grep -c "Invalid user" /var/log/remoto/servidor.log; grep -c "GET /.env" /var/log/remoto/servidor.log'
```

```salida
rsyslogd: End of config validation run. Bye.
rsyslogd: End of config validation run. Bye.
servidor.log
6
2
```

`rsyslogd -N1` revisa la configuración sin aplicarla, igual que `sshd -t` con SSH. Los accesos y la web llegan ahora al mismo archivo de `central`. La petición a `/.env` sale dos veces porque `imfile` empieza por el principio del archivo e incluye también la visita anterior.

**Ejemplo 2 · Alguien borra el registro del servidor**

```bash
docker compose exec -T servidor bash -c ': > /var/log/auth.log; echo "en el servidor: $(grep -c "Invalid user" /var/log/auth.log) líneas"'
docker compose exec -T central bash -c 'echo "en central: $(grep -c "Invalid user" /var/log/remoto/servidor.log) líneas"'
docker compose exec -T central cat /var/log/remoto/servidor.log > informes/central.log
python3 cazar.py informes/central.log 60 5
```

```salida
en el servidor: 0 líneas
en central: 6 líneas
ALERTA 10.77.12.66: 6 fallos y 6 usuarios en 60 s
```

El servidor quedó «limpio» y aun así la caza da el mismo resultado sobre la copia. Un registro que se vacía de golpe es, además, una señal por sí mismo: conviene tener una alerta para eso.

**Ejemplo 3 · Se cae central y no se pierde nada**

```bash
docker compose exec -T central bash -c 'pkill rsyslogd; while pgrep rsyslogd >/dev/null; do sleep 0.2; done'
docker compose exec -T servidor logger -t prueba 'mensaje enviado con central apagada'
sleep 2
docker compose exec -T central bash -c 'grep -c "central apagada" /var/log/remoto/servidor.log'
docker compose exec -T central rsyslogd
sleep 12
docker compose exec -T central bash -c 'grep -c "central apagada" /var/log/remoto/servidor.log'
```

```salida
0
1
```

Primero 0, después 1: la cola guardó el mensaje y lo entregó cuando `central` volvió.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Envío inmediato | La copia sale antes de que la borren | Pierdes justo lo importante |
| Cola con reintentos | Resiste una caída de `central` | Huecos en la historia |
| Un archivo por máquina | Separa los orígenes | Todo mezclado y difícil de buscar |
| Permisos 0640 | Solo administradores leen | Los registros revelan datos internos |

#### Comprueba que funciona

1. Rompe y comprueba: en `conf/envio.conf` quita las opciones que empiezan por `queue.` y `action.resume`, reinicia `rsyslog`, apaga `central` y envía mensajes con `logger` mientras la vuelves a encender. En nuestra prueba llegó uno de cinco: los otros cuatro se perdieron sin ningún aviso.

**Si no ves eso:** si `central` no crea el archivo, revisa que `/var/log/remoto` pertenezca a `syslog`. Si faltan las peticiones web, el usuario `syslog` no puede leer los registros de `nginx`: debe estar en el grupo `adm`.

**Lo que este laboratorio no cubre:** el envío va sin cifrar porque la red es privada y de prueba. En producción se usa TLS (`gtls` en rsyslog) para que nadie lea ni falsifique mensajes en el camino.

### Tema 4: Windows: leer un registro de seguridad real · Integración · 45 min

#### Explicación

Windows no usa archivos de texto, sino un formato binario llamado **EVTX**. Cada evento lleva un número, el **Event ID**, que dice qué pasó. Con saber una docena se cubre la mayor parte de una investigación.

**Para qué sirve:** analizar el registro de un equipo Windows desde cualquier sistema, sin abrirlo en ese equipo.

**Cómo se hace:** en Windows se abre con el Visor de eventos o con PowerShell (`Get-WinEvent`). Para una investigación se copia el archivo `Security.evtx` y se analiza aparte. Aquí usarás un registro real y público, con la biblioteca `python-evtx`.

**Por qué funciona:** el evento guarda campos con nombre. En un inicio de sesión (4624) el campo `LogonType` cambia todo el significado: 2 es una persona frente al teclado, 3 es un acceso por red, 5 un servicio y 10 un escritorio remoto.

#### Ejemplos

```animacion
ciber12-windows
```

**Ejemplo 1 · Descarga el registro y comprueba que es el correcto**

```bash
python3 -m venv .venv && .venv/bin/pip install --quiet --disable-pip-version-check python-evtx==0.8.1
curl -sSL -o informes/security.evtx https://raw.githubusercontent.com/omerbenamram/evtx/d878de9c7cf6f8724c5a90784d0b010eb46a3183/samples/security.evtx
python3 -c "import hashlib; print(hashlib.sha256(open('informes/security.evtx','rb').read()).hexdigest()[:16])"
```

```salida
5f29a03cf8c1b4bf
```

La huella confirma que tienes el mismo archivo que la lección. Es la misma comprobación que se hace con cualquier evidencia antes de analizarla.

**Ejemplo 2 · De números a hechos**

`registros/windows.py`

```python
"""windows.py <archivo.evtx>: resume los eventos de seguridad que más importan."""
import sys, collections
import xml.etree.ElementTree as ET
from Evtx.Evtx import Evtx

NS = "{http://schemas.microsoft.com/win/2004/08/events/event}"
SIGNIFICADO = {
    4624: "inicio de sesión correcto", 4625: "inicio de sesión fallido", 4648: "uso de otras credenciales",
    4672: "sesión con privilegios de administrador", 4688: "programa ejecutado", 4720: "cuenta creada",
    4732: "miembro agregado a un grupo local", 4616: "cambio de la hora del sistema", 1102: "REGISTRO BORRADO",
}
TIPO = {"0": "arranque", "2": "teclado", "3": "red", "5": "servicio", "7": "desbloqueo", "10": "escritorio remoto"}

eventos, tipos, fechas = collections.Counter(), collections.Counter(), []
with Evtx(sys.argv[1]) as registro:
    for r in registro.records():
        raiz = ET.fromstring(r.xml())
        numero = int(raiz.find(f".//{NS}EventID").text)
        eventos[numero] += 1
        fechas.append(raiz.find(f".//{NS}TimeCreated").get("SystemTime")[:10])
        if numero == 4624:       # el tipo de sesión dice CÓMO entró
            datos = {d.get("Name"): d.text for d in raiz.iter(f"{NS}Data")}
            tipos[TIPO.get(datos["LogonType"], datos["LogonType"])] += 1

print(f"{sum(eventos.values())} eventos entre {min(fechas)} y {max(fechas)}")
for numero, texto in SIGNIFICADO.items():
    print(f"  {numero}  {eventos[numero]:5d}  {texto}")
print("Sesiones 4624 por tipo:", dict(tipos.most_common()))
```

```bash
.venv/bin/python windows.py informes/security.evtx
```

```salida
2261 eventos entre 2016-07-08 y 2017-04-14
  4624    583  inicio de sesión correcto
  4625      0  inicio de sesión fallido
  4648     45  uso de otras credenciales
  4672    459  sesión con privilegios de administrador
  4688      0  programa ejecutado
  4720      2  cuenta creada
  4732      6  miembro agregado a un grupo local
  4616     26  cambio de la hora del sistema
  1102      0  REGISTRO BORRADO
Sesiones 4624 por tipo: {'servicio': 416, 'teclado': 84, 'arranque': 40, 'red': 39, 'desbloqueo': 4}
```

Un analista lee esta tabla así: no hay 4625, luego no hubo intentos fallidos registrados; no hay 1102, luego nadie vació el registro; y la mayoría de las sesiones son de servicios, no de personas. Sí hay dos cuentas creadas y seis altas en grupos: eso es lo primero que se pregunta quién autorizó. Que falten 4688 no significa que no se ejecutaran programas: esa auditoría viene **desactivada** por defecto en Windows.

| Evento | Qué preguntar cuando aparece |
|---|---|
| **4625** en ráfaga | ¿Muchas cuentas desde un origen, o una cuenta muchas veces? |
| **4624** tipo 10 | ¿Esa persona usa escritorio remoto, y a esa hora? |
| **4672** | ¿La cuenta debía tener privilegios? |
| **4732** | ¿Quién autorizó sumar a alguien al grupo de administradores? |
| **1102** | ¿Quién vació el registro y qué pasó justo antes? |

**Ejemplo 3 · Rompe y comprueba: la hora también se puede mover**

```bash
.venv/bin/python - <<'EOF'
from Evtx.Evtx import Evtx
import re
saltos = []
with Evtx('informes/security.evtx') as registro:
    for r in registro.records():
        x = r.xml()
        if '>4616<' in x:
            antes, despues = (re.search(f'Name="{n}">([^<]+)', x)[1][:19] for n in ('PreviousTime', 'NewTime'))
            saltos.append((antes, despues))
print(len(saltos), 'cambios de hora; los que cambian de fecha:')
for antes, despues in saltos:
    if antes[:10] != despues[:10]: print(' ', antes, '->', despues)
EOF
```

```salida
26 cambios de hora; los que cambian de fecha:
  2016-07-09 22:34:14 -> 2016-07-16 00:17:04
  2016-07-17 22:23:40 -> 2016-07-18 00:06:55
  2016-07-27 01:22:00 -> 2016-07-29 23:44:26
  2016-07-30 00:51:15 -> 2016-08-01 11:16:00
```

Un cambio de hora altera el orden aparente de los eventos. Puede ser una simple corrección al encender un equipo que estuvo apagado, así que no acusa a nadie, pero obliga a ordenar por número de registro y no solo por fecha.

#### Comprueba que funciona

1. Si tienes Windows, abre PowerShell como administrador y prueba `Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4624} -MaxEvents 5`. Debes ver: cinco filas con fecha e Id 4624, los últimos inicios de sesión correctos.

2. Al terminar, apaga todo con `docker compose down`.

**Si no ves eso:** si Python no encuentra `Evtx`, estás usando el del sistema: ejecuta `.venv/bin/python`. Si la huella cambia, la descarga quedó incompleta; repítela.

**Para ir más allá:** [rsyslog](https://www.rsyslog.com/doc/) · [Eventos de seguridad de Windows](https://learn.microsoft.com/windows/security/threat-protection/auditing/security-auditing-overview) · [NIST SP 800-92, gestión de registros](https://csrc.nist.gov/pubs/sp/800/92/final) · [Hoja de referencia de registros (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

### Tema 5: Seguridad defensiva en Active Directory: Kerberos, delegación y endurecimiento · Integración · 45 min

#### Explicación

En redes corporativas Windows, **Active Directory (AD)** centraliza identidades y emite boletos **Kerberos** (TGT y TGS). Dos malas configuraciones concentran gran parte de los incidentes: cuentas de servicio con SPN cifradas con **RC4 (`0x17`)** —expuestas a *Kerberoasting*— y equipos con **delegación sin restricción** (`TRUSTED_FOR_DELEGATION`).

La defensa consiste en vigilar el evento **4769** buscando cifrado `0x17`, migrar cuentas de servicio a contraseñas largas o **gMSA** con cifrado **AES (`0x12`)**, y retirar toda delegación sin restricción.

#### Ejemplos

```animacion
ciber12-ad
```

Un controlador de dominio real requiere Windows Server en máquina virtual. Este auditor en Python inspecciona una exportación de cuentas de servicio con los mismos atributos que entrega PowerShell (`Get-ADUser`) y verifica el endurecimiento.

`auditar_ad.py`

```python
cuentas_inseguras = [
    {"usuario": "svc_backup", "spn": "MSSQLSvc/db01.aurora.local", "cifrado": "0x17", "delegacion_sin_restriccion": True},
    {"usuario": "ana.lopez", "spn": None, "cifrado": "0x12", "delegacion_sin_restriccion": False},
]
cuentas_endurecidas = [
    {"usuario": "svc_backup", "spn": "MSSQLSvc/db01.aurora.local", "cifrado": "0x12", "delegacion_sin_restriccion": False},
]

def auditar(cuentas):
    hallazgos = []
    for c in cuentas:
        if c["spn"] and c["cifrado"] == "0x17":
            hallazgos.append(f"{c['usuario']}: SPN con RC4 (0x17) expuesto a Kerberoasting")
        if c["delegacion_sin_restriccion"]:
            hallazgos.append(f"{c['usuario']}: TRUSTED_FOR_DELEGATION activa")
    return hallazgos

print("Antes:", auditar(cuentas_inseguras))
print("Despues:", auditar(cuentas_endurecidas), "-> hallazgos:", len(auditar(cuentas_endurecidas)))
```

```bash
python3 auditar_ad.py
```

```salida
Antes: ['svc_backup: SPN con RC4 (0x17) expuesto a Kerberoasting', 'svc_backup: TRUSTED_FOR_DELEGATION activa']
Despues: [] -> hallazgos: 0
```

#### Comprueba que funciona

1. Ejecuta `python3 auditar_ad.py` y verifica los dos hallazgos iniciales frente a `hallazgos: 0` tras endurecer.
2. **Rompe y comprueba · 2 min:** cambia `"cifrado": "0x12"` por `"0x17"` en `cuentas_endurecidas` y ejecuta de nuevo. El auditor debe volver a reportar 1 hallazgo de Kerberoasting.

**Si no ves eso:** revisa que `"spn"` no sea `None` en la cuenta modificada, porque Kerberoasting solo afecta a cuentas con SPN registrado.

## Autoevaluación del capítulo

```practica
id: cy12-varlog
pregunta: En Linux, ¿en qué carpeta se guardan por defecto los registros (logs) del sistema?
opciones:
- /etc
- [x] /var/log
- /home
- /tmp
pista: Ahí viven auth.log y syslog.
paso: /etc guarda configuración y /home los datos de usuario.
paso: Los logs del sistema se escriben en /var/log.
```

```practica
id: cy12-ventana
pregunta: Una IP prueba una cuenta cada 10 minutos durante horas. ¿Qué la detecta?
opciones:
- Una ventana de 60 segundos con umbral 5
- [x] Una ventana larga, de varias horas, con un umbral más alto
- Bloquear el puerto 80
- Cambiar la zona horaria
pista: Calcula cuántos intentos caben en cada ventana.
paso: En 60 segundos nunca hay más de un intento.
paso: En seis horas caben 36 intentos, muy por encima de lo normal.
```

```practica
id: cy12-central
pregunta: ¿Por qué se envían los registros a otra máquina en el momento en que se escriben?
opciones:
- Para ahorrar disco
- [x] Para que quien controle el servidor no pueda borrar la única copia
- Para que la página cargue más rápido
- Porque Linux no guarda registros locales
pista: Piensa en qué hace alguien que ya entró.
paso: Un administrador del servidor puede vaciar sus archivos.
paso: La copia central queda fuera de su alcance.
```
