import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 0 de Kubernetes. Probado el 15 dic 2026 en un clúster k3s con Kubernetes 1.37.3: salidas reales
// (en tu clúster cambian el nombre del nodo, las IP y las edades).

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM00_QUE_ES: LiveCodeConfig = {
  title: 'Kubernetes: hablar con el clúster',
  steps: [
    {
      caption: 'kubectl habla con el kube-apiserver: cliente y servidor responden.',
      files: [f('terminal.sh', "kubectl version | grep -E 'Client|Server'", 'kubectl cluster-info | head -n 1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Client Version: v1.37.3+k3s1', 'Server Version: v1.37.3+k3s1', 'Kubernetes control plane is running at https://127.0.0.1:6443'] },
    },
    {
      caption: 'Un nodo Ready: su kubelet está sano y puede recibir Pods.',
      files: [f('terminal.sh', 'kubectl get nodes')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['NAME   STATUS   ROLES           AGE     VERSION', 'vm     Ready    control-plane   9m17s   v1.37.3+k3s1'] },
    },
    {
      caption: 'Error típico: kubectl apunta a un clúster apagado o inexistente.',
      files: [f('terminal.sh', 'kubectl get nodes --server https://127.0.0.1:1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['The connection to the server 127.0.0.1:1 was refused - did you specify the right host or port?'] },
    },
  ],
};

export const KM00_CLUSTER: LiveCodeConfig = {
  title: 'Kubernetes: el clúster por dentro',
  steps: [
    {
      caption: 'Los complementos del sistema corren como Pods en kube-system.',
      files: [f('terminal.sh', 'kubectl get pods -n kube-system')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['coredns: Running', 'local-path-provisioner: Running', 'metrics-server: Running'] },
    },
    {
      caption: 'Cada tipo de objeto tiene un nombre corto: po, deploy, svc…',
      files: [f('terminal.sh', 'kubectl api-resources')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['configmaps cm', 'namespaces ns', 'nodes no', 'pods po', 'services svc', 'deployments deploy'] },
    },
    {
      caption: 'Error típico: pedir un tipo que la API no conoce.',
      files: [f('terminal.sh', 'kubectl get pizzas')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['error: the server doesn\'t have a resource type "pizzas"'] },
    },
  ],
};

export const KM00_PRIMER_DESPLIEGUE: LiveCodeConfig = {
  title: 'Kubernetes: de una imagen al navegador',
  steps: [
    {
      caption: 'Un comando crea el Deployment; rollout status espera a que esté listo.',
      files: [f('terminal.sh', 'kubectl create deployment hola --image=nginx:1.30-alpine', 'kubectl rollout status deployment/hola --timeout=120s')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment.apps/hola created', 'deployment "hola" successfully rolled out'] },
    },
    {
      caption: 'port-forward abre un túnel desde localhost:8080 hasta el puerto 80 del Pod.',
      files: [f('terminal.sh', 'kubectl port-forward deployment/hola 8080:80 &', "curl -s localhost:8080 | grep -o '<title>.*</title>'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['<title>Welcome to nginx!</title>'] },
    },
    {
      caption: 'Error típico: una imagen que no existe. Kubernetes reintenta con esperas crecientes.',
      files: [f('terminal.sh', 'kubectl create deployment roto --image=nginx:9.99-no-existe', 'sleep 20; kubectl get pods -l app=roto')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ImagePullBackOff'] },
    },
  ],
};

export const KM00_RECONCILIACION: LiveCodeConfig = {
  title: 'Kubernetes: el estado deseado se repara solo',
  steps: [
    {
      caption: 'Borras el Pod y el controlador crea otro, con nombre nuevo.',
      files: [f('terminal.sh', 'kubectl delete pod -l app=hola', 'kubectl get pods -l app=hola')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Pod reemplazado: nombre nuevo, mismo Deployment', '1/1 Running'] },
    },
    {
      caption: 'Declarativo: el mismo Deployment en YAML, con 3 réplicas.',
      files: [f('hola.yaml', 'apiVersion: apps/v1', 'kind: Deployment', 'metadata:', '  name: hola', 'spec:', '  replicas: 3', '  selector:', '    matchLabels:', '      app: hola', '  template:', '    metadata:', '      labels:', '        app: hola', '    spec:', '      containers:', '        - name: nginx', '          image: nginx:1.30-alpine')],
      active: 'hola.yaml',
      output: { cmd: 'kubectl apply -f hola.yaml; kubectl apply -f hola.yaml', lines: ['deployment.apps/hola configured', 'deployment.apps/hola unchanged'] },
    },
    {
      caption: 'Error típico: la etiqueta de la plantilla no coincide con el selector.',
      files: [f('hola.yaml', '  selector:', '    matchLabels:', '      app: hola', '  template:', '    metadata:', '      labels:', '        app: otra')],
      active: 'hola.yaml',
      output: { cmd: 'kubectl apply -f hola.yaml', lines: ['The Deployment "hola" is invalid: spec.template.metadata.labels: Invalid value: {"app":"otra"}: `selector` does not match template `labels`'] },
    },
  ],
};
