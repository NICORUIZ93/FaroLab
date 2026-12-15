import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 5 de Kubernetes: probes, recursos y QoS. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3:
// salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM05_READINESS: LiveCodeConfig = {
  title: 'Kubernetes: readiness probe',
  steps: [
    {
      caption: 'Mientras /listo.html no existe, el Pod corre pero no recibe tráfico.',
      files: [f('web.yaml', '      readinessProbe:', '        httpGet:', '          path: /listo.html', '          port: 80', '        periodSeconds: 2', '        failureThreshold: 1')],
      active: 'web.yaml',
      output: { cmd: 'kubectl get pod aurora-web', lines: ['aurora-web 0/1 Running', 'false ← ¿listo en el Service?'] },
    },
    {
      caption: 'La aplicación termina de prepararse: entra al Service.',
      files: [f('terminal.sh', "kubectl exec aurora-web -- sh -c 'echo ok > /usr/share/nginx/html/listo.html'", 'kubectl wait --for=condition=Ready pod/aurora-web')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['pod/aurora-web condition met', 'true ← ¿listo en el Service?'] },
    },
    {
      caption: 'Deja de estar listo: sale del Service, sin reiniciarse.',
      files: [f('terminal.sh', 'kubectl exec aurora-web -- rm /usr/share/nginx/html/listo.html')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['listo: false · reinicios: 0', 'Readiness probe failed: HTTP probe failed with statuscode: 404'] },
    },
  ],
};

export const KM05_LIVENESS: LiveCodeConfig = {
  title: 'Kubernetes: liveness probe',
  steps: [
    {
      caption: 'La sonda comprueba que el proceso siga sano.',
      files: [f('trabajador.yaml', '      livenessProbe:', '        exec:', '          command: ["cat", "/tmp/vivo"]', '        periodSeconds: 3', '        failureThreshold: 2')],
      active: 'trabajador.yaml',
      output: { cmd: 'kubectl get pod aurora-trabajador', lines: ['reinicios: 0'] },
    },
    {
      caption: 'Error típico: el proceso se cuelga. El kubelet lo mata y lo reinicia.',
      files: [f('terminal.sh', 'kubectl exec aurora-trabajador -- rm /tmp/vivo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['reinicios: 1', "Unhealthy Liveness probe failed: cat: can't open '/tmp/vivo': No such file or directory", 'Killing Container trabajador failed liveness probe, will be restarted'] },
    },
    {
      caption: 'El contenedor nuevo arranca sano y la sonda vuelve a pasar.',
      files: [f('terminal.sh', 'kubectl exec aurora-trabajador -- ls /tmp/vivo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/tmp/vivo'] },
    },
  ],
};

export const KM05_STARTUP: LiveCodeConfig = {
  title: 'Kubernetes: startup probe para arranques lentos',
  steps: [
    {
      caption: 'Error típico: una liveness estricta mata a la aplicación mientras arranca.',
      files: [f('lenta.yaml', '      command: ["sh", "-c", "echo \'migrando esquema...\'; sleep 15; touch /tmp/vivo; echo \'lista\'; sleep 3600"]', '      livenessProbe:', '        exec: {command: ["cat", "/tmp/vivo"]}', '        initialDelaySeconds: 3', '        periodSeconds: 2', '        failureThreshold: 2')],
      active: 'lenta.yaml',
      output: { cmd: 'kubectl get pod aurora-lenta', lines: ['reinicios: 1 o más (nunca termina de arrancar)', 'migrando esquema...'] },
    },
    {
      caption: 'startupProbe: hasta 60 s para arrancar; mientras tanto la liveness espera.',
      files: [f('lenta-startup.yaml', '      startupProbe:', '        exec: {command: ["cat", "/tmp/vivo"]}', '        periodSeconds: 2', '        failureThreshold: 30', '      livenessProbe:', '        exec: {command: ["cat", "/tmp/vivo"]}', '        periodSeconds: 2', '        failureThreshold: 2')],
      active: 'lenta-startup.yaml',
      output: { cmd: 'kubectl logs aurora-lenta', lines: ['reinicios: 0', 'migrando esquema...', 'lista'] },
    },
    {
      caption: 'Después del arranque, un cuelgue se detecta en segundos.',
      files: [f('terminal.sh', 'kubectl exec aurora-lenta -- rm /tmp/vivo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['reinicios: 1'] },
    },
  ],
};

export const KM05_RECURSOS: LiveCodeConfig = {
  title: 'Kubernetes: requests, limits y QoS',
  steps: [
    {
      caption: 'requests igual a limits es Guaranteed; distintos, Burstable; sin nada, BestEffort.',
      files: [f('qos.yaml', '      resources:', '        requests: {cpu: 100m, memory: 64Mi}', '        limits:   {cpu: 100m, memory: 64Mi}')],
      active: 'qos.yaml',
      output: { cmd: 'kubectl get pods -o custom-columns=POD:.metadata.name,QOS:.status.qosClass', lines: ['qos-garantizado    Guaranteed', 'qos-flexible       Burstable', 'qos-sin-garantia   BestEffort'] },
    },
    {
      caption: 'Error típico: pasarse del límite de memoria. El kernel lo mata.',
      files: [f('glotona.yaml', '      command: ["sh", "-c", "cat /dev/zero | head -c 100m | tail"]', '      resources:', '        limits: {memory: 32Mi}')],
      active: 'glotona.yaml',
      output: { cmd: 'kubectl get pod aurora-glotona -o jsonpath=…terminated', lines: ['OOMKilled · código 137'] },
    },
    {
      caption: 'Error típico: pedir más CPU de la que tiene el nodo. El Pod queda Pending.',
      files: [f('terminal.sh', '      resources:', '        requests: {cpu: "64"}')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get events --field-selector involvedObject.name=big', lines: ['0/1 nodes are available: 1 Insufficient cpu. …'] },
    },
  ],
};
