import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 15 de Docker: proxy inverso, balanceo y TLS. Probado el 15 dic 2026 con Docker Engine 29.10.1,
// Nginx 1.30 y OpenSSL 3.5.10: salidas reales.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

const cabeceras = [
  '        proxy_set_header Host              $host;',
  '        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;',
  '        proxy_set_header X-Forwarded-Proto $scheme;',
];

export const DK15_PROXY: LiveCodeConfig = {
  title: 'Docker: Nginx como proxy inverso',
  steps: [
    {
      caption: 'Nginx reenvía al servicio api y le pasa los datos del cliente en cabeceras.',
      files: [f('nginx/default.conf', 'server {', '    listen 80;', '    location / {', '        proxy_pass http://api:3000;', ...cabeceras, '    }', '}')],
      active: 'nginx/default.conf',
      output: { cmd: 'curl -s localhost:8080/hola', lines: ['{"servidor":"46d476ffcf92","ruta":"/hola","ipCliente":"172.19.0.1","protocolo":"http"}'] },
    },
    {
      caption: 'La API no publica puertos: desde fuera solo existe el proxy.',
      files: [f('compose.yaml', 'services:', '  api:', '    build: ./api', '    # Sin ports', '  proxy:', '    image: nginx:1.30-alpine', '    ports:', '      - "8080:80"')],
      active: 'compose.yaml',
      output: { cmd: 'curl -s --max-time 2 localhost:3000/hola || echo "puerto 3000: sin respuesta (curl $?)"', lines: ['puerto 3000: sin respuesta (curl 7)'] },
    },
    {
      caption: 'Error típico: sin proxy_set_header la API ve la IP del proxy y no sabe el protocolo.',
      files: [f('nginx/default.conf', 'server { listen 80; location / { proxy_pass http://api:3000; } }')],
      active: 'nginx/default.conf',
      output: { cmd: 'curl -s localhost:8080/x', lines: ['{"servidor":"88ac9cdc7cd1","ruta":"/x","ipCliente":"172.19.0.3","protocolo":"directo"}'] },
    },
  ],
};

export const DK15_BALANCEO: LiveCodeConfig = {
  title: 'Docker: balanceo entre réplicas con upstream y resolve',
  steps: [
    {
      caption: 'Error típico: escalar con el proxy en marcha. Tres réplicas, pero todo va a una.',
      files: [f('terminal.sh', 'docker compose up -d --scale api=3', "for i in $(seq 6); do curl -s localhost:8080/ | grep -o '\"servidor\":\"[^\"]*\"'; done | sort -u | wc -l")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['1'] },
    },
    {
      caption: 'upstream con resolve: la lista de réplicas se actualiza y el reparto es por turnos.',
      files: [f('nginx/default.conf', 'resolver 127.0.0.11 valid=5s;', 'upstream api {', '    zone api 64k;', '    server api:3000 resolve;', '}', 'server {', '    listen 80;', '    location / {', '        proxy_pass http://api;', '        proxy_connect_timeout 2s;', ...cabeceras, '    }', '}')],
      active: 'nginx/default.conf',
      output: { cmd: 'seis peticiones, agrupadas por servidor', lines: ['2 peticiones', '2 peticiones', '2 peticiones'] },
    },
    {
      caption: 'Una réplica cae: proxy_connect_timeout 2s la descarta y las seis responden 200.',
      files: [f('terminal.sh', 'docker stop aurora-proxy-api-2', "for i in $(seq 6); do curl -s -o /dev/null -w '%{http_code}\\n' localhost:8080/; done | sort | uniq -c")],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['      6 200'] },
    },
  ],
};

