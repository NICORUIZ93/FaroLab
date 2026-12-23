# Módulo 12: Logs y telemetría (Blue Team): el diario del sistema Linux y Windows
**Vienes de:** [Módulo 11: Informe profesional de pentest y comunicación de hallazgos](/curso/ciberseguridad/11).

**Sigues con:** [Módulo 13: Detección moderna: IDS, SIEM, reglas de correlación y MITRE ATT&CK](/curso/ciberseguridad/13).

## Objetivos de aprendizaje
- Ubicar los registros críticos en Linux (`/var/log/auth.log`, `journalctl`, nginx) y Windows (Event IDs 4624, 4625, 4688).
- Usar tuberías UNIX (`grep`, `awk`, `sort`, `uniq -c`) y Python para cazar fuerza bruta y escaneos 404.
- Resolver la misión de caza de logs SOC en el laboratorio interactivo.

## Aprende construyendo

### Tema 1: Dónde viven los logs, Event IDs clave y caza de ataques con tuberías · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Un atacante puede estar probando miles de contraseñas SSH o buscando archivos `.env` durante días y nadie se entera si nadie revisa ni agrega los logs.

**Modelo mental:** Los logs son las **cámaras de seguridad y bitácora de portería** del edificio: sin ellos estás ciego; con ellos y un buen filtro, el atacante deja huellas en cada paso.

#### Cómo funciona

En Linux, los accesos y fallos SSH se registran en `/var/log/auth.log` (Debian/Ubuntu) o `/var/log/secure` (RHEL) y `journalctl -u ssh`. En Windows Security Log, memoriza tres IDs de oro: **4624** (login exitoso), **4625** (login fallido) y **4688** (creación de proceso). Encadenando `grep | awk | sort | uniq -c | sort -rn` detectas fuerza bruta en una sola línea.

```mermaid
flowchart LR
  Logs["auth.log / access.log / Win Event"] --> Pipe["Filtro: grep + sort + uniq -c"]
  Pipe --> Alert["IP 203.0.113.77 -> 847 fallos SSH"]
  Alert --> Action["Bloquear IP + Revisar cuentas"]
```

| Fuente | Ubicación / ID | Qué ataque revela |
|---|---|---|
| Linux SSH | `/var/log/auth.log` (`Failed password`) | Fuerza bruta SSH (MITRE T1110) |
| Nginx / Apache | `/var/log/nginx/access.log` (ráfagas `404`) | Enumeración de directorios (`.env`, `/admin`) |
| Windows Security | **Event ID 4625** | Intentos fallidos de inicio de sesión |
| Windows Security | **Event ID 4688** | Ejecución sospechosa de PowerShell/cmd |

[Laboratorio visual interactivo: Misión Cazador de Logs SOC (Pestaña 3)](/visuals/temas/ciberseguridad/pentest-soc-lab.html)

> **Trampa común:** Tener servidores en zonas horarias distintas sin NTP: hace casi imposible reconstruir la línea temporal exacta de una intrusión.

#### Conceptos clave
- **Event ID 4625:** Código del registro de seguridad de Windows que registra un intento fallido de inicio de sesión.
- **NTP:** Network Time Protocol; sincroniza los relojes de todos los servidores para correlacionar logs con precisión.

#### Míralo en vivo

```animacion
ciber12-logs
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea un archivo de logs de práctica `logs/auth_sample.log` y tu detector `src/cazar_logs_soc.py`:**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > logs/auth_sample.log
Dec 06 09:01:01 srv sshd[101]: Failed password for root from 203.0.113.77 port 51001
Dec 06 09:01:02 srv sshd[102]: Failed password for root from 203.0.113.77 port 51002
Dec 06 09:01:03 srv sshd[103]: Failed password for admin from 203.0.113.77 port 51003
Dec 06 09:01:04 srv sshd[104]: Failed password for root from 203.0.113.77 port 51004
Dec 06 09:01:05 srv sshd[105]: Failed password for root from 203.0.113.77 port 51005
Dec 06 09:01:12 srv sshd[106]: Accepted publickey for devops from 10.0.0.12 port 49210
EOF

cat << 'EOF' > src/cazar_logs_soc.py
import re
from collections import Counter

umbral = 5
ip_re = re.compile(r"Failed password .* from ([0-9.]+)")
conteo = Counter()

with open("logs/auth_sample.log", encoding="utf-8") as f:
    for linea in f:
        m = ip_re.search(linea)
        if m:
            conteo[m.group(1)] += 1

for ip, total in conteo.most_common():
    estado = "ALERTA FUERZA BRUTA (T1110)" if total >= umbral else "bajo umbral"
    print(f"IP {ip:15s} -> {total} fallos | {estado}")
EOF
python3 src/cazar_logs_soc.py
```

#### Ejercicio verificable 1

Ejecuta `python3 src/cazar_logs_soc.py`. ¿Qué IP dispara la alerta `T1110` y qué comando de tubería Bash produciría el mismo conteo?

**Respuesta esperada:** La IP `203.0.113.77` con 5 fallos. En Bash: `grep "Failed password" logs/auth_sample.log | grep -oE "[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+" | sort | uniq -c | sort -rn`.

</details>

### Tema 2: Ejercicios prácticos Red Team / Blue Team · Aplicación · 25 min

## Bibliografía recomendada para profundizar
- **Informática Forense** — Ortiz, Cap. 3 (Análisis de registros de eventos y auditoría).
- **Ciberseguridad — Curso práctico** — Cap. 6 (Monitorización y análisis de logs).

## Práctica rápida

Comprueba lo esencial de este capítulo:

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
