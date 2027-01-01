# Módulo 14: Hardening, defensa en profundidad, Zero Trust y auditoría con Lynis
**Vienes de:** [Módulo 13: Detección moderna: IDS, SIEM, reglas de correlación y MITRE ATT&CK](/curso/ciberseguridad/13).

**Sigues con:** [Módulo 15: OWASP Top 10 en profundidad](/curso/ciberseguridad/15).

**Objetivo:** tomar un servidor Linux recién instalado, medir su seguridad con una herramienta profesional, corregirlo por capas y volver a medir. Al final tendrás el antes y el después con números, y una prueba de que cada control funciona.

**Punto de partida:** Docker funcionando y la carpeta `~/labs/ciberseguridad/aurora-cyber` (Módulo 0). No necesitas archivos de otros módulos: todo se crea aquí, dentro de la subcarpeta `hardening`. El servidor es un contenedor, así que tu equipo no se modifica.

**Para practicar:** dos máquinas Ubuntu 24.04, `servidor` y `cliente`. Todas las salidas son de una ejecución real del 23 de diciembre de 2026. Tu puntuación puede variar unos puntos, porque Lynis también revisa si hay actualizaciones pendientes.

## Aprende construyendo

### Tema 1: Línea base: medir antes de tocar con Lynis · Integración · 45 min

#### Explicación

**Hardening** (o bastionado) es reducir las formas de entrar a un sistema: quitar lo que sobra y ajustar lo que queda. Se empieza midiendo. Sin una medida inicial no puedes demostrar que mejoraste nada.

**Para qué sirve:** Lynis revisa cientos de puntos del sistema (SSH, usuarios, paquetes, firewall, permisos) y entrega advertencias, sugerencias y un índice de 0 a 100. Es la **línea base**: la foto contra la que compararás.

**Cómo se hace:** se ejecuta dentro del servidor como administrador. Lynis solo lee, no cambia nada. Además del informe en pantalla deja `/var/log/lynis-report.dat`, un archivo de texto pensado para que lo procesen otros programas.

**Por qué funciona:** cada hallazgo trae un código, como `SSH-7408`. Ese código permite buscar la explicación, decidir si aplica y comprobar después que desapareció. El índice orienta, pero no es una nota de seguridad: un servidor con 90 puntos y una contraseña filtrada sigue estando comprometido.

#### Ejemplos

![Lynis antes y después del módulo: el índice sube de 57 a 73 y las sugerencias de SSH bajan de 9 a 1](./figures/m14-antes-despues.png)

Este es el resultado al que llegarás al final del módulo.

```animacion
ciber14-lynis
```

**Ejemplo 1 · Levanta el servidor que vas a auditar**

`hardening/servidor/Dockerfile`

```dockerfile
FROM ubuntu:24.04
# Lo que tendría un servidor pequeño: SSH, un firewall y la herramienta de auditoría
RUN apt-get update && apt-get install -y --no-install-recommends \
      openssh-server openssh-client lynis nftables curl openssl python3 \
    && mkdir -p /run/sshd
# Usuario de administración con contraseña, como lo dejaría una instalación rápida
RUN useradd -m -s /bin/bash devops && echo 'devops:Laboratorio-14' | chpasswd
# Un servicio web olvidado en el 8080 y SSH como proceso principal
CMD ["bash", "-c", "python3 -m http.server 8080 >/dev/null 2>&1 & exec /usr/sbin/sshd -D -e"]
```

**Nombres que aparecen aquí por primera vez:**

- `apt-get`: instala programas en Ubuntu y Debian.

`hardening/compose.yaml`

```yaml
name: aurora-hardening
services:
  servidor:
    build: ./servidor
    image: aurora-servidor:14
    hostname: servidor
    cap_add: [NET_ADMIN]        # permite configurar el firewall DENTRO del contenedor
    volumes: ["./conf:/conf:ro"] # tus archivos de configuración, solo lectura
  cliente:
    image: aurora-servidor:14
    hostname: cliente
    command: sleep infinity     # máquina desde la que comprobarás los accesos
    depends_on: [servidor]
```

