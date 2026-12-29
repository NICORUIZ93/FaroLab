# Módulo 3: Seguridad e identidad

**Sigues con:** [Módulo 4: Microservicios y sistemas distribuidos](/curso/stack-aurora/4).

Hasta ahora cualquiera podía crear o leer pedidos. Aquí el servicio aprende a responder dos preguntas: **quién eres** (autenticación) y **qué puedes hacer** (autorización).

**Necesitas:** el [Módulo 1](/curso/stack-aurora/1). Más a fondo sobre ataques: [curso de ciberseguridad](/curso/ciberseguridad/0).

**Al terminar este módulo podrás:**
- Firmar y verificar tokens JWT.
- Proteger rutas por usuario y por rol.
- Añadir cabeceras de seguridad y mantener secretos fuera del código.

## Punto de partida

```bash
mkdir -p ~/labs/stack-aurora/aurora/m03 && cd ~/labs/stack-aurora/aurora/m03
```

Cada capítulo es un proyecto pequeño y completo. Crea los archivos con su contenido. Las versiones van fijadas para que veas lo mismo que aquí.

`aurora/package.json`

```json
{
  "name": "aurora-m03",
  "private": true,
  "type": "module",
  "dependencies": {
    "express": "5.3.0",
    "jsonwebtoken": "9.0.3",
    "helmet": "9.0.0"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "tsx": "4.23.16",
    "@types/node": "22.20.5",
    "@types/express": "5.0.6",
    "@types/jsonwebtoken": "9.0.10"
  }
}
```

`aurora/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": [
      "node"
    ]
  },
  "include": [
    "src"
  ]
}
```

Instala y comprueba las versiones:

```bash
npm install --no-fund --no-audit > /dev/null 2>&1
node -v | cut -d. -f1
npm ls --depth=0 2>/dev/null | grep -oE "[@a-z/-]+@[0-9.]+$"
```

```salida
v22
@types/express@5.0.6
@types/jsonwebtoken@9.0.10
@types/node@22.20.5
express@5.3.0
helmet@9.0.0
jsonwebtoken@9.0.3
tsx@4.23.16
typescript@5.9.3
```

## Aprende construyendo

### Tema 1: Autenticación con JWT · Aplicación · 45 min

#### Explicación

![Pipeline defensivo de API en Stack Aurora: Rate Limit 429, validación JWT, RBAC y controlador](/content/figures/sw-editorial/sa-m3-auth-rate-limit.svg)

Un **JWT** es un texto en tres partes: cabecera, datos y **firma**. El servidor firma con un secreto; después reconoce sus propios tokens sin guardar sesiones.

Firmado **no** significa cifrado: cualquiera puede leer los datos, así que no metas contraseñas. Lo que no puede hacer sin el secreto es cambiarlos, porque la firma deja de coincidir.

El secreto llega por una variable de entorno: código y secretos nunca viajan juntos.

#### Ejemplos

```animacion
sav03-jwt
```

`aurora/src/tokens.ts`

```ts
import jwt from 'jsonwebtoken';

export type Sesion = { sub: string; rol: 'cliente' | 'admin' };

function secreto() {
  const s = process.env.JWT_SECRETO;
  if (!s || s.length < 32) throw new Error('falta JWT_SECRETO (mínimo 32 caracteres)');
  return s;
}
export const firmar = (s: Sesion, vida: number = 3600) => jwt.sign(s, secreto(), { expiresIn: vida });
export const verificar = (token: string) => jwt.verify(token, secreto(), { algorithms: ['HS256'] }) as Sesion;
```

`aurora/src/demo.ts`

```ts
import jwt from 'jsonwebtoken';
import { firmar, verificar } from './tokens.ts';

const token = firmar({ sub: 'u-123', rol: 'admin' });
console.log('partes del token:', token.split('.').length);
console.log('contenido legible sin secreto:', Buffer.from(token.split('.')[1], 'base64url').toString().slice(0, 28) + '...');
console.log('válido:', verificar(token).rol);

const falso = jwt.sign({ sub: 'u-123', rol: 'admin' }, 'otro-secreto-inventado-por-un-atacante');
for (const t of [falso, firmar({ sub: 'u-123', rol: 'admin' }, -10)]) {
  try { verificar(t); } catch (e) { console.log('rechazado:', (e as Error).message); }
}
```

