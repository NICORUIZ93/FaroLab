# Módulo 17: Respuesta a incidentes, informática forense y Capstone Purple Team
**Vienes de:** [Módulo 16: Seguridad en la nube y en contenedores](/curso/ciberseguridad/16).

## Objetivos de aprendizaje
- Ejecutar las 6 fases PICERL de respuesta a incidentes evitando el error fatal de apagar la máquina comprometida.
- Preservar evidencias digitales con integridad verificable (hashes SHA-256 y cadena de custodia).
- Completar el Capstone Purple Team uniendo ataque controlado, detección SOC, contención y reporte.

## Aprende construyendo

### Tema 1: Respuesta a incidentes (PICERL), preservación forense y Capstone Purple Team · Experto · 60 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

**Problema real:** Cuando salta una intrusión real, el instinto de pánico es reiniciar o apagar el servidor: al hacerlo se destruye la memoria RAM (procesos ocultos, claves, conexiones activas) y se arruina la investigación.

**Modelo mental:** Ante una escena del crimen no pasas la escoba ni apagas las cámaras: **acordonas el área** (aislar de la red), **fotografías y sellas pruebas** (volcado + hash SHA-256) y solo después limpias y reconstruyes.

#### Cómo funciona

La respuesta a incidentes sigue el ciclo **PICERL**: **P**reparación → **I**dentificación → **C**ontención (aislar de red sin apagar) → **E**rradicación → **R**ecuperación → **L**ecciones aprendidas. En informática forense rige una regla sagrada: **preserva antes de analizar** (trabaja siempre sobre copias, nunca sobre el original) y firma cada artefacto con su hash SHA-256 dentro de una **cadena de custodia** (qué, quién, cuándo y dónde).

```mermaid
flowchart LR
  P["1. Preparación"] --> I["2. Identificación"]
  I --> C["3. Contención (aislar red, NO apagar)"]
  C --> E["4. Erradicación + Forense SHA-256"]
  E --> R["5. Recuperación verificada"]
  R --> L["6. Lecciones aprendidas"]
```

> **Trampa común:** Limpiar el malware sin cerrar la vulnerabilidad inicial que permitió la entrada: el atacante volverá a entrar en horas.

#### Conceptos clave
- **Cadena de custodia:** Registro cronológico verificable de quién recolectó, custodió y analizó cada evidencia digital, respaldado por hashes criptográficos.
- **Purple Team:** Colaboración directa entre Red Team y Blue Team donde cada ataque controlado mejora de inmediato las reglas de detección y hardening.

#### Míralo en vivo

```animacion
ciber15-capstone
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

**Paso 1 — Ejecuta tu Capstone Purple Team verificable en `scripts/capstone_purple_team.py` (genera paquete forense + manifiesto SHA-256 + verificación completa del portafolio):**
```bash
cd ~/labs/ciberseguridad/aurora-cyber
cat << 'EOF' > scripts/capstone_purple_team.py
import hashlib, json, os
from datetime import datetime, timezone

artefactos = [
    "docs/reglas-de-combate.md",
    "docs/informe-pentest.md",
    "docs/sshd_config.demo",
    "logs/auth_sample.log",
]

manifiesto = {
    "proyecto": "Aurora Cyber — Capstone Purple Team",
    "timestamp_utc": datetime.now(timezone.utc).isoformat(),
    "evidencias": []
}

for ruta in artefactos:
    if os.path.isfile(ruta):
        data = open(ruta, "rb").read()
        digest = hashlib.sha256(data).hexdigest()
        manifiesto["evidencias"].append({"archivo": ruta, "bytes": len(data), "sha256": digest})
        print(f"[PRESERVADO] {ruta:28s} | SHA-256: {digest[:20]}...")
    else:
        print(f"[PENDIENTE]  {ruta} (créalo ejecutando su módulo correspondiente)")

os.makedirs("evidencias", exist_ok=True)
out = "evidencias/cadena-de-custodia.json"
with open(out, "w", encoding="utf-8") as f:
    json.dump(manifiesto, f, indent=2, ensure_ascii=False)
print(f"\nManifiesto forense generado en {out} ({len(manifiesto['evidencias'])} evidencias selladas).")
EOF
python3 scripts/capstone_purple_team.py
```

#### Ejercicio verificable 1

Ejecuta `python3 scripts/capstone_purple_team.py` y verifica `evidencias/cadena-de-custodia.json`. ¿Qué dos datos clave de cada evidencia garantiza este manifiesto?

**Respuesta esperada:** Garantiza la **marca de tiempo UTC** de recolección y la **huella criptográfica SHA-256** que demuestra que ningún archivo fue alterado tras su preservación.

</details>

### Tema 2: Ejercicios prácticos Red Team / Blue Team · Aplicación · 25 min

## Bibliografía recomendada para profundizar
- **Informática Forense** — Ortiz, Cap. 1–4 (Cadena de custodia, preservación de memoria volátil y análisis forense).
- **Análisis de Firmware en Dispositivos Industriales** — INCIBE-CERT (Metodología de análisis técnico y evidencias).

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: cy17-volatilidad
pregunta: Al recolectar evidencia en respuesta a incidentes, ¿en qué orden se captura?
opciones:
- Primero el disco, luego la RAM
- [x] Según el orden de volatilidad: primero lo más volátil (RAM) antes que el disco
- Solo se captura el disco
- En cualquier orden, da igual
pista: Lo que se pierde al apagar va primero.
paso: La RAM desaparece al apagar el equipo; el disco persiste.
paso: Se sigue el orden de volatilidad: memoria y conexiones antes que el disco.
```
