import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 14 de Ciberseguridad (Blue Team): hardening SSH y auditoría de línea base.
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER14_HARDENING: LiveCodeConfig = {
  title: 'Ciberseguridad (Blue Team): auditar la línea base de hardening SSH',
  steps: [
    {
      caption: 'Config insegura: root entra por SSH y se permite contraseña. Es la puerta que la fuerza bruta del módulo 12 intentaba abrir.',
      files: [f('sshd_config.demo', 'PermitRootLogin yes', 'PasswordAuthentication yes', 'MaxAuthTries 10')],
      active: 'sshd_config.demo',
      output: {
        cmd: 'python3 src/audit_hardening_ssh.py',
        lines: ['[FAIL] PermitRootLogin = yes (esperado: no)', '[FAIL] PasswordAuthentication = yes (esperado: no)', 'Puntuación de línea base SSH: 25/100'],
      },
    },
    {
      caption: 'Config endurecida: sin root, sin contraseña (solo llave) y pocos intentos. El auditor da 100/100 contra la línea base esperada.',
      files: [f('sshd_config.demo', 'PermitRootLogin no', 'PasswordAuthentication no', 'PubkeyAuthentication yes', 'MaxAuthTries 3')],
      active: 'sshd_config.demo',
      output: {
        cmd: 'python3 src/audit_hardening_ssh.py',
        lines: [
          '[PASS] PermitRootLogin = no (esperado: no)',
          '[PASS] PasswordAuthentication = no (esperado: no)',
          '[PASS] PubkeyAuthentication = yes (esperado: yes)',
          '[PASS] MaxAuthTries = 3 (esperado: 3)',
          'Puntuación de línea base SSH: 100/100',
        ],
      },
    },
  ],
};
