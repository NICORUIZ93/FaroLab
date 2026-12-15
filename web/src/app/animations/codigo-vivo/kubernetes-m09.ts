import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 9 de Kubernetes: Jobs, CronJobs, DaemonSets, init y sidecars. Probado el 15 dic 2026 en k3s con
// Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM09_JOBS: LiveCodeConfig = {
  title: 'Kubernetes: Jobs',
  steps: [
    {
      caption: '6 lotes, 3 a la vez; cada Pod recibe su número de lote.',
      files: [f('facturas.yaml', 'kind: Job', 'spec:', '  completions: 6', '  parallelism: 3', '  completionMode: Indexed', '  backoffLimit: 2', '  template:', '    spec:', '      restartPolicy: Never', '      containers:', '        - command: ["sh", "-c", "echo \\"lote $JOB_COMPLETION_INDEX facturado\\""]')],
      active: 'facturas.yaml',
      output: { cmd: 'kubectl get job aurora-facturas && kubectl logs -l job-name=aurora-facturas', lines: ['aurora-facturas Complete 6/6', 'lote 0 facturado', '…', 'lote 5 facturado'] },
    },
    {
      caption: 'Error típico: una migración que siempre falla. backoffLimit la detiene.',
      files: [f('migracion.yaml', '  backoffLimit: 2', '…', '          command: ["sh", "-c", "echo \'ERROR: la columna precio ya existe\'; exit 1"]')],
      active: 'migracion.yaml',
      output: { cmd: 'kubectl get job aurora-migracion …', lines: ['BackoffLimitExceeded', 'Pods creados: 3', 'ERROR: la columna precio ya existe'] },
    },
    {
      caption: 'activeDeadlineSeconds: un tope de tiempo total.',
      files: [f('terminal.sh', 'kubectl patch job aurora-lento -p \'{"spec":{"activeDeadlineSeconds":5}}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['DeadlineExceeded'] },
    },
  ],
};

export const KM09_CRONJOBS: LiveCodeConfig = {
  title: 'Kubernetes: CronJobs',
  steps: [
    {
      caption: 'Horario cron en hora de Bogotá, sin ejecuciones solapadas.',
      files: [f('respaldo.yaml', 'kind: CronJob', 'spec:', '  schedule: "* * * * *"', '  timeZone: America/Bogota', '  concurrencyPolicy: Forbid', '  successfulJobsHistoryLimit: 2')],
      active: 'respaldo.yaml',
      output: { cmd: 'kubectl get cronjob aurora-respaldo && kubectl get jobs', lines: ['aurora-respaldo   * * * * *   America/Bogota   false', 'aurora-respaldo-<minuto>'] },
    },
    {
      caption: 'Probarlo ya, sin esperar la hora.',
      files: [f('terminal.sh', 'kubectl create job respaldo-manual --from=cronjob/aurora-respaldo', 'kubectl logs job/respaldo-manual')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['job.batch/respaldo-manual created', 'respaldo listo HH:MM'] },
    },
    {
      caption: 'Error típico: un minuto fuera de rango en el horario.',
      files: [f('respaldo.yaml', '  schedule: "60 * * * *"')],
      active: 'respaldo.yaml',
      output: { cmd: 'kubectl apply -f respaldo.yaml', lines: ['The CronJob "aurora-respaldo" is invalid: spec.schedule: Invalid value: "60 * * * *": end of range (60) above maximum (59): 60'] },
    },
  ],
};

export const KM09_DAEMONSETS: LiveCodeConfig = {
  title: 'Kubernetes: DaemonSets',
  steps: [
    {
      caption: 'Un Pod por nodo, también en el plano de control gracias a la toleration.',
      files: [f('agente.yaml', 'kind: DaemonSet', 'spec:', '  template:', '    spec:', '      tolerations:', '        - key: node-role.kubernetes.io/control-plane', '          operator: Exists', '          effect: NoSchedule')],
      active: 'agente.yaml',
      output: { cmd: 'kubectl get daemonset aurora-agente', lines: ['nodos: 1 · Pods del agente: 1', 'DESIRED 1 · READY 1'] },
    },
    {
      caption: 'Lee los registros del nodo con un hostPath de solo lectura.',
      files: [f('agente.yaml', '          volumeMounts:', '            - name: logs-del-nodo', '              mountPath: /host/var/log', '              readOnly: true')],
      active: 'agente.yaml',
      output: { cmd: 'kubectl exec daemonset/aurora-agente -- touch /host/var/log/prueba', lines: ['archivos de registro visibles: 3', 'touch: /host/var/log/prueba: Read-only file system'] },
    },
    {
      caption: 'Error típico: querer escalar un DaemonSet.',
      files: [f('terminal.sh', 'kubectl scale daemonset aurora-agente --replicas=3')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Error from server (NotFound): the server could not find the requested resource'] },
    },
  ],
};

export const KM09_INIT_SIDECAR: LiveCodeConfig = {
  title: 'Kubernetes: contenedores init y sidecars nativos',
  steps: [
    {
      caption: 'El init espera a que exista aurora-db; la API no arranca antes.',
      files: [f('api-espera.yaml', '  initContainers:', '    - name: esperar-db', '      command: ["sh", "-c", "until nslookup aurora-db.default.svc.cluster.local; do sleep 2; done"]')],
      active: 'api-espera.yaml',
      output: { cmd: 'kubectl get pod aurora-api', lines: ['aurora-api Init:0/1', 'aurora-db existe', 'API arrancada'] },
    },
    {
      caption: 'Sidecar nativo: init con restartPolicy Always. El Job termina igual.',
      files: [f('informe.yaml', '      initContainers:', '        - name: enviador', '          restartPolicy: Always', '          command: ["sh", "-c", "tail -f /registros/app.log | …"]')],
      active: 'informe.yaml',
      output: { cmd: 'kubectl wait --for=condition=Complete job/aurora-informe', lines: ['job.batch/aurora-informe condition met', 'enviado: fila 1 del informe', 'enviado: fila 2 del informe', 'enviado: fila 3 del informe'] },
    },
    {
      caption: 'Error típico: el acompañante como contenedor normal. El Job nunca termina.',
      files: [f('informe-viejo.yaml', '      containers:', '        - name: informe', '        - name: enviador   # ✘ contenedor principal')],
      active: 'informe-viejo.yaml',
      output: { cmd: 'kubectl get pods -l job-name=aurora-informe-viejo', lines: ['aurora-informe-viejo-<POD> 1/2 NotReady', 'completados: 0'] },
    },
  ],
};
