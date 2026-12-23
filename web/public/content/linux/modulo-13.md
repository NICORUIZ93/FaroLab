# Módulo 13: Proyecto final master Linux: suite operativa completa de administración de servidor

**Vienes de:** [Módulo 12: Control de acceso obligatorio: SELinux y AppArmor](/curso/linux/12).

## Aprende construyendo

### Tema 1: Construir el tablero operativo maestro scripts/23_ops_master.sh · Avanzado · 60 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- reutilizar los scripts reales creados en módulos anteriores: Cero duplicación y cero archivos fantasma
- generar un resumen claro listo para cron o `systemd timer`: Salida estructurada y fácil de leer
- ejecutar y comprobar código de salida `0`: Verificación end-to-end real

**Problema real:** Tener 15 comandos sueltos en notas personales hace que las comprobaciones diarias no se ejecuten de forma consistente.

**Modelo mental:** Tu script maestro ejecuta las 4 puertas operativas en cadena y devuelve `0` únicamente si todo el sistema está sano.

#### Cómo funciona

```mermaid
flowchart LR
  M["23_ops_master.sh"] --> A["1. Reporte inventario (awk)"] --> B["2. Errores en logs (grep)"] --> C["3. Backup + SHA-256"] --> D["4. Auditoría permisos"]
```

1. **Reutilizar los scripts reales creados en módulos anteriores:** Cero duplicación y cero archivos fantasma.
2. **Generar un resumen claro listo para cron o `systemd timer`:** Salida estructurada y fácil de leer.
3. **Ejecutar y comprobar código de salida `0`:** Verificación end-to-end real.

#### Conceptos clave
- **Orquestación operativa:** Script maestro que encadena validaciones, reportes y respaldos fallando rápido si alguna etapa se rompe.
- **Idempotencia operativa:** Propiedad de un script que puede ejecutarse repetidamente sin corromper datos ni duplicar efectos.

#### Míralo en vivo

```animacion
lx12-opsmaster
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/23_ops_master.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
echo "=== AUDITORIA OPERATIVA TIENDA AURORA SYS ==="
bash scripts/07_awk_inventario.sh
echo "Errores en logs: $(grep -c "ERROR" logs/aurora.log || true)"
bash scripts/13_backup_checksum.sh
bash scripts/22_auditoria_permisos.sh
echo "=== ESTADO FINAL: TODO EN VERDE ==="
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/23_ops_master.sh
```

Cada línea invoca herramientas reales que construiste paso a paso en tu carpeta viva `~/labs/linux/aurora-sys`.

**Salida esperada:**
```text
=== AUDITORIA OPERATIVA TIENDA AURORA SYS ===
Unidades: 85 | Valor total: $2522.70
Errores en logs: 2
backups/aurora.tar.gz: OK
Permisos de secretos auditados: OK
=== ESTADO FINAL: TODO EN VERDE ===
```

> **Trampa común:** Tragarse errores con `|| true` en pasos críticos como el backup o la auditoría de permisos.

**Si algo falla:**
- **Si falla un paso:** Gracias a `set -euo pipefail`, el script se detiene inmediatamente y devuelve código distinto de `0` para que tu alerta te avise.

#### Ejercicio verificable 1
¿Por qué `scripts/23_ops_master.sh` usa `|| true` al contar errores con `grep -c`, pero NO lo usa en el paso del backup ni en la auditoría de permisos?

**Respuesta esperada:** Porque 0 errores en logs es un resultado válido (donde grep devuelve 1), mientras que un fallo en backup o permisos sí debe abortar y alertar

</details>

### Tema 2: Documentación operativa (Runbook) y verificación de portafolio · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- documentar la arquitectura de carpetas (`datos/`, `logs/`, `scripts/`, `systemd/`, `backups/`, `docs/`): Mapa inmediato del proyecto
- incluir el comando de verificación única (`bash scripts/23_ops_master.sh`): Reproducible al instante
- revisar el árbol completo con `find . -maxdepth 2 | sort`: Confirmas que todo está ordenado y limpio

**Problema real:** Solo una persona sabe cómo operar el servidor y el equipo se paraliza cuando no está disponible.

**Modelo mental:** El `README.md` de `aurora-sys` documenta la estructura de carpetas, los servicios `systemd`, el firewall y el comando único de auditoría.

#### Cómo funciona

```mermaid
flowchart LR
  Sys["~/labs/linux/aurora-sys"] --> Doc["README.md (Runbook completo)"]
```

1. **Documentar la arquitectura de carpetas (`datos/`, `logs/`, `scripts/`, `systemd/`, `backups/`, `docs/`):** Mapa inmediato del proyecto.
2. **Incluir el comando de verificación única (`bash scripts/23_ops_master.sh`):** Reproducible al instante.
3. **Revisar el árbol completo con `find . -maxdepth 2 | sort`:** Confirmas que todo está ordenado y limpio.

#### Conceptos clave
- **Runbook:** Manual operativo corto y ejecutable para tareas rutinarias y respuesta a incidentes.
- **Mantenibilidad operativa:** Capacidad de cualquier miembro del equipo para diagnosticar y operar un servidor sin conocimiento tribal oculto.

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `README.md`:

