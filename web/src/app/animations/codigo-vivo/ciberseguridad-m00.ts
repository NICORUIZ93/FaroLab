import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 0 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER0_ENTORNO: LiveCodeConfig = {
  title: 'Laboratorio: instalado no es lo mismo que funcionando',
  steps: [
    {
      caption: 'Docker está instalado pero apagado: el revisor lo distingue de una herramienta que falta.',
      files: [f('revisar_entorno.py', 'elif subprocess.run(orden, capture_output=True).returncode != 0:', '    estado = "INSTALADA, PERO NO RESPONDE"')],
      active: 'revisar_entorno.py',
      output: { cmd: 'python3 scripts/revisar_entorno.py', lines: ['docker   INSTALADA, PERO NO RESPONDE', 'Pendientes: 1'] },
    },
    {
      caption: 'Con el motor encendido, todas las herramientas responden.',
      files: [f('terminal', 'python3 scripts/revisar_entorno.py')],
      active: 'terminal',
      output: { cmd: 'python3 scripts/revisar_entorno.py', lines: ['nmap     lista', 'docker   lista', 'Todo listo'] },
    },
    {
      caption: 'Un contenedor es un equipo desechable: lo que creas en uno no existe en el siguiente.',
      files: [f('terminal', 'docker run --rm ubuntu:24.04 touch /archivo-de-prueba', 'docker run --rm ubuntu:24.04 ls /archivo-de-prueba')],
      active: 'terminal',
      output: { cmd: 'segundo contenedor', lines: ['no existe: es un equipo nuevo'] },
    },
  ],
};

export const CIBER0_BYTES: LiveCodeConfig = {
  title: 'Permisos: quién puede leer la clave',
  steps: [
    {
      caption: 'Con 644, cualquier cuenta del equipo lee la clave de ana.',
      files: [f('terminal', 'chmod 644 /tmp/clave.txt', 'su luis -c \'cat /tmp/clave.txt\'')],
      active: 'terminal',
      output: { cmd: 'luis intenta leer', lines: ['clave de ana'] },
    },
    {
      caption: 'Con 600, solo la dueña puede leer y escribir.',
      files: [f('terminal', 'chmod 600 /tmp/clave.txt', 'su luis -c \'cat /tmp/clave.txt\'')],
      active: 'terminal',
      output: { cmd: 'luis intenta leer', lines: ['permiso denegado'] },
    },
    {
      caption: 'A root no lo detienen los permisos. Por eso un servicio no debe ejecutarse como root.',
      files: [f('terminal', 'cat /tmp/clave.txt   # como root')],
      active: 'terminal',
      output: { cmd: 'root intenta leer', lines: ['clave de ana'] },
    },
  ],
};

export const CIBER0_AISLADO: LiveCodeConfig = {
  title: 'Un laboratorio que no puede salir',
  steps: [
    {
      caption: 'En una red normal de Docker, un equipo del laboratorio alcanza internet.',
      files: [f('terminal', 'docker network create --subnet 10.77.0.0/24 aurora-aislada')],
      active: 'terminal',
      output: { cmd: 'python /scripts/salir.py', lines: ['hacia internet: SALE'] },
    },
    {
      caption: 'Con --internal no hay camino hacia afuera, aunque te equivoques de dirección.',
      files: [f('terminal', 'docker network create --internal \\', '  --subnet 10.77.0.0/24 aurora-aislada')],
      active: 'terminal',
      output: { cmd: 'python /scripts/salir.py', lines: ['dentro del laboratorio: HTTP 200', 'hacia internet: bloqueado, Network is unreachable'] },
    },
    {
      caption: 'Y las herramientas consultan el alcance autorizado antes de actuar.',
      files: [f('alcance.json', '"permitido": ["127.0.0.0/8", "10.77.0.0/16"]')],
      active: 'alcance.json',
      output: { cmd: 'python3 scripts/en_alcance.py', lines: ['10.77.0.5: AUTORIZADA', '8.8.8.8: FUERA DE ALCANCE, no continúes'] },
    },
  ],
};