```bash
cd ~/labs/ciberseguridad/aurora-cyber/hardening && mkdir -p conf informes
docker compose up -d --build --quiet-pull > informes/arranque.log 2>&1
sleep 3
docker compose ps --format '{{.Service}} {{.State}}'
```

```salida
cliente running
servidor running
```

**Ejemplo 2 · La primera auditoría**

```bash
docker compose exec -T servidor lynis audit system --quick --no-colors > informes/antes.txt 2>&1
docker compose exec -T servidor cat /var/log/lynis-report.dat > informes/antes.dat
grep -E 'Hardening index|Tests performed|Warnings|Suggestions' informes/antes.txt
```

```salida
  Warnings (2):
  Suggestions (50):
  Hardening index : 57 [###########         ]
  Tests performed : 237
```

El servidor funciona, pero apenas pasa de la mitad. Nadie lo configuró mal a propósito: estos son los valores de una instalación normal.

**Ejemplo 3 · De la lista a las prioridades**

```bash
grep '^warning' informes/antes.dat | cut -d'|' -f1,2
grep '^suggestion' informes/antes.dat | cut -d= -f2 | cut -d- -f1 | sort | uniq -c | sort -rn | head -5
```

```salida
warning[]=PKGS-7392|Found one or more vulnerable packages.
warning[]=LOGG-2138|klogd is not running, which could lead to missing kernel messages in log files
      9 SSH
      7 AUTH
      5 DEB
      4 PKGS
      4 NETW
```

La primera orden muestra las advertencias y la segunda agrupa las sugerencias por área. SSH es el área con más hallazgos y además la puerta de administración, así que se corrige primero. Una advertencia también puede no aplicar: `klogd` recoge mensajes del kernel y en un contenedor eso le toca al equipo anfitrión. Se anota como excepción con su motivo.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `--quick` | No se detiene a esperar una tecla | La auditoría no se puede automatizar |
| `lynis-report.dat` | Resultado legible por programas | Tendrías que comparar a ojo |
| Código (`SSH-7408`) | Identifica cada control | No puedes seguir un hallazgo |
| Excepción documentada | Explica por qué algo no aplica | Parece un descuido |

#### Comprueba que funciona

1. Rompe y comprueba: corre `docker compose exec -T -u devops servidor lynis audit system --quick --no-colors | grep -i 'non-privileged'`. Sin ser administrador, Lynis avisa que se salta pruebas: la medida quedaría incompleta.

**Si no ves eso:** si un servicio no aparece, lee `informes/arranque.log`; casi siempre falló la descarga de paquetes. Si `informes/antes.dat` está vacío, repite la auditoría antes de copiarlo.

### Tema 2: Endurecer SSH sin quedarte afuera · Integración · 50 min

#### Explicación

SSH es la puerta de administración. Si acepta contraseñas, cualquiera puede intentar adivinarlas día y noche. La corrección es aceptar solo **llaves**: un par de archivos donde el privado nunca sale de tu equipo.

**Para qué sirve:** eliminar por completo los ataques de contraseñas contra SSH y limitar lo que puede hacer una sesión.

**Cómo se hace:** en orden. Primero instalas tu llave y compruebas que entra. Después escribes la configuración, la validas con `sshd -t` y recargas. Solo entonces pruebas que la contraseña ya no sirve. Invertir ese orden es la forma clásica de quedarse fuera del propio servidor.

**Por qué funciona:** el servidor manda un desafío que solo puede firmar quien tiene la llave privada, así que no hay un secreto que adivinar. La configuración va en `/etc/ssh/sshd_config.d/`, que Ubuntu lee **antes** que el archivo principal: en `sshd` gana el primer valor leído, y además tu cambio sobrevive a las actualizaciones.

#### Ejemplos

```animacion
ciber14-ssh
```

**Ejemplo 1 · Qué acepta hoy el servidor**

