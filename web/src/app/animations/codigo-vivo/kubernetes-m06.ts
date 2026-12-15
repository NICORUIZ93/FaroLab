import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 6 de Kubernetes: namespaces, etiquetas, cuotas y límites. Probado el 15 dic 2026 en k3s con
// Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM06_NAMESPACES: LiveCodeConfig = {
  title: 'Kubernetes: namespaces',
  steps: [
    {
      caption: 'El mismo nombre en dos namespaces: no chocan.',
      files: [f('terminal.sh', 'kubectl apply -f entornos.yaml', 'kubectl create deployment api --image=nginx:1.30-alpine -n dev', 'kubectl create deployment api --image=nginx:1.30-alpine -n staging', 'kubectl get deployments -A -l app=api')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['dev api', 'staging api'] },
    },
    {
      caption: 'El namespace por defecto del contexto decide qué ves sin -n.',
      files: [f('terminal.sh', 'kubectl config set-context --current --namespace=dev', 'kubectl get deployments', 'kubectl config set-context --current --namespace=default', 'kubectl get deployments')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['namespace por defecto: dev', 'api', 'No resources found in default namespace.'] },
    },
    {
      caption: 'Error típico: aplicar en un namespace que no existe.',
      files: [f('config.yaml', 'metadata:', '  name: x', '  namespace: produccion')],
      active: 'config.yaml',
      output: { cmd: 'kubectl apply -f config.yaml', lines: ['Error from server (NotFound): error when creating "config.yaml": namespaces "produccion" not found'] },
    },
  ],
};

export const KM06_ETIQUETAS: LiveCodeConfig = {
  title: 'Kubernetes: etiquetas, selectores y anotaciones',
  steps: [
    {
      caption: 'Etiquetas recomendadas: un vocabulario común.',
      files: [f('pods.yaml', 'metadata:', '  name: catalogo-v1', '  labels:', '    app.kubernetes.io/name: catalogo', '    app.kubernetes.io/part-of: tienda-aurora', '    app.kubernetes.io/component: backend', '    entorno: dev', '  annotations:', '    aurora.co/repositorio: "https://github.com/aurora/catalogo"')],
      active: 'pods.yaml',
      output: { cmd: 'kubectl get pods -l app.kubernetes.io/part-of=tienda-aurora -L entorno', lines: ['catalogo-v1 dev', 'catalogo-v2-canary staging', 'web prod'] },
    },
    {
      caption: 'Selectores por conjunto y por existencia de clave.',
      files: [f('terminal.sh', "kubectl get pods -l 'entorno in (dev,staging)' -o name", "kubectl get pods -l '!canary,app.kubernetes.io/part-of=tienda-aurora' -o name")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['pod/catalogo-v1', 'pod/catalogo-v2-canary', 'pod/reportes', '—', 'pod/catalogo-v1', 'pod/web'] },
    },
    {
      caption: 'Error típico: un selector con paréntesis sin comillas. El shell lo rompe antes.',
      files: [f('terminal.sh', 'kubectl get pods -l entorno in (dev,staging)')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["bash: syntax error near unexpected token `('"] },
    },
  ],
};

export const KM06_CUOTA: LiveCodeConfig = {
  title: 'Kubernetes: ResourceQuota',
  steps: [
    {
      caption: 'La cuota pone techo a la cantidad de Pods y a la suma de recursos.',
      files: [f('cuota.yaml', 'kind: ResourceQuota', 'metadata:', '  name: cuota-pagos', '  namespace: equipo-pagos', 'spec:', '  hard:', '    pods: "3"', '    requests.cpu: 500m', '    requests.memory: 256Mi', '    limits.memory: 512Mi')],
      active: 'cuota.yaml',
      output: { cmd: 'kubectl describe quota cuota-pagos -n equipo-pagos', lines: ['limits.memory 256Mi 512Mi', 'pods 2 3', 'requests.cpu 200m 500m', 'requests.memory 128Mi 256Mi'] },
    },
    {
      caption: 'Error típico: superar el techo de Pods.',
      files: [f('terminal.sh', "sed 's/pago-1/pago-4/' pago.yaml | kubectl apply -f -")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['… pods "pago-4" is forbidden: exceeded quota: cuota-pagos', '  requested: pods=1', '  used: pods=3', '  limited: pods=3'] },
    },
    {
      caption: 'Error típico: un Pod sin requests en un namespace con cuota.',
      files: [f('terminal.sh', 'kubectl run sin-requests -n equipo-pagos --image=alpine:3.25 --restart=Never --command -- sleep 60')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['… failed quota: cuota-pagos: must specify limits.memory for: sin-requests; requests.cpu for: sin-requests; requests.memory for: sin-requests'] },
    },
  ],
};

export const KM06_LIMITRANGE: LiveCodeConfig = {
  title: 'Kubernetes: LimitRange',
  steps: [
    {
      caption: 'Valores por defecto: el Pod sin recursos los recibe al crearse.',
      files: [f('limites.yaml', 'kind: LimitRange', 'spec:', '  limits:', '    - type: Container', '      defaultRequest: {cpu: 100m, memory: 64Mi}', '      default: {memory: 128Mi}', '      max: {memory: 512Mi}')],
      active: 'limites.yaml',
      output: { cmd: "kubectl get pod sin-requests -n equipo-pagos -o jsonpath='{.spec.containers[0].resources}'", lines: ['{"limits":{"memory":"128Mi"},"requests":{"cpu":"100m","memory":"64Mi"}}'] },
    },
    {
      caption: 'Error típico: pedir más que el máximo permitido.',
      files: [f('terminal.sh', 'kubectl run gigante -n equipo-pagos … "limits":{"memory":"2Gi"}')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['… pods "gigante" is forbidden: maximum memory usage per Container is 512Mi, but limit is 2Gi'] },
    },
    {
      caption: 'Error típico: un límite por defecto menor que el request del Pod.',
      files: [f('terminal.sh', 'kubectl run p … "requests":{"memory":"256Mi"}   # default limit: 128Mi')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['The Pod "p" is invalid: spec.containers[0].resources.requests: Invalid value: "256Mi": must be less than or equal to memory limit of 128Mi'] },
    },
  ],
};
