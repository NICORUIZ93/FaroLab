import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 10 de Kubernetes: Ingress y Gateway API. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3 y
// Traefik 3.7: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM10_INGRESS: LiveCodeConfig = {
  title: 'Kubernetes: Ingress por dominio y por ruta',
  steps: [
    {
      caption: 'Un dominio, dos rutas: /api a la API y / a la web.',
      files: [f('ingress.yaml', 'kind: Ingress', 'spec:', '  ingressClassName: traefik', '  rules:', '    - host: tienda.aurora.localhost', '      http:', '        paths:', '          - path: /api', '            pathType: Prefix', '            backend: {service: {name: aurora-api, port: {number: 80}}}', '          - path: /', '            pathType: Prefix', '            backend: {service: {name: aurora-web, port: {number: 80}}}')],
      active: 'ingress.yaml',
      output: { cmd: "curl -s -H 'Host: tienda.aurora.localhost' \"http://$entrada/api/pedidos\"", lines: ['Name: web', 'Name: api-v1', 'GET /api/pedidos HTTP/1.1'] },
    },
    {
      caption: 'Un dominio sin regla recibe 404 del controlador.',
      files: [f('terminal.sh', "curl -s -o /dev/null -w '%{http_code}' -H 'Host: otra.aurora.localhost' \"http://$entrada/\"")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['dominio desconocido → 404'] },
    },
    {
      caption: 'Error típico: el backend apunta a un Service que no existe. /api cae en la web, sin aviso.',
      files: [f('ingress.yaml', '          - path: /api', '            backend: {service: {name: aurora-apl, port: {number: 80}}}')],
      active: 'ingress.yaml',
      output: { cmd: "curl -s -H 'Host: tienda.aurora.localhost' \"http://$entrada/api/x\" | grep Name", lines: ['Name: web'] },
    },
  ],
};

export const KM10_MIDDLEWARES: LiveCodeConfig = {
  title: 'Kubernetes: middlewares de Traefik',
  steps: [
    {
      caption: 'stripPrefix quita /api; headers agrega cabeceras de seguridad.',
      files: [f('middlewares.yaml', 'kind: Middleware', 'metadata: {name: quitar-api}', 'spec:', '  stripPrefix:', '    prefixes: ["/api"]', '---', 'kind: Middleware', 'metadata: {name: seguridad}', 'spec:', '  headers:', '    customFrameOptionsValue: DENY', '    contentTypeNosniff: true')],
      active: 'middlewares.yaml',
      output: { cmd: 'kubectl apply -f middlewares.yaml', lines: ['middleware.traefik.io/quitar-api created', 'middleware.traefik.io/seguridad created'] },
    },
    {
      caption: 'Se enganchan con una anotación propia de Traefik.',
      files: [f('ingress-api.yaml', '  annotations:', '    traefik.ingress.kubernetes.io/router.middlewares: default-quitar-api@kubernetescrd,default-seguridad@kubernetescrd')],
      active: 'ingress-api.yaml',
      output: { cmd: "curl -s -H 'Host: tienda.aurora.localhost' \"http://$entrada/api/pedidos\"", lines: ['Name: api-v1', 'GET /pedidos HTTP/1.1', 'X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY'] },
    },
    {
      caption: 'Error típico: depender de anotaciones. Solo las entiende ese controlador.',
      files: [f('terminal.sh', "kubectl get ingress aurora-api -o jsonpath='{.metadata.annotations.traefik\\.ingress\\.kubernetes\\.io/router\\.middlewares}'")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['default-quitar-api@kubernetescrd,default-seguridad@kubernetescrd'] },
    },
  ],
};

export const KM10_GATEWAY: LiveCodeConfig = {
  title: 'Kubernetes: Gateway API',
  steps: [
    {
      caption: 'El equipo de plataforma publica un Gateway; Traefik lo programa.',
      files: [f('gateway.yaml', 'kind: Gateway', 'metadata: {name: aurora-entrada}', 'spec:', '  gatewayClassName: traefik', '  listeners:', '    - name: http', '      protocol: HTTP', '      port: 8000', '      hostname: "*.aurora.localhost"', '      allowedRoutes:', '        namespaces: {from: All}')],
      active: 'gateway.yaml',
      output: { cmd: 'kubectl wait --for=condition=Programmed gateway/aurora-entrada', lines: ['traefik   traefik.io/gateway-controller', 'gateway.gateway.networking.k8s.io/aurora-entrada condition met'] },
    },
    {
      caption: 'Cada equipo engancha su HTTPRoute con parentRefs.',
      files: [f('ruta.yaml', 'kind: HTTPRoute', 'spec:', '  parentRefs: [{name: aurora-entrada}]', '  hostnames: ["tienda.aurora.localhost"]', '  rules:', '    - matches: [{path: {type: PathPrefix, value: /api}}]', '      backendRefs: [{name: aurora-api, port: 80}]')],
      active: 'ruta.yaml',
      output: { cmd: 'kubectl get httproute aurora-tienda -o jsonpath=…conditions', lines: ['Accepted=True ResolvedRefs=True'] },
    },
    {
      caption: 'Error típico: un dominio que el listener no cubre. El estado dice por qué.',
      files: [f('ruta.yaml', '  hostnames: ["tienda.otra.localhost"]')],
      active: 'ruta.yaml',
      output: { cmd: 'kubectl get httproute aurora-tienda -o jsonpath=…conditions', lines: ['Accepted=False/NoMatchingListenerHostname'] },
    },
  ],
};

export const KM10_CANARY: LiveCodeConfig = {
  title: 'Kubernetes: canary por pesos y cabeceras',
  steps: [
    {
      caption: '80 % a la v1 y 20 % a la v2, y URLRewrite quita /api.',
      files: [f('ruta-canary.yaml', '    - matches: [{path: {type: PathPrefix, value: /api}}]', '      filters:', '        - type: URLRewrite', '          urlRewrite:', '            path: {type: ReplacePrefixMatch, replacePrefixMatch: /}', '      backendRefs:', '        - {name: aurora-api, port: 80, weight: 80}', '        - {name: aurora-api-v2, port: 80, weight: 20}')],
      active: 'ruta-canary.yaml',
      output: { cmd: 'for i in $(seq 100); do curl … | grep Name; done | sort | uniq -c', lines: ['     80 Name: api-v1', '     20 Name: api-v2'] },
    },
    {
      caption: 'La cabecera X-Version: v2 lleva siempre a la v2.',
      files: [f('ruta-canary.yaml', '    - matches:', '        - path: {type: PathPrefix, value: /api}', '          headers:', '            - {name: X-Version, value: v2}', '      backendRefs: [{name: aurora-api-v2, port: 80}]')],
      active: 'ruta-canary.yaml',
      output: { cmd: "curl -H 'X-Version: v2' … (5 veces)", lines: ['      5 Name: api-v2', 'GET /pedidos HTTP/1.1'] },
    },
    {
      caption: 'Error típico: un backendRef a un Service inexistente. Su parte del tráfico da 500.',
      files: [f('ruta-canary.yaml', '        - {name: aurora-api-v3, port: 80, weight: 20}')],
      active: 'ruta-canary.yaml',
      output: { cmd: 'kubectl get httproute aurora-tienda -o jsonpath=…conditions', lines: ['Accepted=True ResolvedRefs=False/BackendNotFound'] },
    },
  ],
};
