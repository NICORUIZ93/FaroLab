import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 11 de Kubernetes: TLS con cert-manager. Probado el 15 dic 2026 en k3s con Kubernetes 1.37.3,
// Helm 4.3.3, cert-manager 1.21.3 y Traefik 3.7: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const KM11_INSTALAR: LiveCodeConfig = {
  title: 'Kubernetes: instalar cert-manager con Helm',
  steps: [
    {
      caption: 'Un chart con versión fija y sus CRD.',
      files: [f('terminal.sh', 'helm repo add jetstack https://charts.jetstack.io', 'helm install cert-manager jetstack/cert-manager --version v1.21.3 \\', '  --namespace cert-manager --create-namespace --set crds.enabled=true --wait')],
      active: 'terminal.sh',
      output: { cmd: 'helm list -n cert-manager', lines: ['cert-manager cert-manager-v1.21.3 deployed'] },
    },
    {
      caption: 'Controlador, webhook y cainjector, más los tipos nuevos de la API.',
      files: [f('terminal.sh', 'kubectl get pods -n cert-manager', 'kubectl api-resources --api-group=cert-manager.io')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['cert-manager Running', 'cert-manager-cainjector Running', 'cert-manager-webhook Running', 'certificaterequests', 'certificates', 'clusterissuers', 'issuers'] },
    },
    {
      caption: 'Error típico: un Certificate sin emisor.',
      files: [f('prueba.yaml', 'kind: Certificate', 'spec:', '  secretName: prueba-tls', '  dnsNames: ["prueba.aurora.localhost"]')],
      active: 'prueba.yaml',
      output: { cmd: 'kubectl apply --dry-run=server -f prueba.yaml', lines: ['The Certificate "prueba" is invalid: spec.issuerRef: Required value'] },
    },
  ],
};

export const KM11_CA: LiveCodeConfig = {
  title: 'Kubernetes: una CA interna con cert-manager',
  steps: [
    {
      caption: 'Autofirmado para la CA, y la CA firma a las aplicaciones.',
      files: [f('ca.yaml', 'kind: Certificate', 'metadata: {name: aurora-ca, namespace: cert-manager}', 'spec:', '  isCA: true', '  commonName: Aurora CA interna', '  secretName: aurora-ca', '  issuerRef: {name: autofirmado, kind: ClusterIssuer}', '---', 'kind: ClusterIssuer', 'metadata: {name: aurora-ca}', 'spec:', '  ca: {secretName: aurora-ca}')],
      active: 'ca.yaml',
      output: { cmd: 'kubectl get clusterissuers', lines: ['aurora-ca     True', 'autofirmado   True'] },
    },
    {
      caption: 'El certificado de la tienda: dos nombres, 90 días, renovar 30 antes.',
      files: [f('certificado.yaml', 'kind: Certificate', 'spec:', '  secretName: tienda-tls', '  dnsNames: [tienda.aurora.localhost, api.aurora.localhost]', '  duration: 2160h', '  renewBefore: 720h', '  issuerRef: {name: aurora-ca, kind: ClusterIssuer}')],
      active: 'certificado.yaml',
      output: { cmd: 'kubectl get certificate tienda && openssl x509 -noout -issuer -ext subjectAltName', lines: ['tienda        True    tienda-tls', 'issuer=CN=Aurora CA interna', '    DNS:tienda.aurora.localhost, DNS:api.aurora.localhost'] },
    },
    {
      caption: 'Error típico: un issuerRef a un emisor que no existe.',
      files: [f('certificado.yaml', '  issuerRef: {name: aurora-caa, kind: ClusterIssuer}')],
      active: 'certificado.yaml',
      output: { cmd: 'kubectl describe certificaterequest', lines: ['Referenced "ClusterIssuer" not found: clusterissuer.cert-manager.io "aurora-caa" not found'] },
    },
  ],
};

export const KM11_INGRESS_TLS: LiveCodeConfig = {
  title: 'Kubernetes: HTTPS en un Ingress con una anotación',
  steps: [
    {
      caption: 'La anotación hace que cert-manager cree el Certificate del Ingress.',
      files: [f('web.yaml', 'kind: Ingress', 'metadata:', '  annotations:', '    cert-manager.io/cluster-issuer: aurora-ca', 'spec:', '  tls:', '    - hosts: ["segura.aurora.localhost"]', '      secretName: segura-tls')],
      active: 'web.yaml',
      output: { cmd: 'kubectl get certificate segura-tls', lines: ['certificate.cert-manager.io/segura-tls condition met', 'creado por el Ingress: Ingress/aurora-web'] },
    },
    {
      caption: 'HTTPS confiando en la CA interna.',
      files: [f('terminal.sh', 'curl --cacert ca.crt --resolve "segura.aurora.localhost:443:$entrada" https://segura.aurora.localhost/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['Name: web-segura', 'X-Forwarded-Proto: https'] },
    },
    {
      caption: 'Error típico: un cliente que no conoce la CA.',
      files: [f('terminal.sh', 'curl -sS --resolve "segura.aurora.localhost:443:$entrada" https://segura.aurora.localhost/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['curl: (60) SSL certificate problem: unable to get local issuer certificate'] },
    },
  ],
};

export const KM11_GATEWAY_TLS: LiveCodeConfig = {
  title: 'Kubernetes: TLS en un Gateway y renovación',
  steps: [
    {
      caption: 'Un listener HTTPS en el Gateway con el Secret del certificado.',
      files: [f('gateway.yaml', '  listeners:', '    - name: https', '      protocol: HTTPS', '      port: 8443', '      hostname: tienda.aurora.localhost', '      tls:', '        mode: Terminate', '        certificateRefs: [{name: tienda-tls}]')],
      active: 'gateway.yaml',
      output: { cmd: 'curl --cacert ca.crt https://tienda.aurora.localhost/', lines: ['Name: web-segura', 'X-Forwarded-Proto: https'] },
    },
    {
      caption: 'Sin el Secret, cert-manager reemite el certificado y el sitio sigue.',
      files: [f('terminal.sh', 'kubectl delete secret tienda-tls', 'kubectl wait --for=condition=Ready certificate/tienda')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['certificado reemitido: distinto del anterior', 'revisión del certificado: 2', 'HTTPS: 200 · TLS verificado: 0'] },
    },
    {
      caption: 'Error típico: el listener apunta a un Secret que no existe.',
      files: [f('gateway.yaml', '        certificateRefs: [{name: no-existe-tls}]')],
      active: 'gateway.yaml',
      output: { cmd: 'kubectl get gateway aurora-segura -o jsonpath=…listeners', lines: ['ResolvedRefs=False/InvalidCertificateRef Programmed=False/Invalid'] },
    },
  ],
};
