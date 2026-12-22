# Módulo 18: Integración de pasarela de pago en `pagos-service`

**Vienes de:** [Módulo 17: Anti-patrones y migración incremental con Strangler Fig](/curso/spring-microservices/17).

**Sigues con:** [Módulo 19: Capa anticorrupción (ACL): aislar sistemas externos](/curso/spring-microservices/19).

En los módulos anteriores `pagos-service` cobraba "de mentira". Ahora lo conectas a una **pasarela de pago** externa (como Wompi, Stripe o Adyen) de forma confiable. Cobrar contra un tercero por red tiene tres riesgos clásicos, y este módulo los resuelve los tres: cobrar dos veces, aceptar un aviso falso de pago, y quedar descuadrado con la pasarela.

**Objetivo:** que `pagos-service` cobre de forma **idempotente**, verifique los **webhooks firmados** de la pasarela y **concilie** sus cobros con el reporte de la pasarela, todo verificado con código ejecutable.

## Aprende construyendo

### Tema 1: Cobro idempotente contra la pasarela · Experto · 25 min

#### Explicación

El consumidor de Kafka ya te enseñó (módulo 10) que todo mensaje puede llegar **duplicado**. Si `pagos-service` cobra cada vez que ve `PedidoCreado`, cobras dos veces la tarjeta. La defensa es la **clave de idempotencia**: una clave única por intento que viaja a la pasarela y que tú guardas. Si llega un reintento con la misma clave, devuelves el cobro ya hecho **sin volver a llamar** a la pasarela. Reintentar deja de ser peligroso.

#### Ejemplos

```animacion
ms18-cobro-idempotente
```

El servicio guarda el resultado por clave y corta el segundo intento:

```java
record Cobro(String id, long monto, String estado, boolean repetido) {}
Cobro cobrar(String idempotencyKey, long monto) {
  if (almacen.containsKey(idempotencyKey)) {          // ya cobrado: no llamar a la pasarela
    Cobro prev = almacen.get(idempotencyKey);
    return new Cobro(prev.id(), prev.monto(), prev.estado(), true);
  }
  Cobro c = new Cobro("CHG-" + (almacen.size() + 1), monto, "APROBADO", false);
  almacen.put(idempotencyKey, c);
  return c;
}
```

```salida
1er intento:  Cobro[id=CHG-1, monto=45000, estado=APROBADO, repetido=false]
2do intento:  Cobro[id=CHG-1, monto=45000, estado=APROBADO, repetido=true]
cobros reales en el sistema: 1
```

#### Comprueba que funciona

Los dos intentos con la clave `key-abc` devolvieron el **mismo** `CHG-1`, el segundo marcado `repetido=true`, y en el sistema quedó **un solo** cobro. El reintento de Kafka ya no genera un segundo cargo. En producción ese `almacen` es una tabla con la clave como índice único, no un mapa en memoria.

### Tema 2: Webhooks firmados de la pasarela · Experto · 25 min

#### Explicación

La pasarela no te hace esperar en línea a que el banco apruebe: te avisa después con un **webhook**, una petición HTTP a tu endpoint. El peligro es que cualquiera podría mandarte un webhook falso de "cobro aprobado". Por eso la pasarela **firma** cada webhook con un secreto compartido (HMAC-SHA256) y manda la firma en una cabecera. Tú recalculas la firma sobre el cuerpo recibido y la comparas con `MessageDigest.isEqual` (comparación de tiempo constante). Si no coincide, lo rechazas.

#### Ejemplos

```animacion
ms18-webhook-firmado
```

Solo pasa el webhook cuya firma coincide:

```java
String firmar(String cuerpo, String secreto) throws Exception {
  Mac mac = Mac.getInstance("HmacSHA256");
  mac.init(new SecretKeySpec(secreto.getBytes(UTF_8), "HmacSHA256"));
  byte[] h = mac.doFinal(cuerpo.getBytes(UTF_8));
  return HexFormat.of().formatHex(h);
}
boolean verificar(String cuerpo, String firma, String secreto) throws Exception {
  return MessageDigest.isEqual(firmar(cuerpo, secreto).getBytes(), firma.getBytes());
}
```

```salida
webhook legitimo   -> aceptado: true
webhook falsificado -> aceptado: false
```

#### Comprueba que funciona

El webhook con la firma correcta pasó (`true`); el mismo evento con un solo carácter cambiado en la firma fue rechazado (`false`). Sin el secreto de la pasarela nadie puede falsificar un "cobro aprobado". El secreto vive en una variable de entorno o en el vault, nunca en el código, como viste en seguridad.

### Tema 3: Conciliación de cobros · Experto · 20 min

#### Explicación

Aunque todo salga bien, tus registros y los de la pasarela pueden quedar distintos: un reembolso que la pasarela procesó y tú no registraste, o un cobro que se aprobó y tu webhook se perdió. La **conciliación** compara, cada día, tu lista de cobros con el reporte de la pasarela y saca las **diferencias** para revisarlas. Es la red de seguridad que atrapa lo que se escapó entre los dos sistemas.

#### Ejemplos

```animacion
ms18-conciliacion
```

Cruzas ambas listas por referencia y reportas lo que no cuadra:

```java
var nuestros = List.of(new Mov("CHG-1","APROBADO"), new Mov("CHG-2","APROBADO"), new Mov("CHG-3","PENDIENTE"));
var pasarela = Map.of("CHG-1","APROBADO", "CHG-2","REEMBOLSADO", "CHG-3","APROBADO");
for (var m : nuestros)
  if (!pasarela.get(m.ref()).equals(m.estado()))
    System.out.println("  " + m.ref() + ": nosotros=" + m.estado() + " pasarela=" + pasarela.get(m.ref()));
```

```salida
diferencias a revisar:
  CHG-2: nosotros=APROBADO pasarela=REEMBOLSADO
  CHG-3: nosotros=PENDIENTE pasarela=APROBADO
```

#### Comprueba que funciona

El conciliador encontró dos diferencias reales: un cobro que la pasarela reembolsó y nosotros dábamos por aprobado (`CHG-2`), y uno que se aprobó sin que nos llegara el webhook (`CHG-3`). Esas dos filas son las que un proceso o un humano debe corregir. Sin conciliación, ese dinero quedaría mal contado.

## Qué sigue

En el **Módulo 19** cierras el curso: integras toda la arquitectura `reparto-ms` en producción —con este `pagos-service` ya confiable— y le haces una prueba de caos.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms18-idem
pregunta: Con una clave de idempotencia, si llega dos veces el mismo cobro, ¿cuántos cargos reales ocurren?
respuesta: 1
tolerancia: 0
pista: Lo viste ejecutado en este módulo (CHG-1 repetido).
paso: El primer intento cobra y guarda el resultado por su clave.
paso: El segundo con la misma clave devuelve el guardado sin volver a cobrar: 1 cargo.
```

```practica
id: ms18-webhook
pregunta: ¿Cómo sabe tu servicio que un webhook vino de verdad de la pasarela y no de un atacante?
opciones:
- Porque llega por HTTPS
- [x] Verificando la firma HMAC del cuerpo con el secreto compartido
- Porque trae un id
- Porque el estado dice "aprobado"
pista: La pasarela firma el cuerpo con un secreto.
paso: Cualquiera puede enviar un POST a tu URL.
paso: Solo quien tiene el secreto produce la firma HMAC correcta, que tú verificas.
```
