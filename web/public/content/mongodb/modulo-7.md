# Módulo 7: Validación de esquema

**Vienes de:** [Módulo 6: Transacciones y consistencia](/curso/mongodb/6).

**Sigues con:** [Módulo 8: Change Streams](/curso/mongodb/8).

El esquema flexible de MongoDB es una ventaja, pero en producción no quieres que entre cualquier documento: un pedido sin cliente o con un total negativo corrompe tus datos. La **validación de esquema** (`$jsonSchema`) pone reglas que la base hace cumplir en cada inserción y actualización.

**Necesitas:** CRUD del [Módulo 1](/curso/mongodb/1).

**Al terminar podrás:**
- Definir un validador `$jsonSchema` en una colección.
- Exigir campos obligatorios y tipos correctos.
- Entender el nivel y la acción de validación.

## Aprende construyendo

### Tema 1: Un validador con $jsonSchema · Integración · 40 min

#### Explicación

Al crear la colección (o con `collMod`) le pasas un `validator` con `$jsonSchema`: una descripción de qué campos son **obligatorios** (`required`) y de qué **tipo** (`bsonType`) debe ser cada uno. A partir de ahí, MongoDB rechaza todo documento que no cumpla. Es tu red de seguridad contra datos malformados.

#### Ejemplos

```mermaid
flowchart LR
  I["insertOne(doc)"] --> V{"¿cumple el jsonSchema?"}
  V -->|sí| OK["se guarda"]
  V -->|no| X["DocumentValidationFailure"]
```

```js
db.createCollection('pedidos', {
  validator: { $jsonSchema: {
    bsonType: 'object',
    required: ['cliente', 'total'],
    properties: {
      cliente: { bsonType: 'string' },
      total: { bsonType: 'int', minimum: 0 },
    },
  } },
});
db.pedidos.insertOne({ cliente: 'Ana', total: 45000 });
```

```salida
VALIDO insertado: ok
```

#### Comprueba que funciona

El documento con `cliente` (texto) y `total` (entero ≥ 0) pasó. El validador vive en la colección, así que protege a **todas** las vías de escritura —tu app, un script, la consola—, no solo a una. Es una garantía del lado de la base, no de cada cliente.

### Tema 2: Rechazar lo inválido: tipos, rango y campos faltantes · Integración · 40 min

#### Explicación

El valor real aparece cuando llega un documento malo. Un `total` negativo viola `minimum: 0`; un documento sin `cliente` viola `required`. En ambos casos MongoDB lanza un **DocumentValidationFailure** y no guarda nada. Puedes elegir la **acción**: `error` (rechaza, por defecto) o `warn` (registra pero deja pasar, útil al migrar datos viejos).

#### Ejemplos

```mermaid
flowchart LR
  A["total: -5"] --> R1["rechazado (minimum: 0)"]
  B["sin campo cliente"] --> R2["rechazado (required)"]
```

```js
db.pedidos.insertOne({ cliente: 'Luis', total: -5 });   // viola minimum
db.pedidos.insertOne({ cliente: 'Eva' });                // falta 'total'
```

```salida
INVALIDO rechazado: DocumentValidationFailure (total<0)
SIN campo requerido rechazado: DocumentValidationFailure
```

#### Comprueba que funciona

Los dos documentos malos fueron rechazados: el de `total: -5` por romper el mínimo, y el que no traía `total` por faltar un campo obligatorio. Ninguno se guardó. Así la base garantiza que todo pedido almacenado tiene cliente y un total válido, sin depender de que cada parte de la app valide bien.

## Qué sigue

En el **Módulo 8** reaccionas a los cambios en tiempo real con **Change Streams**: enterarte al instante cuando se inserta o cambia un documento, sin preguntar en bucle.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo7-jsonschema
pregunta: ¿Qué palabra clave define las reglas de validación de una colección?
texto: $jsonSchema
pista: Va dentro del validator de la colección.
paso: El validator describe qué documentos se aceptan.
paso: Se expresa con $jsonSchema (required, bsonType, minimum...).
```

```practica
id: mo7-rechazo
pregunta: Con un validador que exige total entero ≥ 0, insertar { cliente: 'Luis', total: -5 } produce...
opciones:
- Se guarda igual
- [x] Un DocumentValidationFailure: no se guarda
- Un warning y se guarda
- Un nuevo campo
pista: -5 viola minimum: 0.
paso: El validador comprueba el documento antes de guardarlo.
paso: total -5 rompe minimum 0, así que lanza DocumentValidationFailure y no inserta.
```
