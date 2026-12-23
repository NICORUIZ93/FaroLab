import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 1 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER1_DIRECCIONES: LiveCodeConfig = {
  title: 'Del nombre a la tarjeta: DNS y ARP',
  steps: [
    {
      caption: 'El nombre se convierte en una IP con una consulta DNS.',
      files: [f('terminal', 'dig +noall +answer servidor A')],
      active: 'terminal',
      output: { cmd: 'respuesta', lines: ['servidor.  600  IN  A  10.77.1.10'] },
    },
    {
      caption: 'Para entregar en la red local falta la MAC: se le pregunta a todos quién tiene esa IP.',
      files: [f('captura', 'tcpdump -i eth0 -n \'arp or icmp\'')],
      active: 'captura',
      output: { cmd: 'tcpdump', lines: ['who-has 10.77.1.10 tell 10.77.1.30', '10.77.1.10 is-at 36:d0:75:04:19:88'] },
    },
    {
      caption: 'Con la MAC en la tabla de vecinos, el mensaje sale directo.',
      files: [f('captura', 'ping -c 1 servidor')],
      active: 'captura',
      output: { cmd: 'tcpdump', lines: ['10.77.1.30 > 10.77.1.10: ICMP echo request', '10.77.1.10 > 10.77.1.30: ICMP echo reply'] },
    },
  ],
};

export const CIBER1_TCP: LiveCodeConfig = {
  title: 'Tres mensajes para empezar y tres respuestas posibles',
  steps: [
    {
      caption: 'Toda conexión TCP empieza igual: SYN, SYN-ACK y ACK.',
      files: [f('captura', 'curl -s http://servidor/')],
      active: 'captura',
      output: { cmd: 'tcpdump \'tcp port 80\'', lines: ['cliente > servidor.80: Flags [S]', 'servidor.80 > cliente: Flags [S.]', 'cliente > servidor.80: Flags [.]'] },
    },
    {
      caption: 'Si nadie escucha, el equipo contesta reset. Si un firewall descarta, no contesta nadie.',
      files: [f('terminal', 'nmap -n -Pn --reason -p 80,8080,8443 servidor')],
      active: 'terminal',
      output: { cmd: 'nmap', lines: ['80/tcp open http syn-ack', '8080/tcp closed http-proxy reset', '8443/tcp filtered https-alt no-response'] },
    },
    {
      caption: 'Con reject en vez de drop, el mismo firewall se disfraza de puerto cerrado.',
      files: [f('terminal', 'nft add rule inet lab entrada \\', '  tcp dport 8443 reject with tcp reset')],
      active: 'terminal',
      output: { cmd: 'nmap', lines: ['8443/tcp closed https-alt reset'] },
    },
  ],
};

export const CIBER1_TLS: LiveCodeConfig = {
  title: 'HTTPS visto en el cable',
  steps: [
    {
      caption: 'Por HTTP, quien esté en el camino lee la contraseña.',
      files: [f('terminal', 'curl -d \'usuario=ana&clave=Laboratorio-1\' \\', '  http://servidor/entrar')],
      active: 'terminal',
      output: { cmd: 'captura en el puerto 80', lines: ['usuario=ana&clave=Laboratorio-1'] },
    },
    {
      caption: 'La misma petición por HTTPS: en la captura ya no hay nada legible.',
      files: [f('terminal', 'curl --cacert /tmp/ca.crt \\', '  -d \'usuario=ana&clave=Laboratorio-1\' \\', '  https://servidor/entrar')],
      active: 'terminal',
      output: { cmd: 'captura en el puerto 443', lines: ['paquetes con datos legibles de la clave: 0'] },
    },
    {
      caption: 'El certificado debe venir de una autoridad conocida y llevar el nombre correcto.',
      files: [f('terminal', 'curl --cacert /tmp/ca.crt https://10.77.1.10/')],
      active: 'terminal',
      output: { cmd: 'curl', lines: ['no alternative certificate subject name', 'matches target host name \'10.77.1.10\''] },
    },
  ],
};
