import json, sys, urllib.request

# Pregunta a Jaeger por las últimas trazas del gateway y las pinta como árbol
url = "http://localhost:16686/api/traces?service=gateway&limit=20"
trazas = json.load(urllib.request.urlopen(url))["data"]

for t in sorted(trazas, key=lambda t: min(s["startTime"] for s in t["spans"])):
    spans = {s["spanID"]: s for s in t["spans"]}
    hijos = {}
    for s in sorted(t["spans"], key=lambda s: s["startTime"]):
        padre = next((r["spanID"] for r in s["references"] if r["spanID"] in spans), None)
        hijos.setdefault(padre, []).append(s)

    def pintar(s, nivel):
        servicio = t["processes"][s["processID"]]["serviceName"]
        print("  " * nivel + f"{servicio}: {s['operationName']} ({s['duration'] / 1000:.0f} ms)")
        for h in hijos.get(s["spanID"], []):
            pintar(h, nivel + 1)

    for raiz in hijos.get(None, []):
        # Solo las trazas que empiezan con una petición entrante (fuera Redis y Eureka)
        entrante = {"key": "span.kind", "type": "string", "value": "server"} in raiz["tags"]
        if entrante and "/actuator" not in raiz["operationName"]:
            print("traza", t["traceID"])
            pintar(raiz, 1)
