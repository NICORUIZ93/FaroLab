# Módulo 13: Detección moderna: IDS, SIEM, reglas de correlación y MITRE ATT&CK
**Vienes de:** [Módulo 12: Logs y telemetría (Blue Team): el diario del sistema Linux y Windows](/curso/ciberseguridad/12).

**Sigues con:** [Módulo 14: Hardening, defensa en profundidad, Zero Trust y auditoría con Lynis](/curso/ciberseguridad/14).

**Objetivo:** que el sistema avise solo. Escribirás reglas para la red con Suricata y para los registros con Wazuh, las harás portables con Sigma y cerrarás el ciclo con un bloqueo automático. Cada regla se prueba dos veces: con lo que debe detectar y con lo que no.

**Punto de partida:** Docker y Python 3 (Módulo 0) y la carpeta `~/labs/ciberseguridad/aurora-cyber`. No necesitas archivos de otros módulos: todo se crea en la subcarpeta `deteccion`. La imagen de Wazuh ocupa más de 1 GB; descárgala con buena conexión.

**Para practicar:** `servidor` con SSH, web, Suricata y Fail2ban; `siem` con el motor de reglas de Wazuh; `oficina`, un usuario legítimo, y `externo`, que explora el servidor. Todo ocurre en una red privada tuya.

## Aprende construyendo

### Tema 1: Suricata: detectar en la red · Avanzado · 55 min

#### Explicación

Un **IDS** mira el tráfico y avisa. Un **IPS** hace lo mismo, pero está en medio del camino y puede cortar. Suricata es uno de los más usados y funciona de las dos formas.

**Para qué sirve:** ver lo que los registros no cuentan. Un programa que nunca escribe un log deja igual su huella en la red.

**Cómo se hace:** Suricata entiende los protocolos. No busca letras sueltas en un paquete: separa la dirección, las cabeceras y la respuesta. Una regla dice qué tráfico mirar, qué campo comparar y qué mensaje dar. Las alertas salen en `eve.json`, un evento por línea.

**Por qué funciona:** una **firma** describe algo conocido y es precisa. Un **umbral** describe un comportamiento, como tocar muchos puertos en pocos segundos. Las firmas fallan ante lo nuevo y los umbrales ante lo lento, por eso se combinan. El tráfico cifrado con TLS limita lo que se ve: ahí se analizan los datos de la conexión, o se mira en el servidor.

#### Ejemplos

![Suricata, Wazuh y Fail2ban detectan y bloquean la misma visita](./figures/m13-deteccion.png)

Este es el resultado al que llegarás al final del módulo.

```animacion
ciber13-suricata
```

**Ejemplo 1 · Monta el laboratorio y valida las reglas**

`deteccion/maquina/Dockerfile`

```dockerfile
FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends \
      openssh-server openssh-client rsyslog nginx-light curl jq nmap suricata fail2ban nftables python3 \
    && mkdir -p /run/sshd && useradd -m -s /bin/bash devops
RUN sed -i '/imklog/s/^/#/' /etc/rsyslog.conf && sed -i '/\[::\]:80/d' /etc/nginx/sites-available/default
# Página legítima cuyo nombre contiene ".env": servirá para probar falsas alarmas
RUN mkdir -p /var/www/html/blog && echo 'Guía' > /var/www/html/blog/que-es-un-.env-y-como-protegerlo
```

`deteccion/conf/servidor.sh`

```bash
#!/bin/bash
# Servicios del servidor, con el registro primero para no perder mensajes
rsyslogd
nginx
exec /usr/sbin/sshd -D
```

`deteccion/compose.yaml`

