# Módulo 20: Proyecto final: `reparto-ms` en producción y prueba de caos

**Objetivo:** integrar toda la arquitectura de **`reparto-ms`** en un despliegue reproducible (`compose.yaml`), publicar **únicamente** `gateway-service` (`:8080`) al tráfico externo, verificar de punta a punta en caliente **Outbox, Idempotencia, Saga y Expand**, ejecutar una **prueba de caos real** deteniendo un servicio para validar caída y recuperación, y completar la auditoría final de portafolio.

**Vienes de:** [Módulo 19: Capa anticorrupción (ACL): aislar sistemas externos](/curso/spring-microservices/19).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

A lo largo de este curso construiste pieza por pieza una arquitectura de microservicios real en Java 25 y Spring Boot 4.2: bases de datos aisladas, descubrimiento y API Gateway, resiliencia con Resilience4j, seguridad Zero-Trust con JWT/mTLS, observabilidad (`traceparent`, métricas acotadas y logs ECS), Outbox + CDC, consumidores idempotentes, Sagas compensatorias, contratos evolutivos, ADRs, ArchUnit, FinOps y Strangler Fig.

En este capítulo final unimos todas las piezas de `reparto-ms` y sometemos el sistema completo a una verificación automatizada en caliente más una prueba real de caída controlada.

#### Ejemplos

**Recorrido interactivo — mapa completo del proyecto final `reparto-ms`:**

```animacion
ms15-orquestacion
```

**Entiende qué garantiza cada capa en el cierre:**

| Capa | Qué verifica la auditoría final | Cómo se demuestra |
|---|---|---|
| Perímetro y red | Solo `gateway-service` (`:8080`) tiene puertos hacia fuera | `expose` en servicios internos en `compose.yaml` |
| Consistencia e idempotencia | Outbox atómico, `DUPLICADO_IGNORADO`, Saga `COMPENSADA` y `Expand` | Script en vivo `verify-reparto-ms.sh` contra JAR real |
| Calidad y gobierno | Fronteras limpias en CI y decisiones trazables | `ArchUnit 1.4.1`, `docs/adr/` y prueba de caos real |

```bash
./gradlew test bootJar --no-daemon -q
```

```salida
ArchitectureFitnessTest > dominioSinDependenciasWeb PASSED
CapasFitnessTest > controladoresNoUsanRepositorios PASSED
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Ejecuta `./gradlew test bootJar` en la raíz del proyecto para validar pruebas unitarias, Fitness Functions de ArchUnit y empaquetado. **Debes ver:** `BUILD SUCCESSFUL`.
2. Confirma que `build/libs/` contiene los `.jar` actualizados de tus servicios antes de construir imágenes Docker.
3. **Si no ves eso:** revisa qué prueba falló en `build/test-results/test/`.

---

### Tema 2: Orquestación segura de `reparto-ms` en `compose.yaml` (solo Gateway público) · Experto · 25 min

#### Explicación

En producción, **solo `gateway-service` (`127.0.0.1:8080:8080`)** debe publicar puertos hacia clientes externos. `conductores-service` (`:8081`), `pedidos-service` (`:8082`) y `pagos-service` (`:8083`) usan únicamente `expose`, haciéndose visibles solo dentro de la red privada de Docker Compose.

Si dejas publicados los puertos internos hacia fuera, cualquier atacante o cliente que apunte directo a `:8082` se salta el *Rate Limiting* de Redis, las políticas CORS y la trazabilidad de borde del Gateway. Además, `depends_on` con `condition: service_healthy` impide que los servicios fallen al arrancar antes que PostgreSQL o Kafka.

#### Ejemplos

**Recorrido interactivo — red privada interna y arranque ordenado con healthchecks:**

```animacion
ms15-orquestacion
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ext["Clientes externos"] -->|"HTTPS / HTTP :8080"| GW["gateway-service (único puerto público)"]
  GW -->|"red interna"| Cond["conductores-service (:8081)"]
  GW -->|"red interna"| Ped["pedidos-service (:8082)"]
  Ped -->|"Outbox + Kafka"| Pag["pagos-service (:8083)"]
