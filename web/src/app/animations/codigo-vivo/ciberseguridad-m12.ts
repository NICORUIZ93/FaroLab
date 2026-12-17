import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 12 de Ciberseguridad (Blue Team): caza de ataques en logs de autenticación.
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso; logs de laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER12_LOGS: LiveCodeConfig = {
  title: 'Ciberseguridad (Blue Team): detectar fuerza bruta en los logs',
  steps: [
    {
      caption: 'Leer el log a ojo no escala: entre cientos de líneas no ves que una misma IP acumula intentos fallidos de SSH.',
      files: [f('auth_sample.log', 'Dec 06 09:01:01 srv sshd[101]: Failed password for root from 203.0.113.77', 'Dec 06 09:01:02 srv sshd[102]: Failed password for root from 203.0.113.77', '... (y varios más de la misma IP)', 'Dec 06 09:01:12 srv sshd[106]: Accepted publickey for devops from 10.0.0.12')],
      active: 'auth_sample.log',
      output: { cmd: 'cat logs/auth_sample.log | wc -l', lines: ['6', '(¿cuál IP está atacando? a ojo no es obvio)'] },
    },
    {
      caption: 'Un contador por IP con umbral revela el patrón al instante: 5 fallos desde la misma dirección es fuerza bruta, no un olvido de contraseña.',
      files: [f('cazar_logs_soc.py', 'import re', 'from collections import Counter', '', 'umbral = 5', 'ip_re = re.compile(r"Failed password .* from ([0-9.]+)")', 'conteo = Counter()', 'for linea in open("logs/auth_sample.log"):', '    m = ip_re.search(linea)', '    if m: conteo[m.group(1)] += 1', 'for ip, n in conteo.items():', '    if n >= umbral:', '        print(f"[ALERTA fuerza bruta] {ip} -> {n} intentos fallidos")')],
      active: 'cazar_logs_soc.py',
      output: { cmd: 'python3 src/cazar_logs_soc.py', lines: ['[ALERTA fuerza bruta] 203.0.113.77 -> 5 intentos fallidos'] },
    },
  ],
};
