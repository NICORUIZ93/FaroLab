# Módulo 15: Logging profesional con SLF4J y Logback

**Objetivo:** dejar de depurar con `System.out.println` y registrar como en producción: **SLF4J** como fachada, **niveles** (debug/info/warn/error) controlables sin recompilar, **MDC** para adjuntar contexto (como el `pedidoId`) a cada línea y seguir una traza entre miles, y **Logback** para dar formato y destino a los logs.

**Vienes de:** [Módulo 14: La JVM en producción: memoria, GC, diagnóstico y empaquetado](/curso/java/14).

**Sigues con:** [Módulo 16: Proyecto final integrador: Tienda Aurora de cero a producción](/curso/java/16).

## Aprende construyendo

### Tema 1: SLF4J y niveles: registrar en vez de imprimir · Experto · 50 min

#### Explicación

`System.out.println` sirve para un script de juguete, no para un servicio. No tiene **niveles** (no puedes decir "esto es un detalle de depuración, esto es un error"), no se puede **silenciar** en producción sin recompilar, y escribe siempre a la consola aunque quieras mandarlo a un archivo o a un recolector central.

**SLF4J** (Simple Logging Facade for Java) es la **fachada** estándar: tu código programa contra `Logger` y en el arranque eliges la implementación real (aquí **Logback**). Cada mensaje lleva un **nivel**: `error` (algo se rompió), `warn` (algo sospechoso), `info` (hitos del negocio), `debug` (detalle para diagnosticar). El nivel raíz configurado decide qué se imprime: con nivel `INFO`, los `debug` se descartan **sin tocar el código**. Además se usa la forma con `{}`: `log.info("monto={}", monto)` solo construye el texto si ese nivel está activo.

#### Ejemplos

```animacion
j15-slf4j-niveles
```

**Entiende cada pieza antes de programar:**

| Pieza | Por qué existe | Qué se rompe si la quitas |
|---|---|---|
| `LoggerFactory.getLogger("pedidos")` | Obtiene el logger de la fachada SLF4J | Vuelves a `System.out`, sin niveles ni destinos |
| Niveles `debug/info/warn/error` | Clasifican la importancia del mensaje | No puedes bajar el ruido en producción sin recompilar |
| Forma `"monto={}", monto` | Difiere la construcción del texto al nivel activo | Gastas CPU concatenando textos que nunca se imprimen |

**Ejecución real con Logback (nivel raíz = INFO):**

```bash
javac -cp slf4j-api.jar Demo.java
java -cp .:slf4j-api.jar:logback-classic.jar:logback-core.jar Demo
```

```salida
10:30:00 INFO  pedidos - servicio arrancado puerto=8080
10:30:00 INFO  pedidos - pedido recibido monto=45000
```

La línea `log.debug(...)` no aparece: el nivel raíz es `INFO`. Para verla en desarrollo basta cambiar la configuración a `DEBUG`, sin recompilar.

#### Comprueba que funciona

Cambia el nivel raíz de `INFO` a `DEBUG` en la configuración y vuelve a ejecutar **sin recompilar**: ahora sí aparece la línea de `debug`. Eso prueba el valor de los niveles: el mismo binario registra distinto según la configuración del entorno.

### Tema 2: MDC: contexto por petición para seguir una traza · Experto · 45 min

#### Explicación

En un servicio con muchas peticiones en paralelo, un mensaje como "pedido recibido" es inútil si no dice **de qué pedido**. El **MDC** (Mapped Diagnostic Context) resuelve esto: `MDC.put("pedidoId", id)` guarda un valor en el **contexto del hilo** actual, y el patrón de Logback `%X{pedidoId}` lo imprime en **cada** línea de ese hilo sin que tengas que pasarlo mensaje por mensaje. Al terminar la petición se hace `MDC.clear()` para no filtrar el contexto a la siguiente.

Así, filtrando por `pedidoId=P-100` en tu recolector de logs, reconstruyes **toda** la historia de ese pedido aunque entre sus líneas haya miles de otras peticiones.

#### Ejemplos

```animacion
j15-mdc-contexto
```

**Patrón de Logback usado (nota el `%X{pedidoId}`):**

```bash
# pattern: %d{HH:mm:ss} %-5level [%X{pedidoId:-sin-ctx}] %logger - %msg%n
java -cp .:slf4j-api.jar:logback-classic.jar:logback-core.jar Demo
```

```salida
10:30:00 INFO  [sin-ctx] pedidos - servicio arrancado puerto=8080
10:30:00 INFO  [P-100] pedidos - pedido recibido monto=45000
10:30:00 ERROR [P-100] pedidos - fallo al parsear monto
java.lang.NumberFormatException: For input string: "x"
	at Demo.main(Demo.java:10)
10:30:00 WARN  [sin-ctx] pedidos - sin pedidoId en contexto
```

Fíjate: mientras hubo `MDC.put`, las líneas llevan `[P-100]`; tras `MDC.clear()` vuelven a `[sin-ctx]`. Y al pasar la excepción como último argumento a `log.error`, Logback imprime la traza completa automáticamente.

#### Comprueba que funciona

Registra un `log.info` **antes** del `MDC.put` y otro **después** del `MDC.clear`: ambos deben salir con `[sin-ctx]`, y solo los de en medio con `[P-100]`. Eso confirma que el contexto está acotado a la petición y no se filtra. Prueba también quitar el `.clear()` y verás por qué es obligatorio: el id se arrastra a la siguiente petición del mismo hilo.

## Autoevaluación del capítulo

```practica
id: j15-nivel-debug
pregunta: Con el nivel raíz de Logback en INFO, ¿cuántas de estas tres llamadas imprimen una línea? log.debug(...), log.info(...), log.error(...)
respuesta: 2
tolerancia: 0
paso: El nivel INFO imprime INFO y todo lo más grave (WARN, ERROR); descarta lo menos grave (DEBUG, TRACE).
paso: info y error salen (2); debug se descarta. Respuesta: 2.
```

```practica
id: j15-mdc-salida
pregunta: Con el patrón [%X{pedidoId:-sin-ctx}], tras hacer MDC.clear() ¿qué texto aparece entre corchetes en la siguiente línea de log?
texto: sin-ctx
paso: MDC.clear() borra el pedidoId del contexto del hilo.
paso: El patrón usa el valor por defecto tras los dos puntos y el guion (:-sin-ctx) cuando la clave no está. Aparece: sin-ctx.
```

## Qué sigue

En el **Módulo 16** integras todo en el proyecto final Tienda Aurora de cero a producción, ahora con un logging serio: niveles por entorno y trazas correlacionadas por `pedidoId`.
