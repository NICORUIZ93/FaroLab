import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 13 de Ciberseguridad (Blue Team): correlación tipo SIEM y mapeo a MITRE ATT&CK.
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso; eventos de laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER13_SIEM: LiveCodeConfig = {
  title: 'Ciberseguridad (Blue Team): correlacionar eventos y mapearlos a MITRE',
  steps: [
    {
      caption: 'Eventos sueltos parecen ruido: un 404, un 500 raro, un proceso nuevo. Por separado nadie los atiende.',
      files: [f('correlador_siem.py', 'eventos = [', '  {"src": "198.51.100.42", "tipo": "http_404", "ruta": "/.env"},', '  {"src": "198.51.100.42", "tipo": "http_500", "ruta": "/api/ping?host=127.0.0.1;id"},', '  {"src": "198.51.100.42", "tipo": "proc_spawn", "cmd": "www-data -> /bin/sh"},', ']')],
      active: 'correlador_siem.py',
      output: { cmd: 'python3 src/correlador_siem.py', lines: ['(3 eventos sueltos, ninguno alarmante por sí solo)'] },
    },
    {
      caption: 'Reglas que mapean cada evento a una técnica MITRE ATT&CK convierten el ruido en una cadena de ataque clara; 3 alertas de una misma IP = incidente.',
      files: [f('correlador_siem.py', 'reglas = [', '  ("T1595", "Enumeración de archivos sensibles", lambda e: ".env" in e.get("ruta","")),', '  ("T1190", "Posible inyección en app pública", lambda e: ";" in e.get("ruta","")),', '  ("T1059", "Webserver invocando shell", lambda e: "/bin/sh" in e.get("cmd","")),', ']')],
      active: 'correlador_siem.py',
      output: {
        cmd: 'python3 src/correlador_siem.py',
        lines: [
          '[SIEM ALERTA] T1595 | IP=198.51.100.42 | Enumeración de archivos sensibles',
          '[SIEM ALERTA] T1190 | IP=198.51.100.42 | Posible inyección en app pública',
          '[SIEM ALERTA] T1059 | IP=198.51.100.42 | Webserver invocando shell',
          '>> 3 alertas de la misma IP: incidente a escalar',
        ],
      },
    },
  ],
};
