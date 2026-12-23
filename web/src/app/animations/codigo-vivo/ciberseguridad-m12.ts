import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 12 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER12_LECTURA: LiveCodeConfig = {
  title: 'Leer un registro: quién, desde dónde y con qué resultado',
  steps: [
    {
      caption: 'Si el servicio de registro está apagado, los intentos ocurren igual, pero no queda ni una línea.',
      files: [f('terminal', 'pkill rsyslogd', 'bash /conf/externo.sh')],
      active: 'terminal',
      output: { cmd: 'wc -l < auth.log (antes y después)', lines: ['0', '0'] },
    },
    {
      caption: 'Con rsyslog encendido, una entrada correcta dice usuario, IP y huella de la llave.',
      files: [f('auth.log', 'Accepted publickey for devops from 10.77.12.30', '  port 43496 ssh2: ED25519 SHA256:XcR/8p6D…')],
      active: 'auth.log',
      output: { cmd: 'entradas correctas', lines: ['1 10.77.12.30'] },
    },
    {
      caption: 'Los usuarios que no existen también quedan escritos, con la IP de quien los probó.',
      files: [f('auth.log', 'Invalid user admin from 10.77.12.66 port 58192')],
      active: 'auth.log',
      output: { cmd: 'usuarios inexistentes por IP', lines: ['6 10.77.12.66'] },
    },
  ],
};

export const CIBER12_CAZA: LiveCodeConfig = {
  title: 'Cazar por ritmo: la ventana deslizante',
  steps: [
    {
      caption: 'Error típico: una sola ventana corta. Quien intenta una cuenta cada 10 minutos parece normal.',
      files: [f('terminal', 'python3 cazar.py informes/lento.log 60 5')],
      active: 'terminal',
      output: { cmd: 'ventana de 1 minuto', lines: ['normal 10.77.12.99: 1 fallos y 1 usuarios en 60 s'] },
    },
    {
      caption: 'La ventana descarta lo que ya quedó viejo y cuenta solo lo reciente de cada IP.',
      files: [f('cazar.py', 'cola.append((cuando, usuario))', 'while (cuando - cola[0][0]).total_seconds() > ventana:', '    cola.popleft()', 'if len(cola) >= umbral:', '    alertadas.add(ip)')],
      active: 'cazar.py',
      output: { cmd: 'python3 cazar.py informes/auth.log 60 5', lines: ['ALERTA 10.77.12.66: 6 fallos y 6 usuarios en 60 s'] },
    },
    {
      caption: 'Con una segunda ventana, larga y de umbral más alto, el lento también aparece.',
      files: [f('terminal', 'python3 cazar.py informes/lento.log 21600 10')],
      active: 'terminal',
      output: { cmd: 'ventana de 6 horas', lines: ['ALERTA 10.77.12.99: 12 fallos y 12 usuarios en 21600 s'] },
    },
  ],
};

export const CIBER12_CENTRAL: LiveCodeConfig = {
  title: 'Copia central: borrar el registro ya no borra la historia',
  steps: [
    {
      caption: 'Envío sin cola: central se apaga un momento y los mensajes se pierden sin aviso.',
      files: [f('envio.conf', 'action(type="omfwd" target="central"', '       port="6514" protocol="tcp")')],
      active: 'envio.conf',
      output: { cmd: 'mensajes recibidos de cinco', lines: ['1'] },
    },
    {
      caption: 'Con cola y reintentos, lo pendiente espera y se entrega cuando central vuelve.',
      files: [f('envio.conf', 'action(type="omfwd" target="central"', '       port="6514" protocol="tcp"', '       queue.type="LinkedList" queue.filename="central"', '       action.resumeRetryCount="-1")')],
      active: 'envio.conf',
      output: { cmd: 'antes y después de encender central', lines: ['0', '1'] },
    },
    {
      caption: 'Alguien vacía el registro del servidor. La copia de central no se puede tocar desde allí.',
      files: [f('terminal', ': > /var/log/auth.log')],
      active: 'terminal',
      output: { cmd: 'grep -c \'Invalid user\'', lines: ['en el servidor: 0 líneas', 'en central: 6 líneas'] },
    },
  ],
};

export const CIBER12_WINDOWS: LiveCodeConfig = {
  title: 'Windows: del Event ID al hecho',
  steps: [
    {
      caption: 'Antes de analizar, comprueba que el archivo es el que debe ser.',
      files: [f('terminal', 'hashlib.sha256(open(\'informes/security.evtx\',\'rb\').read())')],
      active: 'terminal',
      output: { cmd: 'huella (16 primeros)', lines: ['5f29a03cf8c1b4bf'] },
    },
    {
      caption: 'Contar sin distinguir engaña: 583 inicios de sesión no son 583 personas.',
      files: [f('windows.py', 'eventos[numero] += 1')],
      active: 'windows.py',
      output: { cmd: 'evento 4624', lines: ['4624    583  inicio de sesión correcto'] },
    },
    {
      caption: 'LogonType dice cómo entró: la mayoría son servicios y ninguna por escritorio remoto.',
      files: [f('windows.py', 'if numero == 4624:', '    datos = {d.get("Name"): d.text for d in raiz.iter(f"{NS}Data")}', '    tipos[TIPO.get(datos["LogonType"])] += 1')],
      active: 'windows.py',
      output: { cmd: 'sesiones por tipo', lines: ['servicio 416 · teclado 84 · arranque 40', 'red 39 · desbloqueo 4'] },
    },
  ],
};
