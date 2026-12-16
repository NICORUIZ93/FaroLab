// «Código vivo»: a la izquierda los archivos, a la derecha la página que producen.
// Cada paso es una foto completa de los archivos; lo que cambió respecto al paso
// anterior se resalta solo. Un paso puede dejar escribir un valor y la página se
// actualiza al instante. Aquí va solo la lógica (sin Angular) para poder probarla.

/** Un archivo del proyecto (o la terminal, con `name: 'Terminal'`). */
export interface LiveFile {
  name: string;
  code: string;
}

/** Valor que el estudiante puede escribir dentro de una línea. */
export interface LiveEdit {
  /** Archivo y línea (empezando en 0) donde va el campo. */
  file: string;
  line: number;
  /** Lo que va antes y después del campo en esa línea. */
  prefix: string;
  suffix: string;
  initial: string;
  /** Qué se escribe ahí, para lectores de pantalla («Texto del título»). */
  label: string;
  maxLength?: number;
}

/**
 * Controles que funcionan dentro de la página de ejemplo, para que el estudiante
 * pruebe lo que hace el código: un botón que suma o reinicia el contador (%n%),
 * o un campo de texto cuyo valor aparece donde dice %valor%.
 */
export type LiveControl =
  | {
    kind: 'boton'; text: string;
    /** sumar/restar mueven el contador `paso` unidades; alternar lo cambia entre 0 y 1. */
    op: 'sumar' | 'restar' | 'reiniciar' | 'alternar' | 'poner' | 'nada';
    /** Para `poner`: el valor que toma el contador. */
    valor?: number;
    paso?: number; min?: number; max?: number;
    /** El botón se desactiva cuando el contador llega a 0 (como [disabled] en el código). */
    desactivarEnCero?: boolean;
  }
  | { kind: 'campo'; label: string; placeholder?: string };

export interface LiveStep {
  /** Una o dos frases: qué cambió y qué produce. */
  caption: string;
  files: LiveFile[];
  /** Archivo que se muestra en este paso. */
  active: string;
  /** Líneas a resaltar (desde 0). Si no se dan, se resaltan las que cambiaron. */
  highlight?: number[];
  /** HTML de la página; `%valor%` se reemplaza por lo que escribe el estudiante. */
  preview?: string;
  /** La página no se pudo construir (hay un error): se muestra así. */
  previewError?: string;
  edit?: LiveEdit;
  controls?: LiveControl[];
  /** Ruta que muestra la barra del navegador según el contador (para el capítulo de rutas). */
  urls?: string[];
  /** Valor inicial del contador %n% (0 si no se da). */
  start?: number;
  /**
   * Programas que no son una página (JavaScript o TypeScript con Node): a la derecha se ve
   * la terminal con el comando y lo que imprimió, en vez del navegador.
   */
  output?: { cmd: string; lines: string[] };
  /**
   * Captura real de la pantalla (simulador de iPhone): a la derecha se ve el
   * resultado renderizado dentro de un marco de iPhone, en vez de la terminal.
   * `caption` describe qué se observa.
   */
  captura?: string;
}

export interface LiveCodeConfig {
  title: string;
  steps: LiveStep[];
}

export interface ShownLine {
  n: number;
  text: string;
  changed: boolean;
  /** Si la línea tiene el campo editable, sus partes. */
  edit?: { prefix: string; suffix: string };
}

export const TERMINAL = 'Terminal';
/** La consola del navegador (F12): ahí salen los errores que pasan con la página abierta. */
export const CONSOLA = 'Consola (F12)';
export const isConsoleLike = (name: string): boolean => name === TERMINAL || name === CONSOLA;

/** La misma expresión que usa el validador email() de Angular 22 (@angular/forms/signals). */
const EMAIL_REGEXP = /^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

/** Como Angular: un correo vacío no es inválido para email() (para eso está required). */
export function emailInvalido(value: string): boolean {
  return value !== '' && !EMAIL_REGEXP.test(value);
}

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Líneas (desde 0) de `next` que no estaban en `prev`; cuenta repeticiones. */
export function changedLines(prev: string | undefined, next: string): number[] {
  if (prev === undefined) return [];
  const pool = new Map<string, number>();
  for (const line of prev.split('\n')) pool.set(line, (pool.get(line) ?? 0) + 1);
  const out: number[] = [];
  next.split('\n').forEach((line, i) => {
    const left = pool.get(line) ?? 0;
    if (left > 0) pool.set(line, left - 1);
    else if (line.trim()) out.push(i);
  });
  return out;
}

