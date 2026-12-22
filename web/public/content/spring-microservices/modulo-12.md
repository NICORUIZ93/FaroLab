# Módulo 12: Evolución de contratos (Expand & Contract) y reproceso DLT

**Objetivo:** evolucionar APIs HTTP y eventos Kafka en **`reparto-ms`** sin caídas ni despliegues sincronizados mediante el patrón **Expand & Contract** en **Spring Boot 4.2** y **Java 25**, probándolo **en caliente** con `./gradlew bootRun` + `curl`, y operar un protocolo seguro de reproceso (*Replay*) desde una **Dead Letter Topic (DLT)**.

**Vienes de:** [Módulo 11: Patrón Saga y acciones compensatorias](/curso/spring-microservices/11).

**Sigues con:** [Módulo 13: Contenedores y Docker Compose](/curso/spring-microservices/13).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En un monolito renombras un campo Java (`monto` -> `valorCentavos`), el IDE actualiza todas las referencias y despliegas un único `.jar`. En `reparto-ms`, `pedidos-service`, `conductores-service`, `pagos-service` y la app móvil de los repartidores se despliegan en momentos distintos.

Si `pedidos-service` elimina `monto` hoy a las 14:00 mientras `pagos-service` se actualiza mañana, rompiste los cobros en producción durante 24 horas (**breaking change**). Aprender a evolucionar contratos sin detener el sistema es lo que separa microservicios reales de un monolito distribuido.

#### Ejemplos

**Recorrido interactivo — del *breaking change* en producción a cero caídas con Expand & Contract:**

```animacion
ms11-expand-contract
```

**Entiende las 3 fases de Expand & Contract:**

| Fase | Qué hace el productor (`pedidos-service`) | Qué hacen los consumidores |
|---|---|---|
| **1. Expand** | Publica **ambos** campos (`monto` y `valorCentavos`) con el mismo valor | Siguen leyendo `monto` sin enterarse del cambio |
| **2. Migrate** | Mantiene ambos campos activos y mide quién sigue usando v1 | Migran uno por uno a leer `valorCentavos` a su propio ritmo |
| **3. Contract** | Elimina `monto` cuando las métricas confirman 0 lectores de v1 | Ya todos leen `valorCentavos` -> cero errores |

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Identifica cualquier cambio destructivo en un JSON o tabla SQL: renombrar un campo, cambiar su tipo (`int` -> `object`) o dividir `nombreCompleto` en `nombre` + `apellido`.
2. Confirma que ninguno de esos cambios debe hacerse jamás en un solo commit directo en microservicios.
3. **Si no ves eso:** aplica siempre las tres fases (*Expand -> Migrate -> Contract*).

---

### Tema 2: Implementar la fase Expand y Tolerant Reader en Jackson 3 · Experto · 25 min

#### Explicación

Para que la fase **Expand** no rompa a ningún consumidor cuando aparece un campo nuevo (`valorCentavos`), todos los consumidores deben aplicar el patrón **Tolerant Reader** (Ley de Postel): leer únicamente los campos que necesitan e **ignorar cualquier propiedad desconocida** sin fallar.

En **Spring Boot 4.2 (Jackson 3)**, aseguras esto anotando tus DTOs con `@JsonIgnoreProperties(ignoreUnknown = true)` (comportamiento recomendado por defecto en APIs evolutivas).

#### Ejemplos

**Recorrido interactivo — DTO compatible simultáneamente con consumidores v1 y v2:**

```animacion
ms11-expand-contract
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  E1["1. Expand: publicar monto + valorCentavos"] --> E2["2. Migrar consumidores a valorCentavos"]
  E2 --> E3["3. Contract: retirar monto con 0 caídas"]
```

**Archivo — evento y endpoint en fase Expand (`PedidoCreadoEvent.java`)**