```yaml
name: aurora-deteccion
x-maquina: &maquina
  image: aurora-deteccion:13
  volumes: ["./conf:/conf:ro"]
  command: sleep infinity
  init: true
services:
  servidor:
    <<: *maquina
    build: ./maquina
    hostname: servidor
    command: bash /conf/servidor.sh
    cap_add: [NET_ADMIN, NET_RAW]   # ver el tráfico y poder bloquear, solo dentro del contenedor
    networks: { red: { ipv4_address: 10.77.13.10 } }
  oficina:
    <<: *maquina
    hostname: oficina
    networks: { red: { ipv4_address: 10.77.13.30 } }
  externo:
    <<: *maquina
    hostname: externo
    networks: { red: { ipv4_address: 10.77.13.66 } }
  siem:
    image: wazuh/wazuh-manager:4.14.1
    hostname: siem
    networks: { red: { ipv4_address: 10.77.13.20 } }
networks:
  red:
    ipam: { config: [{ subnet: 10.77.13.0/24 }] }
```

`deteccion/conf/aurora.rules`

```text
# 1. Firma: piden un archivo .env en la raíz. Se compara la ruta exacta, no el paquete completo.
alert http any any -> $HOME_NET any (msg:"AURORA solicitud de archivo .env"; flow:established,to_server; http.uri; content:"/.env"; endswith; classtype:web-application-attack; metadata:mitre_technique_id T1595.003; sid:9000001; rev:2;)

# 2. Comportamiento: 30 conexiones nuevas del mismo origen en 10 segundos. «both» avisa una sola vez por periodo
alert tcp any any -> $HOME_NET any (msg:"AURORA posible exploración de puertos"; flags:S; threshold:type both, track by_src, count 30, seconds 10; classtype:attempted-recon; metadata:mitre_technique_id T1046; sid:9000002; rev:1;)
```

```bash
cd deteccion && mkdir -p conf informes
docker compose build --quiet > informes/arranque.log 2>&1
docker compose up -d >> informes/arranque.log 2>&1
sleep 3
docker compose exec -T servidor suricata -T -S /conf/aurora.rules -l /tmp 2>&1 | grep -oE 'Configuration provided was successfully loaded|error parsing signature'
```

```salida
Configuration provided was successfully loaded
```

`suricata -T` prueba la configuración y las reglas sin mirar tráfico. Una regla mal escrita se descubre aquí y no el día que hacía falta.

**Ejemplo 2 · Tráfico real, alertas reales**

`deteccion/alertas.sh`

```bash
#!/bin/bash
# Resume las alertas de Suricata: cuántas, de quién y qué técnica de ATT&CK
docker compose exec -T servidor cat /var/log/suricata/eve.json \
  | jq -r 'select(.event_type=="alert") | [.src_ip, .alert.metadata.mitre_technique_id[0], .alert.signature] | join(" | ")' \
  | sort | uniq -c
```

```bash
docker compose exec -T servidor bash -c 'mkdir -p /var/log/suricata && suricata -D -i eth0 -k none -S /conf/aurora.rules --set vars.address-groups.HOME_NET=10.77.13.10 -l /var/log/suricata > /dev/null 2>&1; until grep -q "Engine started" /var/log/suricata/suricata.log; do sleep 1; done'
docker compose exec -T oficina bash -c 'for i in 1 2 3; do curl -s -o /dev/null http://servidor/; done; curl -s http://servidor/blog/que-es-un-.env-y-como-protegerlo'
docker compose exec -T externo bash -c 'curl -s -o /dev/null http://servidor/.env; nmap -n -Pn -p 1-200 servidor | grep -c open'
sleep 3
bash alertas.sh
```

```salida
Guía
2
      1 10.77.13.66 | T1046 | AURORA posible exploración de puertos
      1 10.77.13.66 | T1595.003 | AURORA solicitud de archivo .env
```

`oficina` leyó un artículo cuyo nombre contiene `.env` y no disparó nada. `externo` disparó las dos reglas. Si no tienes `jq` en tu equipo, instálalo con el gestor de paquetes, igual que hiciste con `curl`.

**Ejemplo 3 · Rompe y comprueba: una regla perezosa**

`deteccion/conf/perezosa.rules`

