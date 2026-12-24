# Módulo 1: Backend con Node.js + TypeScript

**Vienes de:** [Módulo 0: Orientación: el stack Aurora de punta a punta](/curso/stack-aurora/0).

**Sigues con:** [Módulo 2: Persistencia NoSQL (MongoDB)](/curso/stack-aurora/2).

Levantas el primer servicio del backend desde cero: un servidor HTTP con **Express** escrito en **TypeScript**, con rutas que devuelven JSON, validación de los datos que entran y un manejo de errores ordenado. Es la base sobre la que se montan todos los microservicios del stack Aurora.

**Necesitas:** Node.js 22 instalado (ver el [Módulo 0](/curso/stack-aurora/0)) y saber qué es una petición HTTP.

**Al terminar podrás:**
- Crear un servidor Express tipado y exponer rutas que devuelven JSON.
- Validar el contrato de entrada de una petición antes de procesarla.
- Centralizar el manejo de errores en un solo lugar.

## Aprende construyendo

### Tema 1: Tu primer servicio en Node.js + TypeScript · Fundamentos · 45 min

#### Explicación

**Express** es el framework HTTP más usado de Node.js: define *rutas* (un método y una ruta, como `GET /pedidos`) y, para cada una, una función que recibe la petición y escribe la respuesta. Con **TypeScript** tipamos esa petición y respuesta, así el editor avisa de errores antes de ejecutar. Un microservicio no es más que un proceso Express escuchando en un puerto, dueño de un dominio (aquí, los pedidos).

#### Ejemplos

Una petición del cliente entra por una ruta y Express devuelve JSON:

```mermaid
flowchart LR
  C["Cliente"] -->|GET /pedidos| E["Express (ruta)"]
  E --> H["Función que arma la respuesta"]
  H -->|JSON| C
```

Un servicio de pedidos con una ruta de salud y otra que lista pedidos:

```ts
import express, { Request, Response } from 'express';

const app = express();
app.use(express.json());

app.get('/salud', (_req: Request, res: Response) => {
  res.json({ estado: 'ok', servicio: 'pedidos', version: '1.0.0' });
});

const pedidos = [
  { id: 'P-001', cliente: 'Ana', total: 45000 },
  { id: 'P-002', cliente: 'Luis', total: 120000 },
];
app.get('/pedidos', (_req: Request, res: Response) => {
  res.json({ cantidad: pedidos.length, datos: pedidos });
});

app.listen(3000, () => console.log('Servicio de pedidos en http://localhost:3000'));
```

Lo arrancas con `npx tsx server.ts` y lo consultas con `curl`:

```salida
$ curl -s http://localhost:3000/salud
{"estado":"ok","servicio":"pedidos","version":"1.0.0"}

$ curl -s http://localhost:3000/pedidos
{"cantidad":2,"datos":[{"id":"P-001","cliente":"Ana","total":45000},{"id":"P-002","cliente":"Luis","total":120000}]}
```

#### Comprueba que funciona

Si `GET /salud` responde `{"estado":"ok"}`, tu servicio está vivo. Esa ruta de salud es justo lo que Kubernetes consultará más adelante para saber si el pod está sano. Cambia el puerto a 3000 ocupado y verás el error `EADDRINUSE`: señal de que otro proceso ya usa ese puerto.

### Tema 2: Validación de contratos HTTP · Fundamentos · 40 min

#### Explicación

Nunca confíes en lo que llega del cliente. Antes de tocar la base de datos, el servicio comprueba que el cuerpo de la petición cumple su **contrato**: qué campos son obligatorios y de qué tipo. Con **express-validator** declaras esas reglas como una lista de validadores; si algo falla, respondes `400 Bad Request` con el detalle, sin ejecutar la lógica. Validar en la entrada evita datos corruptos y errores más adelante.

#### Ejemplos

La validación es un filtro antes del manejador:

```mermaid
flowchart LR
  R["POST /pedidos"] --> V["Validadores"]
  V -->|cumple| H["Crear pedido (201)"]
  V -->|falla| E["400 con detalles"]
```

Reglas: `cliente` obligatorio y `total` mayor que cero:

