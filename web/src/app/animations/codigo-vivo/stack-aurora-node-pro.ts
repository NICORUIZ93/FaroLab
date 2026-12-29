import { LiveCodeConfig } from './codigo-vivo-model';

// Salidas reales verificadas en Node.js v22.24.0.

export const SA1_ESM_FS: LiveCodeConfig = {
  title: 'ESM nativo, fs/promises y --env-file en Node 22',
  steps: [
    {
      caption: 'Con --env-file=.env Node inyecta PORT y SERVICE_NAME antes de ejecutar config.mjs.',
      files: [{ name: 'config.mjs', code: "import { readFile, writeFile } from 'node:fs/promises';\nconst port = Number(process.env.PORT ?? 3000);\nawait writeFile(outFile, JSON.stringify({ service, port, ok: true }, null, 2));" }],
      active: 'config.mjs',
      output: { cmd: 'node --env-file=.env config.mjs', lines: ['Archivo guardado en: estado.json', '{ "service": "aurora-orders", "port": 4100, "ok": true }'] },
    },
    {
      caption: 'Sin el flag --env-file, Node no carga .env automáticamente y usa los valores por defecto.',
      files: [{ name: 'config.mjs', code: "const port = Number(process.env.PORT ?? 3000);\nconst service = process.env.SERVICE_NAME ?? 'desconocido';" }],
      active: 'config.mjs',
      output: { cmd: 'node config.mjs', lines: ['Archivo guardado en: estado.json', '{ "service": "desconocido", "port": 3000, "ok": true }'] },
    },
  ],
};

export const SA1_EVENT_LOOP: LiveCodeConfig = {
  title: 'Event Loop: orden de síncrono, nextTick, Promise, setImmediate y setTimeout',
  steps: [
    {
      caption: 'Tras el código síncrono, Node vacía primero nextTick y Promise.then antes de check y timers.',
      files: [{ name: 'loop.mjs', code: "setTimeout(() => {\n  console.log('1. Síncrono inicio');\n  setTimeout(() => console.log('6. Timer: setTimeout(0)'), 0);\n  setImmediate(() => console.log('5. Check: setImmediate'));\n  Promise.resolve().then(() => console.log('4. Microtarea: Promise.then'));\n  process.nextTick(() => console.log('3. Microtarea prioritaria: nextTick'));\n  console.log('2. Síncrono fin');\n}, 0);" }],
      active: 'loop.mjs',
      output: { cmd: 'node loop.mjs', lines: ['1. Síncrono inicio', '2. Síncrono fin', '3. Microtarea prioritaria: nextTick', '4. Microtarea: Promise.then', '5. Check: setImmediate', '6. Timer: setTimeout(0)'] },
    },
    {
      caption: 'Un bucle síncrono de 120 ms congela el hilo y retrasa un timer programado para 10 ms.',
      files: [{ name: 'bloqueo.mjs', code: 'setTimeout(() => console.log("Timer disparó a los", retraso, "ms"), 10);\nconst fin = performance.now() + 120;\nwhile (performance.now() < fin) {}' }],
      active: 'bloqueo.mjs',
      output: { cmd: 'node bloqueo.mjs', lines: ['Timer de 10 ms disparó realmente a los 120 ms'] },
    },
  ],
};

export const SA1_STREAMS_PIPELINE: LiveCodeConfig = {
  title: 'Streams y pipeline con contrapresión sobre 5.000 líneas CSV',
  steps: [
    {
      caption: 'pipeline lee en bloques de 4 KB, transforma a mayúsculas y escribe sin cargar todo en RAM.',
      files: [{ name: 'streams.mjs', code: "await pipeline(\n  createReadStream('entrada.csv', { highWaterMark: 4096 }),\n  aMayusculas,\n  createWriteStream('salida.csv'),\n);" }],
      active: 'streams.mjs',
      output: { cmd: 'node streams.mjs', lines: ['Líneas transformadas: 5000', 'Tamaño salida.csv: 73893 bytes'] },
    },
  ],
};

