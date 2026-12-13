# Módulo 15: Proyecto final: capstone Microservicios Spring Boot (aurora-spring-ms)

**Objetivo:** integrar toda la arquitectura de **Microservicios con Spring Boot** en un entorno local reproducible (`compose-aurora-ms.yaml`), exponer únicamente `gateway-service` (`:8080`), ejecutar una prueba de caos controlada apagando `catalogo-service` y completar la auditoría final de portafolio.

## Aprende construyendo

### Tema 1: Orquestación completa de aurora-ms (4 microservicios + PostgreSQL + Redis + Kafka) · Experto · 60 min

#### Explicación

En producción solo **`gateway-service` (`:8080`)** debe exponerse al tráfico externo; `catalogo-service`, `pedidos-service` y `pagos-service` viven en la red privada interna para impedir que un cliente salte el rate limiting, los filtros de borde o la observabilidad inicial.

En `compose-aurora-ms.yaml` orquestamos los cuatro microservicios junto con PostgreSQL, Redis y Kafka usando `healthcheck` y `depends_on` con `condition: service_healthy`. Así el sistema arranca de forma determinista sin caídas por servicios que intentan conectarse antes de que su base esté lista.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia del capstone aurora-spring-ms: 4 microservicios saludables, gateway único en :8080 y fallback ante caída de catalogo](./figures/ms15-capstone-caos-aurora.png)

**Recorrido interactivo — orquestación determinista con healthchecks y red interna:**

```animacion
ms15-orquestacion
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Solo `gateway-service` con `ports: 8080` | Obliga a todo tráfico externo a pasar por el borde protegido | Un cliente llama directo a `:8082` saltándose rate limiting y CORS |
| `condition: service_healthy` en Compose | Espera a que Postgres, Redis y Kafka acepten conexiones reales | Los microservicios fallan al arrancar con `Connection refused` |
| Prueba de caos (`stop catalogo-service`) | Demuestra en vivo que Circuit Breaker + fallback funcionan | Crees tener resiliencia en YAML, pero nunca probaste una caída real |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ext["Clientes externos"] --> GW["gateway-service (:8080 público)"]
  GW --> Cat["catalogo-service (red interna)"]
  GW --> Ped["pedidos-service (red interna)"]
  Ped -->|"Outbox + Kafka"| Pag["pagos-service (red interna)"]
```

**Archivo — `compose-aurora-ms.yaml` (estructura principal)**

```yaml
services:
  gateway-service:
    build: ./gateway-service
    ports:
      - "127.0.0.1:8080:8080"
    depends_on:
      catalogo-service:
        condition: service_healthy
      pedidos-service:
        condition: service_healthy

  catalogo-service:
    build: ./catalogo-service
    expose: ["8081"]

  pedidos-service:
    build: ./pedidos-service
    expose: ["8082"]

  pagos-service:
    build: ./pagos-service
    expose: ["8083"]
```

```bash
docker compose -f compose-aurora-ms.yaml up -d --build
docker compose -f compose-aurora-ms.yaml ps
```

```salida
gateway-service   Up (healthy)   127.0.0.1:8080->8080/tcp
catalogo-service  Up (healthy)   8081/tcp
pedidos-service   Up (healthy)   8082/tcp
pagos-service     Up (healthy)   8083/tcp
```

#### Comprueba que funciona

1. Levanta todo el stack con `docker compose -f compose-aurora-ms.yaml up -d --build`. **Debes ver:** los 4 microservicios + PostgreSQL + Redis + Kafka en estado `Up (healthy)`.
2. Comprueba con `docker compose ps` que únicamente `gateway-service` publica un puerto al host (`127.0.0.1:8080`).
3. **Si no ves eso:** revisa los logs del contenedor caído con `docker compose -f compose-aurora-ms.yaml logs --tail=80 <servicio>`.

---

### Tema 2: Prueba de caos controlada: apagar catalogo-service y verificar resiliencia + idempotencia · Experto · 60 min

#### Explicación