```bash
docker compose exec -T servidor sshd -T | grep -E '^(permitrootlogin|passwordauthentication|maxauthtries|x11forwarding|allowtcpforwarding) ' | sort
docker compose exec -T cliente ssh -o StrictHostKeyChecking=accept-new -o LogLevel=ERROR -o BatchMode=yes devops@servidor id
```

```salida
allowtcpforwarding yes
maxauthtries 6
passwordauthentication yes
permitrootlogin without-password
x11forwarding yes
devops@servidor: Permission denied (publickey,password).
```

`sshd -T` muestra la configuración **efectiva**, la que de verdad se aplica después de leer todos los archivos. El rechazo es esperado, porque todavía no hay llave, y revela algo útil: entre paréntesis el servidor anuncia los métodos que acepta, y `password` está en la lista.

**Ejemplo 2 · Primero tu llave, y comprueba que entra**

```bash
docker compose exec -T cliente ssh-keygen -q -t ed25519 -N '' -C 'devops@cliente' -f /root/.ssh/id_ed25519
docker compose exec -T servidor install -d -m 700 -o devops -g devops /home/devops/.ssh
docker compose exec -T cliente cat /root/.ssh/id_ed25519.pub | docker compose exec -T servidor tee /home/devops/.ssh/authorized_keys > /dev/null
docker compose exec -T servidor bash -c 'chown devops:devops /home/devops/.ssh/authorized_keys && chmod 600 /home/devops/.ssh/authorized_keys'
docker compose exec -T cliente ssh -o BatchMode=yes devops@servidor 'echo "entré como $(whoami) en $(hostname)"'
```

```salida
entré como devops en servidor
```

En el laboratorio la llave va sin frase (`-N ''`) para poder automatizarlo. La tuya de verdad debe llevar una frase: si te roban el equipo, el archivo solo no alcanza.

**Ejemplo 3 · Cierra la puerta, validando antes de recargar**

`hardening/conf/10-aurora.conf`

```text
# Solo llaves: sin contraseñas ni teclado interactivo
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
# Nadie entra como root: se entra con usuario propio y queda registro de quién fue
PermitRootLogin no
AllowUsers devops
# Menos margen para probar y sesiones inactivas que se cierran
MaxAuthTries 3
MaxSessions 2
LoginGraceTime 30
ClientAliveInterval 300
ClientAliveCountMax 2
TCPKeepAlive no
# Sin túneles ni reenvíos: evitan usar el servidor como trampolín hacia la red interna
AllowTcpForwarding no
AllowAgentForwarding no
X11Forwarding no
# Registra la huella de la llave usada en cada entrada
LogLevel VERBOSE
```

```bash
docker compose exec -T servidor cp /conf/10-aurora.conf /etc/ssh/sshd_config.d/10-aurora.conf
docker compose exec -T servidor sshd -t && echo 'configuración válida'
docker compose exec -T servidor kill -HUP 1
sleep 1
docker compose exec -T cliente ssh -o BatchMode=yes devops@servidor 'echo "con llave: entra $(whoami)"'
docker compose exec -T cliente ssh -o BatchMode=yes -o LogLevel=ERROR -o PubkeyAuthentication=no devops@servidor id
docker compose exec -T cliente ssh -o BatchMode=yes -o LogLevel=ERROR root@servidor id
```

```salida
configuración válida
con llave: entra devops
devops@servidor: Permission denied (publickey).
root@servidor: Permission denied (publickey).
```

Compara el paréntesis con el del Ejemplo 1: `password` desapareció. El servidor ya ni siquiera ofrece ese método, de modo que una lista de un millón de contraseñas no sirve para nada. En un servidor con `systemd` la recarga es `sudo systemctl reload ssh`.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Instalar la llave primero | Garantiza que puedes volver a entrar | Te quedas fuera del servidor |
| `sshd -t` | Detecta errores antes de recargar | El servicio no vuelve a arrancar |
| `AllowUsers` | Lista cerrada de quién entra | Cualquier cuenta nueva abre una puerta |
| `sshd -T` | Muestra lo que realmente se aplica | Confías en un archivo que otro anula |