export const DK15_TLS: LiveCodeConfig = {
  title: 'Docker: HTTPS con una CA propia',
  steps: [
    {
      caption: 'Tu CA firma el certificado del servidor con sus nombres en el SAN.',
      files: [f('terminal.sh', 'ossl="docker run --rm -v $PWD:/certs -w /certs alpine/openssl:3.5.10"', '$ossl req -x509 -newkey rsa:3072 -nodes -days 365 -keyout ca.key -out ca.crt -subj "/CN=Aurora CA de laboratorio"', '$ossl req -newkey rsa:2048 -nodes -keyout aurora.key -out aurora.csr -subj "/CN=aurora.localhost"', "printf 'subjectAltName=DNS:aurora.localhost,DNS:localhost\\n' > san.ext", '$ossl x509 -req -in aurora.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 90 -extfile san.ext -out aurora.crt', '$ossl x509 -in aurora.crt -noout -subject -issuer -ext subjectAltName')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['subject=CN=aurora.localhost', 'issuer=CN=Aurora CA de laboratorio', 'X509v3 Subject Alternative Name: ', '    DNS:aurora.localhost, DNS:localhost'] },
    },
    {
      caption: 'Nginx con TLS 1.2/1.3, redirección 301 desde HTTP y HSTS.',
      files: [f('nginx/default.conf', 'server {', '    listen 80;', '    return 301 https://$host:8443$request_uri;', '}', 'server {', '    listen 443 ssl;', '    http2 on;', '    ssl_certificate     /etc/nginx/certs/aurora.crt;', '    ssl_certificate_key /etc/nginx/certs/aurora.key;', '    ssl_protocols       TLSv1.2 TLSv1.3;', '    add_header Strict-Transport-Security "max-age=31536000" always;', '    location / { proxy_pass http://api; }', '}')],
      active: 'nginx/default.conf',
      output: { cmd: 'curl --cacert certs/ca.crt https://localhost:8443/seguro; curl http://localhost:8080/seguro', lines: ['"protocolo":"https"', '301 → https://localhost:8443/seguro', 'HTTP/2 200 ', 'strict-transport-security: max-age=31536000'] },
    },
    {
      caption: 'Error típico: un cliente que no conoce tu CA rechaza el certificado.',
      files: [f('terminal.sh', 'curl -sS https://localhost:8443/')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['curl: (60) SSL certificate problem: unable to get local issuer certificate'] },
    },
  ],
};

export const DK15_ENDURECER: LiveCodeConfig = {
  title: 'Docker: límite de peticiones, gzip y cabeceras de seguridad',
  steps: [
    {
      caption: 'limit_req: 1 petición por segundo y ráfagas de 5. De diez seguidas, seis pasan.',
      files: [f('nginx/default.conf', 'limit_req_zone $binary_remote_addr zone=por_ip:10m rate=1r/s;', 'limit_req_status 429;', '...', '    location / {', '        limit_req zone=por_ip burst=5 nodelay;', '        proxy_pass http://api;', '    }')],
      active: 'nginx/default.conf',
      output: { cmd: "for i in $(seq 10); do curl -s -o /dev/null -w '%{http_code}\\n' --cacert certs/ca.crt https://localhost:8443/; done | sort | uniq -c", lines: ['      6 200', '      4 429'] },
    },
    {
      caption: 'gzip_types application/json: el JSON de 2183 bytes viaja en 360.',
      files: [f('nginx/default.conf', 'gzip on;', 'gzip_types application/json text/css application/javascript;', 'gzip_min_length 1024;')],
      active: 'nginx/default.conf',
      output: { cmd: 'curl con y sin Accept-Encoding: gzip', lines: ['sin comprimir: 2183 bytes', 'con gzip: 360 bytes'] },
    },
    {
      caption: 'server_tokens off y cabeceras de seguridad en cada respuesta.',
      files: [f('nginx/default.conf', 'server_tokens off;', 'add_header X-Content-Type-Options "nosniff" always;', 'add_header X-Frame-Options      "DENY" always;')],
      active: 'nginx/default.conf',
      output: { cmd: "curl -sI --cacert certs/ca.crt -H 'Accept-Encoding: gzip' https://localhost:8443/productos", lines: ['server: nginx', 'x-content-type-options: nosniff', 'x-frame-options: DENY', 'content-encoding: gzip'] },
    },
  ],
};
