# manda un aviso como lo haría la pasarela: bash avisar.sh '<json>' <secreto> [segundos de antigüedad]
t=$(( $(date +%s) - ${3:-0} ))
firma=$(printf '%s' "$t.$1" | openssl dgst -sha256 -hmac "$2" | awk '{print $NF}')
curl -s -o /dev/null -w '%{http_code}\n' -H 'Content-Type: application/json' \
  -H "X-Firma: t=$t,v1=$firma" -d "$1" localhost:8084/avisos/pasarela
