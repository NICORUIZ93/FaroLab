import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 3 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER3_INVENTARIO: LiveCodeConfig = {
  title: 'Inventario de puertos que avisa de lo nuevo',
  steps: [
    {
      caption: 'Primero el límite: la herramienta se niega a salir del alcance autorizado.',
      files: [f('inventario.py', 'if not any(ip in red for red in PERMITIDAS):', '    sys.exit(f"{ip} está fuera de tu alcance autorizado")')],
      active: 'inventario.py',
      output: { cmd: 'inventario.py 8.8.8.8 1-10', lines: ['8.8.8.8 está fuera de tu alcance autorizado'] },
    },
    {
      caption: 'Cincuenta intentos a la vez, cada uno con medio segundo como máximo.',
      files: [f('inventario.py', 's.settimeout(limite)', 'return s.connect_ex((equipo, puerto)) == 0')],
      active: 'inventario.py',
      output: { cmd: 'inventario.py 127.0.0.1 8100-8199', lines: ['abiertos: [8131]'] },
    },
    {
      caption: 'Al comparar con la base, un servicio nuevo cambia el código de salida a 1.',
      files: [f('terminal', 'inventario.py 127.0.0.1 8100-8199 \\', '  --comparar informes/base.json')],
      active: 'terminal',
      output: { cmd: 'aparece un servicio', lines: ['nuevos: [8177] · cerrados: []', 'código de salida: 1'] },
    },
  ],
};

export const CIBER3_AUDIT: LiveCodeConfig = {
  title: 'Una cabecera presente puede no proteger',
  steps: [
    {
      caption: 'Sin cabeceras, el auditor dice qué falta y qué consecuencia tiene.',
      files: [f('terminal', 'python3 cabeceras.py http://127.0.0.1:8141/')],
      active: 'terminal',
      output: { cmd: 'sitio sin protección', lines: ['FALTA Content-Security-Policy:', '  un script inyectado se ejecuta sin freno'] },
    },
    {
      caption: 'Presente pero floja: un minuto de HSTS y scripts en línea permitidos.',
      files: [f('sitio.py', '"Strict-Transport-Security": "max-age=60",', '"Content-Security-Policy":', '  "script-src \'self\' \'unsafe-inline\'"')],
      active: 'sitio.py',
      output: { cmd: 'sitio débil', lines: ['DÉBIL Strict-Transport-Security', 'DÉBIL Content-Security-Policy'] },
    },
    {
      caption: 'Alguien relaja la regla sin querer: la prueba automática lo descubre.',
      files: [f('cabeceras.py', 'int(m[1]) >= 1   # antes: 15552000')],
      active: 'cabeceras.py',
      output: { cmd: 'python3 -m unittest', lines: ['FAIL: test_hsts_de_un_minuto_no_basta'] },
    },
  ],
};

export const CIBER3_VIGILANTE: LiveCodeConfig = {
  title: 'Vigilante de archivos: la huella no se disimula',
  steps: [
    {
      caption: 'Se guarda la huella y los permisos de cada archivo cuando sabes que está bien.',
      files: [f('vigilante.py', '"sha256": hashlib.sha256(p.read_bytes()).hexdigest(),', '"permisos": stat.filemode(p.stat().st_mode)')],
      active: 'vigilante.py',
      output: { cmd: 'vigilante.py guardar', lines: ['3 archivos en la referencia'] },
    },
    {
      caption: 'Se cambia un archivo y se le devuelve su fecha original. La huella lo delata.',
      files: [f('terminal', 'echo \'modo=abierto\' > app.conf', 'touch -r informes/fecha app.conf')],
      active: 'terminal',
      output: { cmd: 'vigilante.py revisar', lines: ['MODIFICADO  config/app.conf'] },
    },
    {
      caption: 'También ve permisos, archivos nuevos y borrados.',
      files: [f('terminal', 'chmod 644 llave.key', 'echo \'prueba\' > extra.php', 'rm index.html')],
      active: 'terminal',
      output: { cmd: 'vigilante.py revisar', lines: ['PERMISOS    config/llave.key', 'NUEVO       extra.php', 'BORRADO     index.html'] },
    },
  ],
};
