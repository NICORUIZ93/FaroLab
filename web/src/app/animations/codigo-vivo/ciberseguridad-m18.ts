import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 18 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER18_VOLATIL: LiveCodeConfig = {
  title: 'Evidencia volátil: lo que se pierde al reiniciar',
  steps: [
    {
      caption: 'Error típico: reiniciar primero. El programa oculto desaparece y ya no se puede recuperar.',
      files: [f('terminal', 'docker compose restart servidor', 'bash /conf/recolectar.sh')],
      active: 'terminal',
      output: { cmd: 'apariciones tras reiniciar', lines: ['(deleted) 0', 'soporte2 1', 'actualizador 2'] },
    },
    {
      caption: 'Recolectando antes: un programa que se borró del disco sigue en ejecución.',
      files: [f('recolectar.sh', 'for p in /proc/[0-9]*; do', '  destino=$(readlink "$p/exe")', '  case "$destino" in *\'(deleted)\') echo "$destino";; esac', 'done')],
      active: 'recolectar.sh',
      output: { cmd: 'programas borrados en ejecución', lines: ['pid 18 -> /tmp/.sesion-x (deleted)'] },
    },
    {
      caption: 'El kernel conserva el archivo mientras el proceso viva: se copia entero y se identifica por su huella.',
      files: [f('terminal', 'cat /proc/$pid/exe > programa.bin', 'sha256sum programa.bin /usr/bin/sleep')],
      active: 'terminal',
      output: { cmd: 'comparación de huellas', lines: ['es una copia exacta de /usr/bin/sleep'] },
    },
  ],
};

export const CIBER18_CUSTODIA: LiveCodeConfig = {
  title: 'Custodia: la huella detecta, la firma demuestra',
  steps: [
    {
      caption: 'Alguien cambia una letra de la evidencia: la huella lo detecta.',
      files: [f('terminal', 'sed \'s/soporte2/soporte3/\' volatil.txt')],
      active: 'terminal',
      output: { cmd: 'verificar.sh', lines: ['firma: válida', 'ALTERADA: volatil.txt'] },
    },
    {
      caption: 'Rehace el manifiesto para taparlo. Solo con huellas, el engaño pasaría.',
      files: [f('terminal', 'python3 custodia.py crear evidencia')],
      active: 'terminal',
      output: { cmd: 'verificar.sh', lines: ['firma: NO VÁLIDA', 'íntegras: 2 evidencias'] },
    },
    {
      caption: 'Con el original restaurado y firmado, las dos comprobaciones coinciden.',
      files: [f('firmar.sh', 'ssh-keygen -Y sign -f ~/.ssh/analista \\', '  -n evidencia manifiesto.json')],
      active: 'firmar.sh',
      output: { cmd: 'verificar.sh', lines: ['firma: válida', 'íntegras: 2 evidencias'] },
    },
  ],
};

export const CIBER18_DISCO: LiveCodeConfig = {
  title: 'Disco: borrar no es destruir',
  steps: [
    {
      caption: 'Un usuario ve dos archivos en la memoria USB.',
      files: [f('terminal', 'mdir -b -i evidencia/usb.dd ::')],
      active: 'terminal',
      output: { cmd: 'vista normal', lines: ['::/notas.txt', '::/turnos.txt'] },
    },
    {
      caption: 'El análisis lee la estructura del disco y encuentra un tercero, borrado (el asterisco).',
      files: [f('terminal', 'fls -r evidencia/usb.dd')],
      active: 'terminal',
      output: { cmd: 'vista forense', lines: ['r/r 4: notas.txt', 'r/r * 5: _lientes.csv', 'r/r 6: turnos.txt'] },
    },
    {
      caption: 'Se extrae por su número y vuelve completo, mientras nada haya ocupado ese espacio.',
      files: [f('terminal', 'icat -r evidencia/usb.dd 5')],
      active: 'terminal',
      output: { cmd: 'contenido recuperado', lines: ['nombre,correo', 'Cliente Uno,uno@aurora.example'] },
    },
    {
      caption: 'Si la memoria se sigue usando, un archivo nuevo ocupa el espacio y el contenido se pierde.',
      files: [f('terminal', 'mcopy -i usada.dd /tmp/g ::grande.bin', 'icat -r usada.dd 5')],
      active: 'terminal',
      output: { cmd: 'contenido recuperado', lines: ['XXXXXXXXXXXXXXXXXXXXXXXX…'] },
    },
  ],
};

export const CIBER18_CIERRE: LiveCodeConfig = {
  title: 'Cerrar bien: limpiar a medias o reconstruir',
  steps: [
    {
      caption: 'Terminar solo el programa parece suficiente, pero la cuenta y la tarea siguen ahí.',
      files: [f('terminal', 'pkill -f \'^/tmp/.sesion-x\'')],
      active: 'terminal',
      output: { cmd: 'señales que quedan', lines: ['(deleted) 0', 'soporte2 1', 'actualizador 2'] },
    },
    {
      caption: 'Comparar con el original lista todo lo que cambió, lo hayas visto o no.',
      files: [f('terminal', 'docker diff aurora-incidente-servidor-1')],
      active: 'terminal',
      output: { cmd: 'cambios', lines: ['A /etc/cron.d/actualizador', 'A /home/soporte2', 'C /etc/passwd'] },
    },
    {
      caption: 'Reconstruir desde una fuente limpia y repetir la misma recolección demuestra que volvió sano.',
      files: [f('terminal', 'docker compose up -d --force-recreate servidor')],
      active: 'terminal',
      output: { cmd: 'antes y después', lines: ['(deleted): antes 1, después 0', 'soporte2: antes 1, después 0', 'actualizador: antes 2, después 0'] },
    },
  ],
};
