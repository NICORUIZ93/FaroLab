#!/usr/bin/env bash
# Recorre el sistema entero entrando solo por las puertas públicas. Sale con error al primer fallo.
cd "$(dirname "$0")" || exit 1
. ./sesion.sh
ok() { echo "✓ $1"; }
falla() { echo "✗ $1"; echo "  respuesta: $2"; exit 1; }
tiene() { case "$2" in *"$3"*) ok "$1" ;; *) falla "$1" "$2" ;; esac; }
id_de() { python3 -c 'import sys,json; print(json.loads(sys.stdin.read().rsplit(" -> ",1)[0])["id"])'; }

esperar
for puerto in 8081 8082 8084 5433 9092 8761; do
  curl -s -m 2 localhost:$puerto >/dev/null; [ $? = 7 ] || falla "el puerto $puerto debería estar cerrado" "responde"
done
ok "puertos internos cerrados"
tiene "sin token no se entra" "$(curl -s -o /dev/null -w '%{http_code}' $G/pedidos)" 401

C=$(conductor Ana "A$RANDOM"); tiene "alta de conductor" "$C" "-> 201"
P=$(pedido 18000);            tiene "pedido creado" "$P" "-> 201"
N=$(echo "$P" | id_de)
tiene "saga: reserva y cobro" "$(confirmar $N "$(echo "$C" | id_de)")" '"estado":"ASIGNADO"'
tiene "historia completa" "$(api $G/pedidos/$N/historia)" '"hecho":"Confirmado"'
tiene "vista del tablero" "$(sleep 2; api $G/pedidos/resumen)" '"estado":"ASIGNADO"'
for i in $(seq 30); do
  AVISO=$(docker compose logs notificaciones-service | grep -o "recibimos tu pedido $N ") && break; sleep 1
done
tiene "outbox → Kafka → aviso" "${AVISO:-no llegó en 30 s}" "pedido $N"
tiene "entrega" "$(api -X PUT $G/pedidos/$N/entrega)" '"estado":"ENTREGADO"'
tiene "Prometheus ve los servicios" "$(curl -s 'localhost:9090/api/v1/query?query=sum(up)' | grep -o '"3"')" 3
echo "TODO EN ORDEN"
