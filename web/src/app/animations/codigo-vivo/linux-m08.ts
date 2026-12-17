import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 8 de Linux: scripting Bash profesional (modo estricto, funciones + trap, códigos de salida).
// Scripts del proyecto ~/labs/linux/aurora-sys del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const LX08_ESTRICTO: LiveCodeConfig = {
  title: 'Linux: modo estricto (set -euo pipefail) y comillas seguras',
  steps: [
    {
      caption: 'Error típico: sin modo estricto, una variable mal escrita se expande a vacío y el script sigue como si nada, con datos equivocados.',
      files: [f('terminal.sh', 'archivo="datos/productos.csv"', '# typo: $archvo (no existe) -> cadena vacía', 'wc -l < $archvo')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['0', '(leyó de la nada por el typo, y no avisó)'] },
    },
    {
      caption: '`set -euo pipefail` corta ante el primer error, variable sin definir o fallo en un pipe. El script valida el archivo y cuenta bien.',
      files: [f('17_reporte_aurora.sh', '#!/usr/bin/env bash', 'set -euo pipefail', '', 'archivo="${1:-datos/productos.csv}"', 'if [[ ! -f "$archivo" ]]; then', '  echo "Error: no existe $archivo" >&2', '  exit 1', 'fi', 'total=$(( $(wc -l < "$archivo") - 1 ))', 'echo "Archivo validado: $archivo ($total productos)"')],
      active: '17_reporte_aurora.sh',
      output: { cmd: 'bash scripts/17_reporte_aurora.sh', lines: ['Archivo validado: datos/productos.csv (4 productos)'] },
    },
  ],
};

export const LX08_TRAP: LiveCodeConfig = {
  title: 'Linux: funciones reutilizables y limpieza automática con trap',
  steps: [
    {
      caption: 'Error típico: crear un archivo temporal y olvidar borrarlo. Si el script falla a mitad, el temporal queda basura en el disco.',
      files: [f('terminal.sh', 'tmp=$(mktemp)', 'echo "trabajo" > "$tmp"', '# el script muere aquí y $tmp nunca se borra')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['/tmp/tmp.a1B2c3 quedó huérfano'] },
    },
    {
      caption: '`trap \'...\' EXIT` garantiza la limpieza pase lo que pase; la función `contar_errores` reutiliza la lógica. Encuentra 2 errores en el log.',
      files: [f('18_funciones_trap.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'tmp=$(mktemp)', "trap 'rm -f \"$tmp\"' EXIT", '', 'contar_errores() {', '  local archivo="$1"', '  grep -c "ERROR" "$archivo" || true', '}', '', 'n=$(contar_errores "logs/aurora.log")', 'echo "errores=$n" > "$tmp"', 'cat "$tmp"')],
      active: '18_funciones_trap.sh',
      output: { cmd: 'bash scripts/18_funciones_trap.sh', lines: ['errores=2'] },
    },
  ],
};

export const LX08_SALIDA: LiveCodeConfig = {
  title: 'Linux: códigos de salida claros para encadenar scripts',
  steps: [
    {
      caption: 'Error típico: un script que "termina bien" (código 0) aunque el archivo faltaba. Quien lo encadena después cree que todo salió bien.',
      files: [f('terminal.sh', 'cat datos/falta.csv', 'echo "listo"  # se imprime igual', 'echo "codigo: $?"')],
      active: 'terminal.sh',
      output: { cmd: 'bash terminal.sh', lines: ['cat: datos/falta.csv: No such file or directory', 'listo', 'codigo: 0'] },
    },
    {
      caption: 'Una función que devuelve `return 1` ante un archivo vacío o ausente deja un código honesto; con el archivo real, termina en 0.',
      files: [f('19_codigos_salida.sh', '#!/usr/bin/env bash', 'set -euo pipefail', 'verificar_archivo() {', '  [[ -s "$1" ]] || { echo "Archivo vacio o faltante: $1" >&2; return 1; }', '}', 'verificar_archivo "datos/productos.csv"', 'echo "Verificacion terminada con codigo 0"')],
      active: '19_codigos_salida.sh',
      output: { cmd: 'bash scripts/19_codigos_salida.sh', lines: ['Verificacion terminada con codigo 0'] },
    },
  ],
};
