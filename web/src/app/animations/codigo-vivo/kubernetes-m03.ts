import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 3 de Kubernetes: Services y DNS. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM03_CLUSTERIP: LiveCodeConfig = {
  title: 'Kubernetes: Service ClusterIP',
  steps: [
    {
      caption: 'El Service elige sus Pods por etiqueta y envía al puerto con nombre http.',
      files: [f('api.yaml', 'apiVersion: v1', 'kind: Service', 'metadata:', '  name: aurora-api', 'spec:', '  type: ClusterIP', '  selector:', '    app: aurora-api', '  ports:', '    - port: 8080', '      targetPort: http')],
      active: 'api.yaml',
      output: { cmd: 'kubectl get service aurora-api', lines: ['NAME TYPE EXTERNAL-IP PORT(S)', 'aurora-api ClusterIP <none> 8080/TCP'] },
    },
    {
      caption: 'El EndpointSlice guarda la IP de cada Pod listo.',
      files: [f('terminal.sh', 'kubectl get endpointslices -l kubernetes.io/service-name=aurora-api -o jsonpath=…')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['<IP de Pod> listo=true', '<IP de Pod> listo=true', '<IP de Pod> listo=true'] },
    },
    {
      caption: 'Un cliente usa el nombre del Service; kube-proxy reparte entre las réplicas.',
      files: [f('terminal.sh', "kubectl run cliente --image=alpine:3.25 --restart=Never --command -- sh -c 'for i in $(seq 30); do wget -qO- http://aurora-api:8080 | grep Hostname; done'")],
      active: 'terminal.sh',
      output: { cmd: 'kubectl logs cliente | sort -u | wc -l', lines: ['réplicas distintas que respondieron: 3', 'peticiones: 30'] },
    },
  ],
};

export const KM03_DNS: LiveCodeConfig = {
  title: 'Kubernetes: DNS del clúster y headless',
  steps: [
    {
      caption: 'El nombre completo resuelve a la IP del Service; search completa el nombre corto.',
      files: [f('terminal.sh', 'kubectl exec dns -- nslookup aurora-api.default.svc.cluster.local', 'kubectl exec dns -- grep search /etc/resolv.conf')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Name:\taurora-api.default.svc.cluster.local', 'Address: <IP del Service>', 'search default.svc.cluster.local svc.cluster.local cluster.local'] },
    },
    {
      caption: 'Error típico: el nombre corto de un Service de otro namespace no existe.',
      files: [f('terminal.sh', "kubectl exec dns -- sh -c 'wget -qO- -T 3 http://pasarela 2>&1'", 'kubectl exec dns -- wget -qO- http://pasarela.pagos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["wget: bad address 'pasarela'", 'Hostname: pasarela-<pod>'] },
    },
    {
      caption: 'clusterIP: None: el DNS devuelve la IP de cada Pod.',
      files: [f('api-headless.yaml', 'kind: Service', 'metadata:', '  name: aurora-api-pods', 'spec:', '  clusterIP: None', '  selector:', '    app: aurora-api')],
      active: 'api-headless.yaml',
      output: { cmd: 'nslookup aurora-api-pods; nslookup aurora-api', lines: ['IP devueltas por el headless: 3', 'IP devueltas por el Service normal: 1'] },
    },
  ],
};

export const KM03_EXTERNO: LiveCodeConfig = {
  title: 'Kubernetes: NodePort y LoadBalancer',
  steps: [
    {
      caption: 'NodePort: el mismo puerto abierto en cada nodo.',
      files: [f('api-nodeport.yaml', 'spec:', '  type: NodePort', '  selector:', '    app: aurora-api', '  ports:', '    - port: 8080', '      targetPort: http', '      nodePort: 30080')],
      active: 'api-nodeport.yaml',
      output: { cmd: 'curl -s "http://$nodo:30080"', lines: ['aurora-api-nodeport NodePort 8080:30080/TCP', 'Hostname: aurora-api-<pod>'] },
    },
    {
      caption: 'LoadBalancer: una IP externa; en local la pone ServiceLB (k3s) o Docker Desktop.',
      files: [f('api-lb.yaml', 'spec:', '  type: LoadBalancer', '  selector:', '    app: aurora-api', '  ports:', '    - port: 8081', '      targetPort: http')],
      active: 'api-lb.yaml',
      output: { cmd: 'kubectl get service aurora-api-lb', lines: ['aurora-api-lb LoadBalancer 192.0.2.2 8081:<NodePort>/TCP', 'Hostname: aurora-api-<pod>'] },
    },
    {
      caption: 'Error típico: un nodePort fuera del rango permitido.',
      files: [f('api-nodeport.yaml', '      nodePort: 8080')],
      active: 'api-nodeport.yaml',
      output: { cmd: 'kubectl apply -f api-nodeport.yaml', lines: ['… spec.ports[0].nodePort: Invalid value: 8080: provided port is not in the valid range. The range of valid ports is 30000-32767'] },
    },
  ],
};

export const KM03_DEPURAR: LiveCodeConfig = {
  title: 'Kubernetes: depurar un Service',
  steps: [
    {
      caption: 'Error típico: el selector mal escrito. El Service no tiene direcciones.',
      files: [f('api-roto.yaml', 'spec:', '  selector:', '    app: aurora-apl', '  ports:', '    - port: 8080', '      targetPort: http')],
      active: 'api-roto.yaml',
      output: { cmd: 'kubectl get endpointslices … && wget aurora-api-roto:8080', lines: ['null ← direcciones del Service roto', "wget: can't connect to remote host (<IP>): Connection refused"] },
    },
    {
      caption: 'Al corregir el selector aparecen las tres direcciones.',
      files: [f('terminal.sh', 'kubectl patch service aurora-api-roto -p \'{"spec":{"selector":{"app":"aurora-api"}}}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['direcciones tras corregir el selector: 3'] },
    },
    {
      caption: 'Un Pod sin la etiqueta sale del Service: el tráfico deja de llegarle.',
      files: [f('terminal.sh', 'kubectl label pod "$uno" app=en-revision --overwrite')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['¿el Pod en revisión sigue en el Service? no'] },
    },
  ],
};
