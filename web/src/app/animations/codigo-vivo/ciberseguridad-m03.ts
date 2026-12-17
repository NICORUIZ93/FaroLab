import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 3 de Ciberseguridad: automatizar auditorías (comprobador de puertos + auditor de cabeceras) en Python.
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso, todo contra 127.0.0.1.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER3_AUDIT: LiveCodeConfig = {
  title: 'Ciberseguridad: auditar puertos y cabeceras de forma automática',
  steps: [
    {
      caption: 'Revisar puerto por puerto y cabecera por cabecera a mano no escala. Un script repite la auditoría igual en 1 o en 100 servicios.',
      files: [f('port_and_header_audit.py', 'import socket', '', 'def check_port(host, port):', '    with socket.socket() as s:', '        s.settimeout(0.3)', '        return s.connect_ex((host, port)) == 0')],
      active: 'port_and_header_audit.py',
      output: { cmd: 'python3 src/port_and_header_audit.py', lines: ['Puerto 54321: ABIERTO', 'Puerto 54322: CERRADO'] },
    },
    {
      caption: 'El mismo script comprueba las cabeceras de seguridad requeridas y marca las que faltan: un hallazgo listo para el informe.',
      files: [f('port_and_header_audit.py', 'requeridas = ["Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options"]', 'for h in requeridas:', '    print(f"[{\'OK\' if h in resp.headers else \'FALTA\'}] {h}")')],
      active: 'port_and_header_audit.py',
      output: {
        cmd: 'python3 src/port_and_header_audit.py',
        lines: ['[OK] X-Content-Type-Options', '[FALTA] Strict-Transport-Security', '[FALTA] X-Frame-Options'],
      },
    },
  ],
};
