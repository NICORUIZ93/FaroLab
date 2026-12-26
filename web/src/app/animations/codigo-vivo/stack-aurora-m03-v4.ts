import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV03_JWT: LiveCodeConfig = {
  title: 'Firmar, leer y verificar',
  steps: [
    {
      caption: 'El contenido del token se lee sin secreto: solo está codificado.',
      files: [f('src/demo.ts', "Buffer.from(token.split('.')[1], 'base64url').toString()")],
      active: 'src/demo.ts',
      output: { cmd: 'npx tsx src/demo.ts', lines: ['partes del token: 3', 'válido: admin'] },
    },
    {
      caption: 'Un token firmado con otro secreto o ya vencido se rechaza.',
      files: [f('src/tokens.ts', "jwt.verify(token, secreto(), { algorithms: ['HS256'] });")],
      active: 'src/tokens.ts',
      output: { cmd: 'npx tsx src/demo.ts', lines: ['rechazado: invalid signature', 'rechazado: jwt expired'] },
    },
  ],
};

export const SAV03_ROLES: LiveCodeConfig = {
  title: '401 y 403 no son lo mismo',
  steps: [
    {
      caption: 'Sin token no se sabe quién eres.',
      files: [f('src/auth.ts', "if (tipo !== 'Bearer' || !token) return void res.status(401)...")],
      active: 'src/auth.ts',
      output: { cmd: 'curl localhost:3000/mis-pedidos', lines: ['{"error":"falta el token"}  -> 401'] },
    },
    {
      caption: 'Como cliente te reconoce, pero no puedes borrar.',
      files: [f('src/auth.ts', 'if (res.locals.sesion.rol !== rol) return void res.status(403)...')],
      active: 'src/auth.ts',
      output: { cmd: 'curl -X DELETE (token de cliente)', lines: ['{"error":"no tienes permiso"}  -> 403'] },
    },
    {
      caption: 'El admin sí pasa los dos controles.',
      files: [f('src/app.ts', "app.delete('/pedidos/:id', autenticar, exigirRol('admin'), ...);")],
      active: 'src/app.ts',
      output: { cmd: 'curl -X DELETE (token de admin)', lines: ['{"borrado":"7"}  -> 200'] },
    },
  ],
};

export const SAV03_HELMET: LiveCodeConfig = {
  title: 'Antes y después de Helmet',
  steps: [
    {
      caption: 'Sin Helmet el servidor anuncia con qué está hecho.',
      files: [f('src/app.ts', 'const app = express();')],
      active: 'src/app.ts',
      output: { cmd: 'curl -sI localhost:3000/mis-pedidos', lines: ['X-Powered-By: Express'] },
    },
    {
      caption: 'Con Helmet desaparece esa pista y llegan las protecciones.',
      files: [f('src/app.ts', 'app.use(helmet());')],
      active: 'src/app.ts',
      output: { cmd: 'curl -sI localhost:3000/mis-pedidos', lines: ['X-Content-Type-Options: nosniff', 'X-Frame-Options: SAMEORIGIN'] },
    },
  ],
};
