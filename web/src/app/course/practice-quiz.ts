import { renderStepItem } from './lesson-blocks';
import { checkExpressionAnswer, cleanAnswer, compileExpression } from './math-expr';

/**
 * Práctica que se califica sola (corrección inmediata + pista + solución).
 *
 * En el Markdown de una lección se escribe así:
 *
 *   ```practica
 *   id: ohm-1
 *   pregunta: Una resistencia de \(2\ \text{k}\Omega\) tiene 10 V. ¿Qué corriente circula?
 *   respuesta: 5
 *   unidad: mA
 *   tolerancia: 2%
 *   pista: Usa \(I = V/R\) y pasa los kΩ a Ω.
 *   solucion: \(I = 10/2000 = 0{,}005\ \text{A} = 5\ \text{mA}\).
 *   ```
 *
 * o, con opción múltiple (la correcta lleva [x]):
 *
 *   ```practica
 *   id: serie-1
 *   pregunta: ¿Cómo están conectadas?
 *   opciones:
 *   - En serie
 *   - [x] En paralelo
 *   pista: ...
 *   solucion: ...
 *   ```
 *
 * o con respuesta simbólica (se compara evaluando en varios puntos):
 *
 *   ```practica
 *   id: edo-1
 *   tipo: escalon        (gancho | escalon | mezcla)
 *   nivel: 2             (1 a 5: lo difícil que es el escalón)
 *   pregunta: Resuelve \(y' = 3x^2\) con \(y(0)=1\).
 *   expresion: x^3 + 1
 *   variable: x
 *   intervalo: 0.5..3    (opcional: dónde se evalúa)
 *   constante: si        (opcional: acepta + C, para antiderivadas)
 *   ```
 *
 * o con un comando o línea de código (una línea `texto:` por cada respuesta válida;
 * no importan los espacios repetidos ni las mayúsculas):
 *
 *   ```practica
 *   id: cli-1
 *   pregunta: ¿Qué comando arranca el servidor de desarrollo?
 *   texto: npm start
 *   texto: ng serve
 *   ```
 *
 * o con respuesta en fracción («-3/4»); con `forma: fraccion` se exige la
 * fracción simplificada (no se acepta 0,75 ni 6/8):
 *
 *   ```practica
 *   id: frac-1
 *   pregunta: Suma \(\tfrac12 + \tfrac14\).
 *   respuesta: 3/4
 *   forma: fraccion
 *   ```
 *
 * content.service convierte el bloque en HTML con solo clases (Angular sanitiza
 * los data-* y los id del [innerHTML]); lesson-viewer añade los controles.
 */

export type PracticeKind = 'gancho' | 'escalon' | 'mezcla';

export interface PracticeSpec {
  id: string;
  question: string;
  kind?: PracticeKind;
  level?: number;
  expression?: string;
  variable?: string;
  range?: [number, number];
  upToConstant?: boolean;
  answer?: number;
  unit?: string;
  /** Respuestas de texto válidas (comandos o código), ya normalizadas. */
  texts?: string[];
  /** Exige escribir la respuesta como fracción simplificada (o entero). */
  fraction?: boolean;
  tolerance: number;
  options?: { text: string; correct: boolean }[];
  hint?: string;
  solution?: string;
  /** Solución paso a paso (campos `paso:` repetidos); se muestra un paso por clic. */
  steps?: string[];
}

const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, 'µ': 1e-6, 'μ': 1e-6, u: 1e-6, m: 1e-3, '': 1, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
const BASE_UNITS = ['Ω', 'ohm', 'ohms', 'V', 'A', 'W', 'F', 'H', 'Hz', 's', 'J', 'C', 'S', 'VA', 'var', 'rad/s', 'rad', 'dB', '°', 'm', 'g', 'N', 'T', 'Wb', 'Pa', '%'];

