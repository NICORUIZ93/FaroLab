#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const contentDir = path.resolve(__dirname, '../public/content');

const LEVEL_RANK = {
  'Básico': 0, 'Fundamentos': 0,
  'Intermedio': 1, 'Aplicación': 1,
  'Avanzado': 2, 'Integración': 2,
  'Experto': 3,
};

const courses = fs.readdirSync(contentDir, { withFileTypes: true })
  .filter(d => d.isDirectory() && !['figures', 'curriculum-stacks'].includes(d.name))
  .map(d => d.name)
  .sort();

let totalMods = 0, newFormatMods = 0, oldFormatMods = 0;
let levelRegressions = 0, forwardRefs = 0, unfoldedLongBlocks = 0;
let topicsTotal = 0, topicsNoVisual = 0, coursesZeroImgs = 0;

for (const c of courses) {
  const dir = path.join(contentDir, c);
  const files = fs.readdirSync(dir).filter(f => /^modulo-\d+\.md$/.test(f))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  let cImgs = 0;
  for (const f of files) {
    totalMods++;
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    if (/^#### Explicación/m.test(raw)) newFormatMods++; else oldFormatMods++;
    cImgs += (raw.match(/!\[[^\]]*\]\([^)]+\)/g) || []).length;

    const sinDetails = raw.replace(/<details[\s\S]*?<\/details>/gi, '');
    for (const m of sinDetails.matchAll(/^```[a-z]+\n([\s\S]*?)^```/gm)) {
      if (m[1].split('\n').length >= 45) unfoldedLongBlocks++;
    }

    const temas = raw.split(/^### Tema (\d+):\s*/m);
    let prev = -1;
    for (let i = 1; i < temas.length; i += 2) {
      topicsTotal++;
      const body = temas[i + 1] || '';
      const head = body.split('\n')[0];
      const lvl = (head.split('·')[1] || '').trim();
      const r = LEVEL_RANK[lvl];
      if (r !== undefined && prev !== -1 && r < prev) levelRegressions++;
      if (r !== undefined) prev = r;
      if (/lo ver[áa]s en el [Tt]ema|ver[áa]s m[áa]s adelante|m[áa]s adelante veremos/i.test(body)) forwardRefs++;
      if (!/```(?:animacion|mermaid|preview|anatomy)|!\[[^\]]*\]\(|\/visuals\//i.test(body)) topicsNoVisual++;
    }
  }
  if (cImgs === 0) coursesZeroImgs++;
}

console.log(JSON.stringify({
  courses: courses.length,
  totalMods,
  newFormatMods,
  oldFormatMods,
  topicsTotal,
  levelRegressions,
  forwardRefs,
  unfoldedLongBlocks,
  topicsNoVisual,
  coursesZeroImgs,
}, null, 2));
