#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const contentDir = path.join(webDir, 'public', 'content');
const tracksDir = path.join(webDir, 'src', 'app', 'tracks');
const courseDataPath = path.join(webDir, 'src', 'app', 'course-data.ts');

export const TOPIC_META = /\s+·\s+(?:Básico|Intermedio|Avanzado|Experto|Máster|Fundamentos|Aplicación|Integración)\s+·\s+\d+(?:[,.]\d+)?(?:[–-]\d+(?:[,.]\d+)?)?\s*(?:min|h(?:\s+\d+\s*min)?)\s*$/i;
const FICHA_FIRST = /^####\s+1\.\s*UBICACI[OÓ]N\b/i;

export function stripFencedCode(md) {
  return md.replace(/```[\s\S]*?```/g, '');
}

export function slugSource(text) {
  return text.replace(TOPIC_META, '');
}

export function slugify(text, seen) {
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

export function cleanTopicTitle(text) {
  return slugSource(text)
    .replace(/^Tema(?:\s+(?:complementario|suplementario))?(?:\s+\d+)?\s*:\s*/i, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, '$1$2')
    .trim() || 'Tema';
}

export function extractModuleIdsFromTs(filePath) {
  const txt = fs.readFileSync(filePath, 'utf8');
  let matches = [...txt.matchAll(/\bm\(\s*(\d+)\s*,/g)].map(m => Number(m[1]));
  if (!matches.length) {
    matches = [...txt.matchAll(/\bid:\s*(\d+)\s*,/g)].map(m => Number(m[1]));
  }
  return [...new Set(matches)].sort((a, b) => a - b);
}

/**
 * Extrae exactamente los mismos temas que LessonViewerComponent agrupa como .topic-card:
 * - encabezados `### Tema ...`
 * - encabezados `### ...` de ficha cuyo primer `####` antes del siguiente H2/H3 es `1. UBICACIÓN`
 */
export function extractModuleTopics(rawMd) {
  const prose = stripFencedCode(rawMd);
  const lines = prose.split(/\r?\n/);
  const seen = new Set();
  const topics = [];

  for (let i = 0; i < lines.length; i += 1) {
    const match = /^###\s+(.+?)\s*$/.exec(lines[i]);
    if (!match) continue;
    const rawHeading = match[1].trim();
    let isTopic = rawHeading.startsWith('Tema ');
    if (!isTopic) {
      for (let j = i + 1; j < lines.length; j += 1) {
        if (/^#{2,3}\s+/.test(lines[j])) break;
        if (FICHA_FIRST.test(lines[j].trim())) {
          isTopic = true;
          break;
        }
      }
    }
    if (!isTopic) continue;
    const fragment = slugify(slugSource(rawHeading), seen);
    const title = cleanTopicTitle(rawHeading);
    topics.push({ title, fragment });
  }
  return topics;
}

export function getTrackEntries() {
  const entries = fs.readdirSync(tracksDir)
    .filter(name => name.endsWith('.track.ts'))
    .map(name => ({
      courseId: name.replace(/\.track\.ts$/, ''),
      ids: extractModuleIdsFromTs(path.join(tracksDir, name)),
    }));
  return entries.sort((a, b) => a.courseId.localeCompare(b.courseId));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const trackEntries = getTrackEntries();
  const topicIndex = {};
  const catalogStacks = [];
  const stacksOutDir = path.join(contentDir, 'curriculum-stacks');
  fs.mkdirSync(stacksOutDir, { recursive: true });

  let totalTopics = 0;

  for (const { courseId, ids } of trackEntries) {
    topicIndex[courseId] = {};
    const stackModules = [];
    const summaryModules = [];
    let stackTopicCount = 0;

    for (const id of ids) {
      const mdPath = path.join(contentDir, courseId, `modulo-${id}.md`);
      if (!fs.existsSync(mdPath)) {
        throw new Error(`Falta ${courseId}/modulo-${id}.md`);
      }
      const raw = fs.readFileSync(mdPath, 'utf8');
      const topics = extractModuleTopics(raw);
      topicIndex[courseId][String(id)] = topics;
      stackTopicCount += topics.length;
      totalTopics += topics.length;

      const modId = String(id);
      summaryModules.push({
        id: modId,
        kind: 'current',
        title: null,
        topicCount: topics.length,
      });
      stackModules.push({
        id: modId,
        kind: 'current',
        title: null,
        topicCount: topics.length,
        topics: topics.map((t, idx) => ({
          title: t.title,
          status: 'actual',
          current: { module: modId, order: idx + 1, fragment: t.fragment },
          sources: [],
          courseSources: [],
        })),
      });
    }

    const stackDoc = {
      schemaVersion: 1,
      stackId: courseId,
      modules: stackModules,
      books: [],
      courses: [],
      booksRequiringOcr: [],
    };
    fs.writeFileSync(path.join(stacksOutDir, `${courseId}.json`), `${JSON.stringify(stackDoc, null, 1)}\n`, 'utf8');

    catalogStacks.push({
      id: courseId,
      asset: `content/curriculum-stacks/${courseId}.json`,
      hasCurrentTrack: true,
      currentTopicCount: stackTopicCount,
      exactBookEvidenceTopicCount: 0,
      bookCandidateCount: 0,
      courseCandidateCount: 0,
      topicCount: stackTopicCount,
      moduleCount: ids.length,
      bookCount: 0,
      courseCount: 0,
      booksRequiringOcr: 0,
      modules: summaryModules,
    });
  }

  // Elimina archivos huérfanos en curriculum-stacks/
  const validStackFiles = new Set(trackEntries.map(e => `${e.courseId}.json`));
  for (const fn of fs.readdirSync(stacksOutDir)) {
    if (fn.endsWith('.json') && !validStackFiles.has(fn)) {
      fs.unlinkSync(path.join(stacksOutDir, fn));
    }
  }

  fs.writeFileSync(path.join(contentDir, 'topic-index.json'), `${JSON.stringify(topicIndex, null, 2)}\n`, 'utf8');

  const catalogDoc = {
    schemaVersion: 1,
    summary: {
      currentTopics: totalTopics,
      currentTopicsWithExactBookEvidence: 0,
      bookCandidates: 0,
      courseCandidates: 0,
      courses: 0,
      provisionalTopics: totalTopics,
      booksRequiringOcr: 0,
    },
    stacks: catalogStacks,
  };
  fs.writeFileSync(path.join(contentDir, 'curriculum-catalog.json'), `${JSON.stringify(catalogDoc, null, 1)}\n`, 'utf8');

  console.log(`Índices sincronizados: ${trackEntries.length} cursos, ${totalTopics} temas.`);
}
