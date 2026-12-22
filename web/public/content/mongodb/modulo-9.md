# Módulo 9: Seguridad, autenticación y roles

**Vienes de:** [Módulo 8: Change Streams](/curso/mongodb/8).

**Sigues con:** [Módulo 10: Réplicas, escalado y proyecto](/curso/mongodb/10).

Una base sin autenticación es una puerta abierta. MongoDB trae **autenticación** (quién eres) y **control de acceso por roles** (qué puedes hacer). Aquí creas usuarios, les asignas roles con el mínimo privilegio y defines roles propios acotados a una colección.

**Necesitas:** una instancia de MongoDB donde puedas crear usuarios (con control de acceso habilitado).

**Al terminar podrás:**
- Habilitar autenticación y crear usuarios.
- Asignar roles integrados con el mínimo privilegio.
- Definir un rol propio limitado a ciertas acciones.

## Aprende construyendo

### Tema 1: Autenticación y usuarios · Integración · 40 min

#### Explicación

Con el control de acceso habilitado (`--auth`), nadie opera sin identificarse. Creas usuarios con `createUser`, cada uno con una contraseña y una lista de **roles**. MongoDB trae roles integrados como `read` (solo lectura), `readWrite` (lectura y escritura) y `dbAdmin`. La regla de oro: dar a cada usuario el **mínimo privilegio** que necesita, nunca más.

#### Ejemplos

```mermaid
flowchart LR
  U["createUser(reportes)"] --> R["rol de solo lectura"]
  R --> A{"intenta escribir"}
  A -->|denegado| X["sin permiso"]
```

```js
db.createUser({
  user: 'reportes',
  pwd: passwordPrompt(),
  roles: [{ role: 'read', db: 'tienda' }],
});
```

```salida
usuario 'reportes' creado con rol de solo lectura sobre 'tienda'
```

#### Comprueba que funciona

El usuario `reportes` puede consultar la base de la tienda pero no modificarla, porque su rol es `read`. Si intentara insertar o borrar, MongoDB rechazaría la operación por falta de permisos. Dar solo lectura a quien solo genera informes es exactamente el mínimo privilegio.

### Tema 2: Roles propios con privilegios acotados · Integración · 40 min

#### Explicación

A veces los roles integrados son demasiado amplios. Con `createRole` defines un rol **a la medida**: exactamente qué **acciones** (`find`, `insert`, `update`…) sobre qué **recurso** (una base, una colección). Así un servicio de reportes puede leer solo la colección `pedidos`, y nada más. Es el mínimo privilegio llevado al detalle.

#### Ejemplos

```mermaid
flowchart LR
  CR["createRole(soloLectura)"] --> P["privilegio: find en pedidos"]
  P --> U["createUser(reportes) con ese rol"]
```

```js
db.runCommand({ createRole: 'soloLectura',
  privileges: [{ resource: { db: 'tienda', collection: 'pedidos' }, actions: ['find'] }],
  roles: [] });
db.runCommand({ createUser: 'reportes', pwd: 'x', roles: ['soloLectura'] });
db.runCommand({ usersInfo: 'reportes' });
```

```salida
USUARIO creado: reportes -> roles: ["soloLectura"]
```

#### Comprueba que funciona

El rol `soloLectura` concede únicamente `find` sobre la colección `pedidos`, y el usuario `reportes` lo lleva. No puede tocar otras colecciones ni escribir. Definir roles acotados a acciones y recursos concretos es la diferencia entre "acceso de lectura a todo" y "leer exactamente lo que este servicio necesita".

## Qué sigue

En el **Módulo 10** cierras el curso: cómo MongoDB sobrevive a caídas (réplicas) y crece (sharding), con un proyecto final que junta modelado, consultas, agregación, índices, transacciones y lo que acabas de ver de validación, eventos y seguridad.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: mo9-minimo
pregunta: A un usuario que solo genera informes, ¿qué rol le das (mínimo privilegio)?
opciones:
- readWrite
- [x] read (solo lectura)
- dbAdmin
- root
pista: Solo necesita consultar, no escribir.
paso: El mínimo privilegio da solo lo necesario.
paso: Para informes basta read (solo lectura).
```

```practica
id: mo9-createrole
pregunta: ¿Qué comando crea un rol a la medida con acciones y recurso concretos?
texto: createRole
pista: Para privilegios más acotados que los roles integrados.
paso: Los roles integrados (read, readWrite) pueden ser demasiado amplios.
paso: createRole define acciones (find) sobre un recurso (una colección) exactos.
```
