#!/bin/bash
# Deja el clúster de verificación limpio antes de cada capítulo de Kubernetes.
# En el espacio de trabajo en la nube arranca k3s; en una máquina con su propio clúster (k3d, Docker Desktop) usa el contexto actual.
[ -x /opt/k3s/iniciar.sh ] && /opt/k3s/iniciar.sh && export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
kubectl get ns -o name | grep -vE 'namespace/(default|kube-system|kube-public|kube-node-lease|local-path-storage)$' | xargs -r kubectl delete --wait=true >/dev/null 2>&1
kubectl delete deploy,rs,sts,ds,job,cronjob,pod,cm,secret,pvc,ing,hpa,pdb,networkpolicy,sa,role,rolebinding --all -n default --wait=true >/dev/null 2>&1
for t in gateways.gateway.networking.k8s.io httproutes.gateway.networking.k8s.io middlewares.traefik.io certificates.cert-manager.io issuers.cert-manager.io; do kubectl delete $t --all -n default >/dev/null 2>&1; done
kubectl delete svc -n default --field-selector metadata.name!=kubernetes --wait=true >/dev/null 2>&1
for n in $(kubectl get nodes -o name); do kubectl uncordon $n; kubectl taint $n dedicado- ; kubectl label $n disco- ; done >/dev/null 2>&1
kubectl config set-context --current --namespace=default >/dev/null
exit 0