```ts
import { body, validationResult } from 'express-validator';

const validarPedido = [
  body('cliente').isString().notEmpty().withMessage('cliente es obligatorio'),
  body('total').isFloat({ gt: 0 }).withMessage('total debe ser mayor que 0'),
];

app.post('/pedidos', validarPedido, (req, res) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json({ error: 'VALIDACION', detalles: errores.array().map(e => e.msg) });
  }
  res.status(201).json({ id: 'P-003', ...req.body });
});
```

```salida
$ curl -s -X POST localhost:3001/pedidos -H 'Content-Type: application/json' -d '{"total":-5}'
{"error":"VALIDACION","detalles":["Invalid value","cliente es obligatorio","total debe ser mayor que 0"]}

$ curl -s -X POST localhost:3001/pedidos -H 'Content-Type: application/json' -d '{"cliente":"Marta","total":78000}'
{"id":"P-003","cliente":"Marta","total":78000}
```

**Nombres que aparecen aquí por primera vez:**

- `validationResult`: la función que recoge los errores encontrados al validar la petición.
- `body`: la función que declara las reglas de un campo del cuerpo de la petición.

#### Comprueba que funciona

El cuerpo inválido nunca llega a crear un pedido: recibe `400` con la lista de fallos. El cuerpo válido devuelve `201` con el recurso creado. Así el resto del servicio siempre trabaja con datos que ya cumplen el contrato.

### Tema 3: Manejo centralizado de errores · Fundamentos · 40 min

#### Explicación

Repartir `try/catch` por todas las rutas ensucia el código. En su lugar, se define una clase de error propia (`CustomError`) con su código HTTP, y un **middleware de errores** al final de la aplicación que traduce cualquier error lanzado en una respuesta JSON uniforme. Las rutas solo lanzan el error correcto; el formato de la respuesta se decide en un único lugar. Así toda la API responde los errores igual.

#### Ejemplos

Cualquier error cae en el mismo manejador final:

```mermaid
flowchart LR
  H["Ruta"] -->|lanza NoEncontrado| M["Middleware de errores"]
  M -->|404 JSON| C["Cliente"]
```

Una clase base, una específica y el manejador central:

```ts
class CustomError extends Error {
  constructor(public status: number, message: string, public codigo: string) { super(message); }
}
class NoEncontrado extends CustomError {
  constructor(recurso: string) { super(404, `${recurso} no encontrado`, 'NO_ENCONTRADO'); }
}

app.get('/pedidos/:id', (req, _res, next) => {
  next(new NoEncontrado(`Pedido ${req.params.id}`));
});

// siempre al final: traduce el error en respuesta JSON
app.use((err, _req, res, _next) => {
  if (err instanceof CustomError) return res.status(err.status).json({ error: err.codigo, mensaje: err.message });
  res.status(500).json({ error: 'INTERNO', mensaje: 'Error inesperado' });
});
```

```salida
$ curl -s http://localhost:3001/pedidos/P-999
{"error":"NO_ENCONTRADO","mensaje":"Pedido P-999 no encontrado"}
```

#### Comprueba que funciona

Pedir un pedido que no existe devuelve `404` con el código `NO_ENCONTRADO`, no un `500` genérico ni un volcado de la excepción. Si lanzas un error que no hereda de `CustomError`, el manejador responde `500` controlado: nunca se filtra la traza al cliente.

## Qué sigue

En el **Módulo 2** conectas este servicio a **MongoDB**: modelas los pedidos como documentos, los guardas y los consultas, en vez de tenerlos en un arreglo en memoria.

## Autoevaluación del capítulo

```practica
id: sa1-express
pregunta: ¿Qué framework de Node se usa para el servidor HTTP tipado?
texto: Express
pista: El más popular de Node.
paso: Node trae un servidor HTTP básico y verboso.
paso: Express simplifica rutas, middleware y respuestas.
```

```practica
id: sa1-validacion
pregunta: Si una petición de creación llega con datos inválidos, el servidor debe responder con el código...
respuesta: 400
tolerancia: 0
pista: "Bad Request".
paso: Datos inválidos no deben procesarse ni guardarse.
paso: El servidor responde 400 (petición incorrecta).
```
