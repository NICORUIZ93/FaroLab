# Módulo 13: Detección moderna: IDS, SIEM, reglas de correlación y MITRE ATT&CK
**Vienes de:** [Módulo 12: Logs y telemetría (Blue Team): el diario del sistema Linux y Windows](/curso/ciberseguridad/12).

**Sigues con:** [Módulo 14: Hardening, defensa en profundidad, Zero Trust y auditoría con Lynis](/curso/ciberseguridad/14).

## Objetivos de aprendizaje
- Diferenciar IDS pasivo, IPS activo y SIEM centralizado (Suricata, Wazuh, ELK).
- Mapear comportamientos de ataque al catálogo estándar **MITRE ATT&CK** (`T1046`, `T1110`, `T1190`, `T1059`).
- Construir un correlador de reglas de detección y comprender el bloqueo automático con Fail2ban.

## Aprende construyendo

### Tema 1: IDS vs IPS vs SIEM, reglas Sigma y lenguaje común MITRE ATT&CK · Avanzado · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Si cada alerta se describe de forma libre y sin correlación, el equipo SOC sufre fatiga de alertas y deja pasar un ataque real entre miles de avisos.

**Modelo mental:** Un **IDS** es el vigilante que avisa cuando ve algo raro en el tráfico; un **IPS** además cierra la puerta; el **SIEM** es la sala de control que cruza cámaras, puertas y alarmas en una sola pantalla; **MITRE ATT&CK** es el diccionario universal de técnicas enemigas.

#### Cómo funciona

Correlacionar significa unir eventos separados en el tiempo: 1 fallo SSH no es nada, pero 20 fallos seguidos de 1 éxito y la creación de un usuario nuevo en 60 segundos es una alerta crítica. Mapear cada regla a MITRE ATT&CK (`T1046` Network Service Discovery, `T1110` Brute Force, `T1059` Command Interpreter) permite medir qué partes de la matriz tienes cubiertas y dónde estás ciego.

```mermaid
flowchart LR
  E1["Host Linux / Windows"] --> SIEM["SIEM (Wazuh / ELK)"]
  E2["Red (Suricata IDS)"] --> SIEM
  E3["Firewall / WAF"] --> SIEM
  SIEM --> Rules["Reglas de correlación (Sigma + MITRE ATT&CK)"]
  Rules --> Resp["Alerta SOC + Bloqueo (Fail2ban / SOAR)"]
```

| Técnica MITRE ATT&CK | Táctica | Señal en telemetría |
|---|---|---|
| **T1046** Network Service Discovery | Discovery | Múltiples SYN a puertos distintos en segundos |
| **T1110** Brute Force | Credential Access | Ráfaga de Event ID 4625 o `Failed password` |
| **T1190** Exploit Public-Facing App | Initial Access | Payloads SQLi/RCE y picos de HTTP 500 |
| **T1059** Command & Scripting Interpreter | Execution | Servidor web lanzando `/bin/sh` o `powershell` |

> **Trampa común:** Medir el éxito de un SOC por "cuántas alertas genera" en lugar de cuántas alertas son precisas, accionables y resueltas a tiempo.

#### Conceptos clave
- **SIEM:** Security Information and Event Management: plataforma que recopila, normaliza y correlaciona logs de toda la organización.
- **MITRE ATT&CK:** Base de conocimiento pública de tácticas y técnicas reales usadas por adversarios, estándar en Red y Blue Team.

#### Míralo en vivo

```animacion
ciber13-siem
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea un mini motor de correlación SIEM mapeado a MITRE ATT&CK en `src/correlador_siem.py`:**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > src/correlador_siem.py
eventos = [
    {"src": "198.51.100.42", "tipo": "http_404", "ruta": "/.env"},
    {"src": "198.51.100.42", "tipo": "http_500", "ruta": "/api/ping?host=127.0.0.1;id"},
    {"src": "198.51.100.42", "tipo": "proc_spawn", "cmd": "www-data -> /bin/sh"},
]

reglas = [
    ("T1595", "Enumeración de archivos sensibles", lambda e: e["tipo"] == "http_404" and ".env" in e.get("ruta", "")),
    ("T1190", "Posible inyección en app pública", lambda e: ";" in e.get("ruta", "")),
    ("T1059", "Webserver invocando shell", lambda e: e["tipo"] == "proc_spawn" and "/bin/sh" in e.get("cmd", "")),
]

alertas = []
for ev in eventos:
    for tid, desc, cond in reglas:
        if cond(ev):
            alertas.append((tid, ev["src"], desc))
            print(f"[SIEM ALERTA] {tid} | IP={ev['src']} | {desc}")

if len(alertas) >= 3:
    print(">>> CORRELACIÓN CRÍTICA: cadena completa Recon -> Exploit -> Shell detectada.")
EOF
python3 src/correlador_siem.py
```

#### Ejercicio verificable 1

Ejecuta `python3 src/correlador_siem.py`. ¿Qué tres códigos MITRE ATT&CK se encadenan para disparar la correlación crítica?

**Respuesta esperada:** `T1595` (escaneo de `.env`), `T1190` (inyección en aplicación pública) y `T1059` (proceso web invocando `/bin/sh`).

</details>

### Tema 2: Ejercicios prácticos Red Team / Blue Team · Aplicación · 25 min

## Bibliografía recomendada para profundizar
- **Hackear al hacker** — Roger Grimes (Mentalidad defensiva y detección continua).
- **Ciberseguridad — Curso práctico** — Cap. 7 (SOC, SIEM y correlación de alertas).

## Práctica rápida

Comprueba lo esencial de este capítulo:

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
