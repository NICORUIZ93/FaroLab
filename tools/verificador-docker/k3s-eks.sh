#!/bin/bash
# SOLO para este entorno de verificación: el k3s que arranca Floci para EKS exige cgroup v2 y 10 % de disco
# libre, y aquí no hay ninguna de las dos cosas. Agrega esos ajustes a la imagen local. En un equipo normal
# no hace falta. Con --restaurar vuelve a la imagen original.
set -e; i=rancher/k3s:v1.36.0-k3s1
if [ "$1" = --restaurar ]; then docker tag "$i-orig" "$i"; exit; fi
docker image inspect "$i-orig" > /dev/null 2>&1 || docker tag "$i" "$i-orig"
d=$(mktemp -d); cat > "$d/k3s.c" <<'C'
#include <string.h>
#include <unistd.h>
/* Conserva argv[0]: k3s decide qué programa es según el nombre con que lo llaman */
int main(int n, char **a) {
  char *b[512]; int i; for (i = 0; i < n && i < 500; i++) b[i] = a[i];
  if (n > 1 && !strcmp(a[1], "server")) {
    b[i++] = "--kubelet-arg=fail-cgroupv1=false";
    b[i++] = "--kubelet-arg=eviction-hard=nodefs.available<1%";
  }
  b[i] = 0; execv("/bin/k3s-real", b); return 127;
}
C
gcc -static -O2 -o "$d/k3s" "$d/k3s.c"
printf 'version = 3\n[plugins."io.containerd.cri.v1.runtime"]\n  restrict_oom_score_adj = true\n' > "$d/oom.toml"
cp ~/.ccr/ca-bundle.crt "$d/ca.crt"  # el proxy de salida de este entorno
printf 'FROM %s-orig AS o\nFROM %s-orig\nCOPY --from=o /bin/k3s /bin/k3s-real\nCOPY --chmod=755 k3s /bin/k3s\nCOPY ca.crt /etc/ssl/certs/ca-certificates.crt\nCOPY oom.toml /var/lib/rancher/k3s/agent/etc/containerd/config-v3.toml.d/oom.toml\n' "$i" "$i" > "$d/Dockerfile"
docker build -q -t "$i" "$d" > /dev/null && echo "k3s ajustado a este entorno: $i"
