import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 17 de Kubernetes: observabilidad y depuración. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM17_REGISTROS: LiveCodeConfig = {
  title: 'Kubernetes: registros y eventos',
  steps: [
    {
      caption: 'Registros estructurados: una línea JSON por evento.',
      files: [f('terminal.sh', 'kubectl logs -n obs -l app=podinfo --prefix --tail=-1 | head -n 1')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['[pod/podinfo-8cd8c85db-q59xq/podinfo] {"level":"info","ts":"2026-12-15T14:39:36.515Z","msg":"Starting podinfo",...}'] },
    },
    {
      caption: 'Leer campos, no texto.',
      files: [f('terminal.sh', 'kubectl logs -n obs deployment/podinfo | python3 -c "... print(e[\'level\'], e[\'msg\']) ..."')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['info · Starting podinfo', 'info · loaded the JWT signing key', 'info · Artifact loaded', 'info · Starting HTTP Server.'] },
    },
    {
      caption: 'Un Pod sin nodo no tiene registros; los eventos dicen por qué.',
      files: [f('terminal.sh', 'kubectl events -n obs --for pod/gloton --types=Warning')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['FailedScheduling: 0/1 nodes are available: 1 Insufficient cpu.'] },
    },
  ],
};

export const KM17_METRICAS: LiveCodeConfig = {
  title: 'Kubernetes: métricas',
  steps: [
    {
      caption: 'metrics-server: CPU y memoria actuales.',
      files: [f('terminal.sh', 'kubectl get --raw /apis/metrics.k8s.io/v1beta1/namespaces/obs/pods')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ["podinfo {'cpu': '0', 'memory': '5384Ki'}"] },
    },
    {
      caption: 'La aplicación publica /metrics en formato Prometheus.',
      files: [f('terminal.sh', 'kubectl exec -n obs cliente -- curl -s http://podinfo:9898/metrics')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['# HELP go_goroutines Number of goroutines that currently exist.', '# TYPE go_goroutines gauge', '# HELP process_resident_memory_bytes Resident memory size in bytes.', '# TYPE process_resident_memory_bytes gauge'] },
    },
    {
      caption: 'Un contador: diez peticiones más la consulta inicial.',
      files: [f('terminal.sh', 'for i in $(seq 10); do kubectl exec -n obs cliente -- curl -s -o /dev/null http://podinfo:9898/version; done')],
      active: 'terminal.sh',
      output: { cmd: 'curl -s http://podinfo:9898/metrics | grep http_requests_total', lines: ['# TYPE http_requests_total counter', 'http_requests_total{status="200"} 11'] },
    },
  ],
};

export const KM17_DIAGNOSTICO: LiveCodeConfig = {
  title: 'Kubernetes: diagnosticar fallos',
  steps: [
    {
      caption: 'El estado del Pod dice dónde mirar.',
      files: [f('terminal.sh', "kubectl get pods -n obs -l 'app in (imagen-mal,se-cae,catalogo)'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['catalogo: Running · sin problemas', 'imagen-mal: Pending · ErrImagePull o ImagePullBackOff', 'se-cae: Running · se reinicia (CrashLoopBackOff)'] },
    },
    {
      caption: '--previous y lastState explican la caída.',
      files: [f('terminal.sh', 'kubectl logs -n obs $pod --previous', 'kubectl get pod -n obs $pod -o jsonpath=...lastState.terminated')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['conectando a bd:5432...', 'ERROR: no se pudo conectar a la base de datos', 'código de salida: 3 · motivo: Error'] },
    },
    {
      caption: 'Un Service sin endpoints: el selector tenía un error.',
      files: [f('terminal.sh', 'kubectl get endpointslices -n obs -l kubernetes.io/service-name=catalogo', 'kubectl patch service catalogo -n obs -p \'{"spec":{"selector":{"app":"catalogo"}}}\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['endpoints: null', 'selector del Service: {"app":"catalgo"}', 'endpoints listos: true'] },
    },
  ],
};

export const KM17_DEBUG: LiveCodeConfig = {
  title: 'Kubernetes: kubectl debug',
  steps: [
    {
      caption: 'Una imagen mínima no trae shell.',
      files: [f('terminal.sh', 'kubectl exec -n obs minima -- sh')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['exec: "sh": executable file not found in $PATH'] },
    },
    {
      caption: 'Un contenedor efímero comparte procesos y red.',
      files: [f('terminal.sh', 'kubectl debug -n obs minima --image=alpine:3.25 --target=minima --profile=general -c depurador -- \\', "  sh -c 'ps -o pid,args; wget -qO- http://localhost/'")],
      active: 'terminal.sh',
      output: { cmd: 'kubectl logs -n obs minima -c depurador', lines: ['PID   COMMAND', '    1 /whoami', 'Hostname: minima', 'IP: 127.0.0.1'] },
    },
    {
      caption: 'Depurar el nodo: su sistema de archivos en /host.',
      files: [f('terminal.sh', "kubectl debug node/$nodo -n obs --image=alpine:3.25 --profile=general -- sh -c 'grep PRETTY_NAME /host/etc/os-release'")],
      active: 'terminal.sh',
      output: { cmd: 'kubectl logs -n obs <node-debugger>', lines: ['PRETTY_NAME="Ubuntu 24.04.5 LTS"'] },
    },
  ],
};
