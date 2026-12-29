#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractModuleTopics, getTrackEntries, stripFencedCode } from './sync-indices.mjs';
import { revisarCapitulo, revisarFences, revisarLinealidadTemas, revisarPracticas } from './quality-rules.mjs';
import { extractTrackModuleTopics, normalizeTopicTitle } from './track-topic-parity.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const publicDir = path.join(webDir, 'public');
const contentDir = path.join(publicDir, 'content');

const errors = [];
const warnings = [];
const MATH_COURSES = new Set([
  'algebra-lineal', 'calculo', 'matematicas-base', 'ecuaciones-diferenciales',
  'fisica-em', 'circuitos-i', 'circuitos-ii', 'control-1', 'control-2',
  'electronica-i', 'electronica-potencia', 'senales-sistemas',
]);
const PROJECT_COURSES = new Set(['farologistica-360', 'stack-aurora', 'mongodb', 'react']);

// 1. Paridad entre tracks/*.track.ts y modulo-N.md
const trackEntries = getTrackEntries();
const expectedIndex = {};

// Anti-relleno: texto de plantilla que no enseña nada y que ya se limpió de todos los cursos.
// Si una herramienta vuelve a inyectarlo, el validador falla.
const RELLENO = [
  [/^#{3,4} Procedimiento recomendado antes de programar/m, 'Procedimiento recomendado genérico'],
  [/^\*\*Ficha conceptual \(las 5 preguntas clave/m, 'Ficha de 5 preguntas genérica'],
  [/Antes de escribir una sola línea de solución sobre \*\*/, 'Problema de apertura genérico'],
  [/\*\*TE PIDEN:\*\* Entregar la implementación, comando o análisis verificado/, 'Solución TE DAN/TE PIDEN genérica'],
  [/^\*\*Objetivo:\*\* Implementar y verificar en código o configuración práctica los mecanismos de /m, 'Objetivo de módulo genérico'],
  [/Reproduce el ejemplo principal de \*\*[^*]+\*\* desde tu terminal en la carpeta viva del curso/, 'Ejercicio genérico'],
];
for (const { courseId, ids } of trackEntries) {
  for (const id of ids) {
    const mdPath = path.join(contentDir, courseId, `modulo-${id}.md`);
    if (!fs.existsSync(mdPath)) continue;
    const raw = fs.readFileSync(mdPath, 'utf8');
    for (const [patron, nombre] of RELLENO) {
      if (patron.test(raw)) errors.push(`Relleno de plantilla («${nombre}») en ${courseId}/modulo-${id}.md`);
    }
  }
}

for (const { courseId, ids } of trackEntries) {
  const courseContentDir = path.join(contentDir, courseId);
  if (!fs.existsSync(courseContentDir)) {
    errors.push(`Falta el directorio de contenido para el curso "${courseId}".`);
    continue;
  }
  const mdIds = fs.readdirSync(courseContentDir)
    .map(name => /^modulo-(\d+)\.md$/.exec(name))
    .filter(Boolean)
    .map(m => Number(m[1]))
    .sort((a, b) => a - b);

  for (const id of ids) {
    if (!mdIds.includes(id)) {
      errors.push(`Falta ${courseId}/modulo-${id}.md declarado en su track.`);
    }
  }
  for (const id of mdIds) {
    if (!ids.includes(id)) {
      errors.push(`Archivo huérfano ${courseId}/modulo-${id}.md no declarado en su track.`);
    }
  }

  expectedIndex[courseId] = {};
  for (const id of ids) {
    const mdPath = path.join(courseContentDir, `modulo-${id}.md`);
    if (fs.existsSync(mdPath)) {
      expectedIndex[courseId][String(id)] = extractModuleTopics(fs.readFileSync(mdPath, 'utf8'));
    }
  }
}

// 1a. Paridad estricta de temas entre los tracks y las lecciones en todos los cursos.
for (const { courseId } of trackEntries) {
  const trackPath = path.join(webDir, 'src', 'app', 'tracks', `${courseId}.track.ts`);
  const trackTopics = extractTrackModuleTopics(fs.readFileSync(trackPath, 'utf8'));
  const modules = Object.entries(expectedIndex[courseId] ?? {}).filter(([moduleId, lessonTopics]) => {
    // Módulos sin encabezados "### Tema N:" (p. ej. orientación plana) o plantillas escalera EDO M0–M1.
    if (lessonTopics.length === 0) return false;
    if (courseId === 'ecuaciones-diferenciales' && (moduleId === '0' || moduleId === '1')) return false;
    return true;
  });
  for (const [moduleId, lessonTopics] of modules) {
    const declaredTopics = trackTopics.get(Number(moduleId));
    if (!declaredTopics) {
      errors.push(`Falta la lista de temas en el track ${courseId}, módulo ${moduleId}.`);
      continue;
    }
    if (declaredTopics.length !== lessonTopics.length) {
      errors.push(`Desfase de temas track/Markdown en ${courseId}/${moduleId}: track=${declaredTopics.length} vs MD=${lessonTopics.length}.`);
      continue;
    }
    for (let i = 0; i < lessonTopics.length; i += 1) {
      if (normalizeTopicTitle(declaredTopics[i]) !== normalizeTopicTitle(lessonTopics[i].title)) {
        errors.push(`Desfase de título track/Markdown en ${courseId}/${moduleId} tema ${i + 1}: track="${declaredTopics[i]}" vs MD="${lessonTopics[i].title}".`);
      }
    }
  }
}

// 1b. Linealidad académica estricta (0 -> Experto, sin retrocesos, sin proyectos finales adelantados ni títulos duplicados)
const LEVEL_RANK = { Fundamentos: 0, 'Aplicación': 1, 'Integración': 2, Experto: 3 };
const tracksSrcDir = path.join(webDir, 'src', 'app', 'tracks');
for (const file of fs.readdirSync(tracksSrcDir).filter(f => f.endsWith('.track.ts')).sort()) {
  const courseId = file.replace('.track.ts', '');
  const ts = fs.readFileSync(path.join(tracksSrcDir, file), 'utf8');
  const mods = [];
  const modRe = /\bm\(\s*(\d+)\s*,\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']/g;
  let match;
  while ((match = modRe.exec(ts)) !== null) {
    mods.push({ id: Number(match[1]), title: match[2], short: match[3], level: match[4], rank: LEVEL_RANK[match[4]] });
  }
  if (!mods.length) {
    errors.push(`Track sin módulos declarados: ${courseId}.track.ts`);
    continue;
  }
  if (mods[0].rank !== 0) {
    errors.push(`Linealidad rota en ${courseId}: el módulo 0 empieza en "${mods[0].level}" en lugar de "Fundamentos".`);
  }
  const seenTitles = new Set();
  const seenShorts = new Set();
  for (let i = 0; i < mods.length; i++) {
    const cur = mods[i];
    if (cur.id !== i) {
      errors.push(`Numeración no contigua en ${courseId}: esperado módulo ${i}, encontrado ${cur.id}.`);
    }
    if (cur.rank === undefined) {
      errors.push(`Nivel inválido "${cur.level}" en ${courseId} módulo ${cur.id}.`);
    } else if (i > 0 && mods[i - 1].rank !== undefined && cur.rank < mods[i - 1].rank) {
      errors.push(`Retroceso de nivel en ${courseId}: módulo ${i - 1} (${mods[i - 1].level}) -> módulo ${i} (${cur.level}).`);
    }
    if (seenTitles.has(cur.title)) {
      errors.push(`Título de módulo duplicado en ${courseId}: "${cur.title}" (módulo ${cur.id}).`);
    }
    seenTitles.add(cur.title);
    if (seenShorts.has(cur.short)) {
      errors.push(`Título corto duplicado en ${courseId}: "${cur.short}" (módulo ${cur.id}).`);
    }
    seenShorts.add(cur.short);
    if (/proyecto\s+final|capstone/i.test(`${cur.short} ${cur.title}`) && cur.id < mods.length - 2) {
      errors.push(`Proyecto final/Capstone adelantado en ${courseId}: módulo ${cur.id} de ${mods.length - 1} ("${cur.short}").`);
    }
  }
}

// 2. Enlaces de imágenes/figuras/archivos locales rotos, HTML crudo peligroso, rutas locales y fechas imposibles
const mdImgRe = /!\[[^\]]*\]\(([^)]+)\)|<(?:img|source|iframe)\b[^>]*src=["']([^"']+)["']/g;
const LIBRO_IDS = new Set([...fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/app/libros.ts'), 'utf8').matchAll(/^\s*'([a-z0-9-]+)': \{ titulo:/gm)].map(m => m[1]));
const OFFICIAL_PATH_IDS = new Set([...fs.readFileSync(path.join(webDir, 'src', 'app', 'official-learning-paths.ts'), 'utf8').matchAll(/trackId:\s*'([a-z0-9-]+)'/g)].map(m => m[1]));
for (const { courseId } of trackEntries) {
  if (!OFFICIAL_PATH_IDS.has(courseId)) {
    errors.push(`Falta entrada en src/app/official-learning-paths.ts para el curso "${courseId}".`);
  }
}
const ANIMATION_NAMES = new Set([...fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/app/animations/animation-names.ts'), 'utf8').matchAll(/^\s*'([a-z0-9-]+)':/gm)].map(m => m[1]));
const AUTONOMIA_PENDIENTES = new Set(fs.readFileSync(path.join(webDir, '..', 'docs', 'autonomia-pendientes.txt'), 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')));
const ANIMATION_BLOCK_RE = /^```animacion\s*\n\s*([^\n]*?)\s*\n```/gm;
const VIDEO_BLOCK_RE = /^```video\s*\n([\s\S]*?)^```/gm;
const mdLinkRe = /(?<!!)\[[^\]]+\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

for (const entry of fs.readdirSync(contentDir, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name === 'figures' || entry.name === 'curriculum-stacks') continue;
  const dir = path.join(contentDir, entry.name);
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    const fullPath = path.join(dir, file);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const prose = stripFencedCode(raw);
    const disciplina = MATH_COURSES.has(entry.name)
      ? 'matematicas'
      : PROJECT_COURSES.has(entry.name) ? 'proyecto' : 'programacion';
    for (const problema of revisarCapitulo(raw, { disciplina })) {
      errors.push(`Calidad en ${entry.name}/${file}: ${problema}`);
    }
    for (const problema of revisarFences(raw)) {
      errors.push(`Bloque de código en ${entry.name}/${file}: ${problema}`);
    }
    for (const problema of revisarPracticas(raw)) {
      errors.push(`Práctica inválida en ${entry.name}/${file}: ${problema}`);
    }
    for (const problema of revisarLinealidadTemas(raw)) {
      errors.push(`Linealidad en ${entry.name}/${file}: ${problema}`);
    }
    const proseNoInlineCode = prose.replace(/`[^`\n]+`/g, '');

    for (const m of proseNoInlineCode.matchAll(mdImgRe)) {
      const ref = (m[1] ?? m[2] ?? '').split('#')[0].split('?')[0].trim();
      if (!ref || ref.startsWith('http://') || ref.startsWith('https://') || ref.startsWith('data:')) continue;
      const clean = ref.replace(/^\/+/, '');
      const candidates = [
        path.join(publicDir, clean),
        path.join(dir, clean),
        path.join(contentDir, clean),
      ];
      if (!candidates.some(p => fs.existsSync(p))) {
        errors.push(`Imagen rota en ${entry.name}/${file}: ${ref}`);
      }
    }

    for (const am of raw.matchAll(ANIMATION_BLOCK_RE)) {
      if (!ANIMATION_NAMES.has(am[1])) errors.push(`Animación desconocida en ${entry.name}/${file}: «${am[1]}» (regístrala en src/app/animations/animation-names.ts)`);
    }
    for (const vm of raw.matchAll(VIDEO_BLOCK_RE)) {
      const id = (/^id:\s*(\S+)/m.exec(vm[1]) ?? [])[1] ?? '';
      if (id === 'pendiente') { warnings.push(`Video pendiente de elegir en ${entry.name}/${file}`); continue; }
      if (!/^[\w-]{11}$/.test(id)) errors.push(`Video de YouTube con id inválido en ${entry.name}/${file}: «${id}»`);
      if (!/^datos:\s*\S/m.test(vm[1])) errors.push(`Video sin sus datos de YouTube (vistas, me gusta, fecha) en ${entry.name}/${file}: ${id}`);
    }
    for (const m of proseNoInlineCode.matchAll(mdLinkRe)) {
      const ref = (m[1] ?? '').split('#')[0].split('?')[0].trim();
      if (!ref || ref.startsWith('http://') || ref.startsWith('https://') || ref.startsWith('mailto:') || ref.startsWith('#')) continue;
      if (ref.startsWith('libro:')) {
        if (!LIBRO_IDS.has(ref.slice(6))) errors.push(`Libro desconocido en ${entry.name}/${file}: ${ref} (regístralo en src/app/libros.ts)`);
        continue;
      }
      const cursoMatch = /^\/curso\/([a-z0-9-]+)\/(\d+)$/.exec(ref);
      if (cursoMatch) {
        const [, targetCourse, targetMod] = cursoMatch;
        const targetTrack = expectedIndex[targetCourse];
        if (!targetTrack || !targetTrack[targetMod]) {
          errors.push(`Enlace interno de curso roto en ${entry.name}/${file}: ${ref}`);
        }
        continue;
      }
      if (/^\/(?:temario|catalogo)/.test(ref)) continue;
      const clean = ref.replace(/^\/+/, '');
      const candidates = [
        path.join(publicDir, clean),
        path.join(dir, clean),
        path.join(contentDir, clean),
      ];
      if (!candidates.some(p => fs.existsSync(p))) {
        errors.push(`Enlace local roto en ${entry.name}/${file}: ${ref}`);
      }
    }

    const anatomyRe = /```anatomy\s*\n([a-z0-9-]+)\s*\n```/gi;
    for (const am of raw.matchAll(anatomyRe)) {
      const slug = am[1].trim();
      const darkFig = path.join(contentDir, 'figures', slug, 'figure.html');
      const lightFig = path.join(contentDir, 'figures', slug, 'figure-light.html');
      if (!fs.existsSync(darkFig) || !fs.existsSync(lightFig)) {
        errors.push(`Figura anatomy incompleta (falta figure.html o figure-light.html) para "${slug}" en ${entry.name}/${file}`);
      }
    }

    if (/<(?:script|iframe)\b/i.test(proseNoInlineCode)) {
      errors.push(`HTML crudo peligroso (<script>/<iframe>) sin comillas invertidas en ${entry.name}/${file}`);
    }

    // /Volumes/ (discos de macOS) va sin /i: /var/lib/docker/volumes/ es una ruta real de Docker, no personal
    // Autonomía: ningún curso depende de proyectos, carpetas, imágenes o instalaciones hechas en OTRO curso
    const DEP_OTRO_CURSO = /(?:del|en el) curso (?:de|anterior)\b[^.\n]*?(?:construiste|creaste|hiciste|instal|carpeta|proyecto|imagen)|(?:construiste|creaste|hiciste|instalad[oa]s?)[^.\n]*?(?:del|en el) curso de\b|(?:carpeta|proyecto|imagen) [`\w-]+ del curso de\b|cap[ií]tulo \d+ de (?:Spring Boot|Docker|Java|Angular|Kubernetes|Linux|SQL|Flutter|Clean Code)\b/i;
    if (!AUTONOMIA_PENDIENTES.has(`${entry.name}/${file}`)) {
      const lineaDep = proseNoInlineCode.split('\n').find(l => DEP_OTRO_CURSO.test(l) && !/^\*\*(?:Para ir más allá|Opcional)/.test(l.trim()));
      if (lineaDep) errors.push(`Depende de otro curso (cada curso debe empezar desde cero, ver ESTANDAR.md) en ${entry.name}/${file}: «${lineaDep.trim().slice(0, 90)}»`);
    }

    if (/\/Users\/nicolasruiz\b|\/home\/estudiante\/|\/tmp\/(?:stage|ngp)\//i.test(raw) || /\/Volumes\//.test(raw)) {
      errors.push(`Ruta personal o de entorno fantasma filtrada en ${entry.name}/${file}`);
    }

    if (/~\/labs\/[a-z0-9-]+\/m0?\d+\b/i.test(raw)) {
      errors.push(`Carpeta desconectada ~/labs/<curso>/mN prohibida (usar carpeta viva única) en ${entry.name}/${file}`);
    }

    if (/verificado\s*\(2026-05-22\).*JDK 27|Verificación\s*\([^)]*JDK 27[^)]*2026-05-22/i.test(raw)) {
      errors.push(`Fecha de verificación inconsistente con JDK 27 en ${entry.name}/${file}`);
    }
    if (/(?:\*\*Nota de verificación|\bNota honesta:)/i.test(raw)) {
      warnings.push(`Nota interna de verificación pendiente en ${entry.name}/${file}`);
    }

    if (/Este tema es principalmente conceptual en esta versión/i.test(raw)) {
      errors.push(`Plantilla conceptual genérica prohibida en ${entry.name}/${file}`);
    }

    if (/\b(?:ya creados en|ya preparada desde|la carpeta principal del proyecto|Compose del proyecto ya|ya existen en tu carpeta|ya existentes en el repositorio)\b/i.test(proseNoInlineCode)) {
      errors.push(`Suposición de archivo fantasma prohibida en ${entry.name}/${file}`);
    }

    if (/sin volver a explicarlo|vuelve a su cap[ií]tulo/i.test(raw)) {
      errors.push(`Mensaje disuasorio de prerrequisito externo prohibido en ${entry.name}/${file}`);
    }

    if (entry.name === 'sql' && /```java\b/i.test(raw)) {
      errors.push(`Bloque Java prohibido en el curso de SQL puro (${entry.name}/${file})`);
    }

    if (entry.name !== 'java' && /Experto<br\/>módulos 9–22/i.test(raw)) {
      errors.push(`Diagrama de hoja de ruta copiado de Java en ${entry.name}/${file}`);
    }

    const openDetails = (proseNoInlineCode.match(/<details\b/gi) || []).length;
    const closeDetails = (proseNoInlineCode.match(/<\/details>/gi) || []).length;
    if (openDetails !== closeDetails) {
      errors.push(`Etiquetas <details> desbalanceadas en ${entry.name}/${file}: apertura=${openDetails}, cierre=${closeDetails}`);
    }
  }
}

// 3. Paridad estricta de topic-index.json contra los temas reales del Markdown
const topicIndexPath = path.join(contentDir, 'topic-index.json');
const topicIndex = JSON.parse(fs.readFileSync(topicIndexPath, 'utf8'));

let expectedTotalTopics = 0;
for (const [courseId, modules] of Object.entries(expectedIndex)) {
  const actualModules = topicIndex[courseId];
  if (!actualModules) {
    errors.push(`Falta el curso "${courseId}" en topic-index.json.`);
    continue;
  }
  for (const [moduleId, expectedTopics] of Object.entries(modules)) {
    expectedTotalTopics += expectedTopics.length;
    const actualTopics = actualModules[moduleId];
    if (!actualTopics) {
      errors.push(`Falta ${courseId}/${moduleId} en topic-index.json.`);
      continue;
    }
    if (actualTopics.length !== expectedTopics.length) {
      errors.push(`Desfase de temas en topic-index.json (${courseId}/${moduleId}): índice=${actualTopics.length} vs MD=${expectedTopics.length}. Ejecuta npm run sync:indices.`);
      continue;
    }
    for (let i = 0; i < expectedTopics.length; i += 1) {
      if (actualTopics[i].fragment !== expectedTopics[i].fragment || actualTopics[i].title !== expectedTopics[i].title) {
        errors.push(`Desfase en ${courseId}/${moduleId} tema ${i + 1}: índice="${actualTopics[i].fragment}" vs MD="${expectedTopics[i].fragment}". Ejecuta npm run sync:indices.`);
        break;
      }
    }
  }
}

// 4. Paridad estricta de curriculum-catalog.json y curriculum-stacks/*.json
const catalogPath = path.join(contentDir, 'curriculum-catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
if (catalog.summary?.currentTopics !== expectedTotalTopics || catalog.summary?.provisionalTopics !== expectedTotalTopics) {
  errors.push(`curriculum-catalog.json desincronizado: summary.currentTopics=${catalog.summary?.currentTopics} vs real=${expectedTotalTopics}. Ejecuta npm run sync:indices.`);
}
for (const stack of catalog.stacks ?? []) {
  const expectedCourseTotal = Object.values(expectedIndex[stack.id] ?? {}).reduce((n, list) => n + list.length, 0);
  if (stack.currentTopicCount !== expectedCourseTotal) {
    errors.push(`curriculum-catalog.json (${stack.id}) desincronizado: ${stack.currentTopicCount} vs ${expectedCourseTotal}.`);
  }
  const stackFile = path.join(publicDir, stack.asset);
  if (!fs.existsSync(stackFile)) {
    errors.push(`Falta el archivo del temario: ${stack.asset}`);
  }
}

console.log(`Validación completada: ${errors.length} errores, ${warnings.length} advertencias.`);
// 5. Métricas reales de Estándar Libro de Texto (cero relleno, visuales reales y ejercicios)
let totalModules = 0;
let totalSvgFigs = 0;
let totalLivePreviews = 0;
let totalSolvedExamples = 0;
let totalPractices = 0;
let totalExerciseSections = 0;
let totalCallouts = 0;


for (const { courseId, ids } of trackEntries) {
  for (const id of ids) {
    const mdPath = path.join(contentDir, courseId, `modulo-${id}.md`);
    if (!fs.existsSync(mdPath)) continue;
    totalModules += 1;
    const raw = fs.readFileSync(mdPath, 'utf8');
    if (raw.trim().length < 400) {
      errors.push(`Módulo prácticamente vacío (<400 chars) en ${courseId}/modulo-${id}.md`);
    }
    totalSvgFigs += (raw.match(/!\[[^\]]*\]\([^)]+\.(?:svg|png|webp|jpg)\)/gi) || []).length;
    // Interactivos: tanto los previews en vivo como las animaciones de código vivo.
    totalLivePreviews += (raw.match(/```(?:preview|animacion)\b/gi) || []).length;
    // Ejemplos resueltos: encabezados «Ejemplo N»/«Problema resuelto» y los bloques `pasos` (paso a paso).
    totalSolvedExamples += (raw.match(/^#{2,4}\s*(?:Ejemplo\s+\d|Problema resuelto)/gmi) || []).length;
    totalSolvedExamples += (raw.match(/```pasos\b/gi) || []).length;
    // Autoevaluaciones: bloques `practica` interactivos que se califican solos.
    totalPractices += (raw.match(/```practica\b/gi) || []).length;
    if (/^##\s*(?:Ejercicios|Pr[áa]ctica|Banco de parciales)|####\s*(?:Ejercicio|Problema\s+1|Pr[áa]ctica)/mi.test(raw)) {
      totalExerciseSections += 1;
    }
    totalCallouts += (raw.match(/^>\s*\*\*/gm) || []).length;

    // Prohibir laboratorios cruzados de otro curso
    if (courseId === 'angular' && /\/visuals\/temas\/react\//i.test(raw)) {
      warnings.push(`Laboratorio de React incrustado en Angular (${courseId}/modulo-${id}.md)`);
    }
    if (courseId === 'calculo' && /circuitos-dc-ac-lab\.html/i.test(raw)) {
      warnings.push(`Laboratorio de Circuitos incrustado en Cálculo (${courseId}/modulo-${id}.md)`);
    }
  }
}
const avgCallouts = totalModules ? (totalCallouts / totalModules).toFixed(1) : '0.0';
console.log(
  `Calidad Libro de Texto (${totalModules} módulos): FigurasSVG/Img=${totalSvgFigs}, Interactivos=${totalLivePreviews}, Autoevaluaciones=${totalPractices}, EjemplosResueltos=${totalSolvedExamples}, ModConEjercicios=${totalExerciseSections}/${totalModules}, Callouts/Mod=${avgCallouts}.`
);

// 6. Cobertura de instalación desde cero (solo cursos de software/herramientas) y visuales interactivos
const PURE_THEORY_COURSES = new Set(['matematicas-base', 'trigonometria', 'algebra-lineal', 'calculo', 'ecuaciones-diferenciales', 'fisica-em', 'circuitos-i', 'circuitos-ii', 'electronica-i', 'electronica-analogica', 'electronica-potencia', 'maquinas-electricas', 'accionamientos-electricos', 'senales-sistemas', 'control-2']);
let coursesWithOsGuide = 0;
let osEligibleCourses = 0;
let coursesWithVisuals = 0;
for (const { courseId, ids } of trackEntries) {
  if (!PURE_THEORY_COURSES.has(courseId)) {
    osEligibleCourses += 1;
    const m0Path = path.join(contentDir, courseId, 'modulo-0.md');
    if (fs.existsSync(m0Path)) {
      const m0Raw = fs.readFileSync(m0Path, 'utf8');
      if (/\bWindows\b/i.test(m0Raw) && /\bmacOS\b/i.test(m0Raw) && /\bLinux\b/i.test(m0Raw)) {
        coursesWithOsGuide += 1;
      } else {
        errors.push(`Falta guía de instalación desde cero (Windows/macOS/Linux) en ${courseId}/modulo-0.md`);
      }
    }
  }
  const hasVisual = ids.some(id => {
    const mp = path.join(contentDir, courseId, `modulo-${id}.md`);
    if (!fs.existsSync(mp)) return false;
    const raw = fs.readFileSync(mp, 'utf8');
    return /\/visuals\/temas\/[a-z0-9-]+\/[a-z0-9-]+\.html/i.test(raw)
      || /```(?:anatomy|preview|animacion)\b/i.test(raw)
      || /!\[[^\]]*\]\([^)]+\.(?:svg|png|webp|jpg)\)/i.test(raw);
  });
  if (hasVisual) {
    coursesWithVisuals += 1;
  } else {
    errors.push(`Falta ayuda visual real (SVG, preview, simulador o animación) en el curso "${courseId}"`);
  }
}
console.log(`Cobertura (${trackEntries.length} cursos): M00_SO=${coursesWithOsGuide}/${osEligibleCourses} (software), VisualesReales=${coursesWithVisuals}/${trackEntries.length}.`);
// SVG mal formado: un «<» o «&» sin escapar (p. ej. List<int> o «CPU < 70 %») invalida todo el
// archivo y el navegador no lo dibuja. Se revisa que cada «<» abra una etiqueta SVG conocida.
const ETIQUETA_SVG = /<(?!\/?(?:svg|g|text|tspan|rect|line|path|circle|ellipse|polygon|polyline|defs|marker|linearGradient|radialGradient|stop|title|desc|style|clipPath|mask|pattern|filter|fe[A-Za-z]+|use|symbol|image|textPath|foreignObject|metadata|dc:[A-Za-z]+|cc:[A-Za-z]+|rdf:[A-Za-z]+)(?![\w:-])|!--|\?xml|!DOCTYPE|!\[CDATA)/;
const AMPERSAND_SUELTO = /&(?!#?\w+;)/;
for (const rel of fs.readdirSync(contentDir, { recursive: true })) {
  if (!rel.endsWith('.svg')) continue;
  const svg = fs.readFileSync(path.join(contentDir, rel), 'utf8').replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  if (ETIQUETA_SVG.test(svg) || AMPERSAND_SUELTO.test(svg)) errors.push(`SVG mal formado («<» o «&» sin escapar): ${rel}`);
}

if (warnings.length) {
  console.log(`Advertencias (primeras 10):`);
  for (const w of warnings.slice(0, 10)) console.log(`  [WARN] ${w}`);
}
if (errors.length) {
  console.error('Errores encontrados:');
  for (const e of errors.slice(0, 30)) console.error(`  [ERR] ${e}`);
  if (errors.length > 30) console.error(`  ... y ${errors.length - 30} errores más.`);
  process.exit(1);
}