```text
# Busca las letras ".env" en cualquier parte del tráfico
alert tcp any any -> $HOME_NET any (msg:"AURORA regla perezosa"; content:".env"; metadata:mitre_technique_id T1595.003; sid:9000009; rev:1;)
```

```bash
docker compose exec -T servidor bash -c 'pkill -x Suricata-Main; while pgrep -x Suricata-Main > /dev/null; do sleep 0.5; done; rm -f /var/log/suricata/*; suricata -D -i eth0 -k none -S /conf/perezosa.rules --set vars.address-groups.HOME_NET=10.77.13.10 -l /var/log/suricata > /dev/null 2>&1; until grep -q "Engine started" /var/log/suricata/suricata.log; do sleep 1; done'
docker compose exec -T oficina curl -s http://servidor/blog/que-es-un-.env-y-como-protegerlo
sleep 3
bash alertas.sh
```

```salida
Guía
      1 10.77.13.30 | T1595.003 | AURORA regla perezosa
```

Ahora el empleado que leía un artículo aparece como atacante. Una regla así genera decenas de avisos falsos al día, el equipo deja de mirarlos y el verdadero pasa entre ellos. Eso se llama **fatiga de alertas**.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `http.uri` | Compara solo la dirección pedida | Salta con texto de cualquier parte |
| `endswith` | Exige que termine ahí | Un artículo legítimo da alarma |
| `count` y `seconds` | Avisa solo si supera un ritmo | Una alerta por cada conexión normal |
| `type both` | Un aviso por periodo | Cientos de alertas del mismo hecho |
| `mitre_technique_id` | Nombre común de la técnica | Cada herramienta la llama distinto |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Las reglas deben cargar sin errores.
2. Ejecuta el Ejemplo 2. Solo debe aparecer `10.77.13.66`, con dos firmas.
3. Ejecuta el Ejemplo 3. Aparece `10.77.13.30`, que no hizo nada malo.

**Si no ves eso:** si no hay alertas, espera unos segundos: Suricata escribe por lotes. Si sigue vacío, mira `suricata.log` dentro del servidor y confirma que `HOME_NET` es la IP del servidor.

### Tema 2: Wazuh: correlacionar registros y mapear a ATT&CK · Avanzado · 55 min

#### Explicación

Un **SIEM** reúne registros de todas las máquinas, los convierte a un formato común y aplica reglas que **correlacionan**: unen varios hechos pequeños en uno que importa.

**Para qué sirve:** distinguir ruido de peligro. Un fallo de acceso no dice nada. Ocho fallos y luego un acceso correcto desde la misma IP merece despertar a alguien.

**Cómo se hace:** Wazuh procesa cada línea en tres fases: la lee, la **decodifica** (saca IP, usuario, dirección) y la pasa por las reglas. Cada regla tiene un nivel de 0 a 15. `wazuh-logtest` muestra ese recorrido sin esperar a que ocurra un incidente.

**Por qué funciona:** las reglas se encadenan. Una detecta el fallo suelto, otra cuenta ocho en dos minutos y otra espera una entrada correcta después. **MITRE ATT&CK** aporta el idioma: es un catálogo público de técnicas reales, y `T1110` significa fuerza bruta en cualquier empresa del mundo.

#### Ejemplos

```animacion
ciber13-wazuh
```

**Ejemplo 1 · El recorrido de una línea real**

```bash
docker compose exec -T siem bash -c 'until /var/ossec/bin/wazuh-control status | grep -q "analysisd is running"; do sleep 2; done; sleep 5'
docker compose exec -T externo bash -c 'ssh -o BatchMode=yes -o StrictHostKeyChecking=no -o LogLevel=QUIET admin@servidor true || true'
docker compose exec -T servidor grep -m1 'Invalid user admin' /var/log/auth.log | docker compose exec -T siem /var/ossec/bin/wazuh-logtest 2>&1 | grep -E 'srcip|srcuser|	id:|level|description|mitre.id'
```

