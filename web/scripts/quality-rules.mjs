// Reglas vigentes de calidad de contenido descritas en docs/ESTANDAR.md.

/** Máximo de palabras de un párrafo de texto corrido: más que eso es texto inflado. */
export const MAX_PALABRAS_PARRAFO = 90;

const VERBOS = 'despej|integr|simplific|elev|separ|renombr|deriv|factoriz|sustitu|multiplic|divid|reemplaz|aplic|sum|rest|cancel';
/** «despejar e integrar», «elevar y simplificar»: dos operaciones en un mismo paso. */
const DOBLE_OPERACION = new RegExp(`\\b(?:${VERBOS})\\w*\\s+(?:y|e)\\s+(?:se\\s+)?(?:${VERBOS})\\w*`, 'i');

/**
 * Formato vigente: Explicación, Ejemplos y Comprueba que funciona; no incluye ejercicios.
 */
export function esFormatoTemas(md) {
  return /^#### Explicación\s*$/m.test(md);
}

// Sin preguntas ni retos: cada tema se aprende con su explicación y ejemplos que suben de a un escalón.
// Cada tema cierra con «Comprueba que funciona»: lo que el estudiante hace y lo que debe ver.
const PARTES_TEMA = ['Explicación', 'Ejemplos', 'Comprueba que funciona'];