```markdown
# Tienda Aurora Sys — Linux de Cero a Master
- **Auditoría completa:** `bash scripts/23_ops_master.sh`
- **Servicios y automatización:** `systemd/aurora-api.service` y `systemd/aurora-backup.timer`
- **Guías de operación y hardening:** carpeta `docs/`
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
test -f README.md && bash scripts/23_ops_master.sh
```

Cierras el curso con un proyecto operativo real, probado y 100 % reproducible.

**Salida esperada:**
```text
=== ESTADO FINAL: TODO EN VERDE ===
```

> **Trampa común:** Dejar secretos reales (`datos/secreto.env`) si subes este proyecto a un repositorio público: exclúyelo siempre en `.gitignore`.

**Si algo falla:**
- **Siguientes cursos recomendados:** [Docker](/curso/docker/0), [Kubernetes](/curso/kubernetes/0) y Seguridad.

#### Ejercicio verificable 2
¿Qué elementos clave debe incluir un Runbook operativo profesional de Linux?

**Respuesta esperada:** Estructura del sistema, comandos de diagnóstico rápido, verificación de backups, recuperación de servicios y pasos ante incidentes comunes

</details>

### Tema 3: Simulacro final de incidente: diagnóstico en 60 segundos · Avanzado · 45 min

<details open>
<summary><strong>Capa 1 — Lectura</strong></summary>

#### Objetivos
Al terminar este tema sabrás:
- aplicar el orden de triaje sin reiniciar a ciegas: Conservas evidencia para arreglar la causa raíz
- ejecutar un resumen rápido de estado de `aurora-sys`: Verificación final limpia
- celebrar el salto real de principiante absoluto a administrador linux completo: Listo para producción

**Problema real:** Ante un incidente, el nerviosismo lleva a reiniciar el servidor a ciegas destruyendo la evidencia del problema.

**Modelo mental:** Antes de reiniciar, recolecta en 30 segundos: estado del servicio (`systemctl status`), últimos errores (`journalctl -n 50`), disco/RAM (`df -h`, `free -h`) y puertos (`ss -tulpn`).

#### Cómo funciona

```mermaid
flowchart LR
  A["1. Logs (grep / journalctl)"] --> B["2. Recursos (df -h / free -h)"] --> C["3. Red (ss / curl)"] --> D["4. Mitigar + Postmortem"]
```

1. **Aplicar el orden de triaje sin reiniciar a ciegas:** Conservas evidencia para arreglar la causa raíz.
2. **Ejecutar un resumen rápido de estado de `aurora-sys`:** Verificación final limpia.
3. **Celebrar el salto real de principiante absoluto a administrador Linux completo:** Listo para producción.

#### Conceptos clave
- **Triaje (Triage):** Evaluación rápida y ordenada de síntomas para aislar la causa de un incidente y priorizar la mitigación.
- **Causa raíz:** Origen subyacente real de un fallo que debe corregirse para evitar que vuelva a ocurrir.

#### Míralo en vivo

```animacion
lx12-triaje
```

</details>

<details>
<summary><strong>Capa 2 — Construcción</strong></summary>

#### Implementación paso a paso

Asegúrate de estar dentro de `~/labs/linux/aurora-sys` y crea o actualiza `scripts/24_triaje_rapido.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
echo "1) Ultimos errores:" && grep "ERROR" logs/aurora.log | tail -n 2
echo "2) Disco disponible:" && df -h . | tail -n 1
echo "3) Carga del sistema:" && uptime
```

Ejecuta en tu terminal dentro de `~/labs/linux/aurora-sys`:

```bash
bash scripts/24_triaje_rapido.sh
```

En menos de 1 segundo obtienes los 3 datos críticos de cualquier incidente en un servidor Linux.

**Salida esperada:**
```text
1) Ultimos errores + 2) Disco disponible + 3) Carga del sistema
```

**Trampa común:** Reiniciar el servidor de inmediato ante un fallo sin mirar ni guardar antes los logs y métricas: el problema volverá a pasar sin que sepas por qué.

**Si algo falla:**
- **Nota:** Si el incidente impacta usuarios gravemente, captura un volcado rápido de logs (5 segundos) y luego mitiga/reinicia para restaurar servicio cuanto antes.

#### Ejercicio verificable 3
¿Por qué no conviene reiniciar un servidor a ciegas antes de capturar logs y revisar disco/RAM/kernel (`dmesg`)?

**Respuesta esperada:** Porque al reiniciar se pierde evidencia en memoria y procesos activos necesaria para descubrir y corregir la causa raíz

</details>

#### Detecta el error
Un script ejecuta `chmod 777 config.env` para 'que funcione rápido', exponiendo secretos de lectura/escritura a cualquier usuario del sistema.

## Práctica rápida

Comprueba lo esencial de este capítulo:

```practica
id: linux13-top
pregunta: ¿Qué comando muestra los procesos y el uso de CPU/RAM en tiempo real?
opciones:
- ls
- [x] top
- cat
- grep
pista: Se actualiza solo hasta que pulsas q.
paso: ls lista archivos y cat muestra contenido.
paso: top (o htop) muestra procesos y recursos en vivo.
```
