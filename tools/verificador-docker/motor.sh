#!/bin/bash
# motor.sh: enciende dockerd si no responde (en este entorno los procesos de fondo se detienen entre sesiones)
docker version --format '{{.Server.Version}}' >/dev/null 2>&1 && exit 0
pkill -x dockerd 2>/dev/null; pkill -x containerd 2>/dev/null; sleep 1; rm -f /var/run/docker.pid /var/run/docker/containerd/containerd.pid
setsid -f dockerd > /tmp/dockerd.log 2>&1
for i in $(seq 1 30); do docker version --format '{{.Server.Version}}' >/dev/null 2>&1 && { echo "motor listo"; exit 0; }; sleep 1; done
echo "el motor no arrancó"; tail -5 /tmp/dockerd.log; exit 1