/** Divide el capítulo en temas: [{ nombre, cuerpo }]. Cada tema termina en el siguiente H2 (fuera de código) o H3 Tema. */
export function temas(md) {
  const partes = md.split(/^### Tema \d+:\s*/m).slice(1);
  return partes.map(parte => {
    const salto = parte.indexOf('\n');
    const titulo = salto < 0 ? parte : parte.slice(0, salto);
    const rawCuerpo = salto < 0 ? '' : parte.slice(salto + 1);
    const lineas = rawCuerpo.split('\n');
    let enCodigo = false;
    const cuerpoLineas = [];
    for (const linea of lineas) {
      if (/^`{3,}/.test(linea)) enCodigo = !enCodigo;
      if (!enCodigo && /^##\s+/.test(linea)) break;
      cuerpoLineas.push(linea);
    }
    return { nombre: titulo.split(/\s+·\s+/)[0].trim(), cuerpo: cuerpoLineas.join('\n') };
  });
}

const bloques = (texto, tipo) => [...texto.matchAll(new RegExp('^```' + tipo + '[^\\n]*\\n([\\s\\S]*?)^```', 'gm'))].map(m => m[1]);

/** Párrafos de texto corrido (sin bloques de código, tablas, listas ni encabezados). */
export function parrafos(md) {
  const sinBloques = md.replace(/^```[\s\S]*?^```/gm, '\n');
  return sinBloques.split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(p => p && !/^(#|\||[-*] |\d+\. |>|<)/.test(p));
}

const palabras = texto => texto.replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, ' x ').split(/\s+/).filter(Boolean).length;

/** Comprueba que los bloques cercados con comillas invertidas estén balanceados (regla CommonMark de longitud). */
export function revisarFences(md) {
  const problemas = [];
  const lineas = md.split(/\r?\n/);
  let openTicks = 0;
  let openLine = 0;
  let openTag = '';
  for (let i = 0; i < lineas.length; i += 1) {
    const m = /^(`{3,})(.*)$/.exec(lineas[i]);
    if (!m) continue;
    const ticks = m[1].length;
    const rest = m[2].trim();
    const lineNum = i + 1;
    if (openTicks === 0) {
      openTicks = ticks;
      openLine = lineNum;
      openTag = rest;
    } else if (ticks >= openTicks && rest === '') {
      openTicks = 0;
      openLine = 0;
      openTag = '';
    } else if (ticks === openTicks && openTag === '' && /^[a-z0-9_-]+$/i.test(rest)) {
      problemas.push(`bloque de código desbalanceado cerca de la línea ${openLine} (posible cierre extra antes de \`\`\`${rest} en línea ${lineNum})`);
      openLine = lineNum;
      openTag = rest;
    }
  }
  if (openTicks > 0) {
    problemas.push(`bloque de código sin cerrar (abierto en línea ${openLine})`);
  }
  return problemas;
}

const CAMPOS_PRACTICA = new Set([
  'id', 'pregunta', 'respuesta', 'unidad', 'tolerancia', 'pista', 'solucion', 'paso',
  'opciones', 'tipo', 'nivel', 'expresion', 'variable', 'intervalo', 'constante', 'texto', 'forma',
]);

/** Valida que cada bloque ```practica cumpla el formato que acepta practice-quiz.ts. */
export function revisarPracticas(md) {
  const problemas = [];
  for (const m of md.matchAll(/^```practica[^\n]*\n([\s\S]*?)^```/gm)) {
    const lineas = m[1].replace(/\r/g, '').split('\n');
    const campos = {};
    const opciones = [];
    const textos = [];
    let actual = '';
    for (const raw of lineas) {
      const linea = raw.trimEnd();
      if (!linea.trim()) continue;
      const opt = /^\s*-\s+(\[x\]\s*)?(.+)$/i.exec(linea);
      if (actual === 'opciones' && opt) {
        const texto = opt[2].trim();
        opciones.push({ texto, correcta: Boolean(opt[1]) });
        if (/\s\*$/.test(texto)) {
          problemas.push(`bloque ${campos['id'] ?? '(sin id)'}: opción marcada con «*» en lugar de «[x]» («${texto.slice(0, 50)}»)`);
        }
        const abre = (texto.match(/\\\(/g) ?? []).length;
        const cierra = (texto.match(/\\\)/g) ?? []).length;
        if (abre !== cierra) {
          problemas.push(`bloque ${campos['id'] ?? '(sin id)'}: delimitadores LaTeX desbalanceados en opción («${texto.slice(0, 50)}»)`);
        }
        continue;
      }
      const field = /^([a-záéíóúñ]+):\s?(.*)$/i.exec(linea);
      if (field) {
        actual = field[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!CAMPOS_PRACTICA.has(actual)) {
          problemas.push(`bloque ${campos['id'] ?? '(sin id)'}: campo desconocido «${actual}:»`);
        }
        if (actual === 'texto') textos.push(field[2].trim());
        else if (actual !== 'paso') campos[actual] = field[2].trim();
      } else if (actual && actual !== 'paso') {
        campos[actual] = `${campos[actual] ?? ''} ${linea.trim()}`.trim();
      }
    }
    const id = campos['id'] ?? '(sin id)';
    if (!campos['pregunta']) {
      problemas.push(`bloque ${id}: falta campo «pregunta:»`);
      continue;
    }
    if (opciones.length) {
      if (!opciones.some(o => o.correcta)) {
        problemas.push(`bloque ${id}: «opciones:» sin ninguna respuesta marcada con [x]`);
      }
    } else if (!campos['respuesta'] && !campos['expresion'] && !textos.length) {
      problemas.push(`bloque ${id}: falta «opciones:», «respuesta:», «expresion:» o «texto:»`);
    }
  }
  return problemas;
}

/** Comprueba que los niveles de los temas dentro de un capítulo no retrocedan y no haya referencias adelantadas. */
export function revisarLinealidadTemas(md) {
  const problemas = [];
  const NIVELES = {
    'Básico': 0, 'Fundamentos': 0,
    'Intermedio': 1, 'Aplicación': 1,
    'Avanzado': 2, 'Integración': 2,
    'Experto': 3,
  };
  let prevRank = -1;
  let prevNum = 0;
  for (const m of md.matchAll(/^### Tema (\d+):\s*([^\n]+)$/gm)) {
    const num = Number(m[1]);
    if (prevNum > 0 && num !== prevNum + 1) {
      problemas.push(`numeración de temas discontinua: Tema ${num} después de Tema ${prevNum}`);
    }
    prevNum = num;
    const partes = m[2].split('·').map(s => s.trim());
    const lvl = partes[1] ?? '';
    const rank = NIVELES[lvl];
    if (rank !== undefined) {
      if (prevRank !== -1 && rank < prevRank) {
        problemas.push(`retroceso de nivel en Tema ${num} («${lvl}» tras un tema de nivel superior)`);
      }
      prevRank = Math.max(prevRank, rank);
    }
  }
  const sinCodigo = md.replace(/^```[\s\S]*?^```/gm, '\n');
  for (const m of sinCodigo.matchAll(/lo ver[áa]s en el [Tt]ema \d+|ver[áa]s m[áa]s adelante|m[áa]s adelante veremos/gi)) {
    problemas.push(`referencia adelantada prohibida («${m[0]}»): explica el concepto antes de usarlo`);
  }
  return problemas;
}

/** Devuelve la lista de problemas del capítulo (vacía si cumple el formato). */
export function revisarCapitulo(md, { disciplina = 'programacion' } = {}) {
  if (esFormatoTemas(md)) return revisarTemas(md, { disciplina });
  return [];
}

/** Reglas comunes: soluciones paso a paso, una operación por paso, párrafos cortos y sin repetir. */
function revisarComun(md, problemas) {
  if (/Entiende cada pieza|^Más ejemplos, de a un escalón/m.test(md)) problemas.push('texto repetido: tabla «Entiende cada pieza» o frase de relleno');
  bloques(md, 'practica').forEach(b => {
    const id = /^id:\s*(\S+)/m.exec(b)?.[1] ?? '(sin id)';
    // Una frase libre no se puede calificar con justicia: esa pregunta va con opciones.
    [...b.matchAll(/^texto:\s*(.+)$/gm)].filter(m => m[1].trim().split(/\s+/).length > 4)
      .forEach(m => problemas.push(`la práctica ${id} pide escribir una frase («${m[1].slice(0, 50)}»): usa opciones`));
    if ((b.match(/^paso:/gm) ?? []).length < 2) problemas.push(`la práctica ${id} no tiene solución paso a paso (mínimo 2 líneas paso:)`);
  });
  [...md.matchAll(/^paso:\s*(.+)$/gm)].map(m => m[1]).forEach(paso => {
    const sinFormulas = paso.replace(/\\\([\s\S]*?\\\)/g, ' ');
    if (DOBLE_OPERACION.test(sinFormulas)) problemas.push(`paso con dos operaciones a la vez: «${paso.slice(0, 80)}»`);
  });
  const vistos = new Map();
  parrafos(md).forEach(p => {
    const n = palabras(p);
    if (n > MAX_PALABRAS_PARRAFO) problemas.push(`párrafo de ${n} palabras (máximo ${MAX_PALABRAS_PARRAFO}): «${p.slice(0, 60)}…»`);
    const clave = p.toLowerCase().replace(/\s+/g, ' ');
    // Una línea que solo declara el archivo de un bloque (`ruta/archivo`) puede repetirse: el archivo se reescribe.
    if (clave.length > 60 && !/^`[^`\s]+`:?$/.test(clave)) {
      if (vistos.has(clave)) problemas.push(`párrafo repetido: «${p.slice(0, 60)}…»`);
      vistos.set(clave, true);
    }
  });
}

function revisarTemas(md, { disciplina }) {
  const problemas = [];
  const lista = temas(md);
  const esMatematicas = disciplina === 'matematicas';
  const esProyecto = disciplina === 'proyecto';
  if (!lista.length) problemas.push('no tiene temas');
  lista.forEach(({ nombre, cuerpo }) => {
    const partes = [...cuerpo.matchAll(/^#### (.+?)\s*$/gm)].map(m => m[1]);
    // En matemáticas y electrónica el cierre es opcional: mejor ninguno que uno genérico.
    const sinCierre = esMatematicas && partes.join('|') === PARTES_TEMA.slice(0, 2).join('|');
    if (!sinCierre && partes.join('|') !== PARTES_TEMA.join('|')) {
      problemas.push(`el tema «${nombre}» debe tener, en orden: ${PARTES_TEMA.join(', ')} (tiene: ${partes.join(', ') || 'ninguna'})`);
      return;
    }
    const parte = titulo => cuerpo.split(/^#### /m).find(x => x.startsWith(titulo))?.slice(titulo.length) ?? '';
    const ejemplos = parte('Ejemplos');
    if (esMatematicas) {
      if (!ejemplos.trim()) problemas.push(`«${nombre}»: «Ejemplos» no tiene contenido`);
    } else if (esProyecto) {
      const tieneFiguraSvg = /!\[[^\]]*\]\(\/content\/figures\/[^)]+\.svg\)/.test(ejemplos);
      if (!bloques(ejemplos, 'animacion').length && !bloques(ejemplos, 'mermaid').length && !tieneFiguraSvg) {
        problemas.push(`«${nombre}»: los ejemplos necesitan una animación o un diagrama Mermaid / SVG`);
      }
    } else {
      if (!bloques(ejemplos, 'animacion').length) problemas.push(`«${nombre}»: los ejemplos necesitan una animación de código vivo`);
      // Cada ejemplo escrito muestra el código completo y su resultado (```resultado o ```salida), no pedazos sueltos.
      if (bloques(ejemplos, 'pasos').length) problemas.push(`«${nombre}»: los ejemplos van con el código completo y su resultado, no en bloques \`\`\`pasos`);
    }
    const codigos = [...ejemplos.matchAll(/^```([a-z]+)\s*$/gm)].map(m => m[1])
      .filter(l => !['animacion', 'resultado', 'salida', 'mermaid', ...(esMatematicas ? ['pasos', 'practica'] : [])].includes(l));
    const resultados = bloques(ejemplos, 'resultado').length + bloques(ejemplos, 'salida').length;
    if (codigos.length && !resultados) problemas.push(`«${nombre}»: los ejemplos con código necesitan su \`\`\`resultado o \`\`\`salida`);
  });
  // Todo debe estar en la página (funciona sin conexión): enlaces externos solo para ir más allá.
  // Dentro de un bloque de código un enlace es texto de ejemplo, no un enlace de la página.
  if (/modifica o quita temporalmente la pieza central|invierte un signo o cambia el orden de un factor/.test(md)) {
    problemas.push('tiene ejercicios de plantilla: escribe qué cambiar y qué se debe observar');
  }
  md.replace(/^```[\s\S]*?^```/gm, '\n').split('\n').forEach(linea => {
    if (/\]\(https?:\/\//.test(linea) && !/^\*\*Para ir más allá:\*\*/.test(linea.trim())) {
      problemas.push(`enlace externo fuera de «Para ir más allá»: «${linea.trim().slice(0, 70)}»`);
    }
  });
  revisarComun(md, problemas);
  return problemas;
}
