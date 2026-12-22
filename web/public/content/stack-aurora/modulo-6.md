# Módulo 6: Pasarelas de pago (AuroraPay)

**Vienes de:** [Módulo 5: Eventos y tiempo real](/curso/stack-aurora/5).

**Sigues con:** [Módulo 7: Pruebas automáticas](/curso/stack-aurora/7).

Cobrar es el momento más delicado de un sistema: si algo falla, puedes cobrar dos veces o no enterarte de que un pago se aprobó. Aquí integras una pasarela de pago ficticia, **AuroraPay**, con las tres piezas que hacen un cobro confiable: **idempotencia** (nunca cobrar dos veces), **webhooks firmados** (enterarte del resultado de forma segura) y **conciliación** (cuadrar tus registros con los de la pasarela). Usas el patrón anticorrupción del [Módulo 4](/curso/stack-aurora/4).

**Necesitas:** el [servicio seguro del Módulo 3](/curso/stack-aurora/3) y el ACL del [Módulo 4](/curso/stack-aurora/4).

**Al terminar podrás:**
- Evitar cobros duplicados con una clave de idempotencia.
- Recibir y verificar webhooks firmados de la pasarela.
- Conciliar tus cobros con el reporte de la pasarela y detectar diferencias.

## Aprende construyendo

### Tema 1: Idempotencia: nunca cobrar dos veces · Integración · 50 min

#### Explicación

El usuario da doble clic en "Pagar", o la red reintenta la petición: llegan **dos** solicitudes de cobro idénticas. Sin protección, cobras dos veces. La solución es la **clave de idempotencia**: el cliente genera una clave única para ese intento de pago y la manda en cada reintento. El servidor guarda el resultado por esa clave; si llega otra petición con la misma clave, devuelve el resultado guardado **sin volver a cobrar**. Así, reintentar es seguro.

#### Ejemplos

Dos peticiones con la misma clave producen un solo cobro:

```mermaid
flowchart LR
  C["Cliente (doble clic)"] -->|Idempotency-Key: abc| S["Servicio de cobros"]
  S --> Q{"¿clave vista antes?"}
  Q -->|no| N["cobra y guarda"]
  Q -->|sí| R["devuelve el guardado, no cobra"]
```

```ts
app.post('/cobros', (req, res) => {
  const clave = req.header('Idempotency-Key');
  if (cobros.has(clave)) return res.json({ ...cobros.get(clave), repetido: true }); // ya cobrado
  const cobro = { id: nuevoId(), monto: req.body.monto, estado: 'APROBADO' };
  cobros.set(clave, cobro);
  res.status(201).json({ ...cobro, repetido: false });
});
```

```salida
1er intento: {"id":"CHG-50799c","monto":45000,"estado":"APROBADO","repetido":false}
2do intento (misma clave): {"id":"CHG-50799c","monto":45000,"estado":"APROBADO","repetido":true}
cobros reales en el sistema: 1
```

#### Comprueba que funciona

Las dos peticiones devolvieron el **mismo** `id` (`CHG-50799c`), la segunda marcada `repetido: true`, y en el sistema quedó **un solo** cobro. El doble clic ya no cobra dos veces. En producción esa clave se guarda en la base de datos, no en memoria, para que funcione aunque el servidor se reinicie.

### Tema 2: Webhooks firmados · Integración · 45 min

#### Explicación

AuroraPay no te hace esperar en línea a que el banco apruebe: te avisa después con un **webhook**, una petición HTTP que la pasarela manda a tu servidor cuando el cobro cambia de estado. El peligro es que cualquiera podría mandar a tu URL un webhook falso diciendo "cobro aprobado".

Por eso la pasarela **firma** cada webhook con un secreto compartido (HMAC-SHA256) y manda la firma en una cabecera. Tú recalculas la firma sobre el cuerpo recibido y la comparas: si no coincide, el webhook es falso y lo rechazas. La comparación se hace con `timingSafeEqual` para no filtrar información por el tiempo de respuesta.

#### Ejemplos

Solo pasa el webhook cuya firma coincide:

```mermaid
flowchart LR
  A["AuroraPay firma el evento"] -->|cuerpo + firma| T["Tu servidor"]
  T --> V{"¿firma coincide?"}
  V -->|sí| OK["procesa el cobro"]
  V -->|no| X["rechaza (falso)"]
```

```ts
function verificar(cuerpo, firma) {
  const esperada = crypto.createHmac('sha256', SECRETO).update(cuerpo).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(firma), Buffer.from(esperada));
}
```

```salida
webhook legítimo -> aceptado: true
webhook falsificado -> aceptado: false
```

#### Comprueba que funciona

El webhook con la firma correcta pasó (`true`); el mismo evento con un solo carácter cambiado en la firma fue rechazado (`false`). Sin el secreto de AuroraPay, nadie puede falsificar un aviso de "cobro aprobado". El secreto vive en una variable de entorno, como aprendiste en el Módulo 3.

### Tema 3: Conciliación · Integración · 40 min

#### Explicación

Aunque hagas todo bien, tus registros y los de la pasarela pueden quedar distintos: un reembolso que la pasarela procesó y tú no registraste, o un cobro que se aprobó y tu webhook se perdió. La **conciliación** es el proceso de comparar, cada día, tu lista de cobros con el reporte de la pasarela y sacar las **diferencias** para revisarlas. Es la red de seguridad que atrapa lo que se escapó.

#### Ejemplos

Cruzas ambas listas por referencia y reportas lo que no cuadra:

```mermaid
flowchart LR
  N["Nuestros cobros"] --> X["Conciliador"]
  P["Reporte de AuroraPay"] --> X
  X --> D["Diferencias a revisar"]
```

```ts
const mapa = new Map(pasarela.map(p => [p.ref, p]));
const diferencias = nuestros
  .filter(n => mapa.get(n.ref).estado !== n.estado)
  .map(n => ({ ref: n.ref, nosotros: n.estado, pasarela: mapa.get(n.ref).estado }));
```

```salida
diferencias a revisar: [{"ref":"CHG-2","nosotros":"APROBADO","pasarela":"REEMBOLSADO"},{"ref":"CHG-3","nosotros":"PENDIENTE","pasarela":"APROBADO"}]
```

#### Comprueba que funciona

El conciliador encontró dos diferencias reales: un cobro que la pasarela reembolsó y nosotros seguíamos dando por aprobado (`CHG-2`), y uno que se aprobó sin que nos llegara el webhook (`CHG-3`). Esas dos filas son exactamente las que un humano o un proceso debe corregir. Sin conciliación, ese dinero quedaría mal contado.

## Qué sigue

En el **Módulo 7** aseguras todo esto con **pruebas automáticas**: tests que verifican que la idempotencia, la firma de webhooks y la conciliación siguen funcionando cada vez que cambias el código.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa6-idem
pregunta: Con una clave de idempotencia, si el usuario da doble clic en Pagar, ¿cuántos cobros reales se crean?
respuesta: 1
tolerancia: 0
pista: Lo viste ejecutado (CHG-50799c).
paso: El primer intento cobra y guarda el resultado por la clave.
paso: El segundo con la misma clave devuelve el guardado: 1 cobro.
```

```practica
id: sa6-webhook
pregunta: Un webhook con la firma HMAC alterada en un solo carácter, ¿se acepta?
opciones:
- Sí
- [x] No, se rechaza porque la firma no coincide
- Solo si trae un id
- Depende del monto
pista: Sin el secreto, la firma no cuadra.
paso: Se recalcula la firma del cuerpo y se compara.
paso: Una firma alterada no coincide y el webhook se rechaza.
```
