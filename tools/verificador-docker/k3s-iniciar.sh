#!/bin/bash
# Arranca k3s en este espacio de trabajo (entorno de verificación de FaroLab).
# NO_PROXY: el tráfico interno del clúster no debe pasar por el proxy de salida.
export PATH=$PATH:/opt/k3s/bin
export NO_PROXY="$NO_PROXY,192.0.2.0/24,10.42.0.0/16,10.43.0.0/16,.svc,.cluster.local" no_proxy="$no_proxy,192.0.2.0/24,10.42.0.0/16,10.43.0.0/16,.svc,.cluster.local"
pgrep -f 'k3s server' >/dev/null && exit 0
nohup /opt/k3s/bin/k3s server --write-kubeconfig-mode 644 --data-dir /var/lib/k3s --kubelet-arg=fail-cgroupv1=false > /var/log/k3s.log 2>&1 &
for i in $(seq 60); do KUBECONFIG=/etc/rancher/k3s/k3s.yaml /opt/k3s/bin/kubectl get --raw /readyz >/dev/null 2>&1 && break; sleep 2; done
