# Módulo 14: Hardening, defensa en profundidad, Zero Trust y auditoría con Lynis
**Vienes de:** [Módulo 13: Detección moderna: IDS, SIEM, reglas de correlación y MITRE ATT&CK](/curso/ciberseguridad/13).

**Sigues con:** [Módulo 15: OWASP Top 10 en profundidad](/curso/ciberseguridad/15).

## Objetivos de aprendizaje
- Aplicar el principio de superficie mínima de ataque: inventario, cierre de puertos y hardening de SSH.
- Conocer la auditoría automática de línea base con **Lynis** y el marco **NIST CSF 2.0** (6 funciones).
- Diseñar controles de defensa en profundidad y principios de arquitectura **Zero Trust**.

## Aprende construyendo

### Tema 1: Superficie mínima, hardening SSH/UFW, Lynis, Zero Trust y NIST CSF 2.0 · Experto · 50 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Un servidor recién instalado trae configuraciones pensadas para comodidad, no para seguridad: login root por contraseña, puertos abiertos y actualizaciones manuales.

**Modelo mental:** **Defensa en profundidad** son las capas de un castillo (foso, muralla, guardia, bóveda). **Zero Trust** añade una regla moderna: *"nunca confíes por estar dentro de la red; verifica cada identidad y cada petición"*.

#### Cómo funciona

El marco **NIST CSF 2.0** organiza tu programa defensivo en seis funciones: **Gobernar (Govern), Identificar, Proteger, Detectar, Responder y Recuperar**. En Linux, cinco medidas dan el 80 % de la protección real: 1) llaves SSH Ed25519 + `PermitRootLogin no` + `PasswordAuthentication no`, 2) firewall por defecto denegar (`ufw default deny incoming`), 3) actualizaciones automáticas de seguridad, 4) mínimo privilegio y 5) auditoría continua con **Lynis** (`sudo lynis audit system`).

```mermaid
flowchart LR
  G["Govern"] --> ID["Identify"]
  ID --> PR["Protect (Hardening + Zero Trust)"]
  PR --> DE["Detect (SIEM / IDS)"]
  DE --> RS["Respond (PICERL)"]
  RS --> RC["Recover (Backups 3-2-1)"]
```

| Directriz `sshd_config` | Valor inseguro | Valor endurecido |
|---|---|---|
| `PermitRootLogin` | `yes` | `no` |
| `PasswordAuthentication` | `yes` | `no` (solo llaves Ed25519) |
| `MaxAuthTries` | `6` | `3` |
| `AllowUsers` | (todos) | Lista explícita (ej. `devops`) |

> **Trampa común:** Pensar que un firewall perimetral basta: si un atacante entra por phishing a un equipo interno, sin segmentación ni Zero Trust se mueve lateralmente sin freno.

#### Conceptos clave
- **Hardening (Bastionado):** Proceso de reducir la superficie de ataque eliminando servicios innecesarios y endureciendo configuraciones.
- **Zero Trust:** Arquitectura que elimina la confianza implícita por ubicación de red y autentica/autoriza cada solicitud.

#### Míralo en vivo

```animacion
ciber14-hardening
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Crea un archivo `docs/sshd_config.demo` y un auditor de línea base estilo Lynis en `src/audit_hardening_ssh.py`:**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > docs/sshd_config.demo
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
EOF

cat << 'EOF' > src/audit_hardening_ssh.py
esperado = {
    "PermitRootLogin": "no",
    "PasswordAuthentication": "no",
    "PubkeyAuthentication": "yes",
    "MaxAuthTries": "3",
}
actual = {}
with open("docs/sshd_config.demo", encoding="utf-8") as f:
    for line in f:
        s = line.strip()
        if s and not s.startswith("#"):
            k, v = s.split(None, 1)
            actual[k] = v

puntos = 0
for k, v in esperado.items():
    ok = actual.get(k) == v
    puntos += 25 if ok else 0
    print(f"[{'PASS' if ok else 'FAIL'}] {k} = {actual.get(k)} (esperado: {v})")
print(f"Puntuación de línea base SSH: {puntos}/100")
EOF
python3 src/audit_hardening_ssh.py
```

#### Ejercicio verificable 1

Ejecuta `python3 src/audit_hardening_ssh.py` y verifica la puntuación. ¿Qué seis funciones definen el marco NIST CSF 2.0?

**Respuesta esperada:** La puntuación debe ser `100/100`. Las seis funciones de NIST CSF 2.0 son: **Gobernar, Identificar, Proteger, Detectar, Responder y Recuperar**.

</details>

### Tema 2: Ejercicios prácticos Red Team / Blue Team · Aplicación · 25 min

## Bibliografía recomendada para profundizar
- **Ciberseguridad — Curso práctico** — Cap. 8 (Bastionado de sistemas Linux y redes).
- **El Libro Blanco del Hacker (2ª ed.)** — Pablo Gutiérrez Salazar, Cap. 9 (Hardening y defensa en profundidad).

## Práctica rápida

Comprueba lo esencial de este capítulo:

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
