# se carga con:  . ./sesion.sh
export COMPOSE_FILE=compose.yaml:compose.prod.yaml
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
# Todo entra por el gateway; la pausa respeta su límite de 1 petición por segundo
api() { sleep 1.1; curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -w ' -> %{http_code}\n' "$@"; }
G=localhost:8080/api
conductor() { api -d "{\"nombre\":\"$1\",\"placa\":\"$2\"}" $G/conductores; }
pedido() { api -d "{\"cliente\":\"Ana\",\"direccion\":\"Calle 80 # 15-20\",\"valor\":$1}" $G/pedidos; }
confirmar() { api -X PUT $G/pedidos/$1/confirmacion/$2; }
db() { docker compose exec -T postgres-$1 psql -U $1 -d $1 -c "$2"; }
# espera a que el gateway vuelva a llegar a pedidos-service
esperar() { until [ "$(sleep 2; curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $ANA" $G/pedidos)" = 200 ]; do :; done; }
