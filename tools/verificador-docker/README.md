# Verificador de capítulos de Docker

Ejecuta de verdad cada ejemplo de `web/public/content/docker/modulo-N.md` en `~/labs/docker/aurora` (la carpeta
viva única del curso, que se vacía antes de cada corrida) y compara con sus bloques `salida`.

- `verif.py <modulo.md>`: escribe cada archivo declarado con una línea `` `ruta` `` antes de su bloque (ruta desde `~/labs/docker/aurora`), ejecuta los
  `bash` línea a línea (cd y variables persistentes) y compara cada `salida` sin fijarse en identificadores,
  tiempos, tamaños, IP ni fechas. `--fill` rellena las salidas que dicen `PENDIENTE`; `--refill`, todas.
  Los bloques `text` no se ejecutan (sesiones interactivas, que se graban aparte con `script`).
- `config.json`: por capítulo, un comando `antes` (p. ej. borrar una imagen para ver su descarga) y líneas a `ignorar`.
- `registrar.py <codigo-vivo/docker-mNN.ts>`: registra cada `DKNN_NOMBRE` como animación `dkNN-nombre`.
- `term.mjs <texto> <png>`: captura de terminal (líneas `$ …` como comando) con Chromium.
- `ship.sh <N> "<mensaje>"`: si el capítulo cambió desde su última verificación sin fallos (sello en `/tmp/vdock`), la repite; registra las animaciones, comprueba tipos con `tsc` (segundos, en lugar de `ng build`), sincroniza índices, valida y sube a `main`.

Requisitos: Docker Engine 29 con Compose v5; en este entorno el motor usa `mirror.gcr.io` como espejo de Docker Hub.

## Kubernetes (k3s en este espacio de trabajo)

Los mismos scripts sirven para `web/public/content/kubernetes` (el curso sale de la carpeta del `.md`;
laboratorio en `~/labs/kubernetes/aurora`, configuración en `config-kubernetes.json`; `ship.sh N "msg" kubernetes`).

Montaje del clúster (una vez por espacio de trabajo nuevo):

1. Binario: `docker create --name k3sx rancher/k3s:v1.37.3-k3s1 && docker cp k3sx:/bin/. /opt/k3s/bin && docker rm k3sx`
   (las descargas de GitHub Releases no están disponibles aquí).
2. `/var/lib/k3s/agent/etc/containerd/config-v3.toml.d/oom.toml` con `restrict_oom_score_adj = true`
   en `[plugins.'io.containerd.cri.v1.runtime']`: el entorno no permite bajar `oom_score_adj`.
3. `/etc/rancher/k3s/registries.yaml`: espejo `mirror.gcr.io` para `docker.io` (Docker Hub responde 429).
4. Arrancar con `k3s-iniciar.sh` (copiar a `/opt/k3s/iniciar.sh`): agrega `--kubelet-arg=fail-cgroupv1=false`
   (este motor usa cgroup v1) y saca del proxy el tráfico interno del clúster (`NO_PROXY`).
5. `ln -sf /opt/k3s/bin/k3s /usr/local/bin/kubectl` y `cp /etc/rancher/k3s/k3s.yaml ~/.kube/config`.
