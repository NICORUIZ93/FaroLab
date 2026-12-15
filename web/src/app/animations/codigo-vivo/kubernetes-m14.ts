import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 14 de Kubernetes: HPA, PDB, afinidad y taints. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3 (un nodo): salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM14_HPA: LiveCodeConfig = {
  title: 'Kubernetes: HorizontalPodAutoscaler',
  steps: [
    {
      caption: 'Objetivo: 50 % de la CPU pedida, entre 1 y 4 réplicas.',
      files: [f('web.yaml', 'kind: HorizontalPodAutoscaler', 'spec:', '  scaleTargetRef: { kind: Deployment, name: web }', '  minReplicas: 1', '  maxReplicas: 4', '  metrics:', '    - type: Resource', '      resource: { name: cpu, target: { type: Utilization, averageUtilization: 50 } }', '  behavior:', '    scaleDown: { stabilizationWindowSeconds: 30 }')],
      active: 'web.yaml',
      output: { cmd: 'kubectl get hpa web -o jsonpath=...', lines: ['réplicas: 1 · uso de CPU: casi 0 % (objetivo 50 %)'] },
    },
    {
      caption: 'Un cliente en bucle sube la CPU y el HPA escala.',
      files: [f('terminal.sh', "kubectl run carga --image=alpine:3.25 -- sh -c 'while true; do wget -qO- http://web > /dev/null; done'")],
      active: 'terminal.sh',
      output: { cmd: 'kubectl describe hpa web', lines: ['réplicas: 4 (máximo 4)', 'reason: cpu resource utilization (percentage of request) above target'] },
    },
    {
      caption: 'Sin carga, pasada la ventana de estabilización, vuelve a 1.',
      files: [f('terminal.sh', 'kubectl delete pod carga')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get hpa web -o jsonpath=...', lines: ['réplicas: 1'] },
    },
  ],
};

export const KM14_PDB: LiveCodeConfig = {
  title: 'Kubernetes: PodDisruptionBudget',
  steps: [
    {
      caption: 'Tres réplicas y un mínimo de dos: se permite una interrupción.',
      files: [f('web-pdb.yaml', 'kind: PodDisruptionBudget', 'spec:', '  minAvailable: 2', '  selector: { matchLabels: { app: catalogo } }')],
      active: 'web-pdb.yaml',
      output: { cmd: 'kubectl get pdb catalogo', lines: ['NAME       MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS', 'catalogo   2               N/A               1'] },
    },
    {
      caption: 'El drain desaloja uno; el resto lo bloquea el presupuesto.',
      files: [f('terminal.sh', 'kubectl drain $nodo --pod-selector=app=catalogo --timeout=20s')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['node/vm cordoned', 'pod/catalogo-556bf9546-7nrs2 evicted', "Cannot evict pod as it would violate the pod's disruption budget", 'global timeout reached: 20s'] },
    },
    {
      caption: 'uncordon devuelve el nodo y vuelven las tres réplicas.',
      files: [f('terminal.sh', 'kubectl uncordon $nodo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['node/vm uncordoned', 'disponibles: 3 · interrupciones permitidas: 1'] },
    },
  ],
};

export const KM14_NODOS: LiveCodeConfig = {
  title: 'Kubernetes: elegir nodos',
  steps: [
    {
      caption: 'nodeSelector atrae a nodos con una etiqueta.',
      files: [f('selector.yaml', 'nodeSelector:', '  disco: ssd', '---', 'affinity:', '  nodeAffinity:', '    requiredDuringSchedulingIgnoredDuringExecution:', '      nodeSelectorTerms:', '        - matchExpressions: [{ key: disco, operator: In, values: ["hdd"] }]')],
      active: 'selector.yaml',
      output: { cmd: 'kubectl get pods rapido lento', lines: ['rapido Running', 'lento Pending', "0/1 nodes are available: 1 node(s) didn't match Pod's node affinity/selector."] },
    },
    {
      caption: 'Un taint aparta a los Pods que no lo toleran.',
      files: [f('terminal.sh', 'kubectl taint node $nodo dedicado=bd:NoSchedule', 'kubectl run normal --image=alpine:3.25 -- sleep 3600')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get pod normal', lines: ['Pending: 0/1 nodes are available: 1 node(s) had untolerated taint(s).'] },
    },
    {
      caption: 'La toleration deja pasar a la base de datos.',
      files: [f('base-datos.yaml', 'tolerations:', '  - key: dedicado', '    operator: Equal', '    value: bd', '    effect: NoSchedule')],
      active: 'base-datos.yaml',
      output: { cmd: 'kubectl get pods normal base-datos', lines: ['normal Pending', 'base-datos Running'] },
    },
  ],
};

export const KM14_REPARTO: LiveCodeConfig = {
  title: 'Kubernetes: repartir réplicas',
  steps: [
    {
      caption: 'Anti-afinidad obligatoria por nodo, con un solo nodo.',
      files: [f('separadas.yaml', 'podAntiAffinity:', '  requiredDuringSchedulingIgnoredDuringExecution:', '    - labelSelector: { matchLabels: { app: separadas } }', '      topologyKey: kubernetes.io/hostname')],
      active: 'separadas.yaml',
      output: { cmd: 'kubectl get pods -l app=separadas', lines: ['2 Pending', '1 Running', "0/1 nodes are available: 1 node(s) didn't match pod anti-affinity rules."] },
    },
    {
      caption: 'Preferente: separa si puede, y si no, junta.',
      files: [f('preferente.yaml', 'podAntiAffinity:', '  preferredDuringSchedulingIgnoredDuringExecution:', '    - weight: 100', '      podAffinityTerm:', '        labelSelector: { matchLabels: { app: preferente } }', '        topologyKey: kubernetes.io/hostname')],
      active: 'preferente.yaml',
      output: { cmd: 'kubectl rollout status deployment/preferente', lines: ['deployment "preferente" successfully rolled out'] },
    },
    {
      caption: 'topologySpreadConstraints: equilibrio entre dominios.',
      files: [f('repartidas.yaml', 'topologySpreadConstraints:', '  - maxSkew: 1', '    topologyKey: kubernetes.io/hostname', '    whenUnsatisfiable: DoNotSchedule', '    labelSelector: { matchLabels: { app: repartidas } }')],
      active: 'repartidas.yaml',
      output: { cmd: 'kubectl get pods -l app=repartidas -o jsonpath=...nodeName', lines: ['3 en el único nodo'] },
    },
  ],
};
