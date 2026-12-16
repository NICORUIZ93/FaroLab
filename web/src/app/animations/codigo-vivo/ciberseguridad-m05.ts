import { LiveCodeConfig } from './codigo-vivo-model';

export const CIBER5_LABORATORIO: LiveCodeConfig = {
  title: 'Laboratorio víctima aislado solo en tu equipo',
  steps: [
    {
      caption: 'El compose publica el puerto solo en 127.0.0.1: el objetivo vulnerable responde en tu equipo y nadie más lo ve.',
      files: [{ name: 'lab-victima/docker-compose.yml', code: 'services:\n  juice-shop:\n    image: docker.io/bkimminich/juice-shop:latest\n    container_name: aurora-victima-web\n    ports:\n      - "127.0.0.1:8085:3000"\n    restart: "no"' }],
      active: 'lab-victima/docker-compose.yml',
      output: { cmd: 'docker compose -f lab-victima/docker-compose.yml up -d', lines: ['aurora-victima-web encendido', '3000/tcp -> 127.0.0.1:8085'] },
    },
    {
      caption: 'Con 0.0.0.0 el puerto queda publicado en toda la red: cualquier equipo vecino podría abrir tu objetivo. Por eso siempre 127.0.0.1.',
      files: [{ name: 'lab-victima/docker-compose.yml', code: '    ports:\n      - "0.0.0.0:8085:3000"' }],
      active: 'lab-victima/docker-compose.yml',
      output: { cmd: 'docker port aurora-victima-web', lines: ['3000/tcp -> 0.0.0.0:8085'] },
    },
  ],
};

export const CIBER5_BITACORA: LiveCodeConfig = {
  title: 'Bitácora con alcance y evidencia cruda',
  steps: [
    {
      caption: 'Antes de tocar nada, la bitácora declara qué está autorizado y qué no. Esa frase es lo que te protege.',
      files: [{ name: 'docs/bitacora-objetivo-01.md', code: '# Bitácora de auditoría — Objetivo 01 (local)\n\n- Alcance autorizado: 127.0.0.1:8085 (aurora-victima-web)\n- Fuera de alcance: cualquier otra IP o puerto' }],
      active: 'docs/bitacora-objetivo-01.md',
      output: { cmd: 'head -4 docs/bitacora-objetivo-01.md', lines: ['# Bitácora de auditoría — Objetivo 01 (local)', '- Alcance autorizado: 127.0.0.1:8085 (aurora-victima-web)'] },
    },
    {
      caption: 'Cada comando guarda su salida cruda en salidas/ y la bitácora gana una fila que apunta al archivo: el informe se arma sobre hechos.',
      files: [{ name: 'comandos', code: 'curl -s -D salidas/cabeceras-01.txt -o /dev/null http://127.0.0.1:8085/\nprintf "| H1 | Recon | Cabeceras capturadas | salidas/cabeceras-01.txt |\\n" >> docs/bitacora-objetivo-01.md' }],
      active: 'comandos',
      output: { cmd: 'grep -i "^x-" salidas/cabeceras-01.txt', lines: ['X-Content-Type-Options: nosniff', 'X-Frame-Options: SAMEORIGIN', 'X-Recruiting: /#/jobs'] },
    },
  ],
};

export const CIBER5_ALCANCE: LiveCodeConfig = {
  title: 'El alcance como código: un guardián que frena',
  steps: [
    {
      caption: 'Un objetivo que está en alcance.txt pasa y el programa termina con código 0: la señal de «adelante» para un script.',
      files: [{ name: 'guardian.py', code: 'permitidos = autorizados("alcance.txt")\nobjetivo = sys.argv[1]\nif en_alcance(objetivo, permitidos):\n    print(f"DENTRO de alcance: {objetivo}")\n    sys.exit(0)' }],
      active: 'guardian.py',
      output: { cmd: 'python3 guardian.py 127.0.0.1:8085; echo "codigo=$?"', lines: ['DENTRO de alcance: 127.0.0.1:8085', 'codigo=0'] },
    },
    {
      caption: 'Un objetivo que no está autorizado recibe código 1, y un escaneo encadenado con && nunca llega a ejecutarse.',
      files: [{ name: 'guardian.py', code: 'else:\n    print(f"FUERA de alcance: {objetivo} — detente")\n    sys.exit(1)' }],
      active: 'guardian.py',
      output: { cmd: 'python3 guardian.py 8.8.8.8:80 && echo escaneo; echo "codigo=$?"', lines: ['FUERA de alcance: 8.8.8.8:80 — detente', 'codigo=1'] },
    },
  ],
};