Genera un secreto al azar solo para esta terminal y ejecuta la demostración:

```bash
export JWT_SECRETO=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
npx tsx src/demo.ts
```

```salida
partes del token: 3
contenido legible sin secreto: {"sub":"u-123","rol":"admin"...
válido: admin
rechazado: invalid signature
rechazado: jwt expired
```

#### Comprueba que funciona

Aparecen los dos rechazos. Ejecuta `unset JWT_SECRETO` y repite: el programa se niega a firmar con el mensaje "falta JWT_SECRETO".
### Tema 2: Autorización por roles (RBAC) · Aplicación · 40 min

#### Explicación

**Autenticar** es saber quién eres; **autorizar** es decidir si puedes. Con **RBAC** cada usuario tiene un rol y cada acción exige uno.

Son dos middlewares en cadena. `autenticar` lee la cabecera `Authorization: Bearer <token>` y guarda la sesión. `exigirRol` la consulta. Sin identidad la respuesta es `401`; con identidad pero sin permiso, `403`.

El rol sale del token firmado, nunca del cuerpo de la petición.

#### Ejemplos

```animacion
sav03-roles
```

`aurora/src/auth.ts`

```ts
import type { RequestHandler } from 'express';
import { verificar, type Sesion } from './tokens.ts';

export const autenticar: RequestHandler = (req, res, next) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) return void res.status(401).json({ error: 'falta el token' });
  try {
    res.locals.sesion = verificar(token);
    next();
  } catch {
    res.status(401).json({ error: 'token inválido o vencido' });
  }
};

export const exigirRol = (rol: Sesion['rol']): RequestHandler => (_req, res, next) => {
  if (res.locals.sesion.rol !== rol) return void res.status(403).json({ error: 'no tienes permiso' });
  next();
};
```

`aurora/src/app.ts`

```ts
import express from 'express';
import { autenticar, exigirRol } from './auth.ts';
import { firmar } from './tokens.ts';

const app = express();
app.use(express.json({ limit: '10kb' }));

// Solo para aprender: un servicio real comprueba la contraseña contra un hash.
app.post('/token-de-prueba', (req, res) => {
  const rol = req.body?.rol === 'admin' ? 'admin' : 'cliente';
  res.json({ token: firmar({ sub: 'u-' + rol, rol }) });
});

app.get('/mis-pedidos', autenticar, (_req, res) => {
  res.json({ usuario: res.locals.sesion.sub });
});

app.delete('/pedidos/:id', autenticar, exigirRol('admin'), (req, res) => {
  res.json({ borrado: req.params.id });
});

app.listen(3000);
```

La función `pedir` obtiene un token para un rol y `ver` muestra la respuesta junto a su código:

```bash
export JWT_SECRETO=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
node --import tsx src/app.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
pedir() { curl -s -X POST localhost:3000/token-de-prueba -H 'Content-Type: application/json' -d "{\"rol\":\"$1\"}" | cut -d'"' -f4; }
CLIENTE=$(pedir cliente); ADMIN=$(pedir admin)
ver() { curl -s -w '  -> %{http_code}\n' "$@"; }
ver localhost:3000/mis-pedidos
ver localhost:3000/mis-pedidos -H "Authorization: Bearer $CLIENTE"
ver -X DELETE localhost:3000/pedidos/7 -H "Authorization: Bearer $CLIENTE"
ver -X DELETE localhost:3000/pedidos/7 -H "Authorization: Bearer $ADMIN"
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
{"error":"falta el token"}  -> 401
{"usuario":"u-cliente"}  -> 200
{"error":"no tienes permiso"}  -> 403
{"borrado":"7"}  -> 200
```

#### Comprueba que funciona

