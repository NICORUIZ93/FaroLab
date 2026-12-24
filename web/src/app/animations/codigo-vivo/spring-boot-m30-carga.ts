import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SB30_PERCENTIL: LiveCodeConfig = {
  title: 'El promedio esconde a quien espera',
  steps: [
    {
      caption: '95 personas esperan 100 ms y 5 esperan 6 segundos. El promedio parece aceptable.',
      files: [f('percentil.py', 'esperas = [100] * 95 + [6000] * 5', 'sum(esperas) // len(esperas)')],
      active: 'percentil.py',
      output: { cmd: 'promedio', lines: ['395'] },
    },
    {
      caption: 'El percentil 95 sí muestra a los que esperan.',
      files: [f('percentil.py', 'percentil(esperas, 50)', 'percentil(esperas, 95)')],
      active: 'percentil.py',
      output: { cmd: 'resultado', lines: ['p50: 100 · p95: 6000'] },
    },
  ],
};

export const SB30_K6: LiveCodeConfig = {
  title: 'La misma API, con una persona y con sesenta',
  steps: [
    {
      caption: 'Con una persona todo cumple. Muchos equipos dejan de probar aquí.',
      files: [f('terminal', 'bash k6.sh 1')],
      active: 'terminal',
      output: { cmd: 'resultado', lines: ['p95: 104 ms', 'umbrales: CUMPLE'] },
    },
    {
      caption: 'Con sesenta, nada da error, pero todos esperan. El umbral detiene la entrega.',
      files: [f('pedidos.js', 'thresholds: {', '  http_req_duration: [\'p(95)<300\'],', '  http_req_failed: [\'rate<0.01\'],', '}')],
      active: 'pedidos.js',
      output: { cmd: 'bash k6.sh 60', lines: ['p95: 2410 ms', 'errores: 0 %', 'umbrales: NO CUMPLE', 'código de salida: 99'] },
    },
  ],
};

export const SB30_POSTMAN: LiveCodeConfig = {
  title: 'Mil repeticiones no son mil usuarios',
  steps: [
    {
      caption: 'Newman pide, espera la respuesta y vuelve a pedir. Nunca hay dos a la vez.',
      files: [f('terminal', 'bash a_la_vez.sh bash newman.sh 200')],
      active: 'terminal',
      output: { cmd: 'máximo a la vez', lines: ['1'] },
    },
    {
      caption: 'k6 sí simula personas en paralelo y ocupa todas las conexiones.',
      files: [f('terminal', 'bash a_la_vez.sh bash k6.sh 60')],
      active: 'terminal',
      output: { cmd: 'máximo a la vez', lines: ['10'] },
    },
  ],
};

export const SB30_JMETER: LiveCodeConfig = {
  title: 'JMeter: la ventana arma, la terminal mide',
  steps: [
    {
      caption: 'El plan guarda usuarios, petición, comprobación y pausa.',
      files: [f('pedidos.jmx', '<ThreadGroup testname="Clientes">', '  num_threads = ${__P(usuarios,1)}', '  ramp_time   = 5', '  duration    = 20')],
      active: 'pedidos.jmx',
      output: { cmd: 'plan', lines: ['listo para medir'] },
    },
    {
      caption: 'Se mide sin ventana, con -n, y crea un informe web.',
      files: [f('terminal', 'jmeter -n -t pedidos.jmx -Jusuarios=60 \\', '  -l resultados.jtl -e -o informe')],
      active: 'terminal',
      output: { cmd: 'resultado', lines: ['p95: 2485 ms', 'errores: 0 %'] },
    },
  ],
};

export const SB30_INDICE: LiveCodeConfig = {
  title: 'Una corrección y la misma prueba',
  steps: [
    {
      caption: 'Las 10 conexiones ocupadas y gente en fila: la espera está en la base.',
      files: [f('terminal', 'bash mirar.sh 60')],
      active: 'terminal',
      output: { cmd: 'por dentro', lines: ['en uso: 10 de 10', 'más de 10 peticiones esperando conexión'] },
    },
    {
      caption: 'Subir el pool a 50 no arregla nada: la base hace el mismo trabajo.',
      files: [f('application.yml', 'hikari: { maximum-pool-size: 50 }')],
      active: 'application.yml',
      output: { cmd: 'bash k6.sh 60', lines: ['p95: 2612 ms', 'umbrales: NO CUMPLE'] },
    },
    {
      caption: 'Con un índice, cada consulta devuelve su conexión enseguida.',
      files: [f('terminal', 'CREATE INDEX idx_pedidos_cliente', '  ON pedidos (cliente, id DESC)')],
      active: 'terminal',
      output: { cmd: 'bash k6.sh 60', lines: ['p95: 4 ms', 'umbrales: CUMPLE'] },
    },
  ],
};

export const SB30_LLEGADA: LiveCodeConfig = {
  title: 'La gente no espera a que tu API se recupere',
  steps: [
    {
      caption: '400 llegadas por segundo, pase lo que pase. Con el índice entran todos.',
      files: [f('llegada.js', 'executor: \'constant-arrival-rate\',', 'rate: 400, timeUnit: \'1s\'')],
      active: 'llegada.js',
      output: { cmd: 'con índice', lines: ['no pudieron: 0 %'] },
    },
    {
      caption: 'Sin él, casi nadie logra entrar.',
      files: [f('terminal', 'DROP INDEX idx_pedidos_cliente')],
      active: 'terminal',
      output: { cmd: 'sin índice', lines: ['no pudieron: 92 %'] },
    },
  ],
};
