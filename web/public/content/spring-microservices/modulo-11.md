# Módulo 11: Patrón Saga y acciones compensatorias

**Objetivo:** coordinar transacciones de negocio que cruzan `pedidos-service`, `conductores-service` y `pagos-service` en **`reparto-ms`** con **Spring Boot 4.2** y **Java 25** mediante el patrón **Saga**, diseñando acciones compensatorias idempotentes que liberen al conductor reservado cuando un cobro falla y probándolo **en caliente** con `./gradlew bootRun` + `curl`.

**Vienes de:** [Módulo 10: Consumidores idempotentes y deduplicación transaccional](/curso/spring-microservices/10).

**Sigues con:** [Módulo 12: Evolución de contratos (Expand & Contract) y reproceso DLT](/curso/spring-microservices/12).

## Aprende construyendo

### Tema 1: Dónde estamos · Experto · 15 min

#### Explicación

En `reparto-ms` cada microservicio es dueño exclusivo de su base de datos: `pedidos-service` guarda el pedido, `conductores-service` reserva al repartidor disponible y `pagos-service` procesa el pago. Como no existe un `ROLLBACK` SQL mágico que abarque tres servidores distintos, si reservas al conductor `cond-8` y un segundo después la tarjeta del cliente es rechazada, `cond-8` quedaría bloqueado para siempre.

Una **Saga** resuelve esto encadenando transacciones locales donde cada paso confirmado tiene definida una **acción compensatoria** explícita que revierte su efecto de negocio si un paso posterior falla.

#### Ejemplos

**Recorrido interactivo — del conductor bloqueado a la compensación automática en Saga:**

```animacion
ms11-sagas
```

**Entiende cada concepto antes de elegir cómo coordinar:**

| Concepto | Qué es | Qué pasa si falta |
|---|---|---|
| Transacción compensable | Paso que puede deshacerse después (`reservarConductor` -> `liberarConductor`) | Recursos bloqueados permanentemente ante fallos parciales |
| Transacción pivote | El punto de no retorno de la Saga (por ejemplo `cobrarPago`) | No sabes qué pasos deben compensarse y cuáles avanzar |
| Compensación idempotente | Acción que puede reintentarse varias veces sin dañar el estado | Un reintento de red libera dos veces o corrompe cupos |

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Lista los pasos de creación de un pedido en `reparto-ms` (`Crear Pedido` -> `Reservar Conductor` -> `Cobrar Pago`) e identifica la compensación de cada uno (`Cancelar Pedido`, `Liberar Conductor`).
2. Observa que una compensación **no** borra filas históricas: registra una operación inversa auditable.
3. **Si no ves eso:** revisa tus estados de pedido (`CREADO`, `CONFIRMADO`, `CANCELADO_POR_PAGO`).

---

### Tema 2: Coreografía vs Orquestación: cuándo usar cada una · Experto · 20 min

#### Explicación

Existen dos formas de coordinar una Saga. En **coreografía**, no hay coordinador central: `pedidos-service` emite `PedidoCreado`, `conductores-service` escucha y emite `ConductorReservado`, `pagos-service` escucha y si falla emite `PagoRechazado` para que los anteriores se compensen. Funciona bien con 2 servicios, pero con 4 o más el flujo queda disperso y es propenso a ciclos ocultos.

En **orquestación**, una clase explícita (`PedidoSagaOrquestador` en `pedidos-service`) dirige paso a paso la máquina de estados: manda reservar conductor, manda cobrar y, si el cobro se rechaza, ordena de inmediato liberar al conductor. Para flujos críticos de cobro y despacho, la orquestación es mucho más clara de leer, probar y monitorear.

#### Ejemplos

**Recorrido interactivo — máquina de estados explícita en `PedidoSagaOrquestador`:**

```animacion
ms11-sagas
```

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#dbeafe', 'primaryTextColor': '#0f172a', 'primaryBorderColor': '#2563eb', 'lineColor': '#475569', 'secondaryColor': '#dcfce7', 'tertiaryColor': '#fef3c7', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
  Ini["Pedido CREADO"] --> Res["1. Reservar conductor (cond-8)"]
  Res --> Cob{"2. Cobrar pago (pivote)"}
  Cob -->|"Aprobado"| Ok["COMPLETADA (conductor asignado)"]
  Cob -->|"Rechazado"| Comp["3. Compensar: liberar cond-8 -> COMPENSADA"]