Los códigos salen en este orden: `401`, `200`, `403`, `200`. Esta ruta `token-de-prueba` regala tokens de admin a quien los pida: sirve para aprender y jamás debe existir en producción.
### Tema 3: Endurecimiento con Helmet y secretos · Aplicación · 35 min

#### Explicación

Las **cabeceras** de una respuesta le dicen al navegador qué permitir. **Helmet** pone de una vez las recomendadas: no adivinar tipos de archivo, no dejarse enmarcar por otra página y exigir HTTPS.

Express además anuncia `X-Powered-By: Express`, una pista gratis para un atacante; Helmet la quita. El límite `10kb` evita que alguien sature el servicio con cuerpos enormes.

Los secretos van en `.env`, fuera de Git.

#### Ejemplos

```animacion
sav03-helmet
```

Primero mira las cabeceras **sin** Helmet, con la aplicación del tema anterior:

```bash
export JWT_SECRETO=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
node --import tsx src/app.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
curl -sI localhost:3000/mis-pedidos | grep -iE '^(x-|strict)' | tr -d '\r'
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
X-Powered-By: Express
```

Ahora añade Helmet. Reemplaza `app.ts`:

`aurora/src/app.ts`

```ts
import express from 'express';
import helmet from 'helmet';
import { autenticar, exigirRol } from './auth.ts';
import { firmar } from './tokens.ts';

const app = express();
app.use(helmet()); // cabeceras de seguridad
app.use(express.json({ limit: '10kb' }));

// Solo para aprender: un servicio real comprueba la contraseña contra un hash.
app.post('/token-de-prueba', (req, res) => {
  const rol = req.body?.rol === 'admin' ? 'admin' : 'cliente';
  res.json({ token: firmar({ sub: 'u-' + rol, rol }) });
});

app.get('/mis-pedidos', autenticar, (_req, res) => {
  res.json({ usuario: res.locals.sesion.sub });
});

app.delete('/pedidos/:id', autenticar, exigirRol('admin'), (req, res) => {
  res.json({ borrado: req.params.id });
});

app.listen(3000);
```

```bash
export JWT_SECRETO=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
node --import tsx src/app.ts > servidor.log 2>&1 &
SERVIDOR=$!
sleep 2
curl -sI localhost:3000/mis-pedidos | grep -iE '^(x-|strict)' | tr -d '\r'
kill $SERVIDOR; wait $SERVIDOR 2>/dev/null
```

```salida
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-DNS-Prefetch-Control: off
X-Download-Options: noopen
X-Frame-Options: SAMEORIGIN
X-Permitted-Cross-Domain-Policies: none
X-XSS-Protection: 0
```

Guarda el secreto en `.env`, exclúyelo de Git y deja que Node lo cargue con `--env-file`:

```bash
echo ".env" > .gitignore
echo "JWT_SECRETO=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" > .env
git init -q . && git add -A -n . | grep -c "\.env'"
node --env-file=.env --import tsx src/demo.ts | tail -1
```

```salida
0
rechazado: jwt expired
```

```bash
npx tsc --noEmit && echo "tipos: sin errores"
```

```salida
tipos: sin errores
```

#### Comprueba que funciona

`grep -c` imprime `0`: Git no tomaría el `.env`. Si un secreto llegó alguna vez a Git, borrarlo del archivo no basta: cámbialo por uno nuevo.

**Rompe y comprueba · 2 min:** quita temporalmente la línea `.env` de `.gitignore` y ejecuta `git status` o `grep -c` (sin hacer `git add` ni `git commit`). Comprobarás que Git intentaría rastrear tus secretos; vuelve a restaurar `.env` en `.gitignore` enseguida.

### Tema 4: Límite de peticiones (Rate Limiting) con ventana fija y 429 · Aplicación · 40 min

#### Explicación

Sin un límite de peticiones, un bucle accidental de un cliente o un ataque de fuerza bruta puede saturar tu API en segundos. El **rate limiting** cuenta cuántas peticiones hace cada IP o usuario dentro de una ventana de tiempo y rechaza el exceso con **HTTP 429 Too Many Requests** y la cabecera `Retry-After`.

