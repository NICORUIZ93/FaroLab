import { LiveCodeConfig } from './codigo-vivo-model';

export const CIBER9_COMANDOS: LiveCodeConfig = {
  title: 'Inyección de comandos: el fallo y su corrección',
  steps: [
    {
      caption: 'Con shell=True, el ; encadena un segundo comando: la herramienta ejecuta lo que el atacante quiera.',
      files: [{ name: 'diagnostico.py', code: 'def ping_vulnerable(entrada):\n    return subprocess.run(f"echo verificando {entrada}",\n                          shell=True, capture_output=True, text=True).stdout' }],
      active: 'diagnostico.py',
      output: { cmd: "ping_vulnerable('127.0.0.1; echo COMPROMETIDO')", lines: ['verificando 127.0.0.1', 'COMPROMETIDO'] },
    },
    {
      caption: 'Lista blanca con regex y ejecución sin shell (argumentos en lista): la entrada maliciosa se rechaza.',
      files: [{ name: 'diagnostico.py', code: 'def ping_seguro(entrada):\n    if not re.fullmatch(r"\\d{1,3}(\\.\\d{1,3}){3}", entrada):\n        return "entrada rechazada: no es una IP válida\\n"\n    return subprocess.run(["echo", "verificando", entrada], ...).stdout' }],
      active: 'diagnostico.py',
      output: { cmd: "ping_seguro('127.0.0.1; echo COMPROMETIDO')", lines: ['entrada rechazada: no es una IP válida'] },
    },
  ],
};

export const CIBER9_SQL: LiveCodeConfig = {
  title: 'Inyección SQL: del bypass a la consulta parametrizada',
  steps: [
    {
      caption: "Sin saber la contraseña, ' OR '1'='1 hace la condición siempre verdadera y el login deja entrar como admin.",
      files: [{ name: 'login.py', code: "sql = f\"...WHERE usuario='{usuario}' AND clave='{clave}'\"" }],
      active: 'login.py',
      output: { cmd: "login_vulnerable(c, 'admin', \"' OR '1'='1\")", lines: ['entró como: admin'] },
    },
    {
      caption: 'Con parámetros (?), la base trata el texto como una contraseña literal: el truco devuelve None y la real entra.',
      files: [{ name: 'login.py', code: 'sql = "...WHERE usuario=? AND clave=?"\ncon.execute(sql, (usuario, clave))' }],
      active: 'login.py',
      output: { cmd: 'login_seguro con el truco y con la real', lines: ['con el truco: None', 'con la real: admin'] },
    },
  ],
};

export const CIBER9_CREDENCIALES: LiveCodeConfig = {
  title: 'Credenciales débiles: diccionario y bloqueo',
  steps: [
    {
      caption: 'Una contraseña común está en la primera posición del diccionario: cae al primer intento.',
      files: [{ name: 'fuerza.py', code: 'DICCIONARIO = ["123456", "password", "qwerty", ...]' }],
      active: 'fuerza.py',
      output: { cmd: 'python3 fuerza.py 123456', lines: ['contraseña adivinada en el intento 1: 123456'] },
    },
    {
      caption: 'Tras tres fallos la cuenta queda BLOQUEADO: aunque llegue la contraseña correcta, ya no se acepta.',
      files: [{ name: 'fuerza.py', code: 'self.fallos += 1\nif self.fallos >= self.max_intentos:\n    self.bloqueado = True' }],
      active: 'fuerza.py',
      output: { cmd: "[L.probar(x) for x in ['a','b','c','d','clave-buena']]", lines: ["['FALLO', 'FALLO', 'FALLO', 'BLOQUEADO', 'BLOQUEADO']"] },
    },
  ],
};
