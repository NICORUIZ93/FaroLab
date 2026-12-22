# Módulo 16: FinOps en microservicios: Right-Sizing y Tail Sampling

**Objetivo:** controlar los costes reales de cómputo y observabilidad de `reparto-ms` con prácticas **FinOps** en **Spring Boot 4.2** y **Java 25**: medir consumo real de heap y CPU en caliente vía Actuator, ajustar contenedores con `-XX:MaxRAMPercentage` (**Right-Sizing**) y recortar el **Observability Tax** usando **Tail Sampling** en el OpenTelemetry Collector.

**Vienes de:** [Módulo 15: Fitness Functions en CI con ArchUnit](/curso/spring-microservices/15).

**Sigues con:** [Módulo 17: Anti-patrones y migración incremental con Strangler Fig](/curso/spring-microservices/17).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En un monolito pagas por una o dos instancias. Al dividir `reparto-ms` en `gateway-service`, `pedidos-service`, `conductores-service` y `pagos-service`, cualquier desperdicio se multiplica por cuatro y por cada réplica en Kubernetes.

Las dos fugas silenciosas en la factura mensual de microservicios son pedir demasiada RAM/CPU sin medir (**sobre-aprovisionamiento**) y guardar el 100 % de las trazas de tráfico sano (**Observability Tax**). FinOps consiste en medir en producción y ajustar ambos con datos reales.

#### Ejemplos

**Recorrido interactivo — dónde se fuga el presupuesto y cómo contenerlo:**

```animacion
ms13-finops
```

**Entiende cada palanca FinOps antes de ajustar:**

| Palanca | Problema que corrige | Riesgo si la ignoras |
|---|---|---|
| Medición en vivo (`jvm.memory.used`) | Revela cuánta RAM usa realmente el microservicio | Reservas `4 GiB` para un servicio que consume `180 MiB` |
| `-XX:MaxRAMPercentage=75.0` | Alinea el heap máximo de la JVM al límite del contenedor | La JVM excede la memoria del pod y recibe `OOMKilled (137)` |
| **Tail Sampling** en OTel Collector | Retiene 100 % de errores/lentos y solo 5 % de tráfico sano | Pagas por almacenar millones de trazas `200 OK` de `10 ms` |

```bash
./gradlew bootJar --no-daemon -q
```

```salida
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Identifica cuántas réplicas corren de cada servicio en tu entorno y cuánta memoria reservan hoy.
2. Verifica que `spring-boot-starter-actuator` está habilitado en tus servicios para medir consumo real antes de tocar límites.
3. **Si no ves eso:** agrega `spring-boot-starter-actuator` en `build.gradle.kts`.

---

### Tema 2: Medir memoria real de la JVM en caliente con Actuator · Experto · 25 min

#### Explicación

Antes de dimensionar contenedores no adivines: arranca el servicio con un techo conocido (`-Xmx256m`) y consulta en caliente los endpoints `/actuator/metrics/jvm.memory.used?tag=area:heap`, `jvm.memory.max?tag=area:heap` y `process.cpu.usage`.

En nuestra prueba en vivo con `pedidos-service` limitado a `256 MiB`, el heap usado en reposo fue `28.3 MB` (`2.8379776E7` bytes) frente a un máximo de `268.4 MB` (`2.68435454E8` bytes). Eso te demuestra cuánto margen real tienes antes de pedir `2 GiB` innecesarios por réplica.

#### Ejemplos

**Recorrido interactivo — leer métricas reales de heap y CPU en vivo:**

```animacion
ms13-finops
```

```bash
# Terminal 1: arranca pedidos-service acotado a -Xmx256m con metrics expuesto
java -Xmx256m -jar build/libs/reparto-ms-observabilidad-0.0.1-SNAPSHOT.jar \
  --server.port=18095 --management.endpoints.web.exposure.include=health,metrics

