#!/bin/bash
# verificar-mac.sh [desde] [hasta]: corre el verificador del curso de Kubernetes contra el clúster del contexto actual de kubectl
# (pensado para la Mac con k3d/Docker Desktop). Escribe tools/verificador-docker/informe-mac-kubernetes.txt.
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.docker/bin:$PATH"
cd "$(dirname "$0")/../../web" || exit 1
d=${1:-0}; h=${2:-19}; inf="../tools/verificador-docker/informe-mac-kubernetes.txt"
echo "== $(date) · contexto $(kubectl config current-context) · $(kubectl version 2>/dev/null | grep Server)" > "$inf"
for m in $(seq $d $h); do
  echo "--- M$m $(date +%H:%M)" >> "$inf"
  python3 ../tools/verificador-docker/verif.py public/content/kubernetes/modulo-$m.md 2>&1 | grep -E "✗|REAL|^    |FALLOS" >> "$inf"
done
echo "FIN $(date)" >> "$inf"
