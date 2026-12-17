import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 4 de Linux: procesos y señales (ps, kill, SIGTERM vs SIGKILL) y diagnóstico de recursos (uptime, df, du).
// Proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX04_PROCESOS: LiveCodeConfig = {
  title: 'Linux: terminar un proceso bien (SIGTERM) y no a lo bruto (SIGKILL)',
  steps: [
    {
      caption: 'Error típico: matar con `kill -9` (SIGKILL). El proceso muere en seco, sin cerrar archivos ni guardar; puede dejar datos a medias.',
      files: [f('terminal.sh', 'sleep 30 &', 'PID=$!', 'kill -9 "$PID"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['[1]+  Killed                  sleep 30', '(SIGKILL: el proceso no tuvo oportunidad de cerrar nada)'] },
    },
    {
      caption: '`kill -TERM` (la señal por defecto) pide salir ordenadamente: el proceso cierra lo que tenga abierto y termina limpio.',
      files: [f('11_proceso_senal.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'sleep 30 &', 'PID=$!', 'ps -p "$PID" -o pid,comm', 'kill -TERM "$PID"', 'wait "$PID" 2>/dev/null || true', 'echo "Proceso $PID detenido limpiamente con SIGTERM"')],
      active: '11_proceso_senal.sh',
      output: { cmd: 'bash scripts/11_proceso_senal.sh', lines: ['  PID COMM', '34812 sleep', 'Proceso 34812 detenido limpiamente con SIGTERM'] },
    },
  ],
};

export const LX04_RECURSOS: LiveCodeConfig = {
  title: 'Linux: diagnóstico rápido de carga, disco y tamaño con uptime, df y du',
  steps: [
    {
      caption: 'Error típico: `df` a secas muestra bloques de 1K, ilegibles. Difícil saber de un vistazo cuánto espacio queda.',
      files: [f('terminal.sh', 'df .')],
      active: 'terminal.sh',
      output: { cmd: 'df .', lines: ['Filesystem     1K-blocks      Used Available Use% Mounted on', '/dev/disk1s1   482797752 125829120 356968632  27% /'] },
    },
    {
      caption: '`uptime` da la carga, `df -h` el disco en formato humano y `du -sh` el tamaño de cada carpeta del proyecto.',
      files: [f('12_diagnostico_recursos.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'uptime', 'df -h . | tail -n 1', 'du -sh datos logs scripts')],
      active: '12_diagnostico_recursos.sh',
      output: {
        cmd: 'bash scripts/12_diagnostico_recursos.sh',
        lines: [
          ' 13:50:02 up 3 days,  2:11,  2 users,  load average: 0.18, 0.21, 0.19',
          '/dev/disk1s1   460Gi  120Gi  340Gi  27% /',
          '12K\tdatos',
          '48K\tlogs',
          '8.0K\tscripts',
        ],
      },
    },
  ],
};