```salida
	srcip: '10.77.13.66'
	srcuser: 'admin'
	id: '5710'
	level: '5'
	description: 'sshd: Attempt to login using a non-existent user'
	mitre.id: '['T1110.001', 'T1021.004']'
```

Wazuh reconoció el programa, extrajo quién y desde dónde, y le puso un nivel 5: se anota, pero no se avisa a nadie. Es la decisión correcta para un hecho aislado.

**Ejemplo 2 · Correlación: de cinco a doce**

`deteccion/siem.py`

```python
"""siem.py <registro>: pasa un registro por Wazuh y resume qué reglas saltaron, de menor a mayor gravedad."""
import re, subprocess, sys
from collections import Counter

orden = ["docker", "compose", "exec", "-T", "siem", "/var/ossec/bin/wazuh-logtest"]
r = subprocess.run(orden, stdin=open(sys.argv[1]), capture_output=True, text=True)
texto = r.stdout + r.stderr
reglas = Counter()
for bloque in texto.split("**Phase 3")[1:]:            # la fase 3 es la que evalúa reglas
    campo = lambda n: (re.search(rf"^\t{n}: '(.*)'$", bloque, re.M) or ["", "-"])[1]
    reglas[int(campo("level")), campo("id"), campo("description"), campo(r"mitre\.id")] += 1
for (nivel, numero, texto, mitre), veces in sorted(reglas.items()):
    print(f"nivel {nivel:2d} | {veces} vez/veces | {numero} | {texto} | {mitre}")
```

`deteccion/historia.py`

```python
"""Registro de PRUEBA con el formato de sshd: nueve usuarios inexistentes y luego una entrada correcta."""
from datetime import datetime, timedelta, timezone
inicio = datetime(2026, 12, 23, 22, 0, tzinfo=timezone.utc)
linea = lambda s, texto: print(f"{(inicio + timedelta(seconds=s)).isoformat()} servidor sshd[{100 + s}]: {texto}")
for i in range(9):
    linea(i, f"Invalid user cuenta{i} from 10.77.13.66 port {41000 + i}")
linea(12, "Accepted publickey for devops from 10.77.13.66 port 42000 ssh2: ED25519 SHA256:ejemplo")
```

```bash
python3 historia.py > informes/historia.log
python3 siem.py informes/historia.log
```

```salida
nivel  5 | 8 vez/veces | 5710 | sshd: Attempt to login using a non-existent user | ['T1110.001', 'T1021.004']
nivel 10 | 1 vez/veces | 5712 | sshd: brute force trying to get access to the system. Non existent user. | ['T1110']
nivel 12 | 1 vez/veces | 40112 | Multiple authentication failures followed by a success. | ['T1078', 'T1110']
```

Diez líneas, tres conclusiones. El nivel 12 es el que importa: después de tantos fallos, alguien **entró**. `T1078` significa uso de cuentas válidas, y cambia la respuesta: ya no basta con bloquear la IP, hay que revisar qué hizo esa sesión.

**Ejemplo 3 · Tu propia regla, con su excepción**

`deteccion/conf/local_rules.xml`

```xml
<group name="local,web,">
  <!-- Se apoya en 31101 (error 4xx): solo sube de nivel si buscaban archivos sensibles -->
  <rule id="100110" level="10">
    <if_sid>31101</if_sid>
    <url type="pcre2">/(\.env|backup\.zip|config\.php)$</url>
    <description>Aurora: búsqueda de archivos sensibles en la web</description>
    <mitre><id>T1595.003</id></mitre>
  </rule>
  <!-- Excepción acotada: el equipo de oficina hace una revisión autorizada -->
  <rule id="100111" level="3">
    <if_sid>100110</if_sid>
    <srcip>10.77.13.30</srcip>
    <description>Aurora: revisión web autorizada</description>
  </rule>
</group>
```