```

```bash
./gradlew compileJava
```

```salida
> Task :compileJava
BUILD SUCCESSFUL
```

#### Comprueba que funciona

1. Compara coreografía vs orquestación: usa coreografía para notificaciones secundarias (enviar correo o puntos de fidelidad) y orquestación cuando hay dinero o inventario/conductores bloqueados.
2. Verifica que el estado de la Saga se persiste para poder retomar pasos pendientes si el orquestador se reinicia.
3. **Si no ves eso:** añade una columna `estado_saga` en tu tabla de pedidos.

---

### Tema 3: Implementar `PedidoSagaOrquestador` en `pedidos-service` · Experto · 25 min

#### Explicación

Construyamos el orquestador en `co.reparto.pedidos`: primero reserva el conductor solicitado y luego evalúa el cobro. Si el monto supera el cupo permitido (simulando rechazo bancario), ejecuta inmediatamente la acción compensatoria `conductoresReservados.remove(conductorId)` y marca la Saga como `COMPENSADA`.

#### Ejemplos

**Recorrido interactivo — código completo del orquestador y su acción compensatoria:**

```animacion
ms11-sagas
```

**Archivo — `PatronesLiveService.java` / `PedidoSagaOrquestador`**

```java
public Map<String, Object> ejecutarSaga(long pedidoId, String conductorId, int valorCentavos) {
    // Paso 1 de la Saga: reserva provisional sujeta a compensación posterior
    conductoresReservados.add(conductorId);
    if (valorCentavos > 500_000) {
        // Acción compensatoria semántica (no rollback SQL) al fallar la validación de pago
        conductoresReservados.remove(conductorId);
        return Map.of(
                "pedidoId", pedidoId,
                "estadoSaga", "COMPENSADA",
                "conductorReservado", conductoresReservados.contains(conductorId),
                "motivo", "Pago rechazado: conductor liberado automáticamente");
    }
    return Map.of(
            "pedidoId", pedidoId,
            "estadoSaga", "COMPLETADA",
            "conductorReservado", conductoresReservados.contains(conductorId));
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

1. Verifica que `conductoresReservados.remove(conductorId)` es naturalmente idempotente: llamarlo dos veces sobre el mismo `conductorId` deja exactamente el mismo estado libre sin lanzar error.
2. En llamadas HTTP o Kafka reales hacia `conductores-service`, envía el `pedidoId` en la compensación (`DELETE /reservas/{pedidoId}`) para no liberar por accidente otra carrera nueva del mismo conductor.
3. **Si no ves eso:** asocia siempre la reserva al par `(pedidoId, conductorId)`.

---

### Tema 4: Prueba en caliente: `./gradlew bootRun` + `COMPLETADA` vs `COMPENSADA` con `curl` · Experto · 25 min

#### Explicación

Probemos ambos caminos de la Saga **en caliente** contra el servidor real: arrancamos `./gradlew bootRun` y desde otra terminal enviamos primero un pedido válido de `18000` centavos (`COMPLETADA`, conductor reservado) y luego un pedido de `999000` centavos que provoca rechazo de pago y dispara la compensación en vivo (`COMPENSADA`, conductor liberado).

#### Ejemplos

**Recorrido interactivo — probar éxito y compensación en vivo con `curl`:**

```animacion
ms11-sagas
```

```bash
# Terminal 1: arranca el servicio real
./gradlew bootRun

# Terminal 2 — Caso 1: pago aprobado -> Saga COMPLETADA
curl -s -X POST http://localhost:8080/sagas/pedidos \
  -H "Content-Type: application/json" \
  -d '{"pedidoId":101,"conductorId":"cond-7","valorCentavos":18000}'

# Terminal 2 — Caso 2: pago rechazado -> Saga COMPENSADA y conductor liberado
curl -s -X POST http://localhost:8080/sagas/pedidos \
  -H "Content-Type: application/json" \
  -d '{"pedidoId":102,"conductorId":"cond-8","valorCentavos":999000}'
```

```salida
=== Caso 1 (pago aprobado) ===
{"pedidoId":101,"estadoSaga":"COMPLETADA","conductorReservado":true}

=== Caso 2 (pago rechazado -> compensación ejecutada en vivo) ===
{"estadoSaga":"COMPENSADA","pedidoId":102,"motivo":"Pago rechazado: conductor liberado automáticamente","conductorReservado":false}
```

#### Comprueba que funciona

1. Ejecuta ambos `curl` con `./gradlew bootRun` corriendo. **Debes ver:** `"conductorReservado": true` para el pedido `101` y `"conductorReservado": false` con `"estadoSaga": "COMPENSADA"` para el pedido `102`.
2. Comprueba que tras el rechazo del pedido `102`, `cond-8` puede asignarse inmediatamente a un nuevo pedido válido de `15000` centavos.
3. **Si no ves eso:** revisa que la rama de rechazo ejecuta `remove(conductorId)` antes de retornar.

---

### Tema 5: Aislamiento semántico (estados intermedios visibles) · Experto · 20 min

#### Explicación

A diferencia de una transacción ACID local (que posee aislamiento `READ COMMITTED` o `SERIALIZABLE`), las Sagas **no tienen aislamiento automático**: entre el paso 1 y el paso 3 otros usuarios pueden consultar el pedido. Si marcas el pedido como `CONFIRMADO` desde el segundo cero y luego el pago falla, el cliente habrá visto en pantalla «Pedido confirmado» seguido de una cancelación confusa (**lectura sucia de negocio**).

La técnica de **aislamiento semántico** consiste en usar estados intermedios explícitos (`PENDIENTE_PAGO`, `RESERVANDO_CONDUCTOR`) que comunican honestamente en la interfaz que la operación sigue en curso hasta que el paso pivote termine.

#### Ejemplos

**Recorrido interactivo — evitar promesas falsas con estados semánticos intermedios:**

```animacion
ms11-sagas
```

```java
// Estados intermedios explícitos para evitar lecturas sucias mientras la Saga termina
public enum EstadoPedidoSaga {
    PENDIENTE_CONDUCTOR,
    PENDIENTE_PAGO,
    CONFIRMADO,
    CANCELADO_SIN_COBRO
}
```

```bash
echo "Transición limpia: PENDIENTE_CONDUCTOR -> PENDIENTE_PAGO -> CANCELADO_SIN_COBRO"
```

```salida
Transición limpia: PENDIENTE_CONDUCTOR -> PENDIENTE_PAGO -> CANCELADO_SIN_COBRO
```

#### Comprueba que funciona

1. Verifica que `pedidos-service` nunca expone `CONFIRMADO` ni dispara notificaciones de «Tu repartidor ya va en camino» antes de que `pagos-service` confirme el cobro.
2. Comprueba que las pantallas de Angular y Flutter muestran un estado claro «Verificando pago...» mientras el estado es `PENDIENTE_PAGO`.
3. **Si no ves eso:** separa el estado inicial `PENDIENTE_PAGO` del estado final `CONFIRMADO`.

---

### Tema 6: El error más común: confundir un timeout de red con un rechazo de negocio · Experto · 15 min

#### Explicación

En una Saga debes distinguir dos fallos completamente opuestos al llamar a `pagos-service`:
- **Rechazo de negocio (`422` / `PagoRechazadoException`):** sabemos con certeza que no se cobró -> **compensar de inmediato** liberando al conductor.
- **Timeout de red (`SocketTimeoutException` / `503`):** no sabemos si el cobro ocurrió o no -> **NO compensar a ciegas**; reintentar con la misma `Idempotency-Key` o consultar el estado del pago primero, porque si compensas sin verificar podrías cancelar un pedido que sí fue cobrado.

#### Ejemplos

**Recorrido interactivo — distinguir rechazo confirmado vs timeout incierto:**

```animacion
ms11-sagas
```

```bash
curl -s -X POST http://localhost:8080/sagas/pedidos \
  -H "Content-Type: application/json" \
  -d '{"pedidoId":102,"conductorId":"cond-8","valorCentavos":999000}'
```

```salida
{"estadoSaga":"COMPENSADA","pedidoId":102,"motivo":"Pago rechazado: conductor liberado automáticamente","conductorReservado":false}
```

#### Comprueba que funciona

1. Revisa tus bloques `catch` en el orquestador: solo excepciones de rechazo de negocio confirmado disparan compensación directa; errores transitorios de red pasan primero por reintento idempotente.
2. Verifica que toda compensación fallida por caída temporal de `conductores-service` se reintenta hasta completarse.
3. **Si no ves eso:** combina `PedidoSagaOrquestador` con Outbox/colas para garantizar que la orden de compensación nunca se pierda en memoria.

**Rompe y comprueba (2 min — aprende provocando el fallo):**

1. **Predice:** si en `ejecutarSaga(...)` comentas `conductoresReservados.remove(conductorId);` y lanzas en caliente el `curl` del pedido `102` (`999000` centavos), ¿qué devolverá `conductorReservado`?
2. **Comprueba:** devolverá `"conductorReservado": true` dejando a `cond-8` secuestrado pese a que el pedido falló; restaura la compensación y vuelve a comprobar `"conductorReservado": false`.

**Para ir más allá:** consulta la guía de [Saga Pattern en Microservices.io](https://microservices.io/patterns/data/saga.html).


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms11-saga
pregunta: Un patrón Saga coordina una operación que cruza varios servicios usando...
opciones:
- Una transacción ACID global
- [x] Una serie de pasos locales, cada uno con su acción COMPENSATORIA si algo falla
- Un bloqueo de toda la BD
- Un único servicio
pista: No hay transacción distribuida; se compensa.
paso: No se puede hacer un commit atómico entre varias BD.
paso: La saga ejecuta pasos y, si uno falla, deshace los previos con compensaciones.
```

```practica
id: ms11-compensacion
pregunta: Si en una saga ya se cobró pero falla el envío, la acción compensatoria sería...
opciones:
- Cobrar otra vez
- [x] Reembolsar el cobro
- Ignorar el error
- Borrar el pedido de la BD de otro servicio
pista: Deshacer lo ya hecho.
paso: El cobro fue un paso completado.
paso: Su compensación para revertirlo es el reembolso.
```
