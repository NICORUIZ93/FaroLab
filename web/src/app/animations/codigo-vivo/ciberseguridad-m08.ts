import { LiveCodeConfig } from './codigo-vivo-model';

export const CIBER8_CVSS: LiveCodeConfig = {
  title: 'CVSS: de dónde sale la nota de severidad',
  steps: [
    {
      caption: 'Un fallo explotable por red, sin privilegios ni interacción y con impacto total recibe la nota más alta de la franja crítica.',
      files: [{ name: 'cvss.py', code: 'explot = 8.22 * AV * AC * pr * UI\niss = 1 - (1-C) * (1-I) * (1-A)\nimpacto = 6.42 * iss  # alcance sin cambiar' }],
      active: 'cvss.py',
      output: { cmd: 'python3 cvss.py AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H', lines: ['AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H -> 9.8'] },
    },
    {
      caption: 'Si las tres métricas de impacto son N, nada se pierde: la nota baja a 0.0 por fácil que sea el ataque.',
      files: [{ name: 'cvss.py', code: 'if impacto <= 0:\n    return 0.0' }],
      active: 'cvss.py',
      output: { cmd: 'python3 cvss.py AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N', lines: ['AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N -> 0.0'] },
    },
  ],
};

export const CIBER8_PRIORIDAD: LiveCodeConfig = {
  title: 'Priorizar por riesgo efectivo, no solo por la nota',
  steps: [
    {
      caption: 'Se ordena primero por exposición y luego por CVSS: la exposición a Internet pesa más que medio punto de severidad.',
      files: [{ name: 'triaje.py', code: 'sorted(hallazgos, key=lambda x: (x["expuesto"], x["cvss"]), reverse=True)' }],
      active: 'triaje.py',
      output: { cmd: 'python3 triaje.py', lines: ['H-01 | CRITICA  9.8 | INTERNET | Command Injection en /api/ping', 'H-03 | ALTA     7.5 | INTERNET | Robo de sesión por cookie sin flags', 'H-02 | CRITICA  9.1 | INTERNO  | Puerto MySQL abierto solo en LAN'] },
    },
  ],
};

export const CIBER8_CVE: LiveCodeConfig = {
  title: 'Cruzar versiones con la base de CVE sin falsos positivos',
  steps: [
    {
      caption: 'La versión 1.18.0 cae dentro del rango del CVE, así que se marca como candidata a validar en el changelog.',
      files: [{ name: 'cruzar.py', code: 'def afecta(version, desde, hasta):\n    return tupla(desde) <= tupla(version) < tupla(hasta)' }],
      active: 'cruzar.py',
      output: { cmd: 'python3 cruzar.py nginx 1.18.0', lines: ['CVE-2021-23017 (CVSS 7.7) afecta a nginx 1.18.0 -> VALIDAR en changelog'] },
    },
    {
      caption: 'Comparar como texto haría que 1.9.0 saliera mayor que 1.18.0 y el rango fallara; como tupla de números, el orden es correcto.',
      files: [{ name: 'tupla', code: "tupla('1.18.0') -> (1, 18, 0)" }],
      active: 'tupla',
      output: { cmd: 'comparar 1.9.0 con 1.18.0', lines: ['como texto: False', 'como numeros: True'] },
    },
  ],
};
