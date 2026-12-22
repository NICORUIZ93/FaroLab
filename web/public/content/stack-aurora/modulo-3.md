# Módulo 3: Seguridad e identidad

**Vienes de:** [Módulo 2: Persistencia NoSQL (MongoDB)](/curso/stack-aurora/2).

**Sigues con:** [Módulo 4: Microservicios y sistemas distribuidos](/curso/stack-aurora/4).

Hasta ahora cualquiera podía crear o ver pedidos. Aquí cierras el servicio: **autenticas** quién hace la petición con un token **JWT**, **autorizas** según su rol (RBAC) y **endureces** las cabeceras HTTP con Helmet. Es la diferencia entre un prototipo y un servicio que puede tocar pagos.

**Necesitas:** el [servicio del Módulo 1](/curso/stack-aurora/1) y los [documentos de usuario del Módulo 2](/curso/stack-aurora/2).

**Al terminar podrás:**
- Emitir y verificar tokens JWT con rol y expiración.
- Autorizar acciones según el rol del usuario (RBAC).
- Endurecer las cabeceras HTTP y manejar secretos fuera del código.

## Aprende construyendo

### Tema 1: Autenticación con JWT · Aplicación · 45 min

#### Explicación

Un **JWT** (JSON Web Token) es una credencial firmada: el servidor mete datos del usuario (su id, su rol) en un token, lo **firma** con un secreto y se lo entrega al cliente al iniciar sesión. En cada petición, el cliente envía el token; el servidor lo **verifica** con el mismo secreto. Si la firma no cuadra o el token expiró, se rechaza. Nadie puede falsificarlo sin el secreto, y nadie necesita guardar sesiones en el servidor.

#### Ejemplos

El token viaja del login a cada petición protegida:

```mermaid
flowchart LR
  L["POST /login"] -->|firma JWT| T["token al cliente"]
  T -->|cada request| V["verify(token, secreto)"]
  V -->|ok| H["acceso permitido"]
  V -->|falla| X["401"]
```

```ts
import jwt from 'jsonwebtoken';
const SECRETO = process.env.JWT_SECRETO!;

// al iniciar sesión: firmar un token con el rol y una expiración
const token = jwt.sign({ sub: 'u-123', cliente: 'Ana', rol: 'admin' }, SECRETO, { expiresIn: '1h' });

// en cada petición: verificar y leer el payload
const payload = jwt.verify(token, SECRETO);
```

```salida
PAYLOAD: {"sub":"u-123","rol":"admin"}
VERIFY FALLA: invalid signature      # token verificado con otro secreto
EXPIRADO: jwt expired                # token caducado
```

#### Comprueba que funciona

Un token verificado devuelve su payload (id y rol). Si alguien cambia un carácter del token o usa otro secreto, `verify` lanza `invalid signature`; si el token caducó, lanza `jwt expired`. En ambos casos el servicio responde `401` y no ejecuta nada.

### Tema 2: Autorización por roles (RBAC) · Aplicación · 40 min

#### Explicación

Autenticar dice *quién eres*; **autorizar** dice *qué puedes hacer*. En **RBAC** (control de acceso por roles) cada rol tiene una lista de permisos, y antes de ejecutar una acción el servicio comprueba si el rol del token la incluye. Un `operador` puede leer y crear pedidos; solo un `admin` puede borrarlos. La comprobación vive en un middleware, así se reutiliza en todas las rutas.

#### Ejemplos

El rol del token decide si la acción procede:

```mermaid
flowchart LR
  R["Request con rol=operador"] --> P{"¿rol permite 'borrar'?"}
  P -->|no| D["403 Prohibido"]
  P -->|sí| A["ejecuta"]
```

```ts
const permisos: Record<string, string[]> = {
  admin: ['leer', 'crear', 'borrar'],
  operador: ['leer', 'crear'],
};
function puede(rol: string, accion: string) {
  return (permisos[rol] ?? []).includes(accion);
}
```

```salida
admin borra?    true
operador borra? false
```

#### Comprueba que funciona

El `admin` puede borrar; el `operador` recibe `false` y el middleware responde `403 Prohibido` sin tocar la base de datos. Añadir un rol nuevo es agregar una fila a la tabla de permisos, sin tocar las rutas.

### Tema 3: Endurecimiento con Helmet y secretos · Aplicación · 35 min

#### Explicación

Dos descuidos hunden un servicio seguro: cabeceras HTTP flojas y secretos en el código. **Helmet** es un middleware que añade cabeceras de seguridad (CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`) con una sola línea, protegiendo contra XSS, clickjacking y *sniffing*. Y el secreto del JWT nunca va escrito en el código: se lee de una **variable de entorno** (`process.env`), que en producción viene de un gestor de secretos.

#### Ejemplos

Helmet intercepta cada respuesta y le añade las cabeceras:

```mermaid
flowchart LR
  Req["Petición"] --> App["Express + helmet()"]
  App --> Resp["Respuesta + cabeceras de seguridad"]
```

```ts
import helmet from 'helmet';
app.use(helmet());   // una línea: todas las cabeceras
```

Cabeceras reales que añade (`curl -I`):

```salida
Content-Security-Policy: default-src 'self'; ...
Strict-Transport-Security: max-age=15552000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
```

#### Comprueba que funciona

Con `helmet()` activo, `curl -I` muestra las cabeceras de seguridad en cada respuesta; sin él, no aparecen y el servicio queda expuesto. Y si el código tuviera el secreto escrito en vez de `process.env.JWT_SECRETO`, cualquiera con acceso al repositorio podría firmar tokens válidos: por eso el secreto vive fuera del código.

## Qué sigue

En el **Módulo 4** partes el sistema en **microservicios** por dominio y los haces hablar entre sí de forma resiliente, el primer paso hacia la arquitectura distribuida.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa3-jwt
pregunta: Tras iniciar sesión, el servicio entrega un JWT. Si alguien altera su payload sin el secreto, la verificación...
opciones:
- Lo acepta igual
- [x] Falla, porque la firma ya no coincide (invalid signature)
- Borra el token
- Reinicia el servidor
pista: La firma protege el contenido.
paso: El payload va firmado con un secreto del servidor.
paso: Si se altera, la firma no coincide y se rechaza.
```

```practica
id: sa3-helmet
pregunta: ¿Qué middleware añade cabeceras de seguridad HTTP (CSP, HSTS, nosniff) a Express?
texto: Helmet
pista: Un "casco" para las cabeceras.
paso: Por defecto Express no manda cabeceras de seguridad.
paso: Helmet las agrega para endurecer las respuestas.
```