export const SA2_NODE_SQLITE: LiveCodeConfig = {
  title: 'SQL parametrizado con node:sqlite: bloqueando inyección SQL',
  steps: [
    {
      caption: 'La consulta preparada con ? trata la cadena maliciosa como texto literal y devuelve 0 filas.',
      files: [{ name: 'sql.mjs', code: "const buscar = db.prepare('SELECT id, cliente, total_cents FROM pedidos WHERE cliente = ?');\nconst seguro = buscar.all(\"Ana' OR '1'='1\");\nconst valido = buscar.all('Ana');" }],
      active: 'sql.mjs',
      output: { cmd: 'node sql.mjs', lines: ['Resultado con intento SQLi: 0 filas', 'Resultado consulta válida: [{"id":1,"cliente":"Ana","total_cents":4500}]'] },
    },
  ],
};

export const SA4_WORKER_THREADS: LiveCodeConfig = {
  title: 'worker_threads: cálculo paralelo de CPU sin bloquear el Event Loop',
  steps: [
    {
      caption: 'Dos workers calculan números primos en paralelo en núcleos separados y devuelven el resultado.',
      files: [{ name: 'main.mjs', code: "const resultados = await Promise.all([\n  ejecutarEnWorker(50000),\n  ejecutarEnWorker(80000),\n]);" }],
      active: 'main.mjs',
      output: { cmd: 'node main.mjs', lines: ['Primos hasta 50000: 5133', 'Primos hasta 80000: 7837'] },
    },
  ],
};

export const SA4_HTTP_NATIVO: LiveCodeConfig = {
  title: 'node:http con router Map O(1) y corte temprano 413 Payload Too Large',
  steps: [
    {
      caption: 'El servidor acepta /salud y /eco pequeño, y corta en streaming si supera 1 KB devolviendo 413.',
      files: [{ name: 'server.mjs', code: "if (bytes > MAX_BYTES) {\n  res.writeHead(413, { 'content-type': 'application/json' });\n  res.end(JSON.stringify({ error: 'Payload Too Large' }));\n  req.destroy();\n}" }],
      active: 'server.mjs',
      output: { cmd: 'node server.mjs', lines: ['GET /salud -> 200 {"status":"ok","runtime":"v22.24.0"}', 'POST /eco -> 200 {"bytes":11,"recibido":"hola-aurora"}', 'POST >1KB -> 413 {"error":"Payload Too Large"}'] },
    },
  ],
};

export const SA9_EVENT_LOOP_LAG: LiveCodeConfig = {
  title: 'Diagnóstico en producción: monitorEventLoopDelay y memoryUsage',
  steps: [
    {
      caption: 'monitorEventLoopDelay captura el retraso p99 de un bloqueo de 65 ms junto al uso de heap y RSS.',
      files: [{ name: 'diagnostico.mjs', code: "const h = monitorEventLoopDelay({ resolution: 10 });\nh.enable();\n// bloqueo 65 ms...\nconsole.log('Event loop p99 (ms):', (h.percentile(99) / 1e6).toFixed(1));" }],
      active: 'diagnostico.mjs',
      output: { cmd: 'node diagnostico.mjs', lines: ['Event loop p99 (ms): 68.6', 'Heap usado (MB): 3.90', 'RSS total (MB): 46.67'] },
    },
  ],
};

export const SA9_GRACEFUL_SHUTDOWN: LiveCodeConfig = {
  title: 'Cierre limpio (SIGTERM): /ready=503 y drenado de peticiones en vuelo',
  steps: [
    {
      caption: 'Al recibir SIGTERM, /ready responde 503 y server.close() espera a que termine la petición activa.',
      files: [{ name: 'shutdown.mjs', code: "process.once('SIGTERM', () => {\n  listo = false;\n  server.close(() => console.log('Conexiones drenadas. Salida limpia (code 0).'));\n});" }],
      active: 'shutdown.mjs',
      output: { cmd: 'node shutdown.mjs', lines: ['Antes de SIGTERM /ready -> 200 {"ready":true}', 'Señal SIGTERM recibida: /ready=503 y drenando peticiones...', 'Petición en vuelo completada con status: 200', 'Conexiones drenadas. Salida limpia (code 0).'] },
    },
  ],
};