```bash
docker compose cp conf/local_rules.xml siem:/var/ossec/etc/rules/local_rules.xml > /dev/null 2>&1
docker compose exec -T siem /var/ossec/bin/wazuh-analysisd -t 2> /dev/null && echo 'reglas válidas'
docker compose exec -T oficina curl -s -o /dev/null http://servidor/backup.zip
docker compose exec -T externo curl -s -o /dev/null http://servidor/pagina-que-no-existe
docker compose exec -T servidor cat /var/log/nginx/access.log | grep '" 404 ' > informes/web.log
python3 siem.py informes/web.log
```

```salida
reglas válidas
nivel  3 | 1 vez/veces | 100111 | Aurora: revisión web autorizada | -
nivel  5 | 1 vez/veces | 31101 | Web server 400 error code. | -
nivel 10 | 1 vez/veces | 100110 | Aurora: búsqueda de archivos sensibles en la web | ['T1595.003']
```

Tres destinos para el mismo código 404: un enlace roto queda en nivel 5, la búsqueda de archivos sensibles sube a 10 y la revisión autorizada baja a 3. La excepción se registra, no se borra: si un día ese equipo es comprometido, el rastro está ahí.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| Decodificador | Saca IP, usuario y dirección | La regla no tiene qué comparar |
| `if_sid` | Construye sobre una regla existente | Repites lógica y contradices a otras |
| Nivel | Decide quién se entera | Todo es urgente, o nada lo es |
| Excepción acotada | Silencia un caso, no la regla | Apagas la detección completa |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver la regla `5710`, nivel 5, con `T1110.001`.
2. Ejecuta el Ejemplo 2. Debe aparecer la regla `40112`, nivel 12.
3. Rompe y comprueba: en `historia.py` cambia `range(9)` por `range(5)` y repite. La correlación desaparece y el acceso queda en nivel 3: el umbral decide lo que ves. Restaura el valor.

**Si no ves eso:** si `wazuh-logtest` no conecta, el motor aún arranca; espera un minuto. Si tu regla no salta, busca en la Fase 2 el campo `url`: si no está, la línea no tiene el formato de acceso web.

**Lo que este laboratorio no cubre:** aquí usas el motor de reglas real de Wazuh, sin agentes, base de búsqueda ni panel web. La instalación completa necesita al menos 8 GB de memoria y no se ejecutó para esta lección.

### Tema 3: Sigma: una regla que sirve en cualquier SIEM · Experto · 45 min

#### Explicación

Cada SIEM tiene su idioma. Si escribes tus detecciones en el de uno, cambiar de herramienta significa empezar de cero. **Sigma** es un formato neutral en YAML que se traduce a cada idioma.

**Para qué sirve:** guardar las detecciones como código: con autor, versión, pruebas y revisión, y compartirlas con otros equipos.

**Cómo se hace:** describes **qué** buscar y en qué tipo de registro. Después `sigma-cli` lo convierte a la consulta de Splunk, de Elastic o de otro sistema.

**Por qué funciona:** la lógica de una detección cambia poco; lo que cambia es la sintaxis. Al separarlas puedes probar la lógica una vez. Aquí la traducirás a SQL para ejecutarla sobre registros reales y comprobar que acierta.

#### Ejemplos

```animacion
ciber13-sigma
```

**Ejemplo 1 · Escribe la regla y tradúcela**

`deteccion/reglas/archivos_sensibles.yml`

```yaml
title: Búsqueda de archivos sensibles en el servidor web
id: 3b6c1c0e-6a55-4c0e-9a3b-0d5b7a1e1412
status: test
description: Alguien pide archivos de configuración o copias que nunca deben publicarse.
author: Laboratorio Aurora
date: 2026-12-23
logsource:
  category: webserver
detection:
  archivos:                     # qué buscar
    uri|endswith: ['/.env', '/backup.zip', '/config.php']
  revision_interna:             # qué excluir, con nombre propio para que se entienda
    ip: 10.77.13.30
  condition: archivos and not revision_interna
falsepositives:
  - Un escáner propio autorizado
level: medium
tags:
  - attack.reconnaissance
  - attack.t1595.003
```

