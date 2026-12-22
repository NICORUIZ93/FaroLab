# Módulo 20: Event Sourcing y CQRS

**Objetivo:** guardar los **eventos** (hechos del pasado) en vez de solo el último estado, y reconstruir el estado plegándolos (**Event Sourcing**); y separar el modelo de **escritura** del de **lectura** con proyecciones a medida (**CQRS**). Son los patrones con los que un sistema de microservicios conserva su historia completa y sirve consultas rápidas sin forzar un único modelo para todo.

**Vienes de:** [Módulo 19: Capa anticorrupción (ACL): aislar sistemas externos](/curso/spring-microservices/19).

**Sigues con:** [Módulo 21: Proyecto final: `reparto-ms` en producción y prueba de caos](/curso/spring-microservices/21).

## Aprende construyendo

### Tema 1: Event Sourcing: el estado es la suma de los eventos · Experto · 55 min

#### Explicación

El modelo clásico guarda el **estado actual** y lo sobrescribe (`UPDATE pedidos SET estado='ENVIADO'`). Funciona, pero **pierde la historia**: cuando algo va mal, no sabes cómo el pedido llegó a ese estado ni cuándo. **Event Sourcing** invierte la idea: la fuente de verdad es un **log append-only de eventos** (`PedidoCreado`, `PedidoPagado`, `PedidoEnviado`). Nunca borras ni modificas: solo **agregas** eventos.

El estado actual deja de almacenarse y pasa a **calcularse**: se empieza vacío y se **pliega** (fold) cada evento sobre el anterior con una función `aplicar(estado, evento)`. Como los eventos son inmutables y están ordenados, puedes reconstruir el estado en cualquier punto del tiempo, auditar qué pasó y hasta corregir un error **agregando un evento compensatorio** en vez de reescribir el pasado.

#### Ejemplos

```animacion
ms20-event-sourcing
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| Log append-only de eventos | Es la fuente de verdad; conserva toda la historia | Vuelves al UPDATE destructivo, sin auditoría |
| `sealed interface Evento` | Cierra el conjunto de eventos posibles | El `switch` de `aplicar` deja de ser exhaustivo |
| `aplicar(estado, evento)` (fold) | Reconstruye el estado plegando el log | No puedes derivar el estado actual desde los eventos |

**Ejecución real (plegando el log de 3 eventos):**

```bash
javac Es.java && java Es
```

```salida
Estado reconstruido: Pedido[id=P-100, monto=45000, estado=ENVIADO, guia=GUIA-7788]
Eventos en el log:   3
```

El estado `ENVIADO` no se guardó: se **calculó** aplicando los tres eventos en orden. El log sigue intacto para auditar o reconstruir cualquier punto anterior.

#### Comprueba que funciona

Agrega un cuarto evento `PedidoDevuelto` al final del log y una rama en `aplicar` para él. Sin tocar los eventos anteriores, el estado reconstruido pasa a `DEVUELTO`. Eso demuestra lo esencial de Event Sourcing: el presente se corrige **agregando** un hecho nuevo, nunca reescribiendo los pasados.

### Tema 2: CQRS: separar el modelo de escritura del de lectura · Experto · 45 min

#### Explicación

**CQRS** (Command Query Responsibility Segregation) separa dos responsabilidades que suelen mezclarse: **comandos** (escribir: cambian estado y producen eventos) y **consultas** (leer: devuelven datos ya listos para una pantalla). Un único modelo que sirva para ambas cosas termina lleno de reglas de negocio y, a la vez, de formas de lectura que no encajan.

Con Event Sourcing, CQRS encaja de forma natural: el lado de escritura solo agrega eventos; el lado de lectura construye **proyecciones** (vistas materializadas) recorriendo esos eventos y armando exactamente la forma que cada consulta necesita (una vista de seguimiento, otra de facturación, otra de métricas). Si mañana necesitas una vista nueva, la construyes **releyendo el log** desde el principio, sin tocar el lado de escritura.

#### Ejemplos

```animacion
ms20-cqrs
```

**La proyección de lectura se deriva del mismo log de eventos:**

```bash
java Es
```

```salida
Vista de seguimiento (read model): {P-100=GUIA-7788}
```

La vista de seguimiento es un modelo de **lectura** distinto del de escritura: se arma a partir de los eventos `PedidoEnviado`, optimizada para responder "¿cuál es la guía del pedido P-100?" sin recorrer todo el dominio.

#### Comprueba que funciona

Construye una **segunda** proyección a partir del mismo log: una vista de facturación que sume el `monto` de los `PedidoCreado`. Verás que ambos modelos de lectura coexisten sobre el mismo log, cada uno con su forma. Esa es la ventaja de CQRS: tantas vistas de lectura como necesites, todas derivadas de la única fuente de verdad.

## Autoevaluación del capítulo

```practica
id: ms20-plegar
pregunta: En Event Sourcing, si el log tiene 3 eventos (Creado, Pagado, Enviado), ¿cuántos eventos se recorren para reconstruir el estado actual?
respuesta: 3
tolerancia: 0
paso: El estado no se guarda: se calcula plegando el log completo desde el inicio.
paso: Se aplican los 3 eventos en orden. Respuesta: 3.
```

```practica
id: ms20-corregir
pregunta: En Event Sourcing, para corregir un pedido que quedó mal, ¿se modifica el evento viejo o se agrega un evento nuevo compensatorio?
texto: se agrega un evento nuevo
texto: agregar un evento nuevo
texto: evento nuevo
texto: evento compensatorio
paso: El log es append-only: los eventos del pasado son inmutables.
paso: La corrección se hace agregando un evento compensatorio, nunca reescribiendo el pasado.
```

## Qué sigue

En el **Módulo 21** llevas `reparto-ms` a producción con prueba de caos, ya con la opción de conservar la historia completa (Event Sourcing) y servir lecturas a medida (CQRS).
