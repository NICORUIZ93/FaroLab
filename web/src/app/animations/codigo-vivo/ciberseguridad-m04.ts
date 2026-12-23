import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 4 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER4_CLAVES: LiveCodeConfig = {
  title: 'Contraseñas: codificar, resumir o encarecer',
  steps: [
    {
      caption: 'Base64 no protege: cualquiera lo revierte, sin clave.',
      files: [f('basicos.py', 'base64.b64encode(b"clave-del-banco")')],
      active: 'basicos.py',
      output: { cmd: 'python3 basicos.py', lines: ['Y2xhdmUtZGVsLWJhbmNv -> clave-del-banco'] },
    },
    {
      caption: 'Con la misma sal para todos, dos usuarios con igual contraseña quedan iguales.',
      files: [f('contrasenas.py', 'sal = b"igual-para-todos"')],
      active: 'contrasenas.py',
      output: { cmd: 'python3 contrasenas.py', lines: ['misma contraseña, mismo registro: True'] },
    },
    {
      caption: 'Sal distinta y función lenta: registros diferentes y pocos intentos por segundo.',
      files: [f('contrasenas.py', 'sal = os.urandom(16)', 'hashlib.scrypt(clave.encode(), salt=sal, n=2**15, r=8, p=1)')],
      active: 'contrasenas.py',
      output: { cmd: 'python3 contrasenas.py', lines: ['misma contraseña, mismo registro: False', 'menos de 100 intentos por segundo: True'] },
    },
  ],
};

export const CIBER4_AES: LiveCodeConfig = {
  title: 'AES bien y mal usado',
  steps: [
    {
      caption: 'Modo ECB: tres pagos iguales se ven iguales aunque estén cifrados.',
      files: [f('errores.py', 'Cipher(algorithms.AES(clave), modes.ECB())')],
      active: 'errores.py',
      output: { cmd: 'bloques repetidos', lines: ['[1, 1, 1, 4]'] },
    },
    {
      caption: 'Nonce repetido: sin la clave, se sabe en qué posiciones difieren dos transferencias.',
      files: [f('errores.py', 'AESGCM(clave).encrypt(nonce, a, None)', 'AESGCM(clave).encrypt(nonce, b, None)')],
      active: 'errores.py',
      output: { cmd: 'posiciones distintas', lines: ['[11, 12]'] },
    },
    {
      caption: 'GCM con nonce nuevo: un solo bit cambiado y el sobre se rechaza.',
      files: [f('sobre.py', 'nonce = os.urandom(12)', 'AESGCM(clave).encrypt(nonce, texto, etiqueta)')],
      active: 'sobre.py',
      output: { cmd: 'abrir un sobre alterado', lines: ['RECHAZADO: el contenido o la etiqueta cambiaron'] },
    },
  ],
};

export const CIBER4_FIRMAS: LiveCodeConfig = {
  title: 'Firmar: quién lo hizo y que nadie lo cambió',
  steps: [
    {
      caption: 'Se firma con la llave privada y cualquiera comprueba con la pública.',
      files: [f('terminal', 'openssl pkeyutl -verify -pubin -inkey publica.pem \\', '  -rawin -in contrato.txt -sigfile contrato.firma')],
      active: 'terminal',
      output: { cmd: 'documento original', lines: ['Signature Verified Successfully'] },
    },
    {
      caption: 'Cambiar 500 por 900 invalida la firma.',
      files: [f('terminal', 'sed \'s/500/900/\' contrato.txt > alterado.txt')],
      active: 'terminal',
      output: { cmd: 'documento alterado', lines: ['Signature Verification Failure'] },
    },
    {
      caption: 'Un impostor fabrica un certificado con el mismo nombre. Le falta la firma de la autoridad.',
      files: [f('terminal', 'openssl verify -CAfile ca.crt tienda.crt', 'openssl verify -CAfile ca.crt falsa.crt')],
      active: 'terminal',
      output: { cmd: 'comprobación', lines: ['tienda.crt: OK', 'self-signed certificate'] },
    },
  ],
};
