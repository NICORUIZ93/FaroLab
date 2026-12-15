import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 4 de Kubernetes: ConfigMaps y Secrets. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3:
// salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM04_CONFIGMAP_ENV: LiveCodeConfig = {
  title: 'Kubernetes: ConfigMap como variables de entorno',
  steps: [
    {
      caption: 'envFrom trae todas las claves; configMapKeyRef una concreta con otro nombre.',
      files: [f('api.yaml', '      envFrom:', '        - configMapRef:', '            name: aurora-config', '      env:', '        - name: NIVEL_LOG', '          valueFrom:', '            configMapKeyRef:', '              name: aurora-config', '              key: log.nivel')],
      active: 'api.yaml',
      output: { cmd: 'kubectl logs aurora-api', lines: ['NIVEL_LOG=info', 'TIENDA_MONEDA=COP', 'TIENDA_NOMBRE=Tienda Aurora'] },
    },
    {
      caption: 'Las variables se leen al arrancar: cambiar el ConfigMap no cambia el Pod en marcha.',
      files: [f('terminal.sh', 'kubectl patch configmap aurora-config -p \'{"data":{"TIENDA_NOMBRE":"Tienda Aurora Medellín"}}\'', 'kubectl exec aurora-api -- sh -c \'echo $TIENDA_NOMBRE\'')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['en el Pod en marcha: Tienda Aurora', 'en un Pod nuevo: Tienda Aurora Medellín'] },
    },
    {
      caption: 'Error típico: el ConfigMap no existe. El contenedor no puede crearse.',
      files: [f('api.yaml', '      envFrom:', '        - configMapRef:', '            name: aurora-configg')],
      active: 'api.yaml',
      output: { cmd: 'kubectl get pod aurora-api && kubectl describe pod aurora-api', lines: ['CreateContainerConfigError', 'configmap "aurora-configg" not found'] },
    },
  ],
};

export const KM04_CONFIGMAP_ARCHIVOS: LiveCodeConfig = {
  title: 'Kubernetes: ConfigMap como archivos',
  steps: [
    {
      caption: 'Cada clave es un archivo: la configuración de Nginx vive en el ConfigMap.',
      files: [f('nginx-config.yaml', 'kind: ConfigMap', 'metadata:', '  name: aurora-nginx', 'data:', '  default.conf: |', '    server {', '        listen 80;', '        location / {', '            return 200 "Tienda Aurora v1\\n";', '        }', '    }')],
      active: 'nginx-config.yaml',
      output: { cmd: 'kubectl exec aurora-web -- wget -qO- localhost/', lines: ['default.conf', 'Tienda Aurora v1'] },
    },
    {
      caption: 'El archivo cambia solo en el Pod; Nginx sigue con lo que leyó al arrancar.',
      files: [f('terminal.sh', "sed -i 's/v1/v2/' nginx-config.yaml && kubectl apply -f nginx-config.yaml")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['el archivo cambió dentro del Pod, sin reiniciarlo', 'reinicios: 0', 'Tienda Aurora v1'] },
    },
    {
      caption: 'nginx -s reload relee el archivo sin cortar conexiones.',
      files: [f('terminal.sh', 'kubectl exec aurora-web -- nginx -s reload', 'kubectl exec aurora-web -- wget -qO- localhost/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Tienda Aurora v2'] },
    },
  ],
};

export const KM04_SECRETS: LiveCodeConfig = {
  title: 'Kubernetes: Secrets y sus límites',
  steps: [
    {
      caption: 'Error típico: creer que base64 es cifrado. Un comando lo decodifica.',
      files: [f('terminal.sh', "kubectl create secret generic aurora-db --from-literal=usuario=aurora --from-literal=clave='S3cret0-Aurora!'", "kubectl get secret aurora-db -o jsonpath='{.data.clave}' | base64 -d")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Opaque', 'UzNjcmV0MC1BdXJvcmEh', 'S3cret0-Aurora!'] },
    },
    {
      caption: 'Como archivo: permisos restringidos, en tmpfs y fuera de las variables de entorno.',
      files: [f('api-secreto.yaml', 'spec:', '  securityContext:', '    runAsUser: 1000', '    fsGroup: 1000', '  volumes:', '    - name: secretos', '      secret:', '        secretName: aurora-db', '        defaultMode: 0400')],
      active: 'api-secreto.yaml',
      output: { cmd: 'kubectl exec aurora-api-db -- …', lines: ['440 /etc/secretos/clave', 'la API lee: aurora', 'variables con la clave: 0', 'tmpfs tmpfs'] },
    },
    {
      caption: 'Error típico: sin fsGroup, el usuario 1000 no puede leer archivos 0400 de root.',
      files: [f('api-secreto.yaml', '  securityContext:', '    runAsUser: 1000')],
      active: 'api-secreto.yaml',
      output: { cmd: 'kubectl exec aurora-api-db -- cat /etc/secretos/clave', lines: ["cat: can't open '/etc/secretos/clave': Permission denied"] },
    },
  ],
};

export const KM04_INMUTABLE: LiveCodeConfig = {
  title: 'Kubernetes: configuración inmutable con rollback',
  steps: [
    {
      caption: 'immutable: true: nadie la cambia por accidente.',
      files: [f('config-v1.yaml', 'kind: ConfigMap', 'metadata:', '  name: aurora-config-v1', 'immutable: true', 'data:', '  DESCUENTO: "10"')],
      active: 'config-v1.yaml',
      output: { cmd: 'kubectl patch configmap aurora-config-v1 -p \'{"data":{"DESCUENTO":"50"}}\'', lines: ['The ConfigMap "aurora-config-v1" is invalid: data: Forbidden: field is immutable when `immutable` is set'] },
    },
    {
      caption: 'Una versión nueva de configuración cambia la plantilla: rolling update.',
      files: [f('promos.yaml', '          envFrom:', '            - configMapRef:', '                name: aurora-config-v2')],
      active: 'promos.yaml',
      output: { cmd: 'kubectl apply -f promos.yaml', lines: ['descuento activo: 10 %', 'deployment.apps/aurora-promos configured', 'deployment "aurora-promos" successfully rolled out', 'descuento activo: 15 %'] },
    },
    {
      caption: 'rollout undo vuelve a la configuración v1, que sigue intacta.',
      files: [f('terminal.sh', 'kubectl rollout undo deployment/aurora-promos')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment.apps/aurora-promos rolled back', 'descuento activo: 10 %'] },
    },
  ],
};
