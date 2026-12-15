import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 16 de Kubernetes: Kustomize. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3 (Kustomize 5.8.1): salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM16_BASE: LiveCodeConfig = {
  title: 'Kubernetes: la base de Kustomize',
  steps: [
    {
      caption: 'YAML normal más un kustomization.yaml.',
      files: [f('kustomization.yaml', 'resources:', '  - deployment.yaml', '  - service.yaml', 'labels:', '  - pairs: { app.kubernetes.io/part-of: tienda-aurora }', '    includeSelectors: true', 'configMapGenerator:', '  - name: web-config', '    literals: ["WHOAMI_NAME=Tienda Aurora"]')],
      active: 'kustomization.yaml',
      output: { cmd: 'kubectl kustomize base | grep ...', lines: ['kind: ConfigMap', '  name: web-config-25fg29gdg8', 'kind: Service', 'kind: Deployment', '    app.kubernetes.io/part-of: tienda-aurora'] },
    },
    {
      caption: 'apply -k aplica la carpeta entera.',
      files: [f('terminal.sh', 'kubectl apply -k base -n tienda-base')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['configmap/web-config-25fg29gdg8 created', 'service/web created', 'deployment.apps/web created'] },
    },
    {
      caption: 'El Deployment apunta al ConfigMap con su hash.',
      files: [f('terminal.sh', "kubectl exec -n tienda-base cliente -- curl -s http://web | grep '^Name:'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Name: Tienda Aurora'] },
    },
  ],
};

export const KM16_OVERLAYS: LiveCodeConfig = {
  title: 'Kubernetes: overlays por entorno',
  steps: [
    {
      caption: 'Desarrollo: namespace, prefijo y una réplica.',
      files: [f('desarrollo/kustomization.yaml', 'namespace: tienda-dev', 'namePrefix: dev-', 'resources: ["../../base"]', 'replicas:', '  - { name: web, count: 1 }')],
      active: 'desarrollo/kustomization.yaml',
      output: { cmd: 'kubectl apply -k overlays/desarrollo', lines: ['configmap/dev-web-config-25fg29gdg8 created', 'service/dev-web created', 'deployment.apps/dev-web created'] },
    },
    {
      caption: 'Producción: imagen nueva, recursos y una sonda con parches.',
      files: [f('produccion/kustomization.yaml', 'namespace: tienda-prod', 'replicas: [{ name: web, count: 3 }]', 'images:', '  - { name: traefik/whoami, newTag: v1.12.0 }', 'patches:', '  - path: recursos.yaml', '  - target: { kind: Deployment, name: web }', '    patch: |-', '      - op: add', '        path: /spec/template/spec/containers/0/readinessProbe')],
      active: 'produccion/kustomization.yaml',
      output: { cmd: 'kubectl kustomize overlays/produccion | grep ...', lines: ['  replicas: 3', '        image: traefik/whoami:v1.12.0', '            path: /health', '            cpu: 100m'] },
    },
    {
      caption: 'Una base, dos entornos.',
      files: [f('terminal.sh', 'for ns in tienda-dev tienda-prod; do kubectl get deployment -n $ns ...; done')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['tienda-dev: dev-web · 1 réplicas · traefik/whoami:v1.11.0', 'tienda-prod: web · 3 réplicas · traefik/whoami:v1.12.0'] },
    },
  ],
};

export const KM16_GENERADORES: LiveCodeConfig = {
  title: 'Kubernetes: generadores con hash',
  steps: [
    {
      caption: 'behavior: merge combina con el generador de la base.',
      files: [f('desarrollo/kustomization.yaml', 'configMapGenerator:', '  - name: web-config', '    behavior: merge', '    literals:', '      - WHOAMI_NAME=Tienda Aurora (desarrollo)', '      - NIVEL_LOG=debug')],
      active: 'desarrollo/kustomization.yaml',
      output: { cmd: 'kubectl apply -k overlays/desarrollo', lines: ['configmap/dev-web-config-mf85cc4tkm created', 'deployment.apps/dev-web configured'] },
    },
    {
      caption: 'Nombre nuevo, Pods nuevos, configuración nueva.',
      files: [f('terminal.sh', 'echo "antes: $antes"; echo "ahora: $despues"', "kubectl exec -n tienda-dev cliente -- curl -s http://dev-web | grep '^Name:'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['antes: dev-web-config-25fg29gdg8', 'ahora: dev-web-config-mf85cc4tkm', 'Name: Tienda Aurora (desarrollo)'] },
    },
    {
      caption: 'Un Secret desde un archivo .env que no va a Git.',
      files: [f('produccion/kustomization.yaml', 'secretGenerator:', '  - name: bd', '    envs:', '      - bd.env')],
      active: 'produccion/kustomization.yaml',
      output: { cmd: 'kubectl apply -k overlays/produccion', lines: ['secret/bd-4gh9b5k299 created'] },
    },
  ],
};

export const KM16_COMPONENTES: LiveCodeConfig = {
  title: 'Kubernetes: componentes y diff',
  steps: [
    {
      caption: 'Un componente reutilizable: el Ingress.',
      files: [f('componentes/ingress/kustomization.yaml', 'apiVersion: kustomize.config.k8s.io/v1alpha1', 'kind: Component', 'resources:', '  - ingress.yaml')],
      active: 'componentes/ingress/kustomization.yaml',
      output: { cmd: 'kubectl kustomize overlays/produccion | grep -E "^kind:|host:"', lines: ['kind: ConfigMap', 'kind: Secret', 'kind: Service', 'kind: Deployment', 'kind: Ingress', '  - host: prod.aurora.localhost'] },
    },
    {
      caption: 'kubectl diff -k muestra solo lo que cambiaría.',
      files: [f('terminal.sh', 'kubectl diff -k overlays/produccion')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['+kind: Ingress', '+  name: web', '+  namespace: tienda-prod'] },
    },
    {
      caption: 'Aplicar y llegar por el host de producción.',
      files: [f('terminal.sh', 'kubectl apply -k overlays/produccion', "curl -s -H 'Host: prod.aurora.localhost' http://$entrada/")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['ingress.networking.k8s.io/web created', 'Name: Tienda Aurora'] },
    },
  ],
};
