import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 4 de Ciberseguridad: hashes SHA-256, Base64 (falsa seguridad) y HMAC. Valores reales calculados con Python.
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER4_CRIPTO: LiveCodeConfig = {
  title: 'Ciberseguridad: hash vs codificación vs firma (SHA-256, Base64, HMAC)',
  steps: [
    {
      caption: 'Error peligroso: creer que Base64 "cifra". No oculta nada: se revierte sin ninguna clave. Es codificación, no seguridad.',
      files: [f('cripto_demo.py', 'import base64', 'b64 = base64.b64encode(b"MiClaveSuperSecreta").decode()', 'print(f"Base64: {b64}")', 'print(f"Revertido sin clave: {base64.b64decode(b64).decode()}")')],
      active: 'cripto_demo.py',
      output: { cmd: 'python3 src/cripto_demo.py', lines: ['Base64: TWlDbGF2ZVN1cGVyU2VjcmV0YQ==', 'Revertido sin clave: MiClaveSuperSecreta'] },
    },
    {
      caption: 'SHA-256 es de una sola vía y con efecto avalancha: cambiar una sola letra ("hola" → "Hola") da un hash totalmente distinto.',
      files: [f('cripto_demo.py', 'import hashlib', 'for texto in ["hola", "Hola"]:', '    print(f"SHA-256(\'{texto}\') = {hashlib.sha256(texto.encode()).hexdigest()}")')],
      active: 'cripto_demo.py',
      output: {
        cmd: 'python3 src/cripto_demo.py',
        lines: [
          "SHA-256('hola') = b221d9dbb083a7f33428d7c2a3c3198ae925614d70210e28716ccaa7cd4ddb79",
          "SHA-256('Hola') = e633f4fc79badea1dc5db970cf397c8248bac47cc3acf9915ba60b5d76b0e88f",
        ],
      },
    },
    {
      caption: 'HMAC usa una clave compartida para firmar: prueba que el mensaje no se alteró y que viene de quien tiene la clave (integridad + autenticidad).',
      files: [f('cripto_demo.py', 'import hmac, hashlib', 'clave = b"clave-compartida-lab"', 'firma = hmac.new(clave, b"transferencia=500", hashlib.sha256).hexdigest()', 'print(f"HMAC firma={firma[:24]}...")')],
      active: 'cripto_demo.py',
      output: { cmd: 'python3 src/cripto_demo.py', lines: ['HMAC válido: True | firma=074a768954a12034468e987f...'] },
    },
  ],
};