/** Lee el texto del bloque ```practica. Devuelve null si le falta lo esencial. */
export function parsePracticeBlock(text: string): PracticeSpec | null {
  const lines = text.replace(/\r/g, '').split('\n');
  const fields: Record<string, string> = {};
  const options: { text: string; correct: boolean }[] = [];
  const steps: string[] = [];
  const texts: string[] = [];
  let current = '';
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const option = /^\s*-\s+(\[x\]\s*)?(.+)$/i.exec(line);
    if (current === 'opciones' && option) {
      options.push({ text: option[2].trim(), correct: Boolean(option[1]) });
      continue;
    }
    const field = /^([a-záéíóúñ]+):\s?(.*)$/i.exec(line);
    if (field) {
      current = field[1].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (current === 'paso') steps.push(field[2].trim());
      else if (current === 'texto') texts.push(field[2].trim());
      else fields[current] = field[2].trim();
    } else if (current === 'paso' && steps.length) {
      steps[steps.length - 1] = `${steps[steps.length - 1]} ${line.trim()}`;
    } else if (current) {
      fields[current] = `${fields[current]} ${line.trim()}`.trim();
    }
  }
  const question = fields['pregunta'];
  if (!question) return null;
  const spec: PracticeSpec = {
    id: (fields['id'] || question.slice(0, 40)).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''),
    question,
    tolerance: parseTolerance(fields['tolerancia']),
    hint: fields['pista'] || undefined,
    solution: fields['solucion'] || undefined,
    steps: steps.length ? steps : undefined,
  };
  const kind = (fields['tipo'] ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (kind === 'gancho' || kind === 'escalon' || kind === 'mezcla') spec.kind = kind;
  const level = Number(fields['nivel']);
  if (Number.isInteger(level) && level >= 1 && level <= 5) spec.level = level;
  if (options.length) {
    if (!options.some(o => o.correct)) return null;
    spec.options = options;
  } else if (texts.length) {
    spec.texts = texts.map(normalizeText).filter(Boolean);
    if (!spec.texts.length) return null;
  } else if (fields['expresion']) {
    spec.expression = fields['expresion'];
    spec.variable = (fields['variable'] || 'x').trim();
    const range = /^\s*(-?[\d.,]+)\s*\.\.\s*(-?[\d.,]+)\s*$/.exec(fields['intervalo'] ?? '');
    if (range) spec.range = [Number(range[1].replace(',', '.')), Number(range[2].replace(',', '.'))];
    spec.upToConstant = /^(si|sí|true|1)$/i.test((fields['constante'] ?? '').trim());
    try { compileExpression(cleanAnswer(spec.expression), [spec.variable]); } catch { return null; }
  } else {
    const answer = parseNumber(fields['respuesta'] ?? '');
    if (answer === null) return null;
    spec.answer = answer;
    spec.unit = fields['unidad'] || undefined;
    if (/^fracci[oó]n$/i.test((fields['forma'] ?? '').trim())) spec.fraction = true;
  }
  return spec;
}

function parseTolerance(raw: string | undefined): number {
  if (!raw) return 0.01;
  const pct = /^([\d.,]+)\s*%$/.exec(raw.trim());
  if (pct) return Number(pct[1].replace(',', '.')) / 100;
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0.01;
}

