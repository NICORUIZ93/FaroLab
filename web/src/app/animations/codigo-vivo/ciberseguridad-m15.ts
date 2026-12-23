import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 15 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER15_AUDITORIA: LiveCodeConfig = {
  title: 'Un error que cuenta demasiado (A02:2025)',
  steps: [
    {
      caption: 'Usadas como se espera, las dos versiones responden igual: las pruebas normales no ven el fallo.',
      files: [f('terminal', 'curl -H \'Authorization: ficha-ana\' …/facturas/1')],
      active: 'terminal',
      output: { cmd: 'insegura y segura', lines: ['[1, "ana", "teclado", 180000]', '[1, "ana", "teclado", 180000]'] },
    },
    {
      caption: 'Una comilla, y la insegura revela archivo, línea y motor de base de datos.',
      files: [f('api.py', 'self.enviar(500, traceback.format_exc())')],
      active: 'api.py',
      output: { cmd: '…/buscar?q=\'', lines: ['File "api.py", in atender', 'sqlite3.OperationalError: unrecognized token'] },
    },
    {
      caption: 'El detalle va al registro interno; afuera, un mensaje neutro.',
      files: [f('api.py', 'print("ERROR", type(error).__name__, file=sys.stderr)', 'self.enviar(500, \'{"error": "algo falló…"}\')')],
      active: 'api.py',
      output: { cmd: 'prueba_owasp.py', lines: ['PASA  A02 no revela detalles internos'] },
    },
  ],
};

export const CIBER15_ACCESO: LiveCodeConfig = {
  title: 'Control de acceso roto (A01:2025)',
  steps: [
    {
      caption: 'Se comprueba quién eres, pero no si la factura es tuya: basta cambiar el número.',
      files: [f('api.py', '"SELECT * FROM facturas WHERE id = ?"')],
      active: 'api.py',
      output: { cmd: 'ana pide la factura 2', lines: ['[2, "luis", "monitor", 950000]'] },
    },
    {
      caption: 'El dueño forma parte de la consulta: lo ajeno ni siquiera se encuentra.',
      files: [f('api.py', '"SELECT * FROM facturas WHERE id = ? AND dueno = ?"')],
      active: 'api.py',
      output: { cmd: 'ana pide la factura 2', lines: ['404'] },
    },
    {
      caption: 'Una matriz de permisos prueba lo permitido y lo prohibido en cada cambio.',
      files: [f('terminal', 'python3 auditar_acceso.py 8051', 'python3 auditar_acceso.py 8052')],
      active: 'terminal',
      output: { cmd: 'insegura y segura', lines: ['3 de 6 combinaciones correctas', '6 de 6 combinaciones correctas'] },
    },
  ],
};

export const CIBER15_INYECCION: LiveCodeConfig = {
  title: 'Inyección (A05:2025): separar datos de instrucciones',
  steps: [
    {
      caption: 'El texto se pega en la consulta y cambia su lógica: salen las facturas de todos.',
      files: [f('api.py', 'f"… dueno = \'{usuario}\' AND concepto LIKE \'%{texto}%\'"')],
      active: 'api.py',
      output: { cmd: 'búsqueda manipulada', lines: ['[[1, "teclado"], [2, "monitor"], [3, "silla"]]'] },
    },
    {
      caption: 'Con parámetros, ese texto es solo algo que buscar, y no existe.',
      files: [f('api.py', '"… dueno = ? AND concepto LIKE ?",', '(usuario, f"%{texto}%")')],
      active: 'api.py',
      output: { cmd: 'búsqueda manipulada', lines: ['[]'] },
    },
    {
      caption: 'En una página se escapa al mostrar: el navegador lo ve como texto.',
      files: [f('api.py', 'f"<p>Hola, {html.escape(nombre)}</p>"')],
      active: 'api.py',
      output: { cmd: '/saludo', lines: ['<p>Hola, &lt;script&gt;alert(1)&lt;/script&gt;</p>'] },
    },
  ],
};

export const CIBER15_NUEVAS: LiveCodeConfig = {
  title: 'Las categorías nuevas: suministro (A03) y excepciones (A10)',
  steps: [
    {
      caption: 'Mismo nombre y versión, contenido distinto. Sin huella se instala sin ningún aviso.',
      files: [f('terminal', 'pip install aurora-iva==1.0')],
      active: 'terminal',
      output: { cmd: 'iva de 1000', lines: ['910'] },
    },
    {
      caption: 'Con la huella anotada, la instalación se detiene.',
      files: [f('requisitos.txt', 'aurora-iva==1.0 --hash=sha256:…')],
      active: 'requisitos.txt',
      output: { cmd: 'pip install --require-hashes', lines: ['THESE PACKAGES DO NOT MATCH THE HASHES'] },
    },
    {
      caption: 'Un servicio se cae: fallar abierto aprueba el crédito y fallar cerrado dice que no puede atender.',
      files: [f('api.py', 'except ConnectionError:', '    aprobado = False')],
      active: 'api.py',
      output: { cmd: 'insegura y segura', lines: ['{"aprobado": true}  -> 200', '{"aprobado": false} -> 503'] },
    },
  ],
};
