import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Las salidas vienen de la ejecución real del laboratorio.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CL26_VECTORES: LiveCodeConfig = {
  title: 'Un texto, una lista de números',
  steps: [
    {
      caption: 'Cada posición cuenta palabras de un tema.',
      files: [f('vector.py', '[sum(p in tema for p in palabras)', ' for tema in TEMAS] + [0.1]')],
      active: 'vector.py',
      output: { cmd: 'vector("¿Cuándo llega mi paquete?")', lines: ['[2.0, 0.0, 0.0, 0.1]'] },
    },
    {
      caption: 'Si no conoce ninguna palabra, todo queda en cero.',
      files: [f('vector.py', 'TEMAS = [ envíos, pagos, devoluciones ]')],
      active: 'vector.py',
      output: { cmd: 'vector("¿Venden bicicletas?")', lines: ['[0.0, 0.0, 0.0, 0.1]'] },
    },
  ],
};

export const CL26_BUSCAR: LiveCodeConfig = {
  title: 'El filtro decide qué se encuentra',
  steps: [
    {
      caption: 'El cliente solo busca entre lo público.',
      files: [f('buscar.py', 'orden += ["--filter", json.dumps({"audiencia": "publico"})]')],
      active: 'buscar.py',
      output: { cmd: 'python3 buscar.py publico "quiero un reembolso"', lines: ['0.00 devoluciones', '1.00 pagos'] },
    },
    {
      caption: 'Soporte encuentra también el documento interno.',
      files: [f('buscar.py', 'if audiencia == "publico":')],
      active: 'buscar.py',
      output: { cmd: 'python3 buscar.py soporte "quiero un reembolso"', lines: ['0.00 margen', '0.00 devoluciones'] },
    },
  ],
};

export const CL26_RESPONDER: LiveCodeConfig = {
  title: 'Buscar primero, preguntar después',
  steps: [
    {
      caption: 'Con una fuente cercana, se arma la petición.',
      files: [f('asistente.py', 'mensaje = f"Documentos:\\n{contexto}\\n\\nPregunta: {pregunta}"')],
      active: 'asistente.py',
      output: { cmd: 'python3 asistente.py "¿cuándo llega mi paquete?"', lines: ['fuentes: envios', 'modelo: Floci stub response ...'] },
    },
    {
      caption: 'Sin fuente cercana, no se llama al modelo.',
      files: [f('asistente.py', 'if not fuentes:', '    sys.exit()')],
      active: 'asistente.py',
      output: { cmd: 'python3 asistente.py "¿venden bicicletas?"', lines: ['No tengo esa información. Te paso con una persona.'] },
    },
  ],
};

export const CL26_EVALUAR: LiveCodeConfig = {
  title: 'La prueba muestra el fallo antes',
  steps: [
    {
      caption: 'El juguete no conoce sinónimos.',
      files: [f('evaluar.py', '("¿cuándo aterriza mi encomienda?", "envios"),')],
      active: 'evaluar.py',
      output: { cmd: 'python3 evaluar.py', lines: ['FALLA ¿cuándo aterriza mi encomienda?', '4 de 5'] },
    },
  ],
};