# Terminal 2: consulta memoria usada, máxima y uso de CPU en vivo
curl -s 'http://127.0.0.1:18095/actuator/metrics/jvm.memory.used?tag=area:heap'
curl -s 'http://127.0.0.1:18095/actuator/metrics/jvm.memory.max?tag=area:heap'
curl -s http://127.0.0.1:18095/actuator/metrics/process.cpu.usage
```

```salida
{"availableTags":[{"tag":"application","values":["pedidos-service"]},{"tag":"id","values":["G1 Old Gen","G1 Survivor Space","G1 Eden Space"]}],"baseUnit":"bytes","description":"The amount of used memory","measurements":[{"statistic":"VALUE","value":2.8379776E7}],"name":"jvm.memory.used"}
{"availableTags":[{"tag":"application","values":["pedidos-service"]},{"tag":"id","values":["G1 Old Gen","G1 Survivor Space","G1 Eden Space"]}],"baseUnit":"bytes","description":"The maximum amount of memory in bytes that can be used for memory management","measurements":[{"statistic":"VALUE","value":2.68435454E8}],"name":"jvm.memory.max"}
{"availableTags":[{"tag":"application","values":["pedidos-service"]}],"description":"The \"recent cpu usage\" for the Java Virtual Machine process","measurements":[{"statistic":"VALUE","value":0.0}],"name":"process.cpu.usage"}
```

#### Comprueba que funciona

1. Arranca el `.jar` con `-Xmx256m` y consulta `jvm.memory.used?tag=area:heap` entre comillas simples en `zsh`. **Debes ver:** la lectura en bytes (`~28 MB`) y el techo (`~268 MB`).
2. Repite la lectura después de enviar tráfico con `ab` o `curl` en bucle para observar el pico real bajo carga, no solo en reposo.
3. **Si no ves eso:** en `zsh` recuerda envolver la URL con `?` entre comillas simples para evitar el error `no matches found`.

---

### Tema 3: Right-Sizing en contenedores: `-XX:MaxRAMPercentage` y requests p95 · Experto · 20 min

#### Explicación

En Docker o Kubernetes, fijar `-Xmx` fijo ignora si aumentas la memoria del contenedor más adelante, mientras que dejarlo sin techo hace que la JVM asuma la memoria del host entero. Usando **`-XX:MaxRAMPercentage=75.0`**, reservas el `75 %` del contenedor para el heap y dejas el `25 %` libre para *metaspace*, hilos y *off-heap* de Netty.

Para los `resources` del contenedor, dimensiona `requests` según el consumo **p95** real (por ejemplo `cpu: "250m"`, `memory: "512Mi"`) en lugar de pedir `4000m` y `4Gi` por costumbre.

#### Ejemplos

**Recorrido interactivo — ajustar JVM y límites de contenedor al consumo real:**

```animacion
ms13-finops
```

**Archivo — variables de arranque y límites FinOps (`compose-finops.yaml`)**

```yaml
services:
  pedidos-service:
    image: reparto-ms/pedidos:latest
    environment:
      # Reserva margen del 25% para metaspace, stacks de hilos y buffers fuera del heap
      JAVA_TOOL_OPTIONS: "-XX:MaxRAMPercentage=75.0"
    deploy:
      resources:
        limits:
          # Tope estricto FinOps que evita consumo descontrolado y OOM en el nodo host
          memory: 512M
          cpus: "0.50"
```

```bash
docker compose -f compose-finops.yaml config --services
```

```salida
pedidos-service
```

#### Comprueba que funciona

1. Configura `JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0"` en la definición del servicio.
2. Comprueba tras carga real que `jvm.memory.used` (heap) + `nonheap` suma por debajo del `80 %` del límite de memoria del contenedor.
3. **Si no ves eso:** revisa si tienes hilos virtuales o buffers directos consumiendo memoria fuera del heap y sube el límite a `640M` manteniendo `MaxRAMPercentage=70.0`.

---

### Tema 4: El Observability Tax: por qué `probability: 1.0` arruina la factura · Experto · 20 min

#### Explicación

