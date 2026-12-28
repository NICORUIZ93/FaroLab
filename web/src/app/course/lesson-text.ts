// Funciones puras de texto y parseo extraídas de lesson-viewer.ts.
// No tocan el DOM ni el estado del componente: entran datos, salen datos.
// Se extraen para poder cubrirlas con tests sin montar el componente.

export type BookPageKind = 'front' | 'topic' | 'back';

export const TOPIC_META =
  /\s+·\s+(?:Básico|Intermedio|Avanzado|Experto|Máster|Fundamentos|Aplicación|Integración)\s+·\s+\d+(?:[,.]\d+)?(?:[–-]\d+(?:[,.]\d+)?)?\s*(?:min|h(?:\s+\d+\s*min)?)\s*$/i;

export function slugSource(text: string): string {
  return text.replace(TOPIC_META, '');
}

export function slugify(text: string, seen: Set<string>): string {
  const base = text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'seccion';
  let slug = base;
  let i = 2;
  while (seen.has(slug)) {
    slug = `${base}-${i}`;
    i += 1;
  }
  seen.add(slug);
  return slug;
}

/** Divide respuestas alternativas separadas por `|` ignorando los `|` dentro de código o TeX. */
export function splitExerciseAnswers(raw: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inBackticks = false;
  let inMath = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '`') {
      inBackticks = !inBackticks;
      current += ch;
      continue;
    }
    if (!inBackticks && ch === '\\' && raw[i + 1] === '(') {
      inMath = true;
      current += '\\(';
      i += 1;
      continue;
    }
    if (!inBackticks && inMath && ch === '\\' && raw[i + 1] === ')') {
      inMath = false;
      current += '\\)';
      i += 1;
      continue;
    }
    if (ch === '|' && !inBackticks && !inMath) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current.trim());
  return parts.filter(Boolean);
}

/** Determina si el ejercicio admite comparación exacta en un campo corto de una línea. */
export function isExactMatchExercise(answers: string[]): boolean {
  return answers.some(answer => answer.length > 0 && answer.length <= 80 && !/[.!?]\s+\S/.test(answer));
}

/** Normaliza la respuesta de un ejercicio para compararla sin ruido:
 *  sin acentos, en minúsculas, sin comillas y con espacios colapsados. */
export function normalizeExerciseAnswer(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase()
    .replace(/["'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Recorta un texto a `limit` caracteres prefiriendo el final de una oración,
 *  para que un resumen no quede cortado a mitad de palabra. */
export function clipSentence(text: string, limit: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const sentenceEnd = Math.max(
    cut.lastIndexOf('. '),
    cut.lastIndexOf('; '),
    cut.lastIndexOf(': '),
  );
  if (sentenceEnd > limit * 0.45) return cut.slice(0, sentenceEnd + 1).trim();
  return `${cut.slice(0, Math.max(0, cut.lastIndexOf(' '))).trim()}…`;
}

/** Traduce el parámetro de URL de página del modo libro a su posición lógica.
 *  'portada' → front, 'tema-N' → topic (N-1), 'cierre' → back, otro → null. */
export function pageFromParam(param: string | null): { kind: BookPageKind; topicIndex: number } | null {
  if (!param) return null;
  const topic = param.match(/^tema-(\d+)$/);
  if (topic) return { kind: 'topic', topicIndex: Math.max(0, Number(topic[1]) - 1) };
  if (param === 'cierre') return { kind: 'back', topicIndex: 0 };
  if (param === 'portada') return { kind: 'front', topicIndex: 0 };
  return null;
}

/** ScrollBehavior según la preferencia de movimiento reducido del usuario.
 *  Recibe el resultado de matchMedia para poder testearse sin DOM. */
export function scrollBehaviorFor(prefersReducedMotion: boolean): ScrollBehavior {
  return prefersReducedMotion ? 'auto' : 'smooth';
}

/** Limpia el título de un tema quitando el prefijo "Tema N:" si lo hubiera. */
export function cleanTopicTitle(text: string): string {
  return slugSource(text)
    .replace(/^Tema(?:\s+(?:complementario|suplementario))?(?:\s+\d+)?\s*:\s*/i, '')
    .trim() || 'Tema';
}

export interface LazyYouTubeInfo {
  videoId: string;
  range: string;
}

/** Reconoce enlaces `[Video apoyo (mm:ss - mm:ss)](url)` hacia YouTube para carga diferida. */
export function parseYouTubeEmbed(href: string, text: string): LazyYouTubeInfo | null {
  const labelMatch = /^Video\s+apoyo\s*\(([^)]+)\)\s*$/i.exec(text.trim());
  if (!labelMatch) return null;
  let parsed: URL;
  try {
    parsed = new URL(href);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  let videoId = '';
  if (host === 'youtu.be') {
    videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'm.youtube.com') {
    if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') ?? '';
    } else {
      const seg = /^\/(?:embed|shorts)\/([A-Za-z0-9_-]{6,})/.exec(parsed.pathname);
      videoId = seg?.[1] ?? '';
    }
  }
  if (!/^[A-Za-z0-9_-]{6,32}$/.test(videoId)) return null;
  return { videoId, range: labelMatch[1].trim() };
}