En una instancia local basta un `Map` en memoria; con varias réplicas detrás de un balanceador, el contador se comparte en Redis (`INCR` + `EXPIRE`).

#### Ejemplos

```animacion
sa3-rate-limit
```

`rate-limit-lab.mjs`

```javascript
import http from 'node:http';

const LIMITE = 3;
const conteo = new Map();

const srv = http.createServer((req, res) => {
  const ip = req.socket.remoteAddress || 'local';
  const actual = (conteo.get(ip) || 0) + 1;
  conteo.set(ip, actual);
  if (actual > LIMITE) {
    res.writeHead(429, { 'Retry-After': '60', 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'demasiadas peticiones' }));
  }
  res.writeHead(200, { 'X-RateLimit-Remaining': String(LIMITE - actual) });
  res.end('ok');
});

await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/pedidos`;
const codigos = [];
for (let i = 0; i < 5; i++) {
  const r = await fetch(url);
  codigos.push(r.status);
}
console.log('Respuestas:', codigos.join(', '));
srv.close();
```

```bash
node rate-limit-lab.mjs
```

```salida
Respuestas: 200, 200, 200, 429, 429
```

#### Comprueba que funciona

1. Ejecuta `node rate-limit-lab.mjs` y verifica `200, 200, 200, 429, 429`.
2. **Rompe y comprueba · 2 min:** sube `LIMITE` a `5` y vuelve a ejecutar. Las cinco peticiones responderán `200` sin disparar `429`.

**Si no ves eso:** comprueba que el servidor escucha en `127.0.0.1` y que no cerraste `srv.close()` antes de terminar el bucle `for`.

### Tema 5: Contraseñas seguras con `node:crypto` (`scrypt` + sal + `timingSafeEqual`) · Aplicación · 40 min

#### Explicación

Nunca guardes contraseñas en texto plano ni con un hash rápido como SHA-256: un atacante con GPU prueba miles de millones de combinaciones por segundo. El módulo nativo `node:crypto` ofrece **`scryptSync`** (función lenta en memoria y CPU), combinada con una **sal aleatoria de 16 bytes** por usuario (`randomBytes(16)`) para que dos contraseñas iguales generen hashes distintos, y **`timingSafeEqual`** para comparar en tiempo constante sin filtrar información por temporización.

#### Ejemplos

```animacion
sa3-crypto-scrypt
```

Crea `passwords.mjs` y ejecútalo en Node 22:

```javascript
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

function hashPassword(plain) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(plain, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(plain, stored) {
  const [salt, keyHex] = stored.split(':');
  const derived = scryptSync(plain, salt, 32);
  const expected = Buffer.from(keyHex, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

const h1 = hashPassword('ClaveFuerte!2026');
const h2 = hashPassword('ClaveFuerte!2026');
console.log('Hashes distintos por sal aleatoria:', h1 !== h2);
console.log('Verificación correcta:', verifyPassword('ClaveFuerte!2026', h1));
console.log('Verificación incorrecta:', verifyPassword('otra-clave', h1));
```

```bash
node passwords.mjs
```

```salida
Hashes distintos por sal aleatoria: true
Verificación correcta: true
Verificación incorrecta: false
```

#### Comprueba que funciona

1. Ejecuta `node passwords.mjs` y verifica que dos llamadas con la misma contraseña generan hashes distintos (`true`).
2. **Rompe y comprueba:** altera un carácter de `h1` antes de llamar a `verifyPassword`. Devolverá `false` sin lanzar error mientras la longitud en bytes coincida.
3. **Si no ves eso:** comprueba que verificas `derived.length === expected.length` antes de llamar a `timingSafeEqual`, que lanza `RangeError` si los buffers tienen distinta longitud.

## Autoevaluación del capítulo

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

## Qué sigue

En el [Módulo 4](/curso/stack-aurora/4) el sistema se parte en varios servicios que hablan entre sí.