export const SA3_CRYPTO_SCRYPT: LiveCodeConfig = {
  title: 'node:crypto: contraseñas seguras con scrypt, sal aleatoria y timingSafeEqual',
  steps: [
    {
      caption: 'Dos hashes de la misma contraseña salen distintos por la sal aleatoria y timingSafeEqual valida en tiempo constante.',
      files: [{ name: 'passwords.mjs', code: "const salt = randomBytes(16).toString('hex');\nconst hash = scryptSync(plain, salt, 32).toString('hex');\nreturn timingSafeEqual(derived, expected);" }],
      active: 'passwords.mjs',
      output: { cmd: 'node passwords.mjs', lines: ['Hashes distintos por sal aleatoria: true', 'Verificación correcta: true', 'Verificación incorrecta: false'] },
    },
  ],
};

export const SA5_ABORT_EVENTS: LiveCodeConfig = {
  title: 'EventEmitter.once y AbortSignal.timeout para evitar fugas y promesas colgadas',
  steps: [
    {
      caption: 'once retira el listener tras el primer evento y AbortSignal.timeout(40) cancela la espera con AbortError.',
      files: [{ name: 'cancelacion.mjs', code: "bus.once('pedido.creado', id => console.log(id));\nawait delay(200, 'nunca-llega', { signal: AbortSignal.timeout(40) });" }],
      active: 'cancelacion.mjs',
      output: { cmd: 'node cancelacion.mjs', lines: ['Evento recibido una sola vez: PED-901', 'Listeners restantes tras once: 0', 'Cancelación por timeout: AbortError'] },
    },
  ],
};

export const SA6_BACKOFF_DLQ: LiveCodeConfig = {
  title: 'Backoff exponencial y cola de mensajes fallidos (DLQ) en Node.js',
  steps: [
    {
      caption: 'La primera operación se recupera al tercer intento (15 ms, 30 ms); el fallo permanente se aísla en la DLQ.',
      files: [{ name: 'backoff-dlq.mjs', code: 'const espera = baseMs * 2 ** (intento - 1);\nawait delay(espera);\n// al agotar maxIntentos: dlq.push({ error, intentos });' }],
      active: 'backoff-dlq.mjs',
      output: { cmd: 'node backoff-dlq.mjs', lines: ['Intento 1 falló (503 Pasarela ocupada); reintento en 15 ms', 'Intento 2 falló (503 Pasarela ocupada); reintento en 30 ms', 'Resultado operación recuperada: COBRO-OK', 'Mensajes en DLQ: [{"error":"402 Tarjeta rechazada","intentos":3}]'] },
    },
  ],
};

export const SA7_NODE_TEST_MOCKS: LiveCodeConfig = {
  title: 'node:test con mock.fn y mock.timers: probar 5 minutos en menos de 1 ms',
  steps: [
    {
      caption: 't.mock.timers.tick(5 * 60 * 1000) avanza el reloj simulado y verifica que el doble fue invocado una vez.',
      files: [{ name: 'recordatorio.test.mjs', code: "t.mock.timers.enable({ apis: ['setTimeout'] });\nconst enviar = t.mock.fn();\nsetTimeout(() => enviar('PED-77'), 5 * 60 * 1000);\nt.mock.timers.tick(5 * 60 * 1000);" }],
      active: 'recordatorio.test.mjs',
      output: { cmd: 'node --test recordatorio.test.mjs', lines: ['ok 1 - dispara el recordatorio a los 5 minutos sin esperar tiempo real', '# tests 1', '# pass 1', '# fail 0'] },
    },
  ],
};