```bash
python3 -m venv .venv && .venv/bin/pip install --quiet --disable-pip-version-check sigma-cli==4.2.0 pysigma-backend-splunk==3.3.0 pysigma-backend-elasticsearch==2.3.0 pysigma-backend-sqlite==2.3.0
for destino in splunk lucene sqlite; do echo "[$destino]"; .venv/bin/sigma convert -t $destino --without-pipeline reglas/archivos_sensibles.yml 2>/dev/null; done
```

```salida
[splunk]
(uri IN ("*/.env", "*/backup.zip", "*/config.php")) NOT ip="10.77.13.30"
[lucene]
(uri:(*\/.env OR *\/backup.zip OR *\/config.php)) AND (NOT ip:10.77.13.30)
[sqlite]
SELECT * FROM logs WHERE (uri LIKE '%/.env' ESCAPE '\' OR uri LIKE '%/backup.zip' ESCAPE '\' OR uri LIKE '%/config.php' ESCAPE '\') AND (NOT COALESCE((ip='10.77.13.30'), 0))
```

La misma detección en tres idiomas. En un SIEM de verdad se añade un `pipeline`, que cambia los nombres de los campos por los que usa ese sistema.

**Ejemplo 2 · Pruébala contra registros reales**

`deteccion/probar.py`

```python
"""probar.py <access.log> <regla.yml>: ejecuta una regla Sigma sobre un registro web real."""
import re, sqlite3, subprocess, sys

LINEA = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+) [^"]*" (\d{3})')
base = sqlite3.connect(":memory:")
base.execute("CREATE TABLE logs (ip TEXT, fecha TEXT, metodo TEXT, uri TEXT, estado INTEGER)")
filas = [m.groups() for linea in open(sys.argv[1]) if (m := LINEA.match(linea))]
base.executemany("INSERT INTO logs VALUES (?,?,?,?,?)", filas)

sql = subprocess.run([".venv/bin/sigma", "convert", "-t", "sqlite", "--without-pipeline", sys.argv[2]],
                     capture_output=True, text=True, check=True).stdout
consulta = next(l for l in sql.splitlines() if l.startswith("SELECT"))
halladas = base.execute(consulta).fetchall()
print(f"{len(filas)} peticiones, {len(halladas)} detectadas")
for ip, _, metodo, uri, estado in halladas:
    print(f"  {ip} {metodo} {uri} -> {estado}")
```

```bash
docker compose exec -T servidor cat /var/log/nginx/access.log > informes/access.log
python3 probar.py informes/access.log reglas/archivos_sensibles.yml
```

```salida
8 peticiones, 1 detectadas
  10.77.13.66 GET /.env -> 404
```

De todas las peticiones queda una. No aparecen ni el artículo del blog ni la revisión autorizada de `oficina`. Eso es lo que se exige antes de llevar una regla a producción: que acierte y que calle.

**Ejemplo 3 · Rompe y comprueba: sin la exclusión**

```bash
sed 's/ and not revision_interna//' reglas/archivos_sensibles.yml > informes/sin_exclusion.yml
python3 probar.py informes/access.log informes/sin_exclusion.yml
```

```salida
8 peticiones, 2 detectadas
  10.77.13.66 GET /.env -> 404
  10.77.13.30 GET /backup.zip -> 404
```

La revisión autorizada vuelve a aparecer como sospechosa. Con las pruebas guardadas junto a la regla, un cambio así se descubre en segundos y no en la guardia de un domingo.

| Pieza | Para qué existe | Qué pasa si falta |
|---|---|---|
| `logsource` | Dice a qué registro se aplica | La consulta corre donde no debe |
| `condition` | Combina lo buscado y lo excluido | La regla no tiene lógica |
| `falsepositives` | Avisa a quien reciba la alerta | Cada analista lo descubre solo |
| Prueba con datos reales | Demuestra que acierta y que calla | Te enteras en producción |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debes ver tres consultas con las mismas tres rutas.
2. Ejecuta el Ejemplo 2. Debe quedar solo `10.77.13.66`.
3. Ejecuta el Ejemplo 3. Debe sumarse `10.77.13.30`.

