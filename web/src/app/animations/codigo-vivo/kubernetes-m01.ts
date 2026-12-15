import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 1 de Kubernetes: Pods. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM01_POD: LiveCodeConfig = {
  title: 'Kubernetes: el Pod y su manifiesto',
  steps: [
    {
      caption: 'apiVersion, kind, metadata con etiquetas y spec con los contenedores.',
      files: [f('web.yaml', 'apiVersion: v1', 'kind: Pod', 'metadata:', '  name: aurora-web', '  labels:', '    app: aurora-web', '    capa: frontend', 'spec:', '  containers:', '    - name: nginx', '      image: nginx:1.30-alpine', '      ports:', '        - containerPort: 80')],
      active: 'web.yaml',
      output: { cmd: 'kubectl apply -f web.yaml && kubectl get pod aurora-web -o wide', lines: ['pod/aurora-web created', 'NAME READY STATUS IP NODE', 'aurora-web 1/1 Running 10.42.0.191 vm'] },
    },
    {
      caption: 'Las etiquetas son el pegamento: -l filtra y -L las muestra.',
      files: [f('terminal.sh', 'kubectl get pods -l capa=frontend', 'kubectl get pods -l capa=backend')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['aurora-web', 'No resources found in default namespace.'] },
    },
    {
      caption: 'Error típico: cambiar un campo inmutable de un Pod en marcha.',
      files: [f('web.yaml', '      ports:', '        - containerPort: 8080')],
      active: 'web.yaml',
      output: { cmd: 'kubectl apply -f web.yaml', lines: ['Forbidden: pod updates may not change fields other than `spec.containers[*].image`…'] },
    },
  ],
};

export const KM01_CICLO: LiveCodeConfig = {
  title: 'Kubernetes: fases, reinicios y CrashLoopBackOff',
  steps: [
    {
      caption: 'Error típico: la API sale con código 3. El kubelet la reinicia con esperas crecientes.',
      files: [f('falla.yaml', 'spec:', '  containers:', '    - name: api', '      image: alpine:3.25', '      command: ["sh", "-c", "echo \'ERROR: DB_HOST no está definido\'; sleep 15; exit 3"]')],
      active: 'falla.yaml',
      output: { cmd: "kubectl wait --for=jsonpath='{.status.containerStatuses[0].state.waiting.reason}'=CrashLoopBackOff pod/aurora-falla", lines: ['pod/aurora-falla condition met', 'Back-off restarting failed container api in pod aurora-falla_default(…)'] },
    },
    {
      caption: 'logs --previous y lastState: qué dijo el intento que murió y con qué código.',
      files: [f('terminal.sh', 'kubectl logs aurora-falla --previous', "kubectl get pod aurora-falla -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode} {…reason}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ERROR: DB_HOST no está definido', '3 Error'] },
    },
    {
      caption: 'restartPolicy: Never para un trabajo que termina: Completed, sin reinicios.',
      files: [f('tarea.yaml', 'spec:', '  restartPolicy: Never', '  containers:', '    - name: tarea', '      image: alpine:3.25', '      command: ["sh", "-c", "echo \'Calculando inventario...\'; sleep 2; echo \'Inventario: 3 productos\'"]')],
      active: 'tarea.yaml',
      output: { cmd: 'kubectl get pod aurora-tarea && kubectl logs aurora-tarea', lines: ['aurora-tarea Completed reinicios: 0', 'Calculando inventario...', 'Inventario: 3 productos'] },
    },
  ],
};

export const KM01_INTERACTUAR: LiveCodeConfig = {
  title: 'Kubernetes: exec, cp, variables y args',
  steps: [
    {
      caption: 'env y Downward API: el contenedor recibe su configuración y su propio nombre.',
      files: [f('config.yaml', '      env:', '        - name: TIENDA', '          value: "Aurora Bogotá"', '        - name: POD_NOMBRE', '          valueFrom:', '            fieldRef:', '              fieldPath: metadata.name')],
      active: 'config.yaml',
      output: { cmd: 'kubectl exec aurora-config -- sh -c \'echo "TIENDA=$TIENDA"; echo "POD_NOMBRE=$POD_NOMBRE"\'', lines: ['TIENDA=Aurora Bogotá', 'POD_NOMBRE=aurora-config'] },
    },
    {
      caption: 'args reemplaza el CMD de la imagen: la misma imagen hace otra cosa.',
      files: [f('version.yaml', 'spec:', '  restartPolicy: Never', '  containers:', '    - name: nginx', '      image: nginx:1.30-alpine', '      args: ["nginx", "-v"]')],
      active: 'version.yaml',
      output: { cmd: 'kubectl logs aurora-version', lines: ['nginx version: nginx/1.30.9'] },
    },
    {
      caption: 'Error típico: pedir un programa que la imagen no trae.',
      files: [f('terminal.sh', 'kubectl exec aurora-web -- bash')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['… exec: "bash": executable file not found in $PATH'] },
    },
  ],
};

export const KM01_MULTICONTENEDOR: LiveCodeConfig = {
  title: 'Kubernetes: Pods con varios contenedores',
  steps: [
    {
      caption: 'Un emptyDir compartido: el sidecar escribe la página y Nginx la sirve.',
      files: [f('tienda.yaml', 'spec:', '  volumes:', '    - name: html', '      emptyDir: {}', '  containers:', '    - name: web', '      image: nginx:1.30-alpine', '      volumeMounts: [{name: html, mountPath: /usr/share/nginx/html}]', '    - name: generador', '      image: alpine:3.25', '      volumeMounts: [{name: html, mountPath: /html}]')],
      active: 'tienda.yaml',
      output: { cmd: 'kubectl get pod aurora-tienda', lines: ['aurora-tienda 2/2 Running'] },
    },
    {
      caption: 'Misma red: el sidecar llega a Nginx por localhost.',
      files: [f('terminal.sh', 'kubectl exec aurora-tienda -c generador -- wget -qO- localhost')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Tienda Aurora · actualizado HH:MM:SS'] },
    },
    {
      caption: 'Error típico: dos contenedores del Pod en el mismo puerto.',
      files: [f('tienda.yaml', '    - name: web', '      image: nginx:1.30-alpine', '    - name: web2', '      image: nginx:1.30-alpine')],
      active: 'tienda.yaml',
      output: { cmd: 'kubectl logs aurora-tienda -c web2', lines: ['… bind() to 0.0.0.0:80 failed (98: Address in use)'] },
    },
  ],
};
