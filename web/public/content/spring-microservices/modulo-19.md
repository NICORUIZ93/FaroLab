# Módulo 19: Capa anticorrupción (ACL): aislar sistemas externos

**Vienes de:** [Módulo 18: Integración de pasarela de pago en `pagos-service`](/curso/spring-microservices/18).

**Sigues con:** [Módulo 20: Proyecto final: `reparto-ms` en producción y prueba de caos](/curso/spring-microservices/20).

En el módulo anterior conectaste `pagos-service` a una pasarela externa. Ese proveedor habla en su propio formato raro: montos en centavos, estados numéricos, nombres de campo ajenos. Si dejas que ese formato se cuele por todo tu código, cualquier cambio suyo te rompe en mil sitios. La **capa anticorrupción** (ACL, *Anti-Corruption Layer*) es un patrón de diseño que pone un **único traductor** entre el sistema externo y tu modelo interno limpio.

**Objetivo:** aislar a `reparto-ms` de los modelos de sistemas externos con un ACL, para que un cambio del proveedor toque un solo archivo.

## Aprende construyendo

### Tema 1: El problema: el modelo externo se filtra · Experto · 20 min

#### Explicación

Un sistema externo (un ERP, la pasarela de pago) te entrega datos con su forma: `txn_id` en vez de `referencia`, montos en centavos, estados como `1`/`0`/`-1`. Si usas ese objeto tal cual por todo el servicio —en el dominio, en los controladores, en los reportes—, su formato "corrompe" tu modelo. El día que el proveedor cambie `st` de número a texto, tendrás que tocar cada sitio que lo leía.

#### Ejemplos

```animacion
ms19-modelo-filtrado
```

El modelo externo entra crudo y se esparce por el dominio:

```java
// MAL: el objeto externo viaja por todo el sistema
record PagoExterno(String txn_id, String amt, int st) {}
// dominio, controlador y reporte dependen de txn_id, amt (centavos) y st (número)
```

```salida
EXTERNO: PagoExterno[txn_id=TX-77, amt=7800000, st=1]
(cada capa que lo use queda atada al formato del proveedor)
```

#### Comprueba que funciona

El objeto externo llega con `amt` en centavos (`7800000`) y `st` numérico (`1`). Si lo dejas correr por el dominio, acabas con lógica de negocio que divide por 100 y traduce estados en todas partes. Ese acoplamiento al formato ajeno es justo lo que la capa anticorrupción impide.

### Tema 2: El adaptador anticorrupción · Experto · 25 min

#### Explicación

El ACL es un **adaptador**: un único método (o clase) que recibe el modelo externo y devuelve tu modelo interno limpio. Traduce nombres (`txn_id` → `referencia`), unidades (centavos → pesos) y códigos (`1` → `PAGADO`). El resto del sistema solo conoce tu modelo. Si el externo cambia, editas **solo** el adaptador.

#### Ejemplos

```animacion
ms19-adaptador
```

Un solo punto traduce externo → interno:

```java
record Pago(String referencia, long monto, String estado) {}
static Pago adaptar(PagoExterno ext) {
  Map<Integer,String> mapa = Map.of(1,"PAGADO", 0,"PENDIENTE", -1,"RECHAZADO");
  return new Pago(ext.txn_id(), Long.parseLong(ext.amt()) / 100, mapa.getOrDefault(ext.st(), "DESCONOCIDO"));
}
```

```salida
INTERNO (tras ACL): Pago[referencia=TX-77, monto=78000, estado=PAGADO]
INTERNO (rechazado): Pago[referencia=TX-88, monto=15000, estado=RECHAZADO]
```

#### Comprueba que funciona

El adaptador convirtió `7800000` centavos en `78000` pesos y `st: 1` en `PAGADO`, y el segundo pago (`st: -1`) en `RECHAZADO`. A partir de aquí el dominio solo ve `Pago`, con `referencia`, `monto` en pesos y `estado` en texto: tu modelo, no el del proveedor.

### Tema 3: El ACL como frontera comprobable · Experto · 20 min

#### Explicación

El ACL es además una **frontera de pruebas**: como es una función pura (entra externo, sale interno), la pruebas aislada sin llamar al proveedor real. Y cuando el proveedor cambie su formato, la prueba del adaptador falla primero y te avisa exactamente dónde arreglar. Una regla de arquitectura (ArchUnit, del módulo 15) puede incluso prohibir que `PagoExterno` aparezca fuera del paquete del ACL.

#### Ejemplos

```animacion
ms19-frontera
```

El cambio del proveedor se contiene en un solo archivo:

```java
// el proveedor cambia 'st' a texto: SOLO se toca adaptar(); dominio y reportes intactos
static Pago adaptar(PagoExternoV2 ext) {
  return new Pago(ext.txn_id(), Long.parseLong(ext.amt()) / 100, ext.estadoTexto().toUpperCase());
}
```

```salida
cambio de formato del proveedor -> 1 archivo tocado (el ACL)
dominio, controladores y reportes -> sin cambios
```

#### Comprueba que funciona

Al cambiar el proveedor el formato, solo el adaptador se modificó; el dominio y los reportes, que hablan en `Pago`, no se tocaron. Esa contención —un cambio externo atrapado en un archivo— es el valor real del patrón: tu sistema deja de ser rehén del formato de terceros.

## Qué sigue

En el **Módulo 20** cierras el curso: integras toda la arquitectura `reparto-ms` en producción —con `pagos-service` confiable y aislado de lo externo— y le haces una prueba de caos.


## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ms19-acl
pregunta: Cuando el proveedor externo cambia su formato (p. ej. el estado numérico pasa a texto), gracias al ACL hay que tocar...
opciones:
- Todo el dominio
- [x] Solo el adaptador (ACL); el dominio y los reportes no cambian
- La base de datos
- Los controladores
pista: El ACL contiene el cambio en un punto.
paso: El dominio solo conoce el modelo interno limpio.
paso: El cambio del proveedor se traduce en el ACL; el resto no se entera.
```

```practica
id: ms19-filtra
pregunta: ¿Qué problema evita el ACL al no dejar que el modelo externo "se filtre" por el sistema?
opciones:
- Que la app sea lenta
- [x] Que el formato ajeno (centavos, códigos) acople a todo el código y un cambio suyo rompa en muchos sitios
- Que falten pruebas
- Que no haya logs
pista: Sin ACL, el formato externo contamina el dominio.
paso: Si el objeto externo viaja por todas partes, cada capa depende de su formato.
paso: El ACL lo traduce una vez, aislando ese acoplamiento.
```
