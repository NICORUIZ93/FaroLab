import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 2 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER2_HTTP: LiveCodeConfig = {
  title: 'HTTP es texto, y el texto lo escribe el cliente',
  steps: [
    {
      caption: 'Una petición completa: método, ruta y cabeceras. La respuesta trae código y contenido.',
      files: [f('terminal', 'curl -v http://127.0.0.1:8021/productos')],
      active: 'terminal',
      output: { cmd: 'curl', lines: ['> GET /productos HTTP/1.1', '< HTTP/1.0 200 OK', '[{"id": 1, "nombre": "Teclado", …}]'] },
    },
    {
      caption: 'El código cuenta qué pasó: correcto, sin identificar o inexistente.',
      files: [f('terminal', 'for ruta in productos perfil no-existe; do …')],
      active: 'terminal',
      output: { cmd: 'códigos', lines: ['/productos -> 200', '/perfil -> 401', '/no-existe -> 404'] },
    },
    {
      caption: 'Con una opción te presentas como un teléfono: ninguna cabecera sirve para confiar.',
      files: [f('terminal', 'curl -A \'Mozilla/5.0 (soy un teléfono)\' …')],
      active: 'terminal',
      output: { cmd: 'curl', lines: ['navegador falso -> 200'] },
    },
  ],
};

export const CIBER2_SESION: LiveCodeConfig = {
  title: 'La cookie: un nombre escrito a mano o una llave al azar',
  steps: [
    {
      caption: 'Si la cookie dice quién eres, cualquiera escribe otro nombre.',
      files: [f('terminal', 'curl -H \'Cookie: usuario=luis\' \\', '  http://127.0.0.1:8021/perfil')],
      active: 'terminal',
      output: { cmd: 'tienda insegura', lines: ['{"usuario": "luis"}'] },
    },
    {
      caption: 'Con una llave al azar guardada en el servidor, inventarla no sirve.',
      files: [f('tienda.py', 'llave = secrets.token_urlsafe(32)', 'SESIONES[llave] = quien')],
      active: 'tienda.py',
      output: { cmd: 'cookie inventada', lines: ['{"error": "inicia sesión"}'] },
    },
    {
      caption: 'Y las banderas limitan qué hace el navegador con ella.',
      files: [f('tienda.py', 'f"sesion={llave}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600"')],
      active: 'tienda.py',
      output: { cmd: 'cookie entregada por el servidor', lines: ['{"usuario": "ana"}'] },
    },
  ],
};

export const CIBER2_CONFIANZA: LiveCodeConfig = {
  title: 'El precio lo pone el servidor',
  steps: [
    {
      caption: 'El servidor acepta el precio que llega en la petición: un monitor por un peso.',
      files: [f('tienda.py', 'precio = datos.get("precio", fila[1])')],
      active: 'tienda.py',
      output: { cmd: 'pedido con precio 1', lines: ['{"pedido": "Monitor", "total": 1}'] },
    },
    {
      caption: 'Tomándolo de su base de datos, cambiar la petición no cambia el cobro.',
      files: [f('tienda.py', 'precio = fila[1]')],
      active: 'tienda.py',
      output: { cmd: 'pedido con precio 1', lines: ['{"pedido": "Monitor", "total": 950000}'] },
    },
    {
      caption: 'Una prueba automática impide que el fallo vuelva.',
      files: [f('terminal', 'python3 prueba_tienda.py 8022')],
      active: 'terminal',
      output: { cmd: 'tienda segura', lines: ['PASA  no acepta una cookie escrita a mano', 'PASA  cobra el precio de la base de datos'] },
    },
  ],
};