En el módulo 8 activamos `management.tracing.sampling.probability: 1.0` para ver el 100 % de las trazas mientras desarrollábamos en local. Si olvidas bajar ese parámetro al llegar a producción con `5.000 req/s`, cada petición genera varios *spans* hacia tu plataforma de trazas, disparando costos de red, ingestión y almacenamiento por encima incluso del cómputo de los propios microservicios (**Observability Tax**).

Sin embargo, bajar a *head sampling* fijo (`probability: 0.05` en el origen) tampoco es ideal: perderías el `95 %` de los errores `500` justo cuando necesitas depurar un incidente.

#### Ejemplos

**Recorrido interactivo — comparar *Head Sampling* ciego vs preservación de errores:**

```animacion
ms13-finops
```

**Comparativa de estrategias de muestreo:**

| Estrategia | Trazas guardadas | Costo | ¿Captura todos los errores 5xx? |
|---|---|---|---|
| `probability: 1.0` | 100 % | Muy alto | Sí |
| Head Sampling `0.05` | 5 % aleatorio | Bajo | No (pierde 95 % de fallos) |
| **Tail Sampling** (OTel Collector) | 100 % errores/lentos + 5 % sanos | Bajo (-85 %) | Sí (100 % garantizado) |

```bash
grep -n "sampling" otel-tail-sampling.yaml || true
```

```salida
(sin configuración en origen: el filtrado ocurre al final de la traza en el Collector)
```

#### Comprueba que funciona

1. Confirma en tus perfiles de producción (`application-prod.yml`) que no queda `probability: 1.0` enviando tráfico masivo sin filtro hacia proveedores externos.
2. Verifica que los servicios envían trazas por OTLP (`:4318`) hacia un **OpenTelemetry Collector** propio dentro de tu clúster.
3. **Si no ves eso:** separa `application-dev.yml` (`1.0`) de `application-prod.yml` (`OTLP -> Collector`).

---

### Tema 5: Tail Sampling en OpenTelemetry Collector (100 % errores, 5 % sanos) · Experto · 25 min

#### Explicación

Con **Tail Sampling**, las aplicaciones emiten sus *spans* al OpenTelemetry Collector, que espera unos segundos (`decision_wait: 10s`) a que termine la traza completa antes de decidir si la guarda o la descarta.

Así configuras tres políticas claras en `otel-tail-sampling.yaml`: retener el **100 %** de trazas con error (`ERROR`), el **100 %** de trazas lentas (`> 500 ms`), y muestrear apenas el **5 %** de peticiones rápidas y exitosas. Reduces hasta un 85 % la factura sin perder ni una sola pista ante caídas o lentitud p99.

#### Ejemplos

**Recorrido interactivo — política `otel-tail-sampling.yaml` lista para producción:**

```animacion
ms13-finops
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Traf["100 % trazas en OTel Collector"] --> Tail{"Tail Sampling (decision_wait: 10s)"}
  Tail -->|"ERROR o > 500 ms"| Keep["Guardar 100 %"]
  Tail -->|"Tráfico sano rápido"| Sample["Guardar 5 % (-85 % costo)"]
```

**Archivo — `otel-tail-sampling.yaml`**

```yaml
processors:
  tail_sampling:
    # Ventana de espera para evaluar la traza completa antes de conservarla o descartarla
    decision_wait: 10s
    policies:
      # Conserva el 100% de incidentes para diagnosticar cualquier fallo 5xx
      - name: errores-siempre
        type: status_code
        status_code:
          status_codes: [ERROR]
      # Conserva trazas lentas para investigar cuellos de botella p95/p99
      - name: lentos-siempre
        type: latency
        latency:
          threshold_ms: 500
      # Muestrea solo el 5% del tráfico sano evitando pagar el Observability Tax
      - name: trafico-sano-5pct
        type: probabilistic
        probabilistic:
          sampling_percentage: 5
```

```bash
grep -E "status_codes|threshold_ms|sampling_percentage" otel-tail-sampling.yaml
```