**Si no ves eso:** si `sigma` no se encuentra, usa la ruta `.venv/bin/sigma`. Si el Ejemplo 2 detecta cero, repite las peticiones del Tema 1 y vuelve a copiar `access.log`.

### Tema 4: Responder solo: Fail2ban y mapa de cobertura · Experto · 45 min

#### Explicación

Detectar a las tres de la mañana sirve de poco si nadie reacciona hasta las ocho. La **respuesta automática** ejecuta una acción acotada y reversible cuando una detección es muy confiable.

**Para qué sirve:** ganar tiempo. Fail2ban lee los registros y bloquea en el firewall, durante un rato, a quien supera un número de fallos.

**Cómo se hace:** cada `jail` une tres cosas: un filtro que reconoce el fallo, un límite (cuántos en cuánto tiempo) y una acción. Se define primero quién **nunca** se bloquea.

**Por qué funciona:** el bloqueo temporal frena lo automático y se deshace solo si hubo un error. Tiene límites: quien usa miles de IP lo evita, y una IP puede ser compartida por toda una oficina. Es una capa más, no reemplaza el acceso solo con llaves.

#### Ejemplos

```animacion
ciber13-fail2ban
```

**Ejemplo 1 · Configura y comprueba el filtro**

`deteccion/conf/aurora.local`

```text
[DEFAULT]
# Quién nunca se bloquea: el propio equipo y la oficina
ignoreip = 127.0.0.1/8 10.77.13.30
banaction = nftables[type=allports]
backend = polling

[sshd]
enabled  = true
logpath  = /var/log/auth.log
# 4 fallos en 10 minutos = 1 hora fuera
maxretry = 4
findtime = 10m
bantime  = 1h
```

```bash
docker compose exec -T servidor bash -c 'cp /conf/aurora.local /etc/fail2ban/jail.d/zz-aurora.local && fail2ban-client -t 2> /dev/null'
docker compose exec -T servidor fail2ban-regex /var/log/auth.log sshd | grep -E '^Lines:'
docker compose exec -T servidor bash -c 'mkdir -p /run/fail2ban && fail2ban-server -b > /dev/null 2>&1; until fail2ban-client ping > /dev/null 2>&1; do sleep 1; done; fail2ban-client status | tail -1'
```

```salida
OK: configuration test is successful
Lines: 3 lines, 1 ignored, 1 matched, 1 missed
`- Jail list:	sshd
```

`fail2ban-regex` prueba el filtro contra tu registro real antes de confiar en él. Si dijera 0 coincidencias, el bloqueo nunca ocurriría y nadie lo notaría.

**Ejemplo 2 · Los dos fallan; solo uno queda fuera**

`deteccion/conf/fallar.sh`

```bash
#!/bin/bash
# Seis entradas con usuarios que no existen
for i in 1 2 3 4 5 6; do
  ssh -o BatchMode=yes -o StrictHostKeyChecking=no -o LogLevel=QUIET -o ConnectTimeout=3 "error$i@servidor" true
