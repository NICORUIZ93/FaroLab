import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 0 de Ciberseguridad: verificación del laboratorio aislado y fundamentos (bytes, binario, hex, permisos).
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso. Todo en local, sin objetivos de terceros.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER0_ENTORNO: LiveCodeConfig = {
  title: 'Ciberseguridad: verificar las herramientas del laboratorio con Python',
  steps: [
    {
      caption: 'Error típico: empezar a trabajar sin confirmar el entorno. Si falta una herramienta (p. ej. nmap), lo descubres a mitad de un ejercicio.',
      files: [f('check_env.py', 'import shutil', 'tool = "nmap"', 'print("OK" if shutil.which(tool) else f"FALTA {tool}")')],
      active: 'check_env.py',
      output: { cmd: 'python3 check_env.py', lines: ['FALTA nmap'] },
    },
    {
      caption: '`shutil.which` comprueba cada herramienta antes de empezar. Un chequeo de entorno reproducible evita sorpresas en pleno laboratorio.',
      files: [f('check_env.py', 'import shutil, sys, platform', '', 'tools = ["python3", "curl", "nmap", "docker"]', 'print(f"SO: {platform.system()} {platform.release()} | Python {sys.version.split()[0]}")', 'for tool in tools:', '    loc = shutil.which(tool)', '    print(f"  {tool:8s} {\'OK -> \' + loc if loc else \'FALTA\'}")')],
      active: 'check_env.py',
      output: {
        cmd: 'python3 scripts/check_env.py',
        lines: [
          'SO: Linux 6.8.0-45-generic | Python 3.12.3',
          '  python3  OK -> /usr/bin/python3',
          '  curl     OK -> /usr/bin/curl',
          '  nmap     OK -> /usr/bin/nmap',
          '  docker   OK -> /usr/bin/docker',
        ],
      },
    },
  ],
};

export const CIBER0_BYTES: LiveCodeConfig = {
  title: 'Ciberseguridad: de texto a binario/hex y lectura de permisos Linux',
  steps: [
    {
      caption: 'Todo dato es bytes. Ver un carácter como decimal, binario y hexadecimal es la base para leer volcados de memoria, paquetes y hashes.',
      files: [f('bytes_y_permisos.py', 'texto = "SSH"', 'print("Texto -> Decimal -> Binario -> Hex:")', 'for ch in texto:', '    code = ord(ch)', '    print(f"  \'{ch}\' -> {code:3d} -> {code:08b} -> 0x{code:02X}")')],
      active: 'bytes_y_permisos.py',
      output: {
        cmd: 'python3 src/bytes_y_permisos.py',
        lines: [
          'Texto -> Decimal -> Binario -> Hex:',
          "  'S' ->  83 -> 01010011 -> 0x53",
          "  'S' ->  83 -> 01010011 -> 0x53",
          "  'H' ->  72 -> 01001000 -> 0x48",
        ],
      },
    },
    {
      caption: 'Un permiso octal se traduce a rwx por tripleta (dueño, grupo, otros). 600 en un secreto = solo el dueño lee y escribe; nadie más entra.',
      files: [f('bytes_y_permisos.py', 'mapa = {"7":"rwx","6":"rw-","5":"r-x","4":"r--","0":"---"}', 'for octal in ["755", "600"]:', '    u, g, o = [mapa[d] for d in octal]', '    print(f"  {octal} -> {u}{g}{o}")')],
      active: 'bytes_y_permisos.py',
      output: { cmd: 'python3 src/bytes_y_permisos.py', lines: ['  755 -> rwxr-xr-x', '  600 -> rw-------'] },
    },
  ],
};
