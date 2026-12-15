import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 2 de Kubernetes: Deployments. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

const estrategia = ['  strategy:', '    type: RollingUpdate', '    rollingUpdate:', '      maxSurge: 1', '      maxUnavailable: 0'];

export const KM02_REPLICASET: LiveCodeConfig = {
  title: 'Kubernetes: Deployment, ReplicaSet y Pods',
  steps: [
    {
      caption: 'El Deployment crea un ReplicaSet con el hash de la plantilla, y este los 4 Pods.',
      files: [f('web.yaml', 'apiVersion: apps/v1', 'kind: Deployment', 'metadata:', '  name: aurora-web', 'spec:', '  replicas: 4', '  selector:', '    matchLabels:', '      app: aurora-web', '  template:', '    metadata:', '      labels:', '        app: aurora-web', '    spec:', '      containers:', '        - name: nginx', '          image: nginx:1.29-alpine')],
      active: 'web.yaml',
      output: { cmd: 'kubectl get deployment,replicaset -l app=aurora-web', lines: ['deployment.apps/aurora-web   4/4     4            4', 'replicaset.apps/aurora-web-65db457864   4         4         4'] },
    },
    {
      caption: 'La cadena de dueños: Pod → ReplicaSet → Deployment.',
      files: [f('terminal.sh', "kubectl get pod \"$pod\" -o jsonpath='{.metadata.ownerReferences[0].kind}/{…name}'", "kubectl get rs \"$rs\" -o jsonpath='{.metadata.ownerReferences[0].kind}/{…name}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ReplicaSet/aurora-web-<hash>', 'Deployment/aurora-web'] },
    },
    {
      caption: 'Quitar la etiqueta saca al Pod del ReplicaSet, que crea otro: queda huérfano.',
      files: [f('terminal.sh', 'kubectl label pod "$pod" app-', 'kubectl get pods -l app=aurora-web --no-headers | wc -l')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Pods del Deployment: 4', 'el Pod sin etiqueta quedó huérfano'] },
    },
  ],
};

export const KM02_ROLLING: LiveCodeConfig = {
  title: 'Kubernetes: rolling update sin cortes',
  steps: [
    {
      caption: 'maxSurge 1 y maxUnavailable 0: nunca menos de 4 Pods listos.',
      files: [f('web.yaml', 'metadata:', '  annotations:', '    kubernetes.io/change-cause: "actualizar a nginx 1.30"', 'spec:', '  replicas: 4', ...estrategia, '  template:', '    spec:', '      containers:', '        - name: nginx', '          image: nginx:1.30-alpine')],
      active: 'web.yaml',
      output: { cmd: 'kubectl apply -f web.yaml && kubectl get rs -l app=aurora-web', lines: ['aurora-web-<hash>   0          nginx:1.29-alpine', 'aurora-web-<hash>   4          nginx:1.30-alpine'] },
    },
    {
      caption: 'Los eventos: sube uno en el nuevo, baja uno en el viejo.',
      files: [f('terminal.sh', 'kubectl get events --field-selector involvedObject.name=aurora-web …')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Scaled up replica set RS-<hash> from 0 to 1', 'Scaled down replica set RS-<hash> from 4 to 3', 'Scaled up replica set RS-<hash> from 1 to 2', '…', 'Scaled down replica set RS-<hash> from 1 to 0'] },
    },
    {
      caption: 'Error típico: maxSurge y maxUnavailable en 0. El Deployment no podría avanzar.',
      files: [f('web.yaml', '    rollingUpdate:', '      maxSurge: 0', '      maxUnavailable: 0')],
      active: 'web.yaml',
      output: { cmd: 'kubectl apply -f web.yaml', lines: ['The Deployment "aurora-web" is invalid: spec.strategy.rollingUpdate.maxUnavailable: Invalid value: 0: may not be 0 when `maxSurge` is 0'] },
    },
  ],
};

export const KM02_ROLLBACK: LiveCodeConfig = {
  title: 'Kubernetes: versión rota y rollout undo',
  steps: [
    {
      caption: 'Error típico: una imagen que no existe. El despliegue vence su plazo.',
      files: [f('terminal.sh', 'kubectl set image deployment/aurora-web nginx=nginx:9.99-no-existe', 'kubectl rollout status deployment/aurora-web --timeout=90s; echo "código: $?"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment.apps/aurora-web image updated', 'error: deployment "aurora-web" exceeded its progress deadline', 'código: 1'] },
    },
    {
      caption: 'Con maxUnavailable 0, los 4 Pods de 1.30 siguen atendiendo.',
      files: [f('terminal.sh', 'kubectl get pods -l app=aurora-web -o jsonpath=…ready')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['      1 no listos', '      4 listos', 'ProgressDeadlineExceeded'] },
    },
    {
      caption: 'rollout undo reactiva la plantilla anterior como una revisión nueva.',
      files: [f('terminal.sh', 'kubectl rollout undo deployment/aurora-web', 'kubectl rollout history deployment/aurora-web')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment.apps/aurora-web rolled back', '1         <none>', '3         probar nginx 9.99', '4         volver a nginx 1.30 tras el fallo de 9.99'] },
    },
  ],
};

export const KM02_ESTRATEGIAS: LiveCodeConfig = {
  title: 'Kubernetes: Recreate, pausa y restart',
  steps: [
    {
      caption: 'Recreate: el ReplicaSet viejo baja a 0 antes de que suba el nuevo.',
      files: [f('worker.yaml', 'spec:', '  replicas: 2', '  strategy:', '    type: Recreate')],
      active: 'worker.yaml',
      output: { cmd: 'kubectl set env deployment/aurora-worker VERSION=2', lines: ['Scaled down replica set RS-<hash> from 2 to 0', 'Scaled up replica set RS-<hash> from 0 to 2'] },
    },
    {
      caption: 'Pausa: dos cambios, cero ReplicaSets nuevos, una sola revisión al reanudar.',
      files: [f('terminal.sh', 'kubectl rollout pause deployment/aurora-web', 'kubectl set env deployment/aurora-web TIENDA=Bogota', 'kubectl set resources deployment/aurora-web -c nginx --requests=cpu=50m,memory=32Mi', 'kubectl rollout resume deployment/aurora-web')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ReplicaSets nuevos durante la pausa: 0', 'deployment.apps/aurora-web resumed', '5         variable TIENDA y recursos'] },
    },
    {
      caption: 'Error típico: olvidar el resume. El despliegue no avanza.',
      files: [f('terminal.sh', 'kubectl rollout pause deployment/aurora-web', 'kubectl set image deployment/aurora-web nginx=nginx:1.29-alpine', 'kubectl rollout status deployment/aurora-web --timeout=10s')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Waiting for deployment "aurora-web" rollout to finish: 0 out of 4 new replicas have been updated...', 'error: timed out waiting for the condition', 'DeploymentPaused'] },
    },
  ],
};
