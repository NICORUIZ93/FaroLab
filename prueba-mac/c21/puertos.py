# qué puertos quedan abiertos en tu máquina, según la configuración que Docker va a usar
import json, sys
for nombre, s in sorted(json.load(sys.stdin)["services"].items()):
    for p in s.get("ports", []):
        print(f'{p.get("host_ip", "0.0.0.0")}:{p["published"]}  {nombre}')