#### Comprueba que funciona

1. Ejecuta los Ejemplos 1 a 3 en orden. Debes pasar de `(publickey,password)` a `(publickey)`.
2. Deja siempre una sesión abierta mientras cambias SSH en un servidor real y prueba desde otra terminal.
3. Rompe y comprueba: corre `docker compose exec -T servidor sshd -t -o 'PermitRootLogin quizas'`. `sshd` rechaza el valor y dice cuál es, sin tocar el servicio que está funcionando.

**Si no ves eso:** si la llave no entra, revisa permisos: `.ssh` debe ser 700, `authorized_keys` 600 y ambos del usuario `devops`. Si la contraseña se sigue ofreciendo, mira con `sshd -T` si otro archivo de `sshd_config.d` con un nombre anterior en orden alfabético está ganando.

### Tema 3: Firewall: denegar todo y abrir lo justo · Integración · 45 min

#### Explicación

SSH ya está cerrado a contraseñas, pero el servidor tiene además un servicio web en el 8080 que nadie recordaba. La **defensa en profundidad** consiste en no depender de un solo control: si algo se olvida, otra capa lo contiene.

**Para qué sirve:** que un servicio nuevo o mal configurado no quede expuesto solo por haberse encendido.

**Cómo se hace:** con `nftables`, el firewall actual de Linux (UFW es una forma más sencilla de escribir estas mismas reglas). La política de entrada se fija en `drop`, o sea, descartar, y se abren excepciones una por una.

**Por qué funciona:** la regla `ct state established,related accept` deja pasar las respuestas a conexiones que ya existen. Todo lo demás debe coincidir con una excepción explícita. Olvidar abrir un puerto se nota enseguida; olvidar cerrarlo puede pasar años sin que nadie lo vea.

#### Ejemplos

```animacion
ciber14-firewall
```

**Ejemplo 1 · Lo que se ve desde la red**

```bash
docker compose exec -T cliente curl -s -m 3 -o /dev/null -w '8080 -> HTTP %{http_code}\n' http://servidor:8080/
```

```salida
8080 -> HTTP 200
```

Cualquier máquina de la red llega al servicio olvidado, y ese servicio publica el contenido de la carpeta desde la que arrancó.

**Ejemplo 2 · Política de entrada: descartar por defecto**

`hardening/conf/aurora.nft`

```text
# Crea la tabla si no existe y la borra: así el archivo se puede aplicar muchas veces.
# No usa «flush ruleset», que borraría también las reglas de otros programas (Docker, por ejemplo).
table inet aurora
delete table inet aurora

table inet aurora {
  chain entrada {
    type filter hook input priority filter; policy drop;

    iif "lo" accept                          # el equipo hablando consigo mismo
    ct state established,related accept      # respuestas a conexiones ya abiertas
    ct state invalid drop                    # paquetes que no pertenecen a nada
    ip protocol icmp accept                  # ping y avisos de red
    meta l4proto ipv6-icmp accept            # IPv6 no funciona sin esto

    tcp dport 22 ct state new limit rate 10/minute burst 10 packets accept
    tcp dport 8443 accept                    # el servicio interno del Tema 4

    counter comment "descartados"            # cuenta lo que llega aquí y cae
  }
}
```

```bash
docker compose exec -T servidor nft -c -f /conf/aurora.nft && echo 'reglas válidas'
docker compose exec -T servidor nft -f /conf/aurora.nft
docker compose exec -T cliente curl -s -m 3 -o /dev/null http://servidor:8080/ || echo "8080 -> sin respuesta (curl código $?)"
docker compose exec -T cliente ssh -o BatchMode=yes devops@servidor 'echo "22 -> SSH sigue abierto"'
```

```salida
reglas válidas
8080 -> sin respuesta (curl código 28)
22 -> SSH sigue abierto
```

El código 28 de `curl` significa que se agotó el tiempo: el paquete se descartó en silencio. El servicio sigue encendido, pero ya no se alcanza desde fuera.

**Ejemplo 3 · El firewall también es evidencia**

