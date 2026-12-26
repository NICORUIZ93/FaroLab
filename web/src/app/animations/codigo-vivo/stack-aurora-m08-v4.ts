import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const SAV08_DOCKER: LiveCodeConfig = {
  title: 'De receta a contenedor',
  steps: [
    {
      caption: 'La receta instala dependencias antes de copiar el código.',
      files: [f('Dockerfile', 'COPY package.json package-lock.json ./', 'RUN npm ci --omit=dev', 'COPY src ./src')],
      active: 'Dockerfile',
      output: { cmd: 'docker build -t aurora-pedidos:1 .', lines: ['imagen creada'] },
    },
    {
      caption: 'El contenedor responde y su nombre de equipo es su propio identificador.',
      files: [f('src/server.ts', 'res.json({ ok: true, entorno: ENTORNO, instancia: hostname() });')],
      active: 'src/server.ts',
      output: { cmd: 'curl -s localhost:3000/salud', lines: ['"ok":true,"entorno":"desarrollo"'] },
    },
    {
      caption: 'Corre como usuario sin privilegios.',
      files: [f('Dockerfile', 'USER node')],
      active: 'Dockerfile',
      output: { cmd: 'docker exec aurora-api whoami', lines: ['node'] },
    },
  ],
};

export const SAV08_CONFIG: LiveCodeConfig = {
  title: 'Una imagen, dos entornos',
  steps: [
    {
      caption: 'Con -e cambia el comportamiento sin reconstruir.',
      files: [f('src/server.ts', "const ENTORNO = process.env.ENTORNO ?? 'desarrollo';")],
      active: 'src/server.ts',
      output: { cmd: 'docker run -e ENTORNO=pruebas', lines: ['"entorno":"pruebas"'] },
    },
    {
      caption: 'La misma imagen arranca como producción.',
      files: [f('src/server.ts', "const ENTORNO = process.env.ENTORNO ?? 'desarrollo';")],
      active: 'src/server.ts',
      output: { cmd: 'docker run -e ENTORNO=produccion', lines: ['"entorno":"produccion"'] },
    },
  ],
};

export const SAV08_K8S: LiveCodeConfig = {
  title: 'El estado deseado se mantiene solo',
  steps: [
    {
      caption: 'Se declara lo que se quiere: tres réplicas.',
      files: [f('k8s.yaml', 'replicas: 3', 'image: aurora-pedidos:1')],
      active: 'k8s.yaml',
      output: { cmd: 'kubectl apply -f k8s.yaml', lines: ['deployment.apps/pedidos created', 'service/pedidos created'] },
    },
    {
      caption: 'Los tres pods quedan listos.',
      files: [f('k8s.yaml', 'readinessProbe:', '  httpGet: { path: /salud, port: 3000 }')],
      active: 'k8s.yaml',
      output: { cmd: 'kubectl get deploy pedidos', lines: ['réplicas listas: 3'] },
    },
    {
      caption: 'Al borrar un pod, Kubernetes crea otro.',
      files: [f('k8s.yaml', 'replicas: 3')],
      active: 'k8s.yaml',
      output: { cmd: 'kubectl delete pod', lines: ['tras borrar uno, réplicas listas: 3', 'pods con nombre nuevo: 1'] },
    },
  ],
};