```

**Archivo — `compose.yaml` (estructura principal de `reparto-ms`)**

```yaml
services:
  gateway-service:
    build: ./gateway-service
    # Único punto de entrada expuesto al host loopback; los internos quedan aislados
    ports:
      - "127.0.0.1:8080:8080"
    depends_on:
      # Espera healthchecks reales antes de enrutar tráfico hacia los servicios internos
      conductores-service:
        condition: service_healthy
      pedidos-service:
        condition: service_healthy

  conductores-service:
    build: ./conductores-service
    # expose abre el puerto solo en la red privada de Docker Compose, no al host
    expose: ["8081"]

  pedidos-service:
    build: ./pedidos-service
    expose: ["8082"]

  pagos-service:
    build: ./pagos-service
    expose: ["8083"]
```

```bash
docker compose ps
```

```salida
gateway-service      Up (healthy)   127.0.0.1:8080->8080/tcp
conductores-service  Up (healthy)   8081/tcp
pedidos-service      Up (healthy)   8082/tcp
pagos-service        Up (healthy)   8083/tcp
```

#### Comprueba que funciona

1. Revisa tu `compose.yaml` y confirma que `conductores-service`, `pedidos-service` y `pagos-service` usan `expose` y no `ports`.
2. Verifica que `docker compose ps` marca todos los servicios y bases de datos como `Up (healthy)`.
3. **Si no ves eso:** inspecciona el contenedor lento con `docker compose logs --tail=80 <servicio>`.

---

### Tema 3: Flujo completo en caliente: Outbox, Idempotencia, Saga y Expand · Experto · 25 min

#### Explicación

En lugar de comprobar cada patrón por separado con pruebas en memoria, automatizamos un script reproducible (`scripts/verify-reparto-ms.sh`) que levanta el servicio real (`java -jar ...`) y dispara peticiones HTTP con `curl`.

La secuencia valida cuatro garantías seguidas:

1. `POST /pedidos` guarda el pedido y crea el evento `PedidoCreado` en `/outbox` en una sola transacción.
2. Reenviar dos veces el mismo `eventId` a `/pagos/eventos` responde `"DUPLICADO_IGNORADO"` sin cobrar doble.
3. Enviar un cobro rechazado (`999000` centavos) a `/sagas/pedidos` devuelve `"conductorReservado": false` liberando al conductor.
4. `GET /pedidos/expand/1` sirve simultáneamente `"monto"` y `"valorCentavos"` para clientes v1 y v2.

#### Ejemplos

**Recorrido interactivo — verificar de punta a punta las cuatro garantías en vivo:**

```animacion
ms15-auditoria-cierre
```

**Archivo — `scripts/verify-reparto-ms.sh` (fragmento principal)**

```bash
#!/usr/bin/env bash
set -euo pipefail
JAR="build/libs/reparto-ms-patrones-0.0.1-SNAPSHOT.jar"
PORT=18091
BASE="http://127.0.0.1:${PORT}"

trap 'kill "${PID:-0}" 2>/dev/null || true' EXIT

arrancar() {
  java -jar "$JAR" --server.port=${PORT} > /tmp/verify-ms.log 2>&1 &
  PID=$!
  for i in $(seq 1 40); do
    curl -fsS "${BASE}/outbox" >/dev/null 2>&1 && return 0
    sleep 0.5
  done
  echo "✘ el servicio no arrancó"; exit 1
}

check() {
  if echo "$3" | grep -qF -- "$2"; then echo "✓ $1"; else echo "✘ $1 -> $3"; exit 1; fi
}