Una arquitectura resiliente no se demuestra en diapositivas, sino **apagando un servicio en vivo**. Detener `catalogo-service` mientras llegan peticiones a `pedidos-service` valida tres garantías al mismo tiempo: el **Circuit Breaker** abre rápido sin agotar hilos, el **fallback** devuelve una respuesta degradada controlada, y el **reintento idempotente** de un pedido no genera cobros duplicados al recuperarse.

Al volver a encender `catalogo-service`, el circuito pasa automáticamente a `HALF_OPEN` y luego a `CLOSED` sin intervención manual.

#### Ejemplos

**Recorrido interactivo — del efecto dominó en cascada a fallback controlado en 12 ms:**

```animacion
ms15-caos-controlado
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Stop["stop catalogo-service"] --> CB["Circuit Breaker -> OPEN"]
  CB --> FB["Fallback degradado (200 en 12ms)"]
  Start["start catalogo-service"] --> Close["HALF_OPEN -> CLOSED"]
```

```bash
docker compose -f compose-aurora-ms.yaml stop catalogo-service
curl -s http://localhost:8080/api/v1/pedidos/resumen/CAF-001
docker compose -f compose-aurora-ms.yaml start catalogo-service
```

```salida
{"sku":"CAF-001","fuente":"fallback-cache","circuito":"OPEN"}
```

#### Comprueba que funciona

1. Apaga `catalogo-service` y consulta `/api/v1/pedidos/resumen/CAF-001` por el Gateway. **Debes ver:** respuesta degradada rápida (`fallback-cache`) en lugar de un timeout de 30 segundos.
2. Enciende de nuevo `catalogo-service` y repite la consulta tras 10 segundos. **Debes ver:** el circuito vuelve a `CLOSED` y entrega datos frescos.
3. **Si no ves eso:** revisa `resilience4j.circuitbreaker.instances.catalogo` en `pedidos-service/src/main/resources/application.yml`.

---

### Tema 3: Auditoría final de la Ruta Spring y cierre de portafolio · Experto · 60 min

#### Explicación

Un repositorio que «solo compila en local» no demuestra madurez en microservicios. Para cerrar tu portafolio profesional con `aurora-spring-ms`, asegura estos cuatro entregables verificables: pruebas automatizadas (unidad + integración + ArchUnit), decisiones documentadas en `docs/adr/` con diagrama C4, observabilidad correlacionada (`traceparent` + RED + ECS JSON) y un script reproducible de verificación + limpieza (`down -v`).

#### Ejemplos

**Recorrido interactivo — del repositorio que "solo compila" al portafolio auditable:**

```animacion
ms15-auditoria-cierre
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Code["aurora-spring-ms"] --> T1["Tests + ArchUnit en CI"]
  Code --> T2["ADRs + C4 en Git"]
  Code --> T3["Caos controlado + OpenTelemetry"]
```

```bash
./gradlew test
docker compose -f compose-aurora-ms.yaml up -d --build
bash scripts/verify-aurora-ms.sh
docker compose -f compose-aurora-ms.yaml down -v
```

```salida
✓ Pruebas unitarias + ArchUnit en verde
✓ Flujo completo + prueba de caos + trazas traceparent verificadas
✓ Stack desmontado limpiamente
```

#### Comprueba que funciona

1. Ejecuta el flujo completo de auditoría desde un checkout limpio (`./gradlew test`, `up -d --build`, `verify-aurora-ms.sh`, `down -v`). **Debes ver:** todas las comprobaciones en verde sin pasos manuales ocultos.
2. Confirma que no quedan secretos, contraseñas reales ni rutas locales en tu repositorio.
3. **Si no ves eso:** revisa `git status` y `.gitignore` antes de publicar tu proyecto final.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `compose-aurora-ms.yaml` expones el puerto `8082:8082` de `pedidos-service` hacia afuera, ¿qué controles del API Gateway quedaría saltándose un atacante que apunte directo a `:8082`?
2. **Comprueba:** saltaría el Rate Limiting de Redis (`429`), las políticas CORS y la trazabilidad de borde; verifica que solo `gateway-service` tenga `ports` publicados y los servicios internos usen únicamente `expose`.
