import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const DK15_ALGORITMOS: LiveCodeConfig = {
  title: 'Balanceo: el algoritmo y la salud cambian el resultado',
  steps: [
    {
      caption: 'Por turnos con una réplica lenta: recibe un tercio de todo y los demás la esperan.',
      files: [f('nginx.conf', 'upstream turnos {', '    server rapida1:3000;', '    server rapida2:3000;', '    server lenta:3000;', '}')],
      active: 'nginx.conf',
      output: { cmd: '60 peticiones, 6 a la vez', lines: ['lenta=20 rapida1=20 rapida2=20 · 2 s en total'] },
    },
    {
      caption: 'Menos conexiones: Nginx ve que la lenta sigue ocupada y manda el resto a las rápidas.',
      files: [f('nginx.conf', 'upstream menos {', '    least_conn;', '    server rapida1:3000;', '    server rapida2:3000;', '    server lenta:3000;', '}')],
      active: 'nginx.conf',
      output: { cmd: '60 peticiones, 6 a la vez', lines: ['lenta=2 rapida1=29 rapida2=29 · 0 s en total'] },
    },
    {
      caption: 'Una réplica encendida que responde errores: en capa 4 parece sana y la mitad de los clientes falla.',
      files: [f('nginx.conf', 'stream {', '    upstream tcp { server rapida1:3000; server rapida2:3000; }', '    server { listen 8004; proxy_pass tcp; }', '}')],
      active: 'nginx.conf',
      output: { cmd: '10 peticiones', lines: ['5 respuestas 200  5 respuestas 500'] },
    },
    {
      caption: 'Con comprobación activa, HAProxy pregunta por /salud y la saca antes de que llegue un cliente.',
      files: [f('haproxy.cfg', 'option httpchk GET /salud', 'default-server inter 1s fall 2 rise 2', 'server rapida2 rapida2:3000 check')],
      active: 'haproxy.cfg',
      output: { cmd: '10 peticiones', lines: ['Server replicas/rapida2 is DOWN', '10 respuestas 200'] },
    },
  ],
};
