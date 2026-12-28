import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas provienen de la ejecución real con Locust 2.48.0, Node.js 22 y Python 3.

export const PC3_WS_GRPC: LiveCodeConfig = {
  title: 'WebSocket y gRPC: medir conexiones persistentes sin reabrir TCP en cada mensaje',
  steps: [
    {
      caption: '20 clientes abren WebSocket en paralelo, envían un mensaje y miden el percentil 95.',
      files: [{ name: 'ws-carga.mjs', code: 'const ws = new WebSocket(`ws://127.0.0.1:${port}`);\nws.onopen = () => ws.send(`ping-${i}`);' }],
      active: 'ws-carga.mjs',
      output: { cmd: 'node ws-carga.mjs', lines: ['WebSocket OK: 20/20 conexiones, p95=10.8ms'] },
    },
  ],
};

export const PC4_LOCUST: LiveCodeConfig = {
  title: 'Locust en Python: escenarios en código y resumen headless con percentiles',
  steps: [
    {
      caption: 'ClienteTienda declara usuarios virtuales y pausas en Python puro.',
      files: [{ name: 'locustfile.py', code: 'class ClienteTienda(HttpUser):\n    wait_time = between(0.1, 0.2)\n    @task\n    def listar_productos(self):\n        self.client.get("/productos")' }],
      active: 'locustfile.py',
      output: { cmd: 'locust -f locustfile.py --headless -u 10 -r 5 -t 3s --only-summary', lines: ['GET /productos | 161 reqs | 0(0.00%) fails | Avg 2ms | p95 4ms | 55.82 req/s'] },
    },
  ],
};

export const PC6_DISTRIBUIDA: LiveCodeConfig = {
  title: 'Carga distribuida: repartir la generación entre workers y consolidar p95',
  steps: [
    {
      caption: 'Dos generadores en paralelo reparten el trabajo y combinan sus latencias en un único percentil 95.',
      files: [{ name: 'distribuida.py', code: 'with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:\n    res = list(ex.map(lambda w: worker(w, 40), ["worker-1", "worker-2"]))' }],
      active: 'distribuida.py',
      output: { cmd: 'python3 distribuida.py', lines: ['worker-1: 40 peticiones', 'worker-2: 40 peticiones', 'Consolidado: total=80, p95=0.47ms'] },
    },
  ],
};

export const PC6_BALANCEADOR: LiveCodeConfig = {
  title: 'Balanceador de carga: reparto equitativo y absorción de una caída sin errores',
  steps: [
    {
      caption: 'Con ambos nodos sanos, el balanceador reparte 20 y 20 peticiones por turno (round-robin).',
      files: [{ name: 'balanceador.mjs', code: 'const vivos = backends.filter((b) => b.vivo);\nconst destino = vivos[idx++ % vivos.length];' }],
      active: 'balanceador.mjs',
      output: { cmd: 'node balanceador.mjs', lines: ['Ambos activos: {"backend-1":20,"backend-2":20}'] },
    },
    {
      caption: 'Al caer backend-2, el balanceador redirige el 100 % al nodo sano sin devolver errores.',
      files: [{ name: 'balanceador.mjs', code: 'backends[1].vivo = false;\nawait probar(\'Con backend-2 caido:\');' }],
      active: 'balanceador.mjs',
      output: { cmd: 'node balanceador.mjs', lines: ['Con backend-2 caido: {"backend-1":40}'] },
    },
  ],
};
