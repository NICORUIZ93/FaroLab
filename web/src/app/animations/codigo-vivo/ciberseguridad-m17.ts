import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 17 de Ciberseguridad. Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER17_APK: LiveCodeConfig = {
  title: 'Lo que va dentro de la app ya es público',
  steps: [
    {
      caption: 'Una clave en el código parece escondida, porque la app ya está compilada.',
      files: [f('Servidor.java', 'static final String CLAVE_API =', '  "clave_lab_7f3a9c2e51d84b60";')],
      active: 'Servidor.java',
      output: { cmd: 'construir.sh insegura', lines: ['construida: notas-insegura.apk'] },
    },
    {
      caption: 'Partirla en dos no sirve: el compilador la vuelve a unir y se lee entera.',
      files: [f('Servidor.java', '"clave_lab_7f3a" + "9c2e51d84b60"')],
      active: 'Servidor.java',
      output: { cmd: 'mirar.sh notas-insegura.apk', lines: ['clave_lab_7f3a9c2e51d84b60'] },
    },
    {
      caption: 'La solución es que no esté: cada persona recibe su propia sesión del servidor.',
      files: [f('Servidor.java', 'public static String cabecera(String sesion) {', '  return "Bearer " + sesion;', '}')],
      active: 'Servidor.java',
      output: { cmd: 'auditar_apk.py notas-segura.apk', lines: ['hallazgos: 1'] },
    },
  ],
};

export const CIBER17_AUDITOR: LiveCodeConfig = {
  title: 'Auditar el manifiesto que se entrega',
  steps: [
    {
      caption: 'Quitar la línea no lo arregla: sin decidirlo, Android permite las copias de seguridad.',
      files: [f('AndroidManifest.xml', '<!-- sin android:allowBackup -->')],
      active: 'AndroidManifest.xml',
      output: { cmd: 'auditar_apk.py', lines: ['MASVS-STORAGE: permite copias de seguridad', '  de sus datos internos'] },
    },
    {
      caption: 'Un provider exportado y sin permiso entrega las notas a cualquier app.',
      files: [f('AndroidManifest.xml', '<provider android:name=".NotasProvider"', '  android:exported="true"/>')],
      active: 'AndroidManifest.xml',
      output: { cmd: 'auditar_apk.py', lines: ['MASVS-PLATFORM: .NotasProvider', '  entrega datos a cualquier app'] },
    },
    {
      caption: 'Decisiones explícitas y nada abierto sin motivo: de siete hallazgos a uno, ya revisado.',
      files: [f('AndroidManifest.xml', 'android:allowBackup="false"', 'android:networkSecurityConfig="@xml/red"', 'android:exported="false"')],
      active: 'AndroidManifest.xml',
      output: { cmd: 'auditar_apk.py', lines: ['hallazgos: 1'] },
    },
  ],
};

export const CIBER17_PRUEBAS: LiveCodeConfig = {
  title: 'Un enlace lo escribe otro: valida el sitio completo',
  steps: [
    {
      caption: 'La app carga cualquier página que venga en el enlace, con su nombre arriba.',
      files: [f('Enlace.java', 'web.loadUrl(getIntent().getData()', '  .getQueryParameter("url"));')],
      active: 'Enlace.java',
      output: { cmd: 'probar.sh insegura', lines: ['FALLA rechaza paginas ajenas:', '  se abrió https://otra.example/'] },
    },
    {
      caption: '«Empieza por» parece razonable, y un nombre parecido lo engaña.',
      files: [f('Enlace.java', 'u.getHost().startsWith("www.aurora.example")')],
      active: 'Enlace.java',
      output: { cmd: 'probar.sh segura', lines: ['FALLA rechaza paginas ajenas: se abrió', '  https://www.aurora.example.otra.example/'] },
    },
    {
      caption: 'Se compara el sitio completo y el protocolo. Lo legítimo sigue abriendo.',
      files: [f('Enlace.java', '"https".equals(u.getScheme())', '  && "www.aurora.example".equals(u.getHost())', '  && u.getUserInfo() == null')],
      active: 'Enlace.java',
      output: { cmd: 'probar.sh segura', lines: ['PASA  abre la pagina propia', 'PASA  rechaza paginas ajenas'] },
    },
  ],
};

export const CIBER17_FIRMA: LiveCodeConfig = {
  title: 'Firma: no basta con que sea válida',
  steps: [
    {
      caption: 'Se cambia un solo bit del código: la firma deja de ser válida.',
      files: [f('firmas.sh', 'datos[datos.find(b\'classes.dex\') + 200] ^= 1')],
      active: 'firmas.sh',
      output: { cmd: 'apksigner verify', lines: ['alterada.apk: FIRMA NO VÁLIDA'] },
    },
    {
      caption: 'Un desconocido la firma de nuevo con el mismo nombre. La firma es válida, la llave no es la tuya.',
      files: [f('firmas.sh', 'apksigner sign --ks /tmp/otro.jks \\', '  --out /tmp/falsa.apk notas-segura.apk')],
      active: 'firmas.sh',
      output: { cmd: 'comparar certificados', lines: ['falsa.apk: firma válida', 'usa otra llave: Android rechaza la actualización'] },
    },
    {
      caption: 'Antes de publicar se exige todo: firma, pruebas y ningún hallazgo sin aceptar.',
      files: [f('terminal', 'bash publicar.sh insegura', 'bash publicar.sh segura')],
      active: 'terminal',
      output: { cmd: 'publicar.sh', lines: ['RECHAZO: 6 hallazgos sin aceptar', 'LISTA PARA PUBLICAR: notas-segura.apk'] },
    },
  ],
};
