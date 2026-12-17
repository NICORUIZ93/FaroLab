import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 12 de Linux: proyecto final — tablero operativo maestro (23_ops_master.sh) y triaje de incidente.
// Integra inventario (awk), errores, backup+checksum y auditoría de permisos del proyecto aurora-sys.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX12_OPSMASTER: LiveCodeConfig = {
  title: 'Linux: tablero operativo maestro que lo verifica todo de una vez',
  steps: [
    {
      caption: 'El problema: revisar inventario, errores, backup y permisos por separado es lento y fácil de olvidar un paso en una operación real.',
      files: [f('terminal.sh', 'bash scripts/07_awk_inventario.sh', '# ...luego recuerdo correr el checksum, luego la auditoría, luego...')],
      active: 'terminal.sh',
      output: { cmd: 'bash scripts/07_awk_inventario.sh', lines: ['Unidades: 85 | Valor total: $2522.70', '(¿y lo demás? fácil saltarse un chequeo)'] },
    },
    {
      caption: 'Un solo script encadena todos los chequeos del curso y termina en verde solo si cada pieza pasó. Esta es la suite operativa completa.',
      files: [f('23_ops_master.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'echo "=== AUDITORIA OPERATIVA TIENDA AURORA SYS ==="', 'bash scripts/07_awk_inventario.sh', 'echo "Errores en logs: $(grep -c "ERROR" logs/aurora.log || true)"', 'bash scripts/13_backup_checksum.sh', 'bash scripts/22_auditoria_permisos.sh', 'echo "=== ESTADO FINAL: TODO EN VERDE ==="')],
      active: '23_ops_master.sh',
      output: {
        cmd: 'bash scripts/23_ops_master.sh',
        lines: [
          '=== AUDITORIA OPERATIVA TIENDA AURORA SYS ===',
          'Unidades: 85 | Valor total: $2522.70',
          'Errores en logs: 2',
          'backups/aurora.tar.gz: OK',
          'Permisos de secretos auditados: OK (sin acceso a grupo/otros)',
          '=== ESTADO FINAL: TODO EN VERDE ===',
        ],
      },
    },
  ],
};

export const LX12_TRIAJE: LiveCodeConfig = {
  title: 'Linux: triaje de incidente en 60 segundos',
  steps: [
    {
      caption: 'Ante una alerta, lo peor es improvisar comando por comando bajo presión. Necesitas una foto del sistema de inmediato.',
      files: [f('terminal.sh', '# ¿errores? ¿disco? ¿carga? ...¿por dónde empiezo?')],
      active: 'terminal.sh',
      output: { cmd: '(sin guion de triaje)', lines: ['(tiempo perdido buscando qué mirar primero)'] },
    },
    {
      caption: 'Un guion de triaje responde las tres preguntas clave de un vistazo: últimos errores, disco disponible y carga del sistema.',
      files: [f('24_triaje_rapido.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'echo "1) Ultimos errores:" && grep "ERROR" logs/aurora.log | tail -n 2', 'echo "2) Disco disponible:" && df -h . | tail -n 1', 'echo "3) Carga del sistema:" && uptime')],
      active: '24_triaje_rapido.sh',
      output: {
        cmd: 'bash scripts/24_triaje_rapido.sh',
        lines: [
          '1) Ultimos errores:',
          '2026-03-01 10:00:05 ERROR POST /api/pagos 503 1502ms timeout',
          '2026-03-01 10:00:09 ERROR POST /api/pagos 500 88ms db_error',
          '2) Disco disponible:',
          '/dev/disk1s1   460Gi  120Gi  340Gi  27% /',
          '3) Carga del sistema:',
          ' 13:59:40 up 3 days,  2:20,  2 users,  load average: 0.20, 0.22, 0.19',
        ],
      },
    },
  ],
};
