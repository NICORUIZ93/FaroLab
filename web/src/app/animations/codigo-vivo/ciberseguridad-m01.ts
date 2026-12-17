import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 1 de Ciberseguridad: redes (DNS con sockets, puertos y banner grabbing en localhost).
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso. Todo contra 127.0.0.1.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER1_DNS: LiveCodeConfig = {
  title: 'Ciberseguridad: resolver nombres a IP con sockets de Python',
  steps: [
    {
      caption: 'DNS traduce un nombre legible a una dirección IP. Si el nombre no existe, la resolución falla: útil para distinguir "no resuelve" de "no responde".',
      files: [f('dns_check.py', 'import socket', '', 'for host in ["localhost", "host-que-no-existe.local"]:', '    try:', '        print(f"{host:15s} -> {socket.gethostbyname(host)}")', '    except socket.gaierror as err:', '        print(f"{host:15s} -> sin resolución ({err})")')],
      active: 'dns_check.py',
      output: {
        cmd: 'python3 src/dns_check.py',
        lines: [
          'localhost       -> 127.0.0.1',
          'host-que-no-existe.local -> sin resolución ([Errno -2] Name or service not known)',
        ],
      },
    },
    {
      caption: 'Con nombres reales, cada uno mapea a su IP pública. Es el primer paso del reconocimiento: pasar de un dominio a dónde vive de verdad.',
      files: [f('dns_check.py', 'import socket', 'for host in ["localhost", "example.com"]:', '    print(f"{host:15s} -> {socket.gethostbyname(host)}")')],
      active: 'dns_check.py',
      output: { cmd: 'python3 src/dns_check.py', lines: ['localhost       -> 127.0.0.1', 'example.com     -> 93.184.215.14'] },
    },
  ],
};

export const CIBER1_TCP: LiveCodeConfig = {
  title: 'Ciberseguridad: leer el banner de un servicio en un puerto local',
  steps: [
    {
      caption: 'Si no hay nada escuchando en el puerto, la conexión se rechaza. Así el escaneo distingue un puerto cerrado de uno abierto.',
      files: [f('tcp_banner_local.py', 'import socket', 'with socket.socket() as s:', '    s.settimeout(1)', '    s.connect(("127.0.0.1", 59999))  # nadie escucha aquí')],
      active: 'tcp_banner_local.py',
      output: { cmd: 'python3 src/tcp_banner_local.py', lines: ['ConnectionRefusedError: [Errno 111] Connection refused'] },
    },
    {
      caption: 'Un servicio que sí escucha suele saludar con su nombre y versión (su "banner"). Leerlo es enumeración: saber qué corre detrás de un puerto.',
      files: [f('tcp_banner_local.py', 'import socket', '# un servidor local responde con su banner al conectarse', 'with socket.socket() as c:', '    c.connect(("127.0.0.1", puerto))', '    print("Banner:", c.recv(1024).decode().strip())')],
      active: 'tcp_banner_local.py',
      output: { cmd: 'python3 src/tcp_banner_local.py', lines: ['Banner: Aurora-Service 1.0 (Lab Local)'] },
    },
  ],
};
