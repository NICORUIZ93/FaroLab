import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas provienen de la ejecución real con Node.js 22 y Redis 7.4.

export const SA1_OPENAPI: LiveCodeConfig = {
  title: 'OpenAPI 3.1: publicar el contrato y detectar campos obligatorios faltantes',
  steps: [
    {
      caption: 'El servicio expone /openapi.json y valida qué campos obligatorios faltan en el cuerpo.',
      files: [{ name: 'openapi-lab.mjs', code: "const doc = await (await fetch('/openapi.json')).json();\nvalidarContraSpec({ cliente: 'Ana' });" }],
      active: 'openapi-lab.mjs',
      output: { cmd: 'node openapi-lab.mjs', lines: ['Spec: 3.1.0 Aurora Pedidos API', 'Valido faltan: []', "Invalido faltan: [ 'total' ]"] },
    },
  ],
};

export const SA2_REDIS: LiveCodeConfig = {
  title: 'Redis: guardar en caché con TTL y ver cómo caduca sola',
  steps: [
    {
      caption: 'SET con EX 2 guarda el catálogo en memoria y expira automáticamente tras dos segundos.',
      files: [{ name: 'redis-lab.sh', code: 'redis-cli SET catalogo:top \'{"sku":"CAF-01","precio":60}\' EX 2\nredis-cli GET catalogo:top\nredis-cli TTL catalogo:top' }],
      active: 'redis-lab.sh',
      output: { cmd: 'redis-cli SET / GET / TTL', lines: ['OK', '{"sku":"CAF-01","precio":60}', '2'] },
    },
    {
      caption: 'Pasados dos segundos, Redis devuelve (nil) y el backend refresca desde la base de datos.',
      files: [{ name: 'redis-lab.sh', code: 'sleep 2.2 && redis-cli GET catalogo:top' }],
      active: 'redis-lab.sh',
      output: { cmd: 'redis-cli GET catalogo:top', lines: ['(nil)'] },
    },
  ],
};

export const SA3_RATE_LIMIT: LiveCodeConfig = {
  title: 'Rate Limit: 3 peticiones permitidas y 429 Too Many Requests a partir de la cuarta',
  steps: [
    {
      caption: 'Al superar el límite, el servidor responde 429 con Retry-After antes de tocar la base de datos.',
      files: [{ name: 'rate-limit-lab.mjs', code: "if (actual > LIMITE) {\n  res.writeHead(429, { 'Retry-After': '60' });\n  return res.end(JSON.stringify({ error: 'demasiadas peticiones' }));\n}" }],
      active: 'rate-limit-lab.mjs',
      output: { cmd: 'node rate-limit-lab.mjs', lines: ['Respuestas: 200, 200, 200, 429, 429'] },
    },
  ],
};

export const SA8_CICD: LiveCodeConfig = {
  title: 'CI/CD: verificar que el flujo corre npm ci, npm test y npm run build',
  steps: [
    {
      caption: 'El auditor comprueba que ningún Pull Request se despliegue saltándose las pruebas automáticas.',
      files: [{ name: 'validar-ci.mjs', code: "const obligatorios = ['npm ci', 'npm test', 'npm run build'];\nauditarPipeline(workflow);" }],
      active: 'validar-ci.mjs',
      output: { cmd: 'node validar-ci.mjs', lines: ['Pipeline completo, faltan: []', "Pipeline sin test, faltan: [ 'npm test' ]"] },
    },
  ],
};
