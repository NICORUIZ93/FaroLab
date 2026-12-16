import { LiveCodeConfig } from './codigo-vivo-model';

export const CIBER6_HUELLA: LiveCodeConfig = {
  title: 'Huella tecnológica: la versión que el servidor regala',
  steps: [
    {
      caption: 'Un servidor anuncia su versión en las cabeceras Server y X-Powered-By: con eso un atacante ya sabe qué fallos buscar.',
      files: [{ name: 'servidor.py', code: 'class Fuga(http.server.BaseHTTPRequestHandler):\n    server_version = "DemoHTTP/1.4.2"\n    def do_GET(self):\n        self.send_response(200)\n        self.send_header("X-Powered-By", "PHP/7.2.0")\n        self.end_headers()' }],
      active: 'servidor.py',
      output: { cmd: 'python3 servidor.py', lines: ['Server: DemoHTTP/1.4.2', 'X-Powered-By: PHP/7.2.0'] },
    },
    {
      caption: 'Un servidor endurecido no anuncia versiones, así que el mismo auditor reporta cero fugas.',
      files: [{ name: 'servidor_seguro.py', code: 'class Discreto(http.server.BaseHTTPRequestHandler):\n    server_version = ""\n    def version_string(self): return "servidor"' }],
      active: 'servidor_seguro.py',
      output: { cmd: 'python3 servidor_seguro.py', lines: ['total de fugas: 0'] },
    },
  ],
};

export const CIBER6_DNS: LiveCodeConfig = {
  title: 'DNS: detectar un dominio suplantable por correo',
  steps: [
    {
      caption: 'La zona tiene SPF pero no DMARC: el auditor marca el dominio como suplantable por correo. Es un hallazgo real.',
      files: [{ name: 'zona-ejemplo.txt', code: '@       TXT     v=spf1 include:_spf.ejemplo.com -all' }],
      active: 'zona-ejemplo.txt',
      output: { cmd: 'python3 dns_audit.py', lines: ['SPF: presente', '[HALLAZGO] DMARC ausente -> el dominio es suplantable por correo'] },
    },
    {
      caption: 'Al añadir el registro DMARC, el mismo auditor ya no reporta el hallazgo: el dominio deja de ser suplantable.',
      files: [{ name: 'zona-ejemplo.txt', code: '_dmarc  TXT     v=DMARC1; p=quarantine; rua=mailto:dmarc@ejemplo.com' }],
      active: 'zona-ejemplo.txt',
      output: { cmd: 'python3 dns_audit.py', lines: ['SPF: presente', 'DMARC: presente'] },
    },
  ],
};

export const CIBER6_SUPERFICIE: LiveCodeConfig = {
  title: 'Mapa de superficie: la ruta sensible que quedó abierta',
  steps: [
    {
      caption: 'El rastreador recorre una lista de rutas y anota el código de cada una: así se ve qué existe y qué está protegido.',
      files: [{ name: 'rutas.py', code: 'RUTAS = {"/": 200, "/login": 200, "/backup": 200, "/admin": 403}\nLISTA = ["/", "/login", "/backup", "/admin", "/secreto"]' }],
      active: 'rutas.py',
      output: { cmd: 'python3 rutas.py', lines: ['200 /', '200 /backup', '403 /admin', '404 /secreto'] },
    },
    {
      caption: 'El inventario marca /backup como ruta sensible expuesta: ese es el primer objetivo a cerrar.',
      files: [{ name: 'inventario.py', code: 'SENSIBLES = {"/backup", "/admin", "/.git", "/config"}\nif probar(puerto, ruta) == 200 and ruta in SENSIBLES:\n    hallazgos += 1' }],
      active: 'inventario.py',
      output: { cmd: 'python3 inventario.py', lines: ['activo: /backup (200)  <- SENSIBLE EXPUESTA', 'rutas sensibles expuestas: 1'] },
    },
  ],
};
