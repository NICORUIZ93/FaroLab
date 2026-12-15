import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 19 de Kubernetes: proyecto final. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3, PostgreSQL 18 y PostgREST 16.8: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM19_BD: LiveCodeConfig = {
  title: 'Proyecto final: la base de datos',
  steps: [
    {
      caption: 'Namespace restricted, Secret y esquema generados con Kustomize.',
      files: [f('kustomization.yaml', 'namespace: tienda', 'resources: [namespace.yaml, bd.yaml]', 'configMapGenerator:', '  - { name: esquema, files: [esquema.sh] }', 'secretGenerator:', '  - { name: bd, envs: [bd.env] }')],
      active: 'kustomization.yaml',
      output: { cmd: 'kubectl apply -k base', lines: ['namespace/tienda created', 'configmap/esquema-522mfc42b8 created', 'secret/bd-544856cm72 created', 'service/bd created', 'statefulset.apps/bd created'] },
    },
    {
      caption: 'PostgreSQL como usuario 70, con su propio disco.',
      files: [f('bd.yaml', 'securityContext:', '  runAsNonRoot: true', '  runAsUser: 70', '  fsGroup: 70', 'volumeClaimTemplates:', '  - metadata: { name: datos }', '    spec: { resources: { requests: { storage: 1Gi } } }')],
      active: 'bd.yaml',
      output: { cmd: 'kubectl get pvc -n tienda', lines: ['datos-bd-0: Bound · 1Gi'] },
    },
    {
      caption: 'Datos y permisos: la API solo lee.',
      files: [f('terminal.sh', "kubectl exec -n tienda bd-0 -- psql -U postgres -d tienda -c 'select nombre, precio, stock from api.productos'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: [' Café de origen 500 g |  38000 |    25', ' Taza de cerámica     |  29000 |    40', ' Prensa francesa      |  95000 |     8', 'web_anon: SELECT'] },
    },
  ],
};

export const KM19_API: LiveCodeConfig = {
  title: 'Proyecto final: la API',
  steps: [
    {
      caption: 'PostgREST convierte el esquema api en una API REST.',
      files: [f('api.yaml', 'image: postgrest/postgrest:v16.7', 'env:', '  - name: PGRST_DB_URI', '    valueFrom: { secretKeyRef: { name: bd, key: PGRST_DB_URI } }', '  - { name: PGRST_DB_SCHEMAS, value: api }', '  - { name: PGRST_DB_ANON_ROLE, value: web_anon }')],
      active: 'api.yaml',
      output: { cmd: 'kubectl rollout status deployment/api -n tienda', lines: ['deployment "api" successfully rolled out'] },
    },
    {
      caption: 'Filtros en la URL, por el Ingress.',
      files: [f('terminal.sh', "curl -s -H 'Host: api.aurora.localhost' \"http://$entrada/productos?precio=lt.50000&select=nombre\"")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['[{"nombre":"Café de origen 500 g"},', ' {"nombre":"Taza de cerámica"}]'] },
    },
    {
      caption: 'Escribir no está permitido para web_anon.',
      files: [f('terminal.sh', "curl -s -X POST -H 'Host: api.aurora.localhost' -d '{\"nombre\":\"Molinillo\",\"precio\":120000}' http://$entrada/productos")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['POST /productos → HTTP 401', 'permission denied for table productos'] },
    },
  ],
};

export const KM19_PRODUCCION: LiveCodeConfig = {
  title: 'Proyecto final: endurecer',
  steps: [
    {
      caption: 'Denegar todo y abrir dos caminos.',
      files: [f('red.yaml', 'denegar-entrada: podSelector {}', 'api-desde-ingress: kube-system → api:3000', 'bd-desde-api: api → bd:5432')],
      active: 'red.yaml',
      output: { cmd: 'kubectl get networkpolicy -n tienda', lines: ['api-desde-ingress', 'bd-desde-api', 'denegar-entrada'] },
    },
    {
      caption: 'El Ingress llega; otro namespace no.',
      files: [f('terminal.sh', 'curl ... http://$entrada/productos', 'kubectl exec intruso -- nc -z -w 3 bd-0.bd.tienda.svc.cluster.local 5432')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Ingress → API: HTTP 200', 'otro namespace → bd: bloqueado', 'otro namespace → API directa: bloqueado'] },
    },
    {
      caption: 'Autoescalado y presupuesto de interrupciones.',
      files: [f('escalado.yaml', 'kind: HorizontalPodAutoscaler', '  minReplicas: 2', '  maxReplicas: 4', '---', 'kind: PodDisruptionBudget', '  minAvailable: 1')],
      active: 'escalado.yaml',
      output: { cmd: 'kubectl get hpa,pdb -n tienda', lines: ['HPA: 2-4 réplicas · ahora 2', 'PDB: mínimo 1 · interrupciones permitidas 1'] },
    },
  ],
};

export const KM19_OPERAR: LiveCodeConfig = {
  title: 'Proyecto final: operar',
  steps: [
    {
      caption: 'Actualizar con preStop y minReadySeconds: sin cortes.',
      files: [f('kustomization.yaml', 'images:', '  - name: postgrest/postgrest', '    newTag: v16.8')],
      active: 'kustomization.yaml',
      output: { cmd: '60 peticiones durante kubectl apply -k base', lines: ['deployment "api" successfully rolled out', '60 respuestas HTTP 200'] },
    },
    {
      caption: 'Una copia de seguridad fuera del clúster.',
      files: [f('terminal.sh', 'kubectl exec -n tienda bd-0 -- pg_dump -U postgres -d tienda --schema=api > copia-tienda.sql')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['tablas en la copia: 1', 'productos en la copia: 3'] },
    },
    {
      caption: 'La base de datos se cae y vuelve con sus datos.',
      files: [f('terminal.sh', 'kubectl delete pod bd-0 -n tienda')],
      active: 'terminal.sh',
      output: { cmd: 'curl .../productos', lines: ['productos después de la caída: 3', 'disco: datos-bd-0 · Bound'] },
    },
  ],
};