```bash
docker compose exec -T servidor nft list chain inet aurora entrada | grep -c 'accept'
docker compose exec -T servidor nft list chain inet aurora entrada | grep 'descartados' | grep -qv 'packets 0 ' && echo 'hay paquetes descartados registrados'
```

```salida
6
hay paquetes descartados registrados
```

El contador prueba que la regla actuó, no solo que está escrita. En producción se envía al sistema de registros para saber quién insiste contra puertos cerrados.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `policy drop` | Lo no previsto queda cerrado | Cada servicio nuevo nace expuesto |
| `established,related` | Permite las respuestas | El servidor no recibe ni sus actualizaciones |
| `limit rate` en el 22 | Frena ráfagas de conexiones nuevas | Un solo origen satura el servicio |
| Familia `inet` | Cubre IPv4 e IPv6 a la vez | Queda una puerta abierta por IPv6 |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver `8080 -> HTTP 200`.
2. Ejecuta el Ejemplo 2. El 8080 debe quedar sin respuesta y el SSH debe seguir entrando.
3. Rompe y comprueba: quita la regla con `docker compose exec -T servidor nft delete table inet aurora` y repite el Ejemplo 1: vuelve el `200`. Aplica otra vez el archivo antes de seguir.

**Si no ves eso:** si `nft` responde `Operation not permitted`, falta `cap_add: [NET_ADMIN]` en `compose.yaml`. Si pierdes el SSH, reinicia el contenedor: estas reglas viven en memoria. En un servidor real se guardan en `/etc/nftables.conf` cuando ya las probaste.

### Tema 4: Zero Trust con mTLS y la medición final · Experto · 60 min

#### Explicación

El firewall deja pasar el 8443 a cualquiera de la red interna. **Zero Trust** parte de que estar dentro no demuestra nada: cada petición debe probar su identidad y se autoriza por separado.

**Para qué sirve:** que un equipo interno comprometido no pueda usar los servicios de los demás. Sin esto, un solo portátil infectado abre toda la red.

**Cómo se hace:** con **mTLS** (TLS mutuo). En HTTPS normal solo el servidor muestra su certificado. En mTLS también lo muestra el cliente, y el servidor comprueba que lo firmó tu propia autoridad. Eso responde quién es. Después una regla decide qué puede hacer.

**Por qué funciona:** autenticar y autorizar son preguntas distintas. Un certificado válido demuestra la identidad `reportes`, pero no le da permiso para leer la nómina. Fallar en la segunda pregunta es justo el riesgo A01 del OWASP Top 10.

#### Ejemplos

```animacion
ciber14-mtls
```

**Ejemplo 1 · Una autoridad propia y dos identidades**

`hardening/conf/certificados.sh`

```bash
#!/bin/bash
# Crea una autoridad (CA) y certificados de corta duración para el servicio y dos clientes
set -e
mkdir -p /pki && cd /pki
openssl req -x509 -newkey ed25519 -nodes -days 30 -subj '/CN=Aurora CA' -keyout ca.key -out ca.crt 2>/dev/null
emitir() {  # emitir <nombre>: genera la llave, la solicitud y el certificado firmado por la CA
  openssl req -newkey ed25519 -nodes -subj "/CN=$1" -keyout "$1.key" -out "$1.csr" 2>/dev/null
  openssl x509 -req -in "$1.csr" -CA ca.crt -CAkey ca.key -CAcreateserial -days 7 \
    -extfile <(echo "subjectAltName=DNS:$1") -out "$1.crt" 2>/dev/null
}
for nombre in servidor nomina reportes; do emitir "$nombre"; done
chmod 600 ./*.key
openssl verify -CAfile ca.crt servidor.crt nomina.crt reportes.crt
```

```bash
docker compose exec -T servidor bash /conf/certificados.sh
docker compose exec -T servidor tar -C /pki -cf - ca.crt nomina.crt nomina.key reportes.crt reportes.key | docker compose exec -T cliente bash -c 'mkdir -p /pki && tar -C /pki -xf -'
```