```salida
          status_codes: [ERROR]
          threshold_ms: 500
          sampling_percentage: 5
```

#### Comprueba que funciona

1. Valida que `otel-tail-sampling.yaml` incluye las tres políticas (`status_code`, `latency`, `probabilistic`).
2. Comprueba que `decision_wait` (`10s`) es mayor que el timeout máximo de tus peticiones HTTP para no evaluar la traza antes de que llegue el error del último servicio.
3. **Si no ves eso:** ajusta `decision_wait` según la duración máxima de tus flujos síncronos.

---

### Tema 6: El error más común: no alinear trazas al mismo Collector en Tail Sampling · Experto · 20 min

#### Explicación

Si escalas el OpenTelemetry Collector a 3 réplicas detrás de un balanceador *round-robin* normal, el *span* de `gateway-service` caerá en el Collector A mientras el *span* con el error `500` de `pagos-service` caerá en el Collector B. Ninguno verá la traza completa ni aplicará la política `ERROR` de forma consistente.

Para usar **Tail Sampling** en varias réplicas necesitas una capa previa con **`loadbalancing` exporter** enrutando por **`traceID`**, asegurando que todos los *spans* de una misma petición aterricen siempre en el mismo Collector.

#### Ejemplos

**Recorrido interactivo — evitar decisiones inconsistentes entre réplicas de Collector:**

```animacion
ms13-finops
```

```bash
curl -s 'http://127.0.0.1:18095/actuator/metrics/jvm.memory.used?tag=area:heap'
```

```salida
{"availableTags":[{"tag":"application","values":["pedidos-service"]},{"tag":"id","values":["G1 Old Gen","G1 Survivor Space","G1 Eden Space"]}],"baseUnit":"bytes","description":"The amount of used memory","measurements":[{"statistic":"VALUE","value":2.8379776E7}],"name":"jvm.memory.used"}
```

#### Comprueba que funciona

1. Con un solo Collector en entorno mediano, verifica que todos los microservicios apuntan al mismo endpoint OTLP.
2. Si escalas el Collector a múltiples nodos, agrega el procesador/exportador `loadbalancing` por `traceID` delante de la capa de `tail_sampling`.
3. **Si no ves eso:** busca trazas partidas con spans faltantes en Grafana Tempo o Jaeger.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si arrancas el mismo `.jar` primero con `-Xmx256m` y luego con `-Xmx2048m` sin tener carga real adicional, ¿qué cambiará exactamente en `/actuator/metrics/jvm.memory.max?tag=area:heap` frente a `jvm.memory.used`?
2. **Comprueba:** `jvm.memory.max` sube de `268 MB` a `~2.14 GB` mientras `jvm.memory.used` permanece cerca de `28 MB`, demostrando visualmente cuánto espacio ocioso estás reservando si sobre-dimensionas.

**Para ir más allá:** consulta la documentación oficial del [OpenTelemetry Tail Sampling Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms16-rightsizing
pregunta: El "right-sizing" en FinOps consiste en...
opciones:
- Comprar los servidores más grandes
- [x] Ajustar los recursos (CPU/memoria) de cada servicio a lo que realmente necesita, para no pagar de más
- Apagar todo de noche
- Usar una sola instancia
pista: Ni corto ni sobrado: lo justo.
paso: Sobredimensionar desperdicia dinero; quedarse corto degrada el servicio.
paso: El right-sizing mide el uso real y ajusta los recursos a esa medida.
```

```practica
id: ms16-tailsampling
pregunta: El "tail sampling" de trazas guarda...
opciones:
- Todas las trazas
- [x] Sobre todo las trazas interesantes (lentas o con error), para no almacenar ni pagar por todo
- Solo la primera traza del día
- Ninguna
pista: Decide qué guardar según cómo TERMINÓ la traza.
paso: Guardar el 100% de las trazas es caro.
paso: El tail sampling conserva las relevantes (errores, lentas) y descarta el ruido.
```
