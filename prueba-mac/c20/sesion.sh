# se carga con:  . ./sesion.sh
ANA=$(curl -s -u ana:clave-ana -d grant_type=client_credentials -d 'scope=pedidos:read pedidos:write' localhost:9000/oauth2/token |
  python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
api() { curl -s -H "Authorization: Bearer $ANA" -H 'Content-Type: application/json' -w ' -> %{http_code}\n' "$@"; }
conductor() { api -d "{\"nombre\":\"$1\",\"placa\":\"$2\"}" localhost:8082/conductores; }
pedido() { api -d "{\"cliente\":\"Ana\",\"direccion\":\"Calle 80\",\"valor\":$1}" localhost:8081/pedidos; }
confirmar() { api -X PUT localhost:8081/pedidos/$1/confirmacion/$2; }
db() { docker compose exec -T postgres-pedidos psql -U pedidos -d pedidos -c "$1"; }
historia() { curl -s -H "Authorization: Bearer $ANA" localhost:8081/pedidos/$1/historia |
  python3 -c 'import sys,json; [print(p["version"], p["hecho"], "->", p["estado"]) for p in json.load(sys.stdin)]'; }
