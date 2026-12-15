#!/bin/bash
# ca-base.sh <imagen>...: SOLO para este entorno de verificación. La red de los contenedores pasa por un
# proxy que intercepta TLS; esta copia local de cada imagen base confía en su certificado (sistema y npm)
# para que apk/npm/pip funcionen al construir. Se conserva el nombre y la etiqueta de la imagen original.
# ca-base.sh --restaurar <imagen>... vuelve a la imagen original.
set -e; CA=~/.ccr/ca-bundle.crt; d=$(mktemp -d); cp $CA $d/proxy.crt; cp ~/.ccr/agent-proxy-ca.crt $d/agente.crt
if [ "$1" = --restaurar ]; then shift; for i in "$@"; do docker tag "$i-orig" "$i" && docker rmi "$i-orig" >/dev/null; done; exit; fi
for i in "$@"; do
  docker image inspect "$i-orig" >/dev/null 2>&1 || docker tag "$i" "$i-orig"
  cat > $d/Dockerfile <<DF
FROM $i-orig
COPY proxy.crt agente.crt /tmp/
USER 0
RUN cat /tmp/proxy.crt > /etc/ssl/certs/ca-certificates.crt && rm /tmp/proxy.crt && \
    if [ -n "\$JAVA_HOME" ]; then cd /tmp && awk '/BEGIN CERT/{n++} {print > ("ca" n ".pem")}' /etc/ssl/certs/ca-certificates.crt && for c in /tmp/ca*.pem; do keytool -importcert -noprompt -cacerts -storepass changeit -alias "\$c" -file "\$c" >/dev/null 2>&1 || true; done; rm -f /tmp/ca*.pem; fi && \
    if command -v pip >/dev/null; then printf '[global]\\ncert = /etc/ssl/certs/ca-certificates.crt\\n' > /etc/pip.conf; fi && \
    if command -v npm >/dev/null; then mkdir -p /usr/local/etc && echo "cafile=/etc/ssl/certs/ca-certificates.crt" >> /usr/local/etc/npmrc; fi
DF
  docker build -q -t "$i" $d >/dev/null && echo "base con CA del proxy: $i"
done
