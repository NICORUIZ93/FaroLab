import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 12 de Kubernetes: ServiceAccounts y RBAC. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM12_IDENTIDAD: LiveCodeConfig = {
  title: 'Kubernetes: la identidad de un Pod',
  steps: [
    {
      caption: 'Tú eres el administrador: grupo system:masters.',
      files: [f('terminal.sh', "kubectl auth whoami -o jsonpath='{.status.userInfo.username} · grupos: {.status.userInfo.groups}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['system:admin · grupos: ["system:masters","system:authenticated"]'] },
    },
    {
      caption: 'Cada Pod recibe el token de su ServiceAccount.',
      files: [f('terminal.sh', 'kubectl exec -n tienda sonda -- ls /var/run/secrets/kubernetes.io/serviceaccount/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ca.crt', 'namespace', 'token'] },
    },
    {
      caption: 'Autenticado, pero sin permisos: Forbidden.',
      files: [f('terminal.sh', 'curl -s --cacert $D/ca.crt -H "Authorization: Bearer $(cat $D/token)" \\', '  https://kubernetes.default.svc/api/v1/namespaces/tienda/pods')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['"message": "pods is forbidden: User \\"system:serviceaccount:tienda:default\\" cannot list resource \\"pods\\" ..."', '"reason": "Forbidden",'] },
    },
  ],
};

export const KM12_ROLE: LiveCodeConfig = {
  title: 'Kubernetes: Role y RoleBinding',
  steps: [
    {
      caption: 'Un Role de solo lectura sobre Pods y sus registros.',
      files: [f('monitor.yaml', 'kind: Role', 'metadata: { name: lector-de-pods, namespace: tienda }', 'rules:', '  - apiGroups: [""]', '    resources: ["pods", "pods/log"]', '    verbs: ["get", "list", "watch"]', '---', 'kind: RoleBinding', 'subjects: [{ kind: ServiceAccount, name: monitor, namespace: tienda }]', 'roleRef: { kind: Role, name: lector-de-pods }')],
      active: 'monitor.yaml',
      output: { cmd: 'kubectl apply -f monitor.yaml', lines: ['serviceaccount/monitor created', 'role.rbac.authorization.k8s.io/lector-de-pods created', 'rolebinding.rbac.authorization.k8s.io/monitor-lee-pods created'] },
    },
    {
      caption: 'auth can-i comprueba permisos sin hacer nada.',
      files: [f('terminal.sh', 'for a in "list pods" "delete pods" "list secrets"; do', '  echo "$a → $(kubectl auth can-i $a -n tienda --as=$quien)"; done')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['list pods → yes', 'delete pods → no', 'list secrets → no'] },
    },
    {
      caption: 'Solo vale en su namespace.',
      files: [f('terminal.sh', 'kubectl auth can-i list pods -n default --as=$quien')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['no'] },
    },
  ],
};

export const KM12_CLUSTERROLE: LiveCodeConfig = {
  title: 'Kubernetes: ClusterRoles',
  steps: [
    {
      caption: 'El ClusterRole edit, dado con un RoleBinding: solo en pagos.',
      files: [f('terminal.sh', 'kubectl auth can-i create deployments -n pagos --as=ana --as-group=equipo-pagos', 'kubectl auth can-i create deployments -n tienda --as=ana --as-group=equipo-pagos', 'kubectl auth can-i create rolebindings -n pagos --as=ana --as-group=equipo-pagos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['yes', 'no', 'no'] },
    },
    {
      caption: 'Los nodos no tienen namespace: ClusterRoleBinding.',
      files: [f('terminal.sh', 'kubectl auth can-i list nodes --as=$inv', 'kubectl auth can-i delete nodes --as=$inv')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['yes', 'no'] },
    },
    {
      caption: 'view lee casi todo, pero no los Secrets.',
      files: [f('terminal.sh', 'kubectl create rolebinding auditora-ve-tienda -n tienda --clusterrole=view --user=laura', 'kubectl auth can-i get secrets -n tienda --as=laura')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['no'] },
    },
  ],
};

export const KM12_MINIMO: LiveCodeConfig = {
  title: 'Kubernetes: mínimo privilegio',
  steps: [
    {
      caption: 'Sin token si la aplicación no habla con la API.',
      files: [f('web.yaml', 'kind: ServiceAccount', 'metadata: { name: web, namespace: tienda }', 'automountServiceAccountToken: false')],
      active: 'web.yaml',
      output: { cmd: 'kubectl exec -n tienda web -- ls /var/run/secrets/kubernetes.io/serviceaccount/', lines: ['ls: /var/run/secrets/kubernetes.io/serviceaccount/: No such file or directory'] },
    },
    {
      caption: 'resourceNames: un ConfigMap concreto, no todos.',
      files: [f('terminal.sh', 'kubectl auth can-i get configmap/tienda-config -n tienda --as=$cat', 'kubectl auth can-i get configmap/pagos-config -n tienda --as=$cat')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['yes', 'no'] },
    },
    {
      caption: 'Un token que vence solo.',
      files: [f('terminal.sh', 'token=$(kubectl create token monitor -n tienda --duration=10m)')],
      active: 'terminal.sh',
      output: { cmd: 'decodificar exp - iat', lines: ['dura 10 minutos'] },
    },
  ],
};
