# Módulo 6: Transacciones y consistencia

**Vienes de:** [Módulo 5: Índices y rendimiento](/curso/mongodb/5).

**Sigues con:** [Módulo 7: Réplicas, escalado y proyecto](/curso/mongodb/7).

A veces un cambio toca **dos documentos** y debe ser todo-o-nada: una transferencia que resta de una cuenta y suma a otra no puede quedarse a mitad. Para eso están las **transacciones**. Pero antes verás que, sobre **un solo** documento, MongoDB ya te da atomicidad gratis.

**Necesitas:** MongoDB como conjunto de réplicas (las transacciones lo requieren; con Docker, `mongo:7` en modo replica set, o un clúster de MongoDB Atlas).

**Al terminar podrás:**
- Aprovechar la atomicidad de las operaciones sobre un documento.
- Hacer una transacción multi-documento todo-o-nada.
- Entender qué garantiza (y qué no) la consistencia.

## Aprende construyendo

### Tema 1: Operaciones atómicas en un documento · Integración · 30 min

#### Explicación

Toda operación de escritura sobre **un** documento es atómica por sí sola: nadie ve un estado a medias. Un `$inc` que resta de un saldo o un `$push` que agrega a un arreglo se aplica entero o no se aplica. Por eso, si puedes modelar lo que cambia junto **dentro de un documento** (recordando el Módulo 2), muchas veces **no necesitas** una transacción.

#### Ejemplos

```mermaid
flowchart LR
  I["updateOne(A, {$inc:{saldo:-20000}})"] --> D["documento A"]
  D --> R["atómico: 100000 -> 80000"]
```

```js
db.cuentas.updateOne({ _id: 'A' }, { $inc: { saldo: -20000 } });
db.cuentas.findOne({ _id: 'A' }).saldo;
```

```salida
T1 $inc atomico en 1 doc -> A: 80000
```

#### Comprueba que funciona

El saldo de A pasó de 100 000 a 80 000 en una operación atómica: ningún lector pudo ver un valor intermedio. Para cambios que caben en un documento, esta atomicidad nativa te ahorra la complejidad de una transacción.

### Tema 2: Transacciones multi-documento · Integración · 40 min

#### Explicación

Cuando el cambio toca **dos** documentos (restar de A, sumar a B), necesitas una **transacción**: o se aplican ambos o ninguno. Abres una **sesión**, llamas `withTransaction` y haces las operaciones con esa sesión; si todo va bien, se confirma (*commit*) junto. Requiere un conjunto de réplicas porque así es como MongoDB coordina el commit de forma durable.

#### Ejemplos

```mermaid
flowchart LR
  T["withTransaction"] --> A["A -= 50000"]
  T --> B["B += 50000"]
  A --> C["commit: ambos o ninguno"]
  B --> C
```

```js
const ses = cli.startSession();
await ses.withTransaction(async () => {
  await cuentas.updateOne({ _id: 'A' }, { $inc: { saldo: -50000 } }, { session: ses });
  await cuentas.updateOne({ _id: 'B' }, { $inc: { saldo: +50000 } }, { session: ses });
});
```

```salida
tras transferir 50000 A->B: [{"_id":"A","saldo":50000},{"_id":"B","saldo":50000}]
```

#### Comprueba que funciona

Partiendo de A=100 000 y B=0, la transacción dejó A=50 000 y B=50 000: los dos cambios se confirmaron juntos. El dinero nunca "desapareció" entre las dos operaciones, porque hasta el commit nadie ve ninguno de los cambios.

### Tema 3: Consistencia (y rollback) · Integración · 30 min

#### Explicación

El verdadero valor de la transacción aparece cuando algo **falla** a mitad. Si entre las dos operaciones hay un error (una excepción, una caída de red), la transacción se **aborta** y MongoDB **deshace** todo lo hecho dentro de ella (*rollback*): vuelve al estado previo. Así nunca queda un saldo restado sin su contraparte sumada.

#### Ejemplos

```mermaid
flowchart LR
  T["withTransaction"] --> A["A -= 50000"]
  A --> X["✘ error a mitad"]
  X --> R["abort + rollback: A vuelve a su saldo"]
```

```js
try {
  await ses.withTransaction(async () => {
    await cuentas.updateOne({ _id: 'A' }, { $inc: { saldo: -50000 } }, { session: ses });
    throw new Error('fallo de red al llamar al otro banco'); // revienta a mitad
  });
} catch (e) { /* la transacción se abortó sola */ }
```

```salida
T3 transaccion: ABORTADA: fallo de red al llamar al otro banco
T3 saldo de A tras el rollback (sin cambios): 80000
```

#### Comprueba que funciona

La transacción intentó restar 50 000 de A y luego falló; al abortarse, el saldo de A quedó **igual** que antes (80 000), sin el descuento. Ese es el todo-o-nada: o se aplican todos los cambios, o ninguno. Sin transacción, A habría quedado con dinero restado y nadie lo habría recibido.

## Qué sigue

En el **Módulo 7** cierras el curso: cómo MongoDB sobrevive a caídas (réplicas) y crece en datos (sharding), con un proyecto final que junta modelado, consultas, agregación, índices y transacciones.
