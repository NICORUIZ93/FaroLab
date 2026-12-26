// Curso de pruebas de carga, capítulo 1. Salidas de ejecuciones reales (recortadas).
import { LiveCodeConfig } from './codigo-vivo-model';

export const PC01_NUMEROS: LiveCodeConfig = {
  title: "Los números",
  steps: [{"caption": "La mitad tarda menos que esto.", "files": [{"name": "leer.js", "code": "/mixto\n10 usuarios"}], "active": "leer.js", "output": {"cmd": "k6 run", "lines": ["med=20.82ms", "avg=40.56ms"]}}, {"caption": "99 de cada 100 llegan antes.", "files": [{"name": "leer.js", "code": "p(95), p(99), max"}], "active": "leer.js", "output": {"cmd": "k6 run", "lines": ["p(95)=22.69ms", "p(99)=1s"]}}],
};

export const PC01_PROMEDIO: LiveCodeConfig = {
  title: "El promedio engaña",
  steps: [{"caption": "49 rápidos y 1 lento.", "files": [{"name": "cuenta", "code": "20 ms x 0.98\n1000 ms x 0.02"}], "active": "cuenta", "output": {"cmd": "awk", "lines": ["39.6"]}}, {"caption": "El p(95) no alcanza a verlo.", "files": [{"name": "leer.js", "code": "p(95)<300  pasa\np(99)<500  falla"}], "active": "leer.js", "output": {"cmd": "k6 run", "lines": ["✓ p(95)=22.69ms", "✗ p(99)=1s"]}}],
};

export const PC01_PAUSA: LiveCodeConfig = {
  title: "La pausa",
  steps: [{"caption": "Cada persona piensa un segundo.", "files": [{"name": "leer.js", "code": "sleep(1)"}], "active": "leer.js", "output": {"cmd": "k6 run", "lines": ["50 usuarios"]}}, {"caption": "Usuarios entre tiempo del ciclo.", "files": [{"name": "cuenta", "code": "50 / (0.002 + 1)\n= 49.9"}], "active": "cuenta", "output": {"cmd": "k6 run", "lines": ["49.8 por segundo"]}}],
};

export const PC01_RODILLA: LiveCodeConfig = {
  title: "La rodilla",
  steps: [{"caption": "Con 4 cupos, sube hasta 4.", "files": [{"name": "tabla", "code": "1 -> 9.9/s\n2 -> 19.7/s\n4 -> 39.4/s"}], "active": "tabla", "output": {"cmd": "p(95)", "lines": ["102 ms"]}}, {"caption": "Después solo crece la espera.", "files": [{"name": "tabla", "code": "8  -> 39.8/s\n32 -> 39.8/s"}], "active": "tabla", "output": {"cmd": "p(95)", "lines": ["202 ms", "805 ms"]}}],
};

export const PC01_UMBRAL: LiveCodeConfig = {
  title: "Pasa o no pasa",
  steps: [{"caption": "La meta se escribe antes.", "files": [{"name": "leer.js", "code": "'p(95)<300'\n'p(99)<500'"}], "active": "leer.js", "output": {"cmd": "k6 run", "lines": ["✗ p(99)=1s"]}}, {"caption": "k6 avisa con un código.", "files": [{"name": "terminal", "code": "echo $?"}], "active": "terminal", "output": {"cmd": "echo", "lines": ["99"]}}],
};