```salida
servidor.crt: OK
nomina.crt: OK
reportes.crt: OK
```

La llave de la autoridad (`ca.key`) no se copia al cliente. Quien la tenga puede fabricar cualquier identidad; en producción vive en un gestor de secretos y no en un servidor.

**Ejemplo 2 · El servicio que no confía en la red**

`hardening/conf/interno.py`

```python
import http.server, json, ssl

# Autorización: qué identidad puede leer cada ruta. Lo que no está aquí, se niega.
PERMISOS = {"/nomina": {"nomina"}, "/salud": {"nomina", "reportes"}}

class Servicio(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        # El certificado ya fue validado por TLS: de ahí sale la identidad, no de una cabecera
        sujeto = dict(par[0] for par in self.connection.getpeercert()["subject"])
        quien = sujeto["commonName"]
        permitido = quien in PERMISOS.get(self.path, set())
        self.send_response(200 if permitido else 403)
        self.end_headers()
        self.wfile.write(json.dumps({"identidad": quien, "ruta": self.path, "permitido": permitido}).encode() + b"\n")

    def log_message(self, *args): pass

tls = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH, cafile="/pki/ca.crt")
tls.verify_mode = ssl.CERT_REQUIRED          # sin certificado de cliente no hay conexión
tls.minimum_version = ssl.TLSVersion.TLSv1_3
tls.load_cert_chain("/pki/servidor.crt", "/pki/servidor.key")
srv = http.server.ThreadingHTTPServer(("0.0.0.0", 8443), Servicio)
srv.socket = tls.wrap_socket(srv.socket, server_side=True)
srv.serve_forever()
```

```bash
docker compose exec -d servidor python3 /conf/interno.py
sleep 2
docker compose exec -T cliente curl -s -m 5 --cacert /pki/ca.crt https://servidor:8443/nomina || echo 'sin certificado: conexión rechazada'
docker compose exec -T cliente curl -s -m 5 --cacert /pki/ca.crt --cert /pki/reportes.crt --key /pki/reportes.key https://servidor:8443/nomina
docker compose exec -T cliente curl -s -m 5 --cacert /pki/ca.crt --cert /pki/nomina.crt --key /pki/nomina.key https://servidor:8443/nomina
```

```salida
sin certificado: conexión rechazada
{"identidad": "reportes", "ruta": "/nomina", "permitido": false}
{"identidad": "nomina", "ruta": "/nomina", "permitido": true}
```

Son tres respuestas para la misma máquina y la misma red. Sin certificado no hay conversación. Con la identidad `reportes` se la reconoce, pero no se le permite. Solo `nomina` lee la nómina.

**Ejemplo 3 · Ajustes del sistema y segunda auditoría**

`hardening/conf/sistema.sh`

```bash
#!/bin/bash
# Corrige sugerencias de Lynis que sí aplican a este servidor
set -e
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq && apt-get upgrade -y -qq                                      # parches pendientes
apt-get install -y -qq --no-install-recommends libpam-pwquality unattended-upgrades debsums
sed -i -E 's/^UMASK.*/UMASK 027/; s/^PASS_MAX_DAYS.*/PASS_MAX_DAYS 365/; s/^PASS_MIN_DAYS.*/PASS_MIN_DAYS 1/' /etc/login.defs
echo 'SHA_CRYPT_MIN_ROUNDS 65536' >> /etc/login.defs                              # hashes más lentos de adivinar
echo '* hard core 0' > /etc/security/limits.d/10-aurora.conf                      # sin volcados con datos sensibles
```

**Nombres que aparecen aquí por primera vez:**

- `export`: define una variable que heredan los programas que lances después.

```bash
docker compose exec -T servidor bash /conf/sistema.sh > informes/sistema.log 2>&1 && echo 'sistema ajustado'
docker compose exec -T servidor lynis audit system --quick --no-colors > informes/despues.txt 2>&1
docker compose exec -T servidor cat /var/log/lynis-report.dat > informes/despues.dat
for f in antes despues; do echo "$f: índice $(grep '^hardening_index' informes/$f.dat | cut -d= -f2) · advertencias $(grep -c '^warning' informes/$f.dat) · sugerencias $(grep -c '^suggestion' informes/$f.dat) · de SSH $(grep -c '^suggestion.*SSH-7408' informes/$f.dat)"; done
```

