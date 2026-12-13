# Módulo 11: Sagas, compensaciones y evolución de contratos

**Objetivo:** coordinar flujos de negocio entre múltiples microservicios con el patrón Saga (orquestación y coreografía), ejecutar compensaciones idempotentes cuando falla un paso intermedio, evolucionar APIs y eventos sin caídas con *Expand & Contract* y reprocesar mensajes fallidos desde la DLT de forma segura.

## Aprende construyendo

### Tema 1: Sagas: orquestación vs coreografía y diseño de compensaciones · Experto · 55 min

#### Explicación

Un pedido en `aurora-spring-ms` cruza tres bases de datos distintas: `pedidos-service`, `catalogo-service` (reserva de stock) y `pagos-service` (cobro). Como no existe una transacción SQL global entre ellos, usamos una **Saga**: una secuencia de transacciones locales donde cada paso que ya hizo `COMMIT` tiene una **acción compensatoria** que deshace su efecto si un paso posterior falla.

En **coreografía**, cada servicio reacciona a eventos del anterior (bajo acoplamiento, ideal para 2 o 3 pasos simples). En **orquestación**, un coordinador central (`PedidoSagaOrquestador`) dirige la máquina de estados y dispara `liberarReserva(...)` si el cobro falla, evitando flujos ocultos difíciles de depurar.

#### Ejemplos

**Qué vas a lograr visualmente en este módulo:**

![Evidencia de Saga compensada, contrato Expand & Contract y replay controlado desde DLT](./figures/ms11-sagas-expand-dlt.png)

**Recorrido interactivo — del inventario bloqueado a la compensación automática en Saga:**

```animacion
ms11-sagas
```

**Entiende cada pieza antes de programar (por qué existe y qué se rompe si falta):**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Compensación `liberarReserva(pedidoId)` | Deshace la reserva de stock cuando falla el cobro | El inventario queda bloqueado indefinidamente ante tarjetas rechazadas |
| Fase **Expand** antes de **Contract** | Permite convivir a consumidores v1 y v2 durante el despliegue | Renombrar un campo rompe en producción a servicios que aún no se actualizan |
| Desplegar el fix antes del *redrive* DLT | Asegura que el reproceso resuelva los mensajes fallidos | Reenviar mensajes con el mismo bug crea un bucle infinito de fallos |

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ini["Pedido CREADO"] --> Stock["1. Reservar stock"]
  Stock --> Pago{"2. Cobrar pago"}
  Pago -->|"OK"| Fin["COMPLETADA"]
  Pago -->|"Rechazado"| Comp["3. Compensar: liberar stock -> COMPENSADA"]
```

**Archivo — `pedidos-service/src/main/java/com/aurora/pedidos/PedidoSagaOrquestador.java`**

```java
package com.aurora.pedidos;

import org.springframework.stereotype.Service;

@Service
public class PedidoSagaOrquestador {

    private final CatalogoClient catalogo;
    private final PagosClient pagos;

    public PedidoSagaOrquestador(CatalogoClient catalogo, PagosClient pagos) {
        this.catalogo = catalogo;
        this.pagos = pagos;
    }

    public EstadoSaga ejecutar(Pedido pedido) {
        catalogo.reservarStock(pedido.getId(), pedido.getSku(), pedido.getCantidad());
        try {
            pagos.cobrar(pedido.getId(), pedido.getTotalCentavos());
            return EstadoSaga.COMPLETADA;
        } catch (PagoRechazadoException ex) {
            catalogo.liberarReserva(pedido.getId(), pedido.getSku(), pedido.getCantidad());
            return EstadoSaga.COMPENSADA;
        }
    }
}
```

```bash
./gradlew :pedidos-service:test --tests "*PedidoSagaOrquestador*"
```

```salida
PedidoSagaOrquestadorTest > liberaStockCuandoElPagoEsRechazado() PASSED
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Simula un `PagoRechazadoException` en la prueba del orquestador. **Debes ver:** el estado final es `COMPENSADA` y `catalogo.liberarReserva(...)` se invoca exactamente una vez.
2. Verifica que `liberarReserva(pedidoId, ...)` es idempotente: llamarla dos veces por un reintento no devuelve el stock duplicado.
3. **Si no ves eso:** comprueba que el bloque `catch` captura la excepción de negocio del pago y no oculta errores de red que requieran reintento.

---

### Tema 2: Evolución de contratos sin caídas: Expand & Contract en HTTP y eventos · Experto · 50 min

#### Explicación

