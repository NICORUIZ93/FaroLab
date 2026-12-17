import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 2 de Ciberseguridad: la web por dentro (HTTP, cabeceras de seguridad, cookies).
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso. Servidor local de laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER2_HTTP: LiveCodeConfig = {
  title: 'Ciberseguridad: una respuesta HTTP con cabeceras de seguridad',
  steps: [
    {
      caption: 'Problema: una respuesta sin cabeceras de seguridad deja la cookie expuesta a robo (sin HttpOnly) y permite sniffing de tipo de contenido.',
      files: [f('mini_http_lab.py', 'self.send_response(200)', 'self.send_header("Content-Type", "application/json")', 'self.send_header("Set-Cookie", "sid=abc123")  # sin HttpOnly/Secure')],
      active: 'mini_http_lab.py',
      output: {
        cmd: 'curl -i http://127.0.0.1:8000/',
        lines: ['HTTP/1.0 200 OK', 'Content-Type: application/json', 'Set-Cookie: sid=abc123', '(cookie legible por JavaScript y enviable por HTTP plano)'],
      },
    },
    {
      caption: '`X-Content-Type-Options: nosniff` y la cookie con `HttpOnly; Secure; SameSite=Strict` cierran esos huecos. Mismo servicio, respuesta endurecida.',
      files: [f('mini_http_lab.py', 'self.send_response(200)', 'self.send_header("Content-Type", "application/json")', 'self.send_header("X-Content-Type-Options", "nosniff")', 'self.send_header("Set-Cookie", "sid=abc123; HttpOnly; Secure; SameSite=Strict")')],
      active: 'mini_http_lab.py',
      output: {
        cmd: 'curl -i http://127.0.0.1:8000/',
        lines: ['HTTP/1.0 200 OK', 'Content-Type: application/json', 'X-Content-Type-Options: nosniff', 'Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Strict'],
      },
    },
  ],
};

export const CIBER2_HEADERS: LiveCodeConfig = {
  title: 'Ciberseguridad: auditar cabeceras de seguridad con curl -I',
  steps: [
    {
      caption: 'Blue Team: `curl -I` pide solo las cabeceras. Aquí faltan las de seguridad clave; es un hallazgo para el informe.',
      files: [f('terminal.sh', 'curl -sI http://127.0.0.1:8000/ | grep -iE "x-frame|x-content|strict-transport" || echo "Sin cabeceras de seguridad"')],
      active: 'terminal.sh',
      output: { cmd: 'curl -sI … | grep …', lines: ['Sin cabeceras de seguridad'] },
    },
    {
      caption: 'Tras endurecer el servidor, las tres cabeceras aparecen: clickjacking, sniffing y downgrade a HTTP quedan mitigados.',
      files: [f('terminal.sh', 'curl -sI http://127.0.0.1:8000/ | grep -iE "x-frame|x-content|strict-transport"')],
      active: 'terminal.sh',
      output: {
        cmd: 'curl -sI … | grep …',
        lines: ['X-Frame-Options: DENY', 'X-Content-Type-Options: nosniff', 'Strict-Transport-Security: max-age=63072000'],
      },
    },
  ],
};