```salida
sistema ajustado
antes: índice 57 · advertencias 2 · sugerencias 50 · de SSH 9
despues: índice 73 · advertencias 1 · sugerencias 33 · de SSH 1
```

Este es el resultado que se entrega: el mismo servidor, la misma herramienta y dos medidas. Cambiar el puerto 22 sigue saliendo como sugerencia y se acepta a propósito, porque solo reduce el ruido de los registros y no detiene a nadie.

**Ejemplo 4 · Que no vuelva a empeorar**

`hardening/control.sh`

```bash
#!/bin/bash
# control.sh <informe.dat> <mínimo>: falla si el índice baja del mínimo acordado
indice=$(grep '^hardening_index' "$1" | cut -d= -f2)
if [ "$indice" -ge "$2" ]; then echo "APROBADO: $indice >= $2"; else echo "RECHAZADO: $indice < $2"; exit 1; fi
```

```bash
bash control.sh informes/despues.dat 65
bash control.sh informes/antes.dat 65
```

```salida
APROBADO: 73 >= 65
RECHAZADO: 57 < 65
```

Este control se pone en la integración continua o en una tarea programada. Un servidor se degrada con cada excepción «temporal»; si la medida se repite sola, alguien se entera el mismo día.

El trabajo del módulo encaja en las seis funciones del marco **NIST CSF 2.0**, que es el idioma con el que se presenta a la dirección:

| Función | Qué hiciste aquí |
|---|---|
| **Gobernar** | Definir el mínimo aceptable y las excepciones con motivo |
| **Identificar** | Descubrir el servicio olvidado y la línea base |
| **Proteger** | SSH con llaves, firewall, mTLS y parches |
| **Detectar** | Contador del firewall y SSH con registro detallado |
| **Responder** | Pendiente: lo trabajas en el Módulo 19 |
| **Recuperar** | Pendiente: exige copias de seguridad y probar que se restauran |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 2. Debes ver un rechazo, un `"permitido": false` y un `"permitido": true`.
2. Ejecuta el Ejemplo 3. El índice debe subir y las sugerencias de SSH deben bajar a una.
3. Rompe y comprueba: en `conf/interno.py` cambia `CERT_REQUIRED` por `CERT_OPTIONAL`. Detén el servicio con `docker compose exec -T servidor pkill -f interno.py`, arráncalo otra vez y repite la petición sin certificado, ahora con `curl -sS`. Verás `Empty reply from server`: TLS dejó pasar al desconocido y el programa falló al buscar una identidad que no llegó. Restaura el valor.

4. Al terminar, apaga todo con `docker compose down`.

**Si no ves eso:** si todas las peticiones fallan, comprueba que el Tema 3 dejó abierto el 8443. Si `curl` dice que el certificado no es válido, los certificados duran 7 días: vuelve a emitirlos. Si el índice no sube, revisa `informes/sistema.log`.

**Lo que este laboratorio no cubre:** los ajustes del kernel (`sysctl`), el cifrado de disco, el arranque seguro y las particiones separadas dependen del equipo anfitrión y no se pueden probar dentro de un contenedor. Lynis los seguirá sugiriendo; revísalos en una máquina virtual o un servidor completo.