```java
package co.reparto.pedidos.web;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// Evita romper consumidores antiguos si aparecen campos nuevos en evolución de contratos
@JsonIgnoreProperties(ignoreUnknown = true)
public record PedidoCreadoEvent(
        Long pedidoId,
        // Mantenido temporalmente durante la fase Expand para compatibilidad con lectores v1
        @Deprecated int monto,
        int valorCentavos) {

    public static PedidoCreadoEvent expandido(Long pedidoId, int valorCentavos) {
        return new PedidoCreadoEvent(pedidoId, valorCentavos, valorCentavos);
    }
}
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Observa el factory method `expandido(pedidoId, valorCentavos)`: rellena tanto `monto` como `valorCentavos` para que ningún consumidor v1 reciba `0`.
2. Marca el campo antiguo con `@Deprecated` para que cualquier código nuevo vea la advertencia en el IDE.
3. **Si no ves eso:** revisa también qué ocurre cuando un cliente v1 envía solo `monto` en un `POST`: en fase Expand el receptor acepta `valorCentavos != 0 ? valorCentavos : monto`.

---

### Tema 3: Prueba en caliente: `./gradlew bootRun` y compatibilidad v1/v2 con `curl` · Experto · 20 min

#### Explicación

Probemos el contrato expandido **en caliente**: arrancamos `./gradlew bootRun` y consultamos `GET /pedidos/expand/101` con `curl` para verificar que la respuesta JSON sirve simultáneamente a clientes antiguos (`monto`) y clientes nuevos (`valorCentavos`).

#### Ejemplos

**Recorrido interactivo — verificar el payload dual en vivo con `curl`:**

```animacion
ms11-expand-contract
```

```bash
# Terminal 1: arranca el servidor real
./gradlew bootRun

# Terminal 2: consulta el recurso en fase Expand
curl -s http://localhost:8080/pedidos/expand/101
```

```salida
{"monto":18000,"pedidoId":101,"valorCentavos":18000}
```

#### Comprueba que funciona

1. Ejecuta el `curl` contra tu servidor corriendo. **Debes ver:** ambos campos `"monto": 18000` y `"valorCentavos": 18000` presentes en el mismo JSON.
2. Verifica que un consumidor antiguo que solo lea `monto` y uno nuevo que solo lea `valorCentavos` obtienen exactamente `18000`.
3. **Si no ves eso:** revisa que ningún filtro o vista JSON esté ocultando campos marcados como `@Deprecated`.

---

### Tema 4: Dead Letter Topic (DLT): aislar mensajes venenosos sin detener la cola · Experto · 25 min

#### Explicación

Incluso con buenos contratos, un día llegará un mensaje corrupto o un bug inesperado en `pagos-service` (**mensaje venenoso** o *poison pill*). Si el consumidor reintenta infinitamente ese mensaje, atasca toda la partición de Kafka y bloquea miles de pedidos válidos detrás de él.

Con `DefaultErrorHandler` y `DeadLetterPublishingRecoverer` en Spring Kafka, tras un número acotado de reintentos con *backoff* (por ejemplo 3 intentos), el mensaje fallido se mueve automáticamente a **`pagos.dlt`** junto con las cabeceras de diagnóstico (`kafka_dlt-exception-message`), dejando libre la cola principal.

#### Ejemplos

**Recorrido interactivo — flujo limpio hacia la Dead Letter Topic:**

```animacion
ms11-dlt-replay
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Main["Pedido.events"] -->|"Falla 3 veces"| DLT["pagos.dlt (aislado con stacktrace)"]
  DLT -->|"1. Desplegar fix -> 2. Replay canario"| Main
```

```bash
echo "Tópico de aislamiento configurado: pagos.dlt (máx 3 intentos, backoff 1s -> 2s -> 4s)"
```

```salida
Tópico de aislamiento configurado: pagos.dlt (máx 3 intentos, backoff 1s -> 2s -> 4s)
```

#### Comprueba que funciona

1. Verifica que errores no recuperables de validación (`JacksonException`, `IllegalArgumentException`) van directo a la DLT sin gastar reintentos inútiles (`addNotRetryableExceptions`).
2. Crea una alerta en Prometheus cuando el número de mensajes entrantes en `*.dlt` sea `> 0`.
3. **Si no ves eso:** revisa la configuración de tu `DefaultErrorHandler` en el módulo 12 de Spring Boot.

---

### Tema 5: Protocolo seguro de Replay (Redrive) canario desde la DLT · Experto · 20 min

#### Explicación

Tener una DLT no sirve de nada si nadie sabe cómo vaciarla con seguridad. El protocolo operativo profesional de **Replay** tiene cuatro pasos estrictos:
1. Leer un mensaje de `pagos.dlt` e identificar la causa exacta en `kafka_dlt-exception-message`.
2. Corregir el bug, probarlo y **desplegar primero la nueva versión** en producción.
3. Confirmar que el consumidor tiene **idempotencia por `eventId`** activa (módulo 10).
4. Reenviar primero un **lote canario pequeño** (`--limit 10`), verificar `0` nuevos fallos en `pagos.dlt` y solo entonces reprocesar el resto.

#### Ejemplos

**Recorrido interactivo — runbook de replay canario paso a paso:**

```animacion
ms11-dlt-replay
```

**Archivo — `scripts/runbook-replay-dlt.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail

