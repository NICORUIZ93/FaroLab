#!/usr/bin/env bash
# Apaga piezas a propósito y comprueba que ningún pedido se pierde ni se cobra dos veces.
cd "$(dirname "$0")" || exit 1
. ./sesion.sh
id_de() { python3 -c 'import sys,json; print(json.loads(sys.stdin.read().rsplit(" -> ",1)[0])["id"])'; }
nuevo() { pedido 18000 | id_de; }
resumido() { python3 -c 'import sys,json; c,_,s=sys.stdin.read().strip().rpartition(" -> "); d=json.loads(c); print(s, d.get("estado") or d.get("detail"))'; }
apaga()   { docker compose stop "$1" >/dev/null 2>&1; echo "✗ $1 apagado"; }
prende()  { docker compose up -d --wait "$1" >/dev/null 2>&1; echo "✓ $1 encendido"; }
esperar
for n in Beto Caro Dani; do conductor $n "$n-$RANDOM" >/dev/null; done
libres() { api $G/conductores | sed 's/ -> .*//' |
  python3 -c 'import sys,json; print(*[c["id"] for c in json.load(sys.stdin)])'; }
read -r -a IDS <<< "$(libres)"
UNO=${IDS[-3]} DOS=${IDS[-2]} TRES=${IDS[-1]}

echo "--- 1. Se cae pagos"
N=$(nuevo); apaga pagos-service
echo "confirmar: $(confirmar $N $UNO | resumido)"
prende pagos-service
echo "reintento: $(confirmar $N $UNO | resumido)"
echo "cobros del pedido: $(docker compose exec -T postgres-pagos psql -U pagos -d pagos -tAc "select count(*) from pagos where pedido_id=$N")"

echo "--- 2. Se cae Kafka"
apaga kafka
P=$(pedido 18000); N=$(echo "$P" | id_de)
echo "crear: $(echo "$P" | resumido)"
prende kafka
for i in $(seq 60); do
  docker compose logs notificaciones-service | grep -q "recibimos tu pedido $N " && break; sleep 2
done
docker compose logs notificaciones-service | grep -o "recibimos tu pedido $N " || echo "el aviso NO llegó"

echo "--- 3. Se cae conductores"
N=$(nuevo); apaga conductores-service
echo "confirmar: $(confirmar $N $DOS | resumido)"
prende conductores-service; sleep 12   # el cortacircuitos y el registro se recuperan
echo "reintento: $(confirmar $N $DOS | resumido)"

echo "--- 4. El proceso de pedidos muere"
ID=$(docker compose ps -q pedidos-service)
reinicios() { docker inspect -f '{{.RestartCount}}' $ID; }
ANTES=$(reinicios); INICIO=$SECONDS
docker compose exec pedidos-service kill 1
until [ "$(reinicios)" -gt "$ANTES" ]; do sleep 1; done
echo "Docker lo reinició (reinicios: $ANTES -> $(reinicios))"
esperar; echo "respondió tras $((SECONDS - INICIO)) s, sin tocar nada"
N=$(nuevo); echo "confirmar: $(confirmar $N $TRES | resumido)"