/** Número en notación española o inglesa: «0,005», «5e-3», «−2,5», «1.000,5». */
export function parseNumber(raw: string): number | null {
  let s = raw.trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (!s) return null;
  s = s.replace(/[x×·]10\^?(-?\d+)/i, 'e$1');
  // Un solo punto es decimal («1.732», «0.707»). Solo son miles con dos grupos o con coma decimal.
  if (/^-?[1-9]\d{0,2}((\.\d{3}){2,}(,\d+)?|\.\d{3},\d+)$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  const frac = /^(-?\d+)\/(-?\d+)$/.exec(s);
  if (frac) return Number(frac[2]) === 0 ? null : Number(frac[1]) / Number(frac[2]);
  if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Separa «4,7 kΩ» en número y unidad; acepta que el estudiante no escriba la unidad. */
export function splitValueAndUnit(raw: string): { value: number | null; unit: string } {
  const m = /^\s*([-−–]?\d+\s*\/\s*[-−–]?\d+|[-−–]?[\d.,]+(?:\s*(?:e|[x×·]10\^?)\s*-?\d+)?)\s*(.*)$/i.exec(raw.trim());
  if (!m) return { value: null, unit: '' };
  return { value: parseNumber(m[1]), unit: m[2].trim() };
}

function unitFactor(unit: string): { base: string; factor: number } | null {
  const u = unit.trim();
  if (!u) return { base: '', factor: 1 };
  for (const base of [...BASE_UNITS].sort((a, b) => b.length - a.length)) {
    if (u === base) return { base, factor: 1 };
    if (u.endsWith(base)) {
      const prefix = u.slice(0, u.length - base.length);
      if (prefix in PREFIX) return { base, factor: PREFIX[prefix] };
    }
  }
  return null;
}

/** Quita comillas invertidas, espacios sobrantes y mayúsculas para comparar comandos y código. */
export function normalizeText(raw: string): string {
  return raw.trim().replace(/^`+|`+$/g, '').replace(/\s+/g, ' ').replace(/\s*;\s*$/, '')
    // Los espacios junto a signos no cambian el código: «{{ x }}» = «{{x}}», «<a />» = «<a/>».
    .replace(/\s*([{}()[\]<>|=;,:'"\/])\s*/g, '$1')
    .toLowerCase();
}

/** Abreviaturas oficiales de comandos: quien escribe la forma corta también acertó. */
const ALIASES: [RegExp, string][] = [
  [/^npx /, ''], [/^sudo (?!-)/, ''],
  [/^npm run start\b/, 'npm start'], [/^npm i\b/, 'npm install'],
  [/^ng s\b/, 'ng serve'], [/^ng b\b/, 'ng build'], [/^ng t\b/, 'ng test'], [/^ng n\b/, 'ng new'], [/^ng g\b/, 'ng generate'],
  [/^docker-compose\b/, 'docker compose'], [/^docker container (?=run|exec|logs|stats|inspect|stop|start|rm)/, 'docker '],
  [/^k (?=get|describe|logs|apply|delete|exec)/, 'kubectl '],
];

/** Lo que cambia al escribir en un celular o pegar desde una terminal, sin cambiar la respuesta. */
function looseText(raw: string): string {
  let s = normalizeText(raw.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[—–]/g, '--').replace(/^\s*[$>#]\s+/, ''))
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.!?]+$/, '');
  for (const [from, to] of ALIASES) s = s.replace(from, to);
  return s;
}

/** El nombre sin adornos: «@Component» = «Component», «inject()» = «inject», «".arb"» = «arb». */
const bareText = (s: string): string => s.replace(/^["'@.(]+|["').]+$/g, '').replace(/\($/, '');

const words = (s: string): string[] => s.split(/[^\p{L}\p{N}_$-]+/u).filter(Boolean).map(w => (w.length > 4 ? w.replace(/s$/, '') : w));

/** ¿Las palabras esperadas aparecen seguidas dentro de la respuesta? («docker run -d nginx» contiene «docker run»). */
function containsPhrase(given: string[], expected: string[]): boolean {
  return given.some((_, i) => expected.every((w, k) => given[i + k] === w));
}

function distanceIsOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1)) return true;
  return a.slice(i, i + 2) === [...b.slice(i, i + 2)].reverse().join('') && a.slice(i + 2) === b.slice(i + 2);
}

export function checkTextAnswer(input: string, texts: string[]): PracticeVerdict {
  const given = normalizeText(input);
  if (!given) return 'invalid';
  if (texts.includes(given)) return 'correct';
  const loose = looseText(input);
  const bare = bareText(loose);
  const expected = texts.map(t => bareText(looseText(t)) || looseText(t));
  if (expected.includes(bare) || expected.includes(loose)) return 'correct';
  // Una frase corta que contiene la respuesta vale, salvo que niegue o enumere varias opciones.
  const mine = words(loose);
  const hedges = /\b(no|nunca|ni|o|y|or|and|not)\b|[,|]/.test(loose) || /\s\/\s/.test(input);
  if (!hedges && mine.length <= 9) {
    for (const e of expected) {
      const parts = words(e);
      if (e.length >= 3 && parts.length && containsPhrase(mine, parts)) return 'correct';
    }
  }
  return expected.some(e => e.length >= 5 && distanceIsOne(bare, e)) ? 'close' : 'wrong';
}

export type PracticeVerdict = 'correct' | 'wrong' | 'close' | 'unit' | 'invalid' | 'simplify' | 'fraction';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** Revisa que la respuesta esté escrita como entero o fracción simplificada. */
function fractionForm(input: string): 'ok' | 'simplify' | 'fraction' {
  const s = input.trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (/^-?\d+$/.test(s)) return 'ok';
  const m = /^(-?\d+)\/(-?\d+)$/.exec(s);
  if (!m) return 'fraction';
  const [num, den] = [Number(m[1]), Number(m[2])];
  if (den < 0 || den === 1 || gcd(Math.abs(num), den) !== 1) return 'simplify';
  return 'ok';
}

/** Compara la respuesta del estudiante con la esperada (tolerancia relativa, prefijos SI). */
export function checkNumericAnswer(input: string, spec: PracticeSpec): PracticeVerdict {
  if (spec.answer === undefined) return 'invalid';
  const { value, unit } = splitValueAndUnit(input);
  if (value === null) return 'invalid';
  let scaled = value;
  if (unit && spec.unit) {
    const given = unitFactor(unit);
    const expected = unitFactor(spec.unit);
    if (!given || !expected || given.base.toLowerCase() !== expected.base.toLowerCase()) return 'unit';
    scaled = value * given.factor / expected.factor;
  }
  const target = spec.answer;
  const tol = Math.max(Math.abs(target) * spec.tolerance, 1e-12);
  // El estudiante puede escribir «4.700» queriendo decir 4700: también se acepta esa lectura.
  const thousands = /^\s*-?[1-9]\d{0,2}\.\d{3}(?![\d.,])/.test(input) ? scaled * 1000 : scaled;
  if (Math.abs(scaled - target) > tol && Math.abs(thousands - target) > tol) return 'wrong';
  if (spec.fraction) {
    const form = fractionForm(input);
    if (form !== 'ok') return form;
  }
  return 'correct';
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * HTML del bloque. Los datos para calificar viajan como JSON en un <span> oculto,
 * porque el sanitizador de Angular elimina los atributos data-*.
 */
export function renderPracticeHtml(spec: PracticeSpec, inline: (md: string) => string): string {
  const meta = escapeHtml(JSON.stringify({
    id: spec.id, answer: spec.answer, unit: spec.unit, tolerance: spec.tolerance,
    expression: spec.expression, variable: spec.variable, range: spec.range, upToConstant: spec.upToConstant,
    kind: spec.kind, level: spec.level, fraction: spec.fraction, texts: spec.texts,
  }));
  const label = spec.kind === 'gancho' ? 'Para arrancar: este sale seguro'
    : spec.kind === 'mezcla' ? '¿Qué método es? Reconoce y resuelve'
    : 'Practica y comprueba';
  const stars = spec.level ? `<span class="practica-stars" aria-label="Dificultad ${spec.level} de 5">${'●'.repeat(spec.level)}${'○'.repeat(5 - spec.level)}</span>` : '';
  const options = spec.options
    ? `<ol class="practica-options">${spec.options.map(o => `<li class="practica-opt${o.correct ? ' practica-opt--ok' : ''}">${inline(o.text)}</li>`).join('')}</ol>`
    : '';
  const kindClass = spec.kind ? ` practica-card--${spec.kind}` : '';
  return `<div class="practica-card${kindClass}"><span class="practica-meta">${meta}</span>`
    + `<div class="practica-label"><span class="practica-step"></span>${label}${stars}</div>`
    + `<div class="practica-q">${inline(spec.question)}</div>${options}`
    + (spec.hint ? `<div class="practica-hint"><strong>Pista:</strong> ${inline(spec.hint)}</div>` : '')
    + (spec.steps
      ? `<div class="practica-sol"><strong>Solución paso a paso</strong><div class="pasos-card pasos-card--sol"><ol class="pasos-list">${spec.steps.map(st => renderStepItem(st, inline)).join('')}</ol></div>${spec.solution && !spec.steps.includes(spec.solution) ? `<p>${inline(spec.solution)}</p>` : ''}</div>`
      : spec.solution ? `<div class="practica-sol"><strong>Solución:</strong> ${inline(spec.solution)}</div>` : '')
    + `</div>`;
}

export interface PracticeContext {
  isDone(id: string): boolean;
  onCorrect(id: string, label: string, firstTry: boolean): void;
  onWrong(id: string, label: string): void;
}

const FEEDBACK: Record<PracticeVerdict, string> = {
  correct: '¡Correcto!',
  wrong: 'Todavía no. Revisa el planteamiento; si te atascas, pide una pista.',
  close: 'Casi: vas bien, pero hay un error al escribirla. Revisa letra por letra y los espacios.',
  unit: 'La unidad no corresponde a lo que se pide. Revisa qué magnitud estás calculando.',
  invalid: 'Escribe un número (puedes usar coma decimal, una fracción como -3/4 o una unidad, por ejemplo 4,7 kΩ).',
  simplify: 'El valor es correcto, pero falta simplificar: divide arriba y abajo por el mismo número hasta que no se pueda más (y deja el signo arriba).',
  fraction: 'El valor es correcto, pero escríbelo como fracción, por ejemplo -3/4.',
};

const EXPRESSION_INVALID = 'No pude leer la expresión. Escribe por ejemplo x^3/3 + 2x, e^(2x), 3sen(x) o ln|x|.';

/** Añade los controles a cada tarjeta ya renderizada (y con KaTeX aplicado). */
export function enhancePracticeCards(container: HTMLElement, ctx: PracticeContext): void {
  container.querySelectorAll<HTMLElement>('.practica-card').forEach((card, index) => {
    if (card.dataset['ready']) return;
    card.dataset['ready'] = '1';
    let meta: {
      id: string; answer?: number; unit?: string; tolerance: number;
      expression?: string; variable?: string; range?: [number, number]; upToConstant?: boolean; fraction?: boolean; texts?: string[];
    };
    try { meta = JSON.parse(card.querySelector('.practica-meta')?.textContent ?? '{}'); } catch { return; }
    const id = `practica-${meta.id || index + 1}`;
    card.id = id;
    const label = (card.querySelector('.practica-q')?.textContent ?? 'Práctica').trim().slice(0, 80);
    const hint = card.querySelector<HTMLElement>('.practica-hint');
    const sol = card.querySelector<HTMLElement>('.practica-sol');
    const optionItems = Array.from(card.querySelectorAll<HTMLLIElement>('.practica-opt'));
    let attempts = 0;
    const done = ctx.isDone(id);
    hint && (hint.hidden = true);
    sol && (sol.hidden = !done);

    const controls = document.createElement('div');
    controls.className = 'practica-controls';
    const feedback = document.createElement('p');
    feedback.className = 'practica-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');

    const extra = document.createElement('div');
    extra.className = 'practica-extra';
    const finish = (verdict: PracticeVerdict, written = '') => {
      card.classList.remove('is-wrong');
      if (verdict === 'correct') {
        card.classList.add('is-correct');
        feedback.textContent = attempts === 1 ? '¡Correcto a la primera!' : '¡Correcto!';
        ctx.onCorrect(id, label, attempts === 1);
        if (sol) sol.hidden = false;
        extra.remove();
        controls.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button.practica-check').forEach(el => (el.disabled = true));
      } else {
        card.classList.add('is-wrong');
        feedback.textContent = verdict === 'invalid' && meta.expression ? EXPRESSION_INVALID
          : verdict === 'wrong' && written ? `«${written}» no es la respuesta. Lee otra vez la pregunta o pide una pista.`
          : FEEDBACK[verdict];
        if (verdict === 'wrong' && attempts === 1) ctx.onWrong(id, label);
        if (verdict === 'wrong' && attempts >= 2 && hint) hint.hidden = false;
      }
    };

    if (optionItems.length) {
      optionItems.forEach((li, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'practica-choice';
        btn.innerHTML = `<span class="practica-letter">${String.fromCharCode(65 + i)}</span>`;
        btn.append(...Array.from(li.childNodes));
        li.replaceChildren(btn);
        if (done) { btn.disabled = true; if (li.classList.contains('practica-opt--ok')) li.classList.add('chosen'); return; }
        btn.addEventListener('click', () => {
          if (card.classList.contains('is-correct')) return;
          attempts += 1;
          const ok = li.classList.contains('practica-opt--ok');
          li.classList.add(ok ? 'chosen' : 'discarded');
          if (!ok) btn.disabled = true;
          finish(ok ? 'correct' : 'wrong');
          if (ok) optionItems.forEach(o => o.querySelector('button')!.disabled = true);
        });
      });
    } else {
      const input = document.createElement('input');
      input.type = 'text';
      // Teclado de texto: el decimal del celular no trae «−» ni «/», necesarios para -3/4.
      input.inputMode = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      if (meta.texts) input.classList.add('practica-input--code');
      input.placeholder = meta.texts ? 'Escribe el comando o el código'
        : meta.expression
        ? `Función de ${meta.variable ?? 'x'}, ej.: ${meta.variable ?? 'x'}^2 + 1`
        : meta.fraction ? 'Fracción simplificada, ej.: -3/4'
        : meta.unit ? `Respuesta en ${meta.unit}` : 'Tu respuesta';
      input.setAttribute('aria-label', 'Tu respuesta');
      const check = document.createElement('button');
      check.type = 'button';
      check.className = 'practica-check';
      check.textContent = 'Comprobar';
      const run = () => {
        if (!input.value.trim() || card.classList.contains('is-correct')) return;
        const verdict: PracticeVerdict = meta.texts ? checkTextAnswer(input.value, meta.texts)
          : meta.expression
          ? checkExpressionAnswer(input.value, meta.expression, {
            variable: meta.variable, from: meta.range?.[0], to: meta.range?.[1], upToConstant: meta.upToConstant,
          })
          : checkNumericAnswer(input.value, { id, question: '', answer: meta.answer, unit: meta.unit, tolerance: meta.tolerance ?? 0.01, fraction: meta.fraction });
        if (verdict === 'correct' || verdict === 'wrong') attempts += 1;
        finish(verdict, meta.texts ? input.value.trim().slice(0, 60) : '');
      };
      check.addEventListener('click', run);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
      const unit = document.createElement('span');
      unit.className = 'practica-unit';
      unit.textContent = meta.unit ?? '';
      controls.append(input, unit, check);
      if (done) {
        input.disabled = true; check.disabled = true;
        input.value = meta.texts?.[0] ?? meta.expression ?? `${String(meta.answer).replace('.', ',')}`;
      }
    }

    if (hint) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'practica-link'; b.textContent = 'Ver pista';
      b.addEventListener('click', () => { hint.hidden = false; b.remove(); });
      if (!done) extra.append(b);
    }
    if (sol) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'practica-link'; b.textContent = 'Me rindo: ver solución';
      b.addEventListener('click', () => {
        sol.hidden = false; b.remove();
        if (!card.classList.contains('is-correct')) { ctx.onWrong(id, label); feedback.textContent = 'Estudia la solución: esta práctica volverá en tu repaso.'; }
      });
      if (!done) extra.append(b);
    }
    if (done) { card.classList.add('is-correct'); feedback.textContent = 'Resuelta. Está guardada en tu progreso.'; }

    const anchor = card.querySelector('.practica-options') ?? card.querySelector('.practica-q');
    anchor?.insertAdjacentElement('afterend', controls);
    controls.insertAdjacentElement('afterend', feedback);
    feedback.insertAdjacentElement('afterend', extra);
  });
}
