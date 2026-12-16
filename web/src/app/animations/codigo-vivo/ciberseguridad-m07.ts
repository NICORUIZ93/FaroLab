import { LiveCodeConfig } from './codigo-vivo-model';

export const CIBER7_ESTADOS: LiveCodeConfig = {
  title: 'Estados de puerto: open frente a closed',
  steps: [
    {
      caption: 'Con un servicio escuchando en 8101 ese puerto sale open; el 8200, sin nada detrás, sale closed.',
      files: [{ name: 'escaneo', code: 'python3 -m http.server 8101 --bind 127.0.0.1 &\nnmap -n -T4 -p 8101,8200 127.0.0.1' }],
      active: 'escaneo',
      output: { cmd: 'nmap -p 8101,8200 127.0.0.1', lines: ['8101/tcp open   ldoms-migr', '8200/tcp closed trivnet1'] },
    },
    {
      caption: 'Al apagar el servidor y volver a escanear, el 8101 ya no tiene nada detrás: el estado describe el momento del escaneo.',
      files: [{ name: 'escaneo', code: 'pkill -f "http.server 8101"\nnmap -n -T4 -p 8101 127.0.0.1' }],
      active: 'escaneo',
      output: { cmd: 'nmap -p 8101 127.0.0.1', lines: ['8101/tcp closed ldoms-migr'] },
    },
  ],
};

export const CIBER7_VERSION: LiveCodeConfig = {
  title: 'Banners: la versión que el servicio anuncia',
  steps: [
    {
      caption: 'Al conectar con nc, el servicio suelta su banner con la versión; Nmap reconoce el saludo 220 como de un FTP.',
      files: [{ name: 'servidor_banner.py', code: 'def handle(self):\n    self.request.sendall(b"220 AuroraFTP 2.3.4 listo\\r\\n")' }],
      active: 'servidor_banner.py',
      output: { cmd: 'nc 127.0.0.1 8102 ; nmap -sV -p 8102', lines: ['220 AuroraFTP 2.3.4 listo', '8102/tcp open  ftp'] },
    },
    {
      caption: 'Un servidor web que no suelta un saludo reconocible queda open pero unknown: hay algo, pero no dijo qué.',
      files: [{ name: 'escaneo', code: 'python3 -m http.server 8103 --bind 127.0.0.1 &\nnmap -sV -p 8103 127.0.0.1' }],
      active: 'escaneo',
      output: { cmd: 'nmap -sV -p 8103 127.0.0.1', lines: ['8103/tcp open  unknown'] },
    },
  ],
};

export const CIBER7_EVIDENCIA: LiveCodeConfig = {
  title: 'Evidencia reproducible y matriz de servicios',
  steps: [
    {
      caption: 'Un solo escaneo deja dos archivos: uno para leer (-oN) y uno para filtrar (-oG). La evidencia queda guardada.',
      files: [{ name: 'escaneo', code: 'nmap -sV -p 8104,8200 127.0.0.1 -oN salidas/scan.nmap -oG salidas/scan.gnmap' }],
      active: 'escaneo',
      output: { cmd: 'ls salidas', lines: ['scan.gnmap', 'scan.nmap', '8104/tcp open   ftp'] },
    },
    {
      caption: 'La matriz lee el archivo greppable y lista solo los puertos abiertos: de ahí salen las prioridades sin tocar el objetivo.',
      files: [{ name: 'matriz.py', code: 'if campos[1] == "open":\n    print(f"{host}:{campos[0]} abierto -> servicio {campos[4]}")' }],
      active: 'matriz.py',
      output: { cmd: 'python3 matriz.py salidas/scan.gnmap', lines: ['127.0.0.1:8104 abierto -> servicio ftp'] },
    },
  ],
};
