import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 15 de Kubernetes: Helm. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3 y Helm 4.3.3: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM15_BASICO: LiveCodeConfig = {
  title: 'Kubernetes: Helm, charts y releases',
  steps: [
    {
      caption: 'Un repositorio publica charts con versiones.',
      files: [f('terminal.sh', 'helm repo add podinfo https://stefanprodan.github.io/podinfo', 'helm search repo podinfo/podinfo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['"podinfo" has been added to your repositories', 'NAME             CHART VERSION  APP VERSION  DESCRIPTION', 'podinfo/podinfo  7.0.0          7.0.0        Podinfo Helm chart for Kubernetes'] },
    },
    {
      caption: 'Un comando instala todos los objetos: una release.',
      files: [f('terminal.sh', 'helm install demo podinfo/podinfo --version 7.0.0 --namespace demo --create-namespace --wait')],
      active: 'terminal.sh',
      output: { cmd: 'helm list -n demo', lines: ['demo podinfo-7.0.0 deployed revisión 1'] },
    },
    {
      caption: 'Cada revisión se guarda en un Secret del namespace.',
      files: [f('terminal.sh', "helm get manifest demo -n demo | grep '^kind:'", 'kubectl get secrets -n demo -l owner=helm -o name')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['kind: Deployment', 'kind: Service', 'secret/sh.helm.release.v1.demo.v1'] },
    },
  ],
};

export const KM15_VALUES: LiveCodeConfig = {
  title: 'Kubernetes: values, upgrade y rollback',
  steps: [
    {
      caption: 'Un archivo de values con solo lo que cambias.',
      files: [f('demo-values.yaml', 'replicaCount: 2', 'ui:', '  message: "Hola desde la Tienda Aurora"', '  color: "#34577c"')],
      active: 'demo-values.yaml',
      output: { cmd: 'helm upgrade demo podinfo/podinfo --version 7.0.0 -n demo -f demo-values.yaml --wait', lines: ['réplicas: 2', '"message": "Hola desde la Tienda Aurora",'] },
    },
    {
      caption: 'Un upgrade con una imagen que no existe falla.',
      files: [f('terminal.sh', 'helm upgrade demo podinfo/podinfo --version 7.0.0 -n demo -f demo-values.yaml \\', '  --set image.tag=no-existe --wait --timeout 30s')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['context deadline exceeded'] },
    },
    {
      caption: 'El rollback crea una revisión nueva con la configuración buena.',
      files: [f('terminal.sh', 'helm rollback demo 2 -n demo --wait', 'helm history demo -n demo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Rollback was a success! Happy Helming!', '1 superseded · Install complete', '2 superseded · Upgrade complete', '3 failed · Upgrade "demo" failed', '4 deployed · Rollback to 2'] },
    },
  ],
};

export const KM15_CHART: LiveCodeConfig = {
  title: 'Kubernetes: un chart propio',
  steps: [
    {
      caption: 'Plantillas con huecos que rellena Helm.',
      files: [f('deployment.yaml', 'metadata:', '  name: {{ .Release.Name }}-web', '  labels:', '    {{- include "tienda.etiquetas" . | nindent 4 }}', 'spec:', '  replicas: {{ .Values.replicas }}', '  ...', '  image: "{{ .Values.imagen.repositorio }}:{{ required "imagen.etiqueta es obligatoria" .Values.imagen.etiqueta }}"')],
      active: 'deployment.yaml',
      output: { cmd: 'helm lint tienda', lines: ['1 chart(s) linted, 0 chart(s) failed'] },
    },
    {
      caption: 'helm template muestra el YAML sin tocar el clúster.',
      files: [f('terminal.sh', 'helm template prueba tienda --set replicas=3 --set mensaje="Rebajas de diciembre"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['  WHOAMI_NAME: "Rebajas de diciembre"', '  replicas: 3'] },
    },
    {
      caption: 'required corta el render con tu mensaje.',
      files: [f('terminal.sh', 'helm template prueba tienda --set imagen.etiqueta=""')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['execution error at (tienda/templates/deployment.yaml:23:54): imagen.etiqueta es obligatoria'] },
    },
  ],
};

export const KM15_PUBLICAR: LiveCodeConfig = {
  title: 'Kubernetes: condicionales, pruebas y paquete',
  steps: [
    {
      caption: 'Un Ingress solo si se pide.',
      files: [f('ingress.yaml', '{{- if .Values.ingress.enabled }}', 'kind: Ingress', '...', '{{- end }}')],
      active: 'ingress.yaml',
      output: { cmd: 'helm template prueba tienda --set ingress.enabled=true | grep ^kind:', lines: ['kind: ConfigMap', 'kind: Service', 'kind: Deployment', 'kind: Ingress'] },
    },
    {
      caption: 'Instalar o actualizar, y probar la release.',
      files: [f('terminal.sh', 'helm upgrade --install tienda tienda -n tienda --create-namespace --wait', 'helm test tienda -n tienda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['TEST SUITE:     tienda-prueba-conexion', 'Phase:          Succeeded'] },
    },
    {
      caption: 'Un paquete versionado para publicar.',
      files: [f('terminal.sh', 'helm package tienda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Successfully packaged chart and saved it to: ~/labs/kubernetes/aurora/helm/tienda-0.1.0.tgz'] },
    },
  ],
};