En microservicios no puedes desplegar cinco equipos en el mismo segundo. Si cambias el nombre de un campo JSON (`monto` → `precioCentavos`) en un solo commit, rompes a todos los consumidores que todavía leen la versión anterior.

El patrón **Expand & Contract** divide cualquier cambio incompatible en tres pasos seguros: primero **Expand** (agregas el campo nuevo manteniendo temporalmente el antiguo); luego migras a todos los consumidores; y finalmente **Contract** (eliminas el campo obsoleto cuando su tráfico llega a cero).

#### Ejemplos

**Recorrido interactivo — de breaking change en producción a transición Expand & Contract:**

```animacion
ms11-expand-contract
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  E1["1. Expand: publicar monto + precioCentavos"] --> E2["2. Migrar consumidores a precioCentavos"]
  E2 --> E3["3. Contract: retirar monto sin caídas"]
```

**Archivo — evento compatible con v1 y v2 (`PedidoCreadoEvent.java`)**

```java
package com.aurora.pedidos;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PedidoCreadoEvent(
    String eventId,
    Long pedidoId,
    @Deprecated int monto,
    int precioCentavos
) {}
```

```bash
curl -s http://localhost:8082/api/v1/pedidos/501
```

```salida
{"pedidoId":501,"monto":48500,"precioCentavos":48500}
```

#### Comprueba que funciona

1. Serializa `PedidoCreadoEvent` en fase *Expand* y deserialízalo tanto con un consumidor v1 (que lee `monto`) como con uno v2 (que lee `precioCentavos`). **Debes ver:** ambos consumidores funcionan sin errores.
2. Verifica que tus consumidores ignoran campos desconocidos (`@JsonIgnoreProperties(ignoreUnknown = true)`) para tolerar futuras expansiones.
3. **Si no ves eso:** revisa que `DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES` esté desactivado en tu configuración de Jackson.

---

### Tema 3: Reproceso seguro (Replay) desde DLT y prevención de efectos duplicados · Experto · 50 min

#### Explicación

Cuando un mensaje falla tras agotar sus reintentos, Spring Kafka lo aparta en una **Dead Letter Topic (DLT)** para no atascar al resto de pedidos. El error más grave en operación es lanzar un *redrive* (reenvío masivo desde la DLT) **antes de desplegar la corrección del bug**: los mensajes vuelven a fallar en masa y saturan las alertas.

El protocolo seguro de *replay* sigue cuatro pasos: 1) inspeccionar la causa raíz en la cabecera `kafka_dlt-exception-message`, 2) desplegar el código corregido, 3) confirmar que el consumidor deduplica por `eventId`, y 4) reprocesar primero un lote pequeño (canario) antes de vaciar la DLT.

#### Ejemplos

**Recorrido interactivo — por qué nunca hacer redrive antes del fix y cómo reprocesar seguro:**

```animacion
ms11-dlt-replay
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  DLT["pagos.dlt (mensajes fallidos)"] --> Fix["1. Desplegar fix en pagos-service"]
  Fix --> Can["2. Replay canario (--limit 10)"]
  Can --> OK["3. Deduplicación por eventId -> lag 0"]
```

**Archivo — procedimiento de replay controlado (`runbook-replay-dlt.sh`)**

```bash
#!/usr/bin/env bash
set -euo pipefail

# 1. Verificar que la versión corregida está desplegada
curl -fsS http://localhost:8083/actuator/health >/dev/null

# 2. Reprocesar primero un lote pequeño (canario)
./scripts/redrive-dlt.sh --from pagos.dlt --to pagos.events --limit 10
```

```bash
bash scripts/runbook-replay-dlt.sh
```

```salida
10/10 mensajes reprocesados sin cobros duplicados
pagos.dlt lag = 0
```

#### Comprueba que funciona

1. Confirma en los logs del consumidor que cada mensaje reenviado conserva su `eventId` original para que `eventos_procesados` evite duplicados.
2. Verifica tras el lote canario que `pagos.dlt` no vuelve a recibir los mismos mensajes con la misma excepción.
3. **Si no ves eso:** detén el *redrive* inmediatamente y revisa `kafka_dlt-exception-stacktrace` antes de reintentar.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `PedidoSagaOrquestador` comentas la línea `catalogo.liberarReserva(...)` dentro del `catch (PagoRechazadoException)` y corres la prueba de rechazo de pago, ¿qué estado queda inconsistente en el sistema?
2. **Comprueba:** haz el cambio, corre `./gradlew :pedidos-service:test`, observa cómo falla la aserción de compensación dejando el stock bloqueado, y restaura la línea.
