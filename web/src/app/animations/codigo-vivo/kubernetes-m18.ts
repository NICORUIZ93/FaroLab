import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 18 de Kubernetes: GitOps con Argo CD. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3, Argo CD 3.6.6 y Gitea 28.4: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM18_INSTALAR: LiveCodeConfig = {
  title: 'Kubernetes: instalar Argo CD',
  steps: [
    {
      caption: 'Argo CD se instala con su chart de Helm.',
      files: [f('terminal.sh', 'helm repo add argo https://argoproj.github.io/argo-helm', 'helm install argocd argo/argo-cd --version 10.20.12 -n argocd --create-namespace \\', '  --set dex.enabled=false --set notifications.enabled=false --wait')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get pods -n argocd', lines: ['argocd-application-controller-0 Running', 'argocd-applicationset-controller Running', 'argocd-redis Running', 'argocd-repo-server Running', 'argocd-server Running'] },
    },
    {
      caption: 'Tipos nuevos en la API.',
      files: [f('terminal.sh', 'kubectl api-resources --api-group=argoproj.io')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['applications · Application', 'applicationsets · ApplicationSet', 'appprojects · AppProject'] },
    },
    {
      caption: 'La interfaz web, por port-forward.',
      files: [f('terminal.sh', 'kubectl port-forward service/argocd-server -n argocd 8080:443')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get secret argocd-initial-admin-secret ...', lines: ['contraseña inicial de admin: 16 caracteres'] },
    },
  ],
};

export const KM18_APPLICATION: LiveCodeConfig = {
  title: 'Kubernetes: la primera Application',
  steps: [
    {
      caption: 'Un repositorio Git propio dentro del clúster.',
      files: [f('terminal.sh', 'git remote add origin "http://aurora:...@$git_ip:3000/aurora/tienda-gitops.git"', 'git add . && git commit -q -m "Tienda Aurora: base y overlays"', 'git push -q origin main')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['subido a Gitea', 'ramas main en el servidor: 1'] },
    },
    {
      caption: 'Qué carpeta de qué repositorio va a qué namespace.',
      files: [f('tienda-prod.yaml', 'kind: Application', 'spec:', '  source:', '    repoURL: http://gitea.git.svc:3000/aurora/tienda-gitops.git', '    targetRevision: main', '    path: overlays/prod', '  destination: { namespace: tienda-prod }', '  syncPolicy:', '    automated: { prune: true, selfHeal: true }')],
      active: 'tienda-prod.yaml',
      output: { cmd: 'kubectl apply -f apps/tienda-prod.yaml', lines: ['application.argoproj.io/tienda-prod created', 'tienda-prod: Synced · Healthy'] },
    },
    {
      caption: 'Nadie aplicó el Deployment: lo hizo Argo CD.',
      files: [f('terminal.sh', 'kubectl get deployment web -n tienda-prod')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['web: 2 réplicas listas · traefik/whoami:v1.11.0'] },
    },
  ],
};

export const KM18_CICLO: LiveCodeConfig = {
  title: 'Kubernetes: el ciclo GitOps',
  steps: [
    {
      caption: 'Un commit cambia el clúster.',
      files: [f('terminal.sh', "sed -i.bak 's/count: 2/count: 3/' overlays/prod/kustomization.yaml", 'git commit -q -am "prod: tres réplicas" && git push -q origin main')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get deployment web -n tienda-prod', lines: ['réplicas en el clúster: 3'] },
    },
    {
      caption: 'selfHeal deshace el cambio manual.',
      files: [f('terminal.sh', 'kubectl scale deployment web -n tienda-prod --replicas=5', 'sleep 10')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment.apps/web scaled', 'réplicas 10 s después: 3'] },
    },
    {
      caption: 'prune borra lo que sale de Git.',
      files: [f('terminal.sh', "sed -i.bak '/service.yaml/d' base/kustomization.yaml", 'git commit -q -am "quitar el Service" && git push -q origin main')],
      active: 'terminal.sh',
      output: { cmd: 'kubectl get service web -n tienda-prod', lines: ['Error from server (NotFound): services "web" not found'] },
    },
  ],
};

export const KM18_REVERTIR: LiveCodeConfig = {
  title: 'Kubernetes: revertir y varios entornos',
  steps: [
    {
      caption: 'Volver atrás es un git revert.',
      files: [f('terminal.sh', 'git revert --no-edit HEAD && git push -q origin main')],
      active: 'terminal.sh',
      output: { cmd: 'git log --format=%s -n 2', lines: ['Revert "quitar el Service"', 'quitar el Service', 'Service web de vuelta · puerto 80'] },
    },
    {
      caption: 'Otro overlay, otra Application.',
      files: [f('tienda-dev.yaml', 'kind: Application', 'spec:', '  source: { path: overlays/dev }', '  destination: { namespace: tienda-dev }')],
      active: 'tienda-dev.yaml',
      output: { cmd: 'kubectl get deployment web -n tienda-dev / tienda-prod', lines: ['tienda-dev: 1 réplicas · traefik/whoami:v1.12.0', 'tienda-prod: 3 réplicas · traefik/whoami:v1.11.0'] },
    },
    {
      caption: 'Borrar la Application no borra lo desplegado.',
      files: [f('terminal.sh', 'kubectl delete -f apps/', 'kubectl get deployment web -n tienda-prod -o name')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['deployment.apps/web'] },
    },
  ],
};
