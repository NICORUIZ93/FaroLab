import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 13 de Kubernetes: Pod Security y NetworkPolicies. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM13_CONTEXTO: LiveCodeConfig = {
  title: 'Kubernetes: securityContext',
  steps: [
    {
      caption: 'Sin restricciones: root, escribe en /etc y conserva capabilities.',
      files: [f('terminal.sh', 'kubectl exec libre -- id', 'kubectl exec libre -- grep CapEff /proc/1/status')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['uid=0(root) gid=0(root) ...', 'CapEff:\t00000000a80425fb'] },
    },
    {
      caption: 'Endurecido: usuario 1000, raíz de solo lectura, sin capabilities.',
      files: [f('endurecido.yaml', 'securityContext:', '  runAsNonRoot: true', '  runAsUser: 1000', '  seccompProfile: { type: RuntimeDefault }', 'containers:', '  - securityContext:', '      allowPrivilegeEscalation: false', '      readOnlyRootFilesystem: true', '      capabilities: { drop: ["ALL"] }')],
      active: 'endurecido.yaml',
      output: { cmd: 'kubectl exec endurecido -- sh -c "id; touch /etc/intruso; grep CapEff /proc/1/status"', lines: ['uid=1000 gid=1000 groups=1000', 'touch: /etc/intruso: Read-only file system', 'CapEff:\t0000000000000000'] },
    },
    {
      caption: 'runAsNonRoot sin usuario, con una imagen que corre como root.',
      files: [f('sin-usuario.yaml', 'securityContext:', '  runAsNonRoot: true', 'containers:', '  - image: alpine:3.25')],
      active: 'sin-usuario.yaml',
      output: { cmd: 'kubectl get pod sin-usuario -o jsonpath=...waiting.message', lines: ['container has runAsNonRoot and image will run as root'] },
    },
  ],
};

export const KM13_PSA: LiveCodeConfig = {
  title: 'Kubernetes: Pod Security Admission',
  steps: [
    {
      caption: 'Una etiqueta del namespace exige el nivel restricted.',
      files: [f('tienda.yaml', 'kind: Namespace', 'metadata:', '  name: tienda', '  labels:', '    pod-security.kubernetes.io/enforce: restricted')],
      active: 'tienda.yaml',
      output: { cmd: 'kubectl run prueba -n tienda --image=alpine:3.25', lines: ['Error from server (Forbidden): pods "prueba" is forbidden: violates PodSecurity "restricted:latest":', 'allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile'] },
    },
    {
      caption: 'La web endurecida cumple y arranca.',
      files: [f('terminal.sh', 'kubectl apply -f web.yaml', 'kubectl rollout status deployment/web -n tienda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment.apps/web created', 'service/web created', 'deployment "web" successfully rolled out'] },
    },
    {
      caption: 'baseline rechaza lo privilegiado; warn avisa de restricted.',
      files: [f('terminal.sh', 'kubectl label namespace pruebas pod-security.kubernetes.io/enforce=baseline pod-security.kubernetes.io/warn=restricted', 'kubectl run privilegiado -n pruebas --image=alpine:3.25 --privileged')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Error from server (Forbidden): pods "privilegiado" is forbidden: violates PodSecurity "baseline:latest":', 'privileged (container "privilegiado" must not set securityContext.privileged=true)'] },
    },
  ],
};

export const KM13_ENTRADA: LiveCodeConfig = {
  title: 'Kubernetes: NetworkPolicies de entrada',
  steps: [
    {
      caption: 'Sin políticas, cualquier Pod llega a la web.',
      files: [f('terminal.sh', 'for p in frontend intruso; do kubectl exec -n tienda $p -- wget -qO- -T 3 http://web | head -n 1; done')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['frontend → Hostname: web-7d7cbc95b5-w5kzh', 'intruso → Hostname: web-7d7cbc95b5-w5kzh'] },
    },
    {
      caption: 'Denegar toda la entrada del namespace.',
      files: [f('denegar-entrada.yaml', 'kind: NetworkPolicy', 'spec:', '  podSelector: {}', '  policyTypes: ["Ingress"]')],
      active: 'denegar-entrada.yaml',
      output: { cmd: 'bash terminal.sh', lines: ["frontend → wget: can't connect to remote host: Connection refused", "intruso → wget: can't connect to remote host: Connection refused"] },
    },
    {
      caption: 'Abrir solo el camino del frontend, en el puerto del contenedor.',
      files: [f('web-desde-frontend.yaml', 'spec:', '  podSelector: { matchLabels: { app: web } }', '  ingress:', '    - from:', '        - podSelector: { matchLabels: { rol: frontend } }', '      ports: [{ protocol: TCP, port: 8080 }]')],
      active: 'web-desde-frontend.yaml',
      output: { cmd: 'bash terminal.sh', lines: ['frontend → Hostname: web-7d7cbc95b5-w5kzh', "intruso → wget: can't connect to remote host: Connection refused"] },
    },
  ],
};

export const KM13_SALIDA: LiveCodeConfig = {
  title: 'Kubernetes: salida y namespaces',
  steps: [
    {
      caption: 'Salida cerrada: ni siquiera el DNS.',
      files: [f('frontend-salida.yaml', 'spec:', '  podSelector: { matchLabels: { rol: frontend } }', '  policyTypes: ["Egress"]')],
      active: 'frontend-salida.yaml',
      output: { cmd: 'kubectl exec -n tienda frontend -- wget -qO- -T 3 http://web', lines: ["wget: bad address 'web'"] },
    },
    {
      caption: 'DNS hacia CoreDNS y la web, nada más.',
      files: [f('frontend-salida.yaml', 'egress:', '  - to:', '      - namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: kube-system } }', '        podSelector: { matchLabels: { k8s-app: kube-dns } }', '    ports: [{ protocol: UDP, port: 53 }, { protocol: TCP, port: 53 }]', '  - to: [{ podSelector: { matchLabels: { app: web } } }]', '    ports: [{ protocol: TCP, port: 8080 }]')],
      active: 'frontend-salida.yaml',
      output: { cmd: 'bash prueba.sh', lines: ['web → Hostname: web-7d7cbc95b5-w5kzh', "API de Kubernetes → wget: can't connect to remote host: Connection refused"] },
    },
    {
      caption: 'Otro namespace entra con namespaceSelector.',
      files: [f('monitoreo.yaml', 'ingress:', '  - from:', '      - namespaceSelector:', '          matchLabels: { kubernetes.io/metadata.name: monitoreo }', '    ports: [{ protocol: TCP, port: 8080 }]')],
      active: 'monitoreo.yaml',
      output: { cmd: 'kubectl exec -n monitoreo sonda -- wget -qO- -T 3 http://web.tienda', lines: ['Hostname: web-7d7cbc95b5-w5kzh'] },
    },
  ],
};