done
exit 0
```

```bash
docker compose exec -T oficina bash /conf/fallar.sh
docker compose exec -T externo bash /conf/fallar.sh
sleep 4
docker compose exec -T servidor fail2ban-client get sshd banip
for quien in oficina externo; do echo "$quien -> $(docker compose exec -T $quien curl -s -m 3 -o /dev/null -w 'HTTP %{http_code}' http://servidor/)"; done
```

```salida
10.77.13.66
oficina -> HTTP 200
externo -> HTTP 000
```

`HTTP 000` significa que no hubo conexión: `externo` quedó fuera de todos los puertos, también de la web. `oficina` cometió los mismos fallos y sigue trabajando, porque está en `ignoreip`.

**Ejemplo 3 · Deshacer y dejar constancia**

```bash
docker compose exec -T servidor fail2ban-client set sshd unbanip 10.77.13.66
docker compose exec -T externo curl -s -m 3 -o /dev/null -w 'externo -> HTTP %{http_code}\n' http://servidor/
docker compose exec -T servidor grep -oE '(Ban|Unban) .*' /var/log/fail2ban.log
```

```salida
1
externo -> HTTP 200
Ban 10.77.13.66
Unban 10.77.13.66
```

Toda respuesta automática necesita una forma rápida de deshacerse y un registro de lo que hizo.

Con lo construido ya puedes dibujar tu **mapa de cobertura**, que dice con honestidad qué ves y qué no:

| Técnica ATT&CK | Con qué la detectas | Dónde sigues ciego |
|---|---|---|
| **T1046** Exploración de puertos | Suricata, regla 9000002 | Exploración muy lenta |
| **T1595.003** Búsqueda de archivos | Suricata, Wazuh y Sigma | Rutas que no están en la lista |
| **T1110** Fuerza bruta | Wazuh 5712 y Fail2ban | Un intento por IP desde miles de IP |
| **T1078** Cuentas válidas | Wazuh 40112 | Entrar a la primera con una clave robada |
| **T1059** Ejecución de comandos | Nada todavía | Falta registrar los programas que se ejecutan |

#### Comprueba que funciona

1. Ejecuta el Ejemplo 1. Debe haber coincidencias en el filtro y la lista de `jail` debe decir `sshd`.
2. Ejecuta el Ejemplo 2. Solo `externo` debe quedar bloqueado.
3. Rompe y comprueba: quita `10.77.13.30` de `ignoreip`, corre `fail2ban-client reload` en el servidor y repite. Bloqueas a tu propia oficina: por eso la lista de excepciones se escribe primero. Restaura el valor.
4. Al terminar, apaga todo con `docker compose down`.

**Si no ves eso:** si el bloqueo no ocurre, revisa `/var/log/fail2ban.log`. Si aparece un error de `nftables`, falta `cap_add: [NET_ADMIN]` en `compose.yaml`.

**Para ir más allá:** [Reglas de Suricata](https://docs.suricata.io/en/latest/rules/index.html) · [Reglas de Wazuh](https://documentation.wazuh.com/current/user-manual/ruleset/index.html) · [Sigma](https://sigmahq.io/docs/) · [MITRE ATT&CK](https://attack.mitre.org/) · [Fail2ban](https://github.com/fail2ban/fail2ban)

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: cy13-mitre
pregunta: ¿Qué marco cataloga tácticas y técnicas reales de adversarios para orientar la detección?
opciones:
- OWASP Top 10
- [x] MITRE ATT&CK
- La lista CVE
- Un IDS
pista: Mapea lo que hace el atacante por fases.
paso: OWASP cubre fallos web y CVE identifica vulnerabilidades concretas.
paso: MITRE ATT&CK organiza tácticas y técnicas observadas en ataques reales.
```

```practica
id: cy13-correlacion
pregunta: Ocho fallos de acceso y luego una entrada correcta desde la misma IP. ¿Qué haces primero?
opciones:
- Nada, porque al final entró bien
- Solo bloquear la IP
- [x] Revisar qué hizo esa sesión y tratar la cuenta como comprometida
- Bajar el nivel de la regla
pista: El problema ya no es el intento, es el acceso.
paso: Los fallos previos sugieren que alguien adivinó o probó credenciales.
paso: Si entró, bloquear la IP no deshace lo que ya hizo.
```

```practica
id: cy13-falsa-alarma
pregunta: Un equipo autorizado dispara una regla cada semana. ¿Cuál es el mejor ajuste?
opciones:
- Borrar la regla
- Ignorar todas las alertas web
- [x] Añadir una excepción solo para ese equipo y seguir registrándola
- Subir el nivel a 15
pista: Silencia el caso, no la detección.
paso: Borrar la regla deja sin vigilancia al resto.
paso: Una excepción acotada quita el ruido y conserva el rastro.
```
