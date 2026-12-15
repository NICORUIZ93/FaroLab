#!/bin/bash
# daemon-prod.sh on|off: SOLO para este entorno de verificación. "on" aplica al motor el daemon.json de
# producción del capítulo 16 (más el espejo de registro de este entorno); "off" vuelve al original.
base='"registry-mirrors":["https://mirror.gcr.io"]'
if [ "$1" = on ]; then
  echo "{$base,\"log-driver\":\"local\",\"log-opts\":{\"max-size\":\"10m\",\"max-file\":\"3\"},\"live-restore\":true}" > /etc/docker/daemon.json
else
  echo "{$base}" > /etc/docker/daemon.json
fi
pkill -x dockerd; for i in $(seq 20); do pgrep -x dockerd >/dev/null || break; sleep 1; done
"$(dirname "$0")/motor.sh"
