import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 7 de Kubernetes: almacenamiento. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3
// (StorageClass local-path): salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM07_EFIMEROS: LiveCodeConfig = {
  title: 'Kubernetes: volúmenes efímeros',
  steps: [
    {
      caption: 'emptyDir vive lo que vive el Pod; /tmp, lo que vive el contenedor.',
      files: [f('efimero.yaml', 'spec:', '  volumes:', '    - name: cache', '      emptyDir: {}', '  containers:', '    - name: app', '      volumeMounts:', '        - name: cache', '          mountPath: /cache')],
      active: 'efimero.yaml',
      output: { cmd: "kubectl exec aurora-efimero -- sh -c 'ls /cache /tmp'", lines: ['/cache:', 'pedido.txt', '/tmp:', 'pedido.txt'] },
    },
    {
      caption: 'El contenedor se reinicia: emptyDir sobrevive, /tmp no.',
      files: [f('terminal.sh', 'kubectl exec aurora-efimero -- touch /tmp/salir', "kubectl exec aurora-efimero -- sh -c 'cat /cache/pedido.txt; cat /tmp/pedido.txt'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['pedido-1', "cat: can't open '/tmp/pedido.txt': No such file or directory"] },
    },
    {
      caption: 'Error típico: guardar datos en emptyDir. Borrar el Pod los borra.',
      files: [f('terminal.sh', 'kubectl delete pod aurora-efimero && kubectl apply -f efimero.yaml', "kubectl exec aurora-efimero -- sh -c 'ls -A /cache | wc -l'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['archivos en /cache: 0'] },
    },
  ],
};

export const KM07_PVC: LiveCodeConfig = {
  title: 'Kubernetes: PVC y StorageClass',
  steps: [
    {
      caption: 'El PVC pide 1Gi; con WaitForFirstConsumer espera a que un Pod lo use.',
      files: [f('pvc.yaml', 'kind: PersistentVolumeClaim', 'metadata:', '  name: aurora-datos', 'spec:', '  accessModes:', '    - ReadWriteOnce', '  resources:', '    requests:', '      storage: 1Gi')],
      active: 'pvc.yaml',
      output: { cmd: 'kubectl get pvc aurora-datos', lines: ['local-path   rancher.io/local-path   WaitForFirstConsumer', 'aurora-datos Pending'] },
    },
    {
      caption: 'Un Pod lo usa: el aprovisionador crea el PV y lo enlaza.',
      files: [f('escritor.yaml', '  volumes:', '    - name: datos', '      persistentVolumeClaim:', '        claimName: aurora-datos')],
      active: 'escritor.yaml',
      output: { cmd: 'kubectl get pvc,pv', lines: ['aurora-datos Bound 1Gi RWO local-path', 'PV creado: 1Gi RWO Delete Bound default/aurora-datos'] },
    },
    {
      caption: 'Pod nuevo, mismo PVC, mismos datos.',
      files: [f('terminal.sh', 'kubectl delete pod aurora-escritor && kubectl apply -f escritor.yaml', 'kubectl exec aurora-escritor -- cat /datos/inventario.txt')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['inventario: 3 productos'] },
    },
  ],
};

export const KM07_CICLO: LiveCodeConfig = {
  title: 'Kubernetes: Delete, Retain y PV estáticos',
  steps: [
    {
      caption: 'Error típico: borrar un PVC con política Delete. El disco desaparece con los datos.',
      files: [f('terminal.sh', 'kubectl delete pvc aurora-datos', 'kubectl get pv "$pv"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['política: Delete', 'Error from server (NotFound): persistentvolumes "pvc-<id>" not found'] },
    },
    {
      caption: 'Un PV estático con Retain, enlazado a un PVC que lo pide por nombre.',
      files: [f('pv-estatico.yaml', 'kind: PersistentVolume', 'spec:', '  persistentVolumeReclaimPolicy: Retain', '  storageClassName: ""', '---', 'kind: PersistentVolumeClaim', 'spec:', '  storageClassName: ""', '  volumeName: aurora-archivo')],
      active: 'pv-estatico.yaml',
      output: { cmd: 'kubectl get pv aurora-archivo', lines: ['aurora-archivo Retain Bound default/aurora-archivo'] },
    },
    {
      caption: 'Borrar el PVC deja el PV en Released con los datos intactos.',
      files: [f('terminal.sh', 'kubectl delete pvc aurora-archivo', 'kubectl get pv aurora-archivo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['aurora-archivo estado: Released', 'factura 2026-001'] },
    },
  ],
};

export const KM07_DEPLOYMENT: LiveCodeConfig = {
  title: 'Kubernetes: disco persistente en un Deployment',
  steps: [
    {
      caption: 'Una réplica, Recreate y subPath por carpeta.',
      files: [f('subidas.yaml', '  replicas: 1', '  strategy:', '    type: Recreate', '…', '          volumeMounts:', '            - {name: disco, mountPath: /subidas/fotos, subPath: fotos}', '            - {name: disco, mountPath: /subidas/facturas, subPath: facturas}')],
      active: 'subidas.yaml',
      output: { cmd: "kubectl exec deployment/aurora-subidas -- ls /subidas/fotos /subidas/facturas", lines: ['/subidas/facturas:', '2026-001.txt', '/subidas/fotos:', 'producto-1.jpg'] },
    },
    {
      caption: 'Actualizar con Recreate: el Pod nuevo monta el disco con los archivos.',
      files: [f('terminal.sh', 'kubectl set env deployment/aurora-subidas VERSION=2')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment "aurora-subidas" successfully rolled out', 'VERSION=2', 'producto-1.jpg'] },
    },
    {
      caption: 'Error típico: agrandar un disco cuya StorageClass no lo permite.',
      files: [f('terminal.sh', 'kubectl patch pvc aurora-subidas -p \'{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['local-path: allowVolumeExpansion=', 'only dynamically provisioned pvc can be resized and the storageclass that provisions the pvc must support resize'] },
    },
  ],
};