# 1. Confirmar que el servicio con el fix está arriba y sano
curl -fsS http://localhost:8083/actuator/health >/dev/null

# 2. Reprocesar primero un lote canario de 10 mensajes conservando eventId original
./scripts/redrive-dlt.sh --from pagos.dlt --to Pedido.events --limit 10
```

```bash
bash scripts/runbook-replay-dlt.sh
```

```salida
10/10 mensajes reprocesados sin cobros duplicados | pagos.dlt lag = 0
```

#### Comprueba que funciona

1. Comprueba que al reenviar un mensaje desde `pagos.dlt` hacia `Pedido.events` se **conserva el `eventId` original** (y el `aggregateId` como key de Kafka).
2. Observa qué pasa si por error el script reenvía dos veces esos 10 mensajes: gracias a la tabla `eventos_procesados` del módulo 10, los duplicados se ignoran con `0` cobros dobles.
3. **Si no ves eso:** nunca generes un `eventId` nuevo durante un *redrive* de DLT.

---

### Tema 6: El error más común: lanzar un redrive masivo antes de desplegar el fix · Experto · 15 min

#### Explicación

En medio de un incidente a las 3:00 a. m., la tentación habitual es ejecutar «Reenviar toda la DLT» para limpiar la gráfica. Si el bug que rechazó los mensajes sigue desplegado (o la base externa sigue caída), los 5.000 mensajes fallarán 3 veces cada uno (15.000 errores en segundos), saturarán CPU y logs, y volverán exactamente a la misma DLT.

Nunca ejecutes un *redrive* sin haber validado antes el fix con un lote canario de 1 a 10 mensajes.

#### Ejemplos

**Recorrido interactivo — evitar tormentas de reintentos en DLT:**

```animacion
ms11-dlt-replay
```

```bash
curl -s http://localhost:8080/pedidos/expand/101
```

```salida
{"monto":18000,"pedidoId":101,"valorCentavos":18000}
```

#### Comprueba que funciona

1. Revisa tu checklist de guardia: 1) causa raíz identificada, 2) fix desplegado, 3) idempotencia verificada, 4) canario de 10 mensajes en verde.
2. Verifica en tus consumidores JSON que `@JsonIgnoreProperties(ignoreUnknown = true)` evita enviar mensajes a la DLT solo porque otro equipo añadió un campo nuevo en fase *Expand*.
3. **Si no ves eso:** añade una prueba unitaria deserializando un JSON con un campo extra `"campoFuturo": "x"`.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si un consumidor configura `FAIL_ON_UNKNOWN_PROPERTIES = true` y `pedidos-service` sale a producción en fase *Expand* añadiendo `"valorCentavos": 18000`, ¿qué pasará con todos los eventos entrantes?
2. **Comprueba:** fallarán al deserializar con `UnrecognizedPropertyException` y acabarán en la DLT; mantén siempre *Tolerant Reader* activo en todos los consumidores.

**Para ir más allá:** consulta el artículo de Martin Fowler sobre [Parallel Change (Expand and Contract)](https://martinfowler.com/bliki/ParallelChange.html).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms12-expand
pregunta: El patrón Expand & Contract para evolucionar un contrato sin romper clientes consiste en...
opciones:
- Cambiar todo de golpe
- [x] Primero AÑADIR lo nuevo (expand) manteniendo lo viejo, migrar, y luego QUITAR lo viejo (contract)
- Borrar el campo viejo de una vez
- No versionar nunca
pista: Convivencia temporal de lo viejo y lo nuevo.
paso: Si quitas el campo viejo de golpe, rompes a los clientes que aún lo usan.
paso: Se añade lo nuevo, conviven, migran los clientes y recién se quita lo viejo.
```

```practica
id: ms12-dlt
pregunta: ¿Qué es una Dead Letter Topic/Queue (DLT/DLQ)?
opciones:
- Un topic para mensajes urgentes
- [x] El destino de los mensajes que no se pudieron procesar, para revisarlos o reprocesarlos
- Una base de datos
- Un backup
pista: "Carta muerta": lo que no se pudo entregar.
paso: Un mensaje que falla repetidamente no debe bloquear la cola.
paso: Se envía a la DLT para analizarlo y reprocesarlo aparte.
```