arrancar
R=$(curl -s -X POST "${BASE}/pedidos" -H 'Content-Type: application/json' -d '{"cliente":"Ana","valorCentavos":18000}')
check "Outbox: pedido creado" '"estado":"CREADO"' "$R"
check "Outbox: evento PedidoCreado en la misma transacción" 'PedidoCreado' "$(curl -s ${BASE}/outbox)"
curl -s -X POST "${BASE}/pagos/eventos" -H 'Content-Type: application/json' -d '{"eventId":"evt-1","pedidoId":1,"valorCentavos":18000}' >/dev/null
check "Idempotencia: duplicado ignorado" 'DUPLICADO_IGNORADO' "$(curl -s -X POST ${BASE}/pagos/eventos -H 'Content-Type: application/json' -d '{"eventId":"evt-1","pedidoId":1,"valorCentavos":18000}')"
check "Saga: compensación libera al conductor" '"conductorReservado":false' "$(curl -s -X POST ${BASE}/sagas/pedidos -H 'Content-Type: application/json' -d '{"pedidoId":2,"conductorId":"c-8","valorCentavos":999000}')"
check "Contrato Expand: monto y valorCentavos conviven" '"valorCentavos":18000' "$(curl -s ${BASE}/pedidos/expand/1)"
```

```bash
bash scripts/verify-reparto-ms.sh
```

```salida
✓ Outbox: pedido creado
✓ Outbox: evento PedidoCreado en la misma transacción
✓ Idempotencia: duplicado ignorado
✓ Saga: compensación libera al conductor
✓ Contrato Expand: monto y valorCentavos conviven
```

#### Comprueba que funciona

1. Ejecuta `bash scripts/verify-reparto-ms.sh` contra tu `.jar` recién compilado. **Debes ver:** los 5 checks en verde sin excepciones.
2. Fíjate en `grep -qF --`: usar `-F` (cadena fija) evita que el carácter `[` sea interpretado como expresión regular.
3. **Si no ves eso:** revisa `/tmp/verify-ms.log` para inspeccionar el arranque del servidor.

---

### Tema 4: Prueba de caos en vivo: detener servicio y comprobar recuperación · Experto · 25 min

#### Explicación

Una arquitectura distribuida solo demuestra resiliencia cuando apagas una pieza en vivo. En nuestra prueba de caos controlada dentro de `verify-reparto-ms.sh`, matamos el proceso activo con `kill`, comprobamos que el puerto deja de responder limpiamente (y detrás de Gateway activa el fallback del Circuit Breaker), y luego lo arrancamos de nuevo verificando que vuelve a atender sin intervención manual.

En un stack multi-contenedor con Docker Compose, haces el mismo ejercicio deteniendo únicamente `conductores-service` (`docker compose stop conductores-service`) mientras `gateway-service` y `pedidos-service` responden degradado sin caerse.

#### Ejemplos

**Recorrido interactivo — caos controlado y recuperación automática:**

```animacion
ms15-caos-controlado
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Run["Servicio activo"] -->|"kill / stop"| Down["Caída verificada (connection refused / Circuit OPEN)"]
  Down -->|"Re-arranque / start"| Up["Recuperación verificada (CLOSED)"]
```

```bash
# Bloque de caos y recuperación real en scripts/verify-reparto-ms.sh:
kill "$PID"; wait "$PID" 2>/dev/null || true
if curl -fsS --max-time 2 "${BASE}/outbox" >/dev/null 2>&1; then
  echo "✘ seguía respondiendo"; exit 1
else
  echo "✓ Caos: con el servicio caído curl falla (connection refused)"
fi
arrancar
check "Recuperación: el servicio vuelve a responder" '[' "$(curl -s ${BASE}/outbox)"
kill "$PID"; wait "$PID" 2>/dev/null || true
echo "✓ Auditoría completada y proceso detenido"
```

```salida
✓ Outbox: pedido creado
✓ Outbox: evento PedidoCreado en la misma transacción
✓ Idempotencia: duplicado ignorado
✓ Saga: compensación libera al conductor
✓ Contrato Expand: monto y valorCentavos conviven
--- Prueba de caos: detener el proceso ---
✓ Caos: con el servicio caído curl falla (connection refused)
✓ Recuperación: el servicio vuelve a responder
✓ Auditoría completada y proceso detenido
```

#### Comprueba que funciona

1. Ejecuta el flujo completo de `scripts/verify-reparto-ms.sh`. **Debes ver:** la línea `✓ Caos: con el servicio caído curl falla` seguida de `✓ Recuperación: el servicio vuelve a responder` y `exit=0`.
2. Comprueba que `trap 'kill "${PID:-0}" 2>/dev/null || true' EXIT` limpia siempre el proceso aunque ocurra un error en mitad del script.
3. **Si no ves eso:** revisa con `ps` si quedó algún proceso Java anterior escuchando en ese puerto.

---

### Tema 5: Auditoría final de portafolio: ArchUnit, ADRs, observabilidad y CI · Experto · 20 min

#### Explicación

Un repositorio profesional de microservicios no se defiende diciendo «en mi máquina compila». Al cerrar **`reparto-ms`**, cualquier revisor técnico evaluará cuatro evidencias objetivas dentro del propio Git:
1. Pruebas automatizadas rápidas más **ArchUnit 1.4.1** garantizando capas limpias en Java 25.
2. Decisiones arquitectónicas trazables en **`docs/adr/`** y diagrama **C4** en Mermaid.
3. Observabilidad real (`traceparent`, métricas acotadas por lista cerrada y política FinOps de *Tail Sampling*).
4. Un script reproducible de verificación en vivo (`verify-reparto-ms.sh`) que arranque, pruebe flujo + caos y deje limpio el entorno.

#### Ejemplos

**Recorrido interactivo — pasar de un repositorio básico a un portafolio auditable:**

```animacion
ms15-auditoria-cierre
```

```bash
./gradlew test bootJar --no-daemon -q && bash scripts/verify-reparto-ms.sh
```

```salida
✓ Outbox: pedido creado
✓ Outbox: evento PedidoCreado en la misma transacción
✓ Idempotencia: duplicado ignorado
✓ Saga: compensación libera al conductor
✓ Contrato Expand: monto y valorCentavos conviven
✓ Caos: con el servicio caído curl falla (connection refused)
✓ Recuperación: el servicio vuelve a responder
✓ Auditoría completada y proceso detenido
```

#### Comprueba que funciona

1. Clona o prueba tu repositorio desde un directorio limpio ejecutando `./gradlew test bootJar` y tu script de verificación. **Debes ver:** todo pasa sin pasos manuales ocultos.
2. Revisa `git status` y `.gitignore` para confirmar que no subiste llaves privadas (`.key`), contraseñas reales ni archivos temporales.
3. **Si no ves eso:** añade `*.key` y archivos `.env` locales a `.gitignore` antes de hacer push.

---

### Tema 6: El error más común: exponer puertos internos saltándose el API Gateway · Experto · 15 min

#### Explicación

El descuido final más frecuente al llevar `compose.yaml` a un servidor es dejar `ports: ["8082:8082"]` en `pedidos-service` o `8081:8081` en `conductores-service` por comodidad de pruebas locales. En cuanto publicas esos puertos, cualquiera puede saltarse el `gateway-service`: burla el *Rate Limiting* con Redis, evita las políticas CORS centralizadas y entra directo a los servicios internos.

La regla de producción es estricta: solo `gateway-service` publica `ports`; todo microservicio interno usa exclusivamente `expose` dentro de la red privada y valida además su propio JWT (Zero-Trust).

#### Ejemplos

**Recorrido interactivo — auditar puertos publicados antes de desplegar:**

```animacion
ms15-orquestacion
```

```bash
grep -n "ports:" compose.yaml
```

```salida
      - "127.0.0.1:8080:8080"
```

#### Comprueba que funciona

1. Ejecuta `grep -n "ports:" compose.yaml`. **Debes ver:** únicamente el puerto de `gateway-service` (y nunca los servicios internos hacia `0.0.0.0`).
2. Verifica que `docker compose down -v` apaga y limpia los volúmenes temporales tras tus pruebas.
3. **Si no ves eso:** reemplaza `ports:` por `expose:` en los servicios internos de `compose.yaml`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `compose.yaml` reemplazas `expose: ["8082"]` en `pedidos-service` por `ports: ["8082:8082"]` y alguien lanza 1.000 peticiones directas a `http://tu-servidor:8082/pedidos`, ¿aplicará el `RequestRateLimiter` de Redis configurado en `gateway-service`?
2. **Comprueba:** el tráfico directo al puerto `8082` esquiva por completo a `gateway-service` y su límite `429 Too Many Requests`; mantén `pedidos-service` solo con `expose: ["8082"]` en la red privada.

**Para ir más allá:** consulta la guía oficial de [Docker Compose Networking](https://docs.docker.com/compose/how-tos/networking/) y la colección de patrones [Microservices.io](https://microservices.io/patterns/index.html).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms20-chaos
pregunta: Una "prueba de caos" (chaos testing) consiste en...
opciones:
- Escribir código desordenado
- [x] Inyectar fallos a propósito (matar un servicio, cortar la red) para verificar que el sistema resiste
- Borrar la base de datos
- Desplegar sin pruebas
pista: Romper a propósito para aprender antes de que pase en serio.
paso: Un sistema puede parecer resiliente sin haberlo comprobado.
paso: El caos inyecta fallos controlados para validar la resiliencia real.
```

```practica
id: ms20-resumen
pregunta: Tras todo el curso, ¿qué hace que reparto-ms sea resiliente ante la caída de un servicio dependiente?
opciones:
- Tener más CPU
- [x] La suma de timeouts, circuit breakers, reintentos y comunicación asíncrona donde aplica
- Un solo servicio grande
- No tener pruebas
pista: Varias técnicas combinadas, no una sola.
paso: Ninguna técnica sola basta ante fallos distribuidos.
paso: Timeouts, cortacircuitos, reintentos y eventos juntos dan la resiliencia.
```
