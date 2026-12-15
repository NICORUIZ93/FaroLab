import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 8 de Kubernetes: StatefulSets y PostgreSQL. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3
// y PostgreSQL 18: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM08_STATEFULSET: LiveCodeConfig = {
  title: 'Kubernetes: StatefulSet con nombres estables',
  steps: [
    {
      caption: 'serviceName apunta a un Service headless; los Pods nacen en orden: 0, 1, 2.',
      files: [f('nodos.yaml', 'kind: StatefulSet', 'metadata:', '  name: aurora-nodo', 'spec:', '  serviceName: aurora-nodo', '  replicas: 3')],
      active: 'nodos.yaml',
      output: { cmd: 'kubectl get events … StatefulSet aurora-nodo', lines: ['Pod aurora-nodo-0', 'Pod aurora-nodo-1', 'Pod aurora-nodo-2'] },
    },
    {
      caption: 'Cada Pod tiene su propio nombre DNS.',
      files: [f('terminal.sh', 'for i in 0 1 2; do kubectl exec cliente -- wget -qO- "http://aurora-nodo-$i.aurora-nodo"; done')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['soy aurora-nodo-0', 'soy aurora-nodo-1', 'soy aurora-nodo-2'] },
    },
    {
      caption: 'Error típico: usar la IP. El reemplazo conserva el nombre, no la IP.',
      files: [f('terminal.sh', 'kubectl delete pod aurora-nodo-1', 'kubectl exec cliente -- wget -qO- http://aurora-nodo-1.aurora-nodo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['misma identidad, IP distinta', 'el DNS ya apunta a la IP nueva', 'soy aurora-nodo-1'] },
    },
  ],
};

export const KM08_DISCOS: LiveCodeConfig = {
  title: 'Kubernetes: un disco por Pod',
  steps: [
    {
      caption: 'volumeClaimTemplates crea un PVC propio para cada Pod.',
      files: [f('cuadernos.yaml', '  volumeClaimTemplates:', '    - metadata:', '        name: datos', '      spec:', '        accessModes: ["ReadWriteOnce"]', '        resources:', '          requests:', '            storage: 1Gi')],
      active: 'cuadernos.yaml',
      output: { cmd: 'kubectl get pvc -l app=aurora-cuaderno', lines: ['datos-aurora-cuaderno-0 Bound', 'datos-aurora-cuaderno-1 Bound'] },
    },
    {
      caption: 'El reemplazo de aurora-cuaderno-1 monta su propio disco.',
      files: [f('terminal.sh', 'kubectl delete pod aurora-cuaderno-1', 'kubectl exec aurora-cuaderno-1 -- cat /datos/notas.txt', 'kubectl exec aurora-cuaderno-0 -- cat /datos/notas.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['notas del 1', 'notas del 0'] },
    },
    {
      caption: 'Reducir a 1 conserva el PVC del 1; al volver a 2 lo recupera.',
      files: [f('terminal.sh', 'kubectl scale statefulset aurora-cuaderno --replicas=1', 'kubectl scale statefulset aurora-cuaderno --replicas=2')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['datos-aurora-cuaderno-1 Bound', 'notas del 1'] },
    },
  ],
};

export const KM08_POSTGRES: LiveCodeConfig = {
  title: 'Kubernetes: PostgreSQL en un StatefulSet',
  steps: [
    {
      caption: 'Contraseña del Secret, disco por plantilla y readiness con pg_isready.',
      files: [f('postgres.yaml', '          env:', '            - name: POSTGRES_PASSWORD', '              valueFrom:', '                secretKeyRef: {name: aurora-db, key: password}', '          readinessProbe:', '            exec:', '              command: ["pg_isready", "-U", "aurora", "-d", "tienda"]', '          volumeMounts:', '            - {name: datos, mountPath: /var/lib/postgresql}')],
      active: 'postgres.yaml',
      output: { cmd: 'kubectl exec aurora-db-0 -- pg_isready -U aurora -d tienda', lines: ['pod/aurora-db-0 condition met', 'accepting connections'] },
    },
    {
      caption: 'Un cliente crea la tabla y tres productos.',
      files: [f('terminal.sh', 'kubectl exec psql -- psql -h aurora-db-0.aurora-db -U aurora -d tienda -c "CREATE TABLE productos …; INSERT …"', 'kubectl exec psql -- psql … -tA -c "SELECT count(*) FROM productos;"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['3'] },
    },
    {
      caption: 'El Pod muere; los datos siguen en datos-aurora-db-0.',
      files: [f('terminal.sh', 'kubectl delete pod aurora-db-0', 'kubectl exec psql -- psql … -c "SELECT nombre || \' · \' || precio FROM productos ORDER BY id;"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Café de origen · 32000', 'Chocolate 70 % · 18500', 'Panela orgánica · 9500'] },
    },
  ],
};

export const KM08_ACTUALIZAR: LiveCodeConfig = {
  title: 'Kubernetes: actualizar un StatefulSet',
  steps: [
    {
      caption: 'partition: 2. Solo el último Pod recibe la versión nueva (canary).',
      files: [f('terminal.sh', 'kubectl patch statefulset aurora-nodo -p \'{"spec":{"updateStrategy":{"rollingUpdate":{"partition":2}}}}\'', 'kubectl set image statefulset/aurora-nodo nodo=nginx:1.29-alpine')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get pods -l app=aurora-nodo -o custom-columns=…', lines: ['aurora-nodo-0   nginx:1.30-alpine', 'aurora-nodo-1   nginx:1.30-alpine', 'aurora-nodo-2   nginx:1.29-alpine'] },
    },
    {
      caption: 'partition: 0. El resto se actualiza en orden inverso: el 1 y al final el 0.',
      files: [f('terminal.sh', 'kubectl patch statefulset aurora-nodo -p \'{"spec":{"updateStrategy":{"rollingUpdate":{"partition":0}}}}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['partitioned roll out complete: 3 new pods have been updated...', 'aurora-nodo-1', 'aurora-nodo-0'] },
    },
    {
      caption: 'Error típico: querer editar la plantilla de discos. Es inmutable.',
      files: [f('cuadernos.yaml', '        resources:', '          requests:', '            storage: 2Gi')],
      active: 'cuadernos.yaml',
      output: { cmd: 'kubectl apply -f cuadernos.yaml', lines: ['The StatefulSet "aurora-cuaderno" is invalid: spec.volumeClaimTemplates: … field is immutable'] },
    },
  ],
};