export function fileOf(step: LiveStep, name: string): LiveFile | undefined {
  return step.files.find(f => f.name === name);
}

/** Líneas del archivo activo de un paso, con lo que cambió marcado. */
export function shownLines(steps: LiveStep[], index: number): ShownLine[] {
  const step = steps[index];
  const file = fileOf(step, step.active);
  if (!file) return [];
  // Se compara con la última vez que ese archivo apareció (no solo con el paso anterior).
  let before: string | undefined = index > 0 ? '' : undefined;
  for (let i = index - 1; i >= 0; i--) {
    const earlier = fileOf(steps[i], step.active);
    if (earlier) { before = earlier.code; break; }
  }
  const marked = new Set(step.highlight ?? changedLines(before, file.code));
  return file.code.split('\n').map((text, i) => {
    const line: ShownLine = { n: i + 1, text, changed: marked.has(i) };
    if (step.edit && step.edit.file === step.active && step.edit.line === i) {
      line.edit = { prefix: step.edit.prefix, suffix: step.edit.suffix };
    }
    return line;
  });
}

/**
 * HTML de la página con el valor escrito, el contador %n% (y su doble, %n*2%) y
 * clases que dependen del contador (%n<2?clase%) (escapado: nunca se inyecta HTML del estudiante).
 * Los <h1> de la página de ejemplo se dibujan como <div class="cv-h1">: la lección ya
 * tiene su propio h1 y un lector de pantalla no debe encontrar varios títulos principales.
 */
export function fillPreview(html: string, value: string, n = 0): string {
  return html
    // %vacio?clase%, %lleno?clase%, %email-mal?clase% y %email-bien?clase%: según lo escrito.
    .replace(/%(vacio|lleno|email-mal|email-bien)\?([\w-]+)%/g, (_, cond: string, cls: string) => {
      const ok = cond === 'vacio' ? value === '' : cond === 'lleno' ? value !== ''
        : cond === 'email-mal' ? emailInvalido(value) : !emailInvalido(value);
      return ok ? cls : '';
    })
    .split('%valor%').join(escapeHtml(value))
    // %n<2?clase%: pone «clase» solo si se cumple la condición sobre el contador.
    .replace(/%n(<|>|===|!==)(\d+)\?([\w-]+)%/g, (_, op: string, k: string, cls: string) => {
      const v = Number(k);
      const ok = op === '<' ? n < v : op === '>' ? n > v : op === '===' ? n === v : n !== v;
      return ok ? cls : '';
    })
    // %items:Tarea%: n elementos <li> («Tarea 1», «Tarea 2»…), como los que pinta un @for.
    .replace(/%items:([^%]+)%/g, (_, label: string) =>
      Array.from({ length: n }, (__, i) => `<li>${escapeHtml(label)} ${i + 1}</li>`).join(''))
    .replace(/%n\*(\d+)%/g, (_, k: string) => String(n * Number(k)))
    .split('%n%').join(String(n))
    .replace(/<h1>/g, '<div class="cv-h1">').replace(/<\/h1>/g, '</div>');
}

/** Pestañas: los archivos del paso, en el orden en que aparecen. */
export function tabs(step: LiveStep): string[] {
  return step.files.map(f => f.name);
}

/** Nuevo valor del contador al tocar un botón de la página. */
export function applyControl(n: number, c: Extract<LiveControl, { kind: 'boton' }>): number {
  const paso = c.paso ?? 1;
  const min = c.min ?? 0;
  const max = c.max ?? Number.POSITIVE_INFINITY;
  switch (c.op) {
    case 'sumar': return Math.min(n + paso, max);
    case 'restar': return Math.max(n - paso, min);
    case 'alternar': return n ? 0 : 1;
    case 'poner': return c.valor ?? 0;
    case 'nada': return n;
    default: return 0;
  }
}