**Para ir más allá:** [Lynis](https://cisofy.com/lynis/) · [Manual de sshd_config](https://man.openbsd.org/sshd_config) · [nftables](https://wiki.nftables.org/) · [NIST CSF 2.0](https://www.nist.gov/cyberframework) · [NIST SP 800-207, Zero Trust](https://csrc.nist.gov/pubs/sp/800/207/final) · [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks)

### Tema 5: Modelado de amenazas con STRIDE y árboles de ataque · Experto · 40 min

#### Explicación

Corregir un fallo de diseño cuando el sistema ya está en producción cuesta mucho más que detectarlo en la pizarra. El **modelado de amenazas** revisa cada frontera de confianza con cuatro preguntas: qué construimos, qué puede salir mal, qué hacemos al respecto y si hicimos bien el análisis.

**STRIDE** ordena las amenazas en seis categorías: **S**uplantación, **T**ampering (manipulación), **R**epudio, **I**nformation disclosure (divulgación), **D**enegación de servicio y **E**levación de privilegios. Cada categoría debe tener un control asignado y comprobable.

#### Ejemplos

```animacion
ciber14-stride
```

`modelo_stride.py`

```python
REQUISITOS = {
    "S (Suplantacion)": "mTLS",
    "T (Manipulacion)": "firma_integridad",
    "R (Repudio)": "registro_inmutable",
    "I (Divulgacion)": "cifrado_tls",
    "D (Denegacion)": "rate_limit",
    "E (Elevacion)": "minimo_privilegio",
}

def evaluar(controles):
    faltan = [f"{cat}: falta {ctrl}" for cat, ctrl in REQUISITOS.items() if ctrl not in controles]
    cubiertas = len(REQUISITOS) - len(faltan)
    return cubiertas, faltan

c1, f1 = evaluar({"cifrado_tls", "firma_integridad", "minimo_privilegio"})
print(f"Inicial: {c1}/6 -> faltan: {len(f1)} ({'; '.join(f1)})")
c2, f2 = evaluar(set(REQUISITOS.values()))
print(f"Endurecido: {c2}/6 -> faltan: {len(f2)}")
```

```bash
python3 modelo_stride.py
```

```salida
Inicial: 3/6 -> faltan: 3 (S (Suplantacion): falta mTLS; R (Repudio): falta registro_inmutable; D (Denegacion): falta rate_limit)
Endurecido: 6/6 -> faltan: 0
```

#### Comprueba que funciona

1. Ejecuta `python3 modelo_stride.py` y observa cómo pasa de `3/6` a `6/6` al cubrir las tres categorías faltantes.
2. **Rompe y comprueba · 2 min:** quita `"rate_limit"` del conjunto endurecido y vuelve a ejecutar. Debe bajar a `5/6` señalando `D (Denegacion): falta rate_limit`.

**Si no ves eso:** comprueba que los nombres en el conjunto coincidan exactamente con los valores de `REQUISITOS`.

## Autoevaluación del capítulo

```practica
id: cy14-zerotrust
pregunta: El principio central de Zero Trust es:
opciones:
- Confiar en todo lo que venga de la red interna
- [x] Nunca confiar, siempre verificar
- Abrir todos los puertos para facilitar el trabajo
- Usar una sola contraseña fuerte para todo
pista: No hay "dentro seguro" por defecto.
paso: La red interna también puede estar comprometida.
paso: Zero Trust verifica identidad y permisos en cada acceso, venga de donde venga.
```

```practica
id: cy14-orden-ssh
pregunta: Vas a desactivar las contraseñas de SSH en un servidor remoto. ¿Qué haces primero?
opciones:
- Recargar SSH y luego copiar la llave
- Cambiar el puerto 22
- [x] Instalar tu llave y comprobar que entra
- Borrar la cuenta root
pista: Piensa en cómo volverías a entrar si algo sale mal.
paso: Sin contraseñas, la llave es la única forma de entrar.
paso: Por eso se prueba antes de cerrar el otro método.
```

```practica
id: cy14-autorizacion
pregunta: Un cliente presenta un certificado válido y el servicio responde 403. ¿Qué ocurrió?
opciones:
- El certificado caducó
- El firewall descartó el paquete
- [x] Se comprobó su identidad, pero no tiene permiso para esa ruta
- El servidor no usa TLS
pista: Autenticar y autorizar son preguntas distintas.
paso: Si el certificado no sirviera, la conexión TLS no se habría completado.
paso: El 403 lo decide la aplicación, después de saber quién pregunta.
```
