#!/usr/bin/env bash
set -euo pipefail

mkdir -p certs
if [[ -e certs/ca.key || -e certs/conductores.key || -e certs/pedidos.key ]]; then
  echo "Ya hay certificados. No se sobrescribieron; inspecciona certs/ antes de regenerarlos." >&2
  exit 1
fi

openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 365 \
  -keyout certs/ca.key \
  -out certs/ca.crt \
  -subj "/CN=reparto-local-ca" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:0" \
  -addext "keyUsage=critical,keyCertSign,cRLSign"

openssl req -new -newkey rsa:2048 -nodes \
  -keyout certs/conductores.key \
  -out certs/conductores.csr \
  -subj "/CN=localhost"
openssl x509 -req -in certs/conductores.csr \
  -CA certs/ca.crt -CAkey certs/ca.key -CAcreateserial \
  -out certs/conductores.crt -days 365 -sha256 \
  -extfile scripts/conductores-cert.ext

openssl req -new -newkey rsa:2048 -nodes \
  -keyout certs/pedidos.key \
  -out certs/pedidos.csr \
  -subj "/CN=pedidos-service"
openssl x509 -req -in certs/pedidos.csr \
  -CA certs/ca.crt -CAkey certs/ca.key -CAserial certs/ca.srl \
  -out certs/pedidos.crt -days 365 -sha256 \
  -extfile scripts/pedidos-cert.ext

chmod 600 certs/ca.key
# Llaves efímeras de laboratorio local montadas en solo lectura para el usuario no-root `app` en Docker.
chmod 644 certs/conductores.key certs/pedidos.key

echo "Certificados de laboratorio creados en certs/."
