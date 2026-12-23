import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// Los recuentos de temas por capítulo se derivan del índice publicado (specs/026 C9):
// un cambio de lección no debe romper la suite por un número escrito a mano.
type TopicIndex = Record<string, Record<string, { title: string }[]>>;
const topicIndex: TopicIndex = JSON.parse(
  readFileSync(resolve(dirname(__filename), '../public/content/topic-index.json'), 'utf8'),
);
const topicCount = (curso: string, modulo: number): number =>
  topicIndex[curso]?.[String(modulo)]?.length ?? 0;

// Igual que los temas: los diagramas esperados se cuentan en el Markdown publicado,
// no con un número escrito a mano que envejece cada vez que se reescribe una lección.
const leccion = (curso: string, modulo: number): string =>
  readFileSync(resolve(dirname(__filename), `../public/content/${curso}/modulo-${modulo}.md`), 'utf8');
const sinBloquesAnidados = (md: string): string => md.replace(/^````[\s\S]*?^````/gm, '');
const mermaidCount = (curso: string, modulo: number): number =>
  (sinBloquesAnidados(leccion(curso, modulo)).match(/^```mermaid\s*$/gm) ?? []).length;
const temasDe = (curso: string, modulo: number): string[] =>
  sinBloquesAnidados(leccion(curso, modulo)).split(/^### Tema /m).slice(1);
const mermaidEnTema = (curso: string, modulo: number, tema: number): number =>
  (temasDe(curso, modulo)[tema]?.match(/^```mermaid\s*$/gm) ?? []).length;

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  // Los recorridos de este archivo verifican el capítulo completo en una sola
  // columna; el modo libro (paginado y activo por defecto) tiene sus propias
  // pruebas al final.
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('farolab-book-mode', 'off');
  });
  await page.reload();
});

test('inicio: muestra la biblioteca de cursos', async ({ page }) => {
  await expect(page.locator('.topbar')).toContainText('FaroLab');
  await expect(page.locator('.card').first()).toBeVisible();
  await expect(page.locator('.bento-hero h1')).toHaveText('Domina ingeniería y software paso a paso');
  await expect(page.locator('.kpi-grid')).toContainText(`${Object.keys(topicIndex).length}`);
  await expect(page.locator('.resume-card')).toContainText('Para empezar');
});

test('catalogo: lista los tracks agrupados sin secciones de marketing', async ({ page }) => {
  await page.goto('/catalogo');

  await expect(page.locator('.topbar')).toContainText('FaroLab');
  await expect(page.locator('.group-title').first()).toBeVisible();
  await expect(page.locator('.card')).toHaveCount(Object.keys(topicIndex).length);
  await expect(page.locator('.topic-total')).not.toHaveText('—');
  await expect(page.getByRole('link', { name: /Temario/i }).first()).toBeVisible();
});

test('temario: solo publica temas con lección real, sin candidatos ni rutas privadas (specs/006 I1)', async ({ page }) => {
  await page.goto('/temario');

  await expect(page.getByRole('heading', { name: /Todos los temas, cada uno con su lección/i })).toBeVisible();
  const index = await (await page.request.get('/content/topic-index.json')).json();
  const total = Object.values(index).flatMap(track => Object.values(track as Record<string, unknown[]>)).reduce((sum, topics) => sum + topics.length, 0);
  await expect(page.locator('.curriculum-stats')).toContainText(String(total));
  await expect(page.locator('.stack-row')).toHaveCount(Object.keys(topicIndex).length);
  await expect(page.locator('body')).not.toContainText('candidato');

  await page.goto('/temario/java');
  await expect(page.getByRole('heading', { name: 'Java: fundamentos y temas avanzados' })).toBeVisible();
  const rows = page.locator('.topic-list .topic-row');
  await expect(rows.first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Abrir lección/ })).toHaveCount(await rows.count());
  await expect(page.locator('body')).not.toContainText('/Volumes/');
  await page.getByRole('link', { name: /Abrir lección/ }).first().click();
  // El visor espera un índice 1-based: `tema-N` daba NaN y no enfocaba el tema (specs/025 C1).
  await expect(page).toHaveURL(/\/curso\/java\/0\/tema\/1$/);
  await expect(page.locator('.topic-card').first()).toContainText(topicIndex['java']['0'][0].title);
  await expect(page.locator('.topic-focus-banner')).toContainText(topicIndex['java']['0'][0].title);
});

test('temario de una ruta sin lecciones no existe: no hay stacks propuestos (specs/006 I1)', async ({ page }) => {
  await page.goto('/temario/electronics');
  await expect(page.getByRole('heading', { name: 'No se pudo abrir esta ruta' })).toBeVisible();
});

test('Java módulos 0–2: cada capítulo muestra todos sus temas sin errores', async ({ page }) => {
  for (const modulo of [0, 1, 2]) {
    await page.goto(`/curso/java/${modulo}`);
    const topics = page.locator('.topic-card');
    await expect(topics).toHaveCount(topicCount('java', modulo));
    await expect(topics.first()).toContainText(topicIndex['java'][String(modulo)][0].title);
    await expect(page.locator('.lesson-error[role="alert"]')).toHaveCount(0);
  }
});

test('Flutter módulo 0: renderiza sus diagramas y temas sin errores', async ({ page }) => {
  await page.goto('/curso/flutter/0');

  const topics = page.locator('.topic-card');
  await expect(topics).toHaveCount(topicCount('flutter', 0));
  for (const index of [1, 2]) {
    await expect(topics.nth(index).locator('.visual-diagram pre.mermaid svg')).toHaveCount(mermaidEnTema('flutter', 0, index));
  }
  await expect(topics.nth(2)).toContainText(topicIndex['flutter']['0'][2].title);
  await expect(page.locator('.lesson-error[role="alert"]')).toHaveCount(0);
});

test('ruta: presenta los niveles como orientación, no como certificación', async ({ page }) => {
  await page.goto('/curso/java/overview');

  await expect(page.locator('.overview-page h1')).toContainText('fundamentos y temas avanzados');
  await expect(page.locator('.module-section h2')).toHaveText('Contenido del curso');
  await expect(
    page.locator('.module-group .group-heading').filter({ hasText: '4 · Diagnóstico y decisión profesional' }),
  ).toHaveCount(1);
  await expect(page.locator('.overview-page')).not.toContainText('Experto');

  await page.goto('/curso/java/7');
  const eyebrow = page.locator('.lesson-eyebrow');
  await expect(eyebrow).toContainText('Capítulo 7');
  await expect(eyebrow).not.toContainText('Experto');
});

test('catalogo: informa si el índice de temas no está disponible', async ({ page }) => {
  let requests = 0;
  await page.route('**/content/topic-index.json', route => {
    requests += 1;
    return requests === 1
      ? route.fulfill({ status: 503, body: 'unavailable' })
      : route.continue();
  });
  await page.goto('/catalogo');

  await expect(page.getByRole('alert')).toContainText('503');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  const index = await (await page.request.get('/content/topic-index.json')).json();
  const total = Object.values(index).flatMap(track => Object.values(track as Record<string, unknown[]>)).reduce((sum, topics) => sum + topics.length, 0);
  await expect(page.locator('.topic-total')).toHaveText(String(total));
});

test('diagramas: un capítulo con muchos diagramas no genera geometría SVG inválida', async ({ page }) => {
  await page.goto('/curso/java/9');
  await expect(page.locator('.visual-diagram pre.mermaid svg')).toHaveCount(mermaidCount('java', 9));
  await expect(page.locator('.visual-diagram [transform*="NaN"], .visual-diagram [transform*="undefined"]')).toHaveCount(0);
  await expect(page.locator('.lesson-error')).toHaveCount(0);
});

test('diagramas: renderiza Mermaid en capítulos con etiquetas complejas', async ({ page }) => {
  const chapters = [
    { track: 'cloud', module: 1 },
    { track: 'cloud', module: 2 },
    { track: 'cloud', module: 4 },
    { track: 'kubernetes', module: 1 },
    { track: 'linux', module: 1 },
    { track: 'flutter', module: 5 },
    { track: 'ios', module: 12 },
    { track: 'ios', module: 14 },
    { track: 'spring-boot', module: 3 },
  ];

  for (const { track, module } of chapters) {
    await page.goto(`/curso/${track}/${module}`);
    await expect(page.locator('.visual-diagram pre.mermaid svg')).toHaveCount(mermaidCount(track, module));
    await expect(page.locator('.lesson-error[role="alert"]')).toHaveCount(0);
  }
});

test('diagramas: la vista ampliada muestra el diagrama completo sin encogerlo', async ({ page }) => {
  await page.goto('/curso/java/9');
  await expect(page.locator('.visual-diagram pre.mermaid svg')).toHaveCount(mermaidCount('java', 9));
  const figures = page.locator('.visual-diagram');
  const count = await figures.count();
  let widestIndex = 0;
  let widestWidth = 0;
  for (let i = 0; i < count; i += 1) {
    const w = await figures.nth(i).locator('svg').evaluate(svg => (svg as SVGSVGElement).viewBox.baseVal.width);
    if (w > widestWidth) { widestWidth = w; widestIndex = i; }
  }
  expect(widestWidth).toBeGreaterThan(0);
  const figure = figures.nth(widestIndex);
  const topicCard = figure.locator('xpath=ancestor::section[contains(@class, "topic-card")]');
  await expect(topicCard).toHaveClass(/expanded/);
  const open = figure.getByRole('button', { name: /^Ampliar el diagrama/ });
  await open.scrollIntoViewIfNeeded();
  await open.click();
  const dialog = page.locator('dialog.diagram-dialog');
  await expect(dialog).toBeVisible();
  const natural = await dialog.locator('svg').evaluate(svg => (svg as SVGSVGElement).viewBox.baseVal.width);
  const rendered = await dialog.locator('svg').evaluate(svg => svg.getBoundingClientRect().width);
  expect(natural).toBeGreaterThan(0);
  expect(rendered).toBeGreaterThan(natural * 0.99);
  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialog).toBeHidden();
  await expect(figure.locator('pre.mermaid svg')).toHaveCount(1);
});

test('diagramas Archify: muestra el diagrama de Java dentro de la lección', async ({ page }) => {
  await page.goto('/curso/java/0', { waitUntil: 'domcontentloaded' });
  const javaFigure = page.locator('.lesson-markdown .archify-visual').first();
  await expect(javaFigure).toBeVisible();
  await expect(javaFigure.locator('iframe')).toHaveAttribute('src', /\/visuals\/temas\/.+\.html\?embed=1(?:&|$)/);
  await expect(javaFigure.getByRole('link')).toHaveAttribute('target', '_blank');
  await expect(javaFigure.frameLocator('iframe').locator('svg').first()).toBeVisible();
});

test('accesibilidad y respaldo: exporta y restaura progreso desde controles etiquetados', async ({ page }) => {
  await page.goto('/catalogo');

  const exportButton = page.getByRole('button', { name: 'Descargar copia' });
  const restoreButton = page.getByRole('button', { name: 'Restaurar copia' });
  const fileInput = page.getByLabel('Seleccionar copia de progreso JSON');
  await expect(exportButton).toBeVisible();
  await expect(restoreButton).toBeVisible();
  await expect(fileInput).toBeAttached();

  const downloadPromise = page.waitForEvent('download');
  await exportButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('farolab-progreso.json');
  await expect(page.getByRole('status')).toContainText('Copia de progreso descargada.');

  await fileInput.setInputFiles({
    name: 'progreso.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      format: 'academia-floci-progress',
      version: 1,
      exportedAt: new Date().toISOString(),
      tracks: { java: { completedModules: [0], completedExercises: [] } },
    })),
  });
  await expect(page.getByRole('status')).toContainText('Progreso restaurado y aplicado');
  const javaCard = page.locator('.card').filter({ hasText: 'Java: fundamentos y temas avanzados' });
  // El porcentaje se deriva del número real de capítulos del curso, no de una
  // cifra fija que envejezca cuando el curso crece.
  const meta = await javaCard.locator('.node-stat').innerText();
  const totalModules = Number(meta.match(/(\d+) cap/i)?.[1]);
  expect(totalModules).toBeGreaterThan(0);
  await expect(javaCard.locator('.node-percent')).toHaveText(`${Math.round(100 / totalModules)} %`);
});

test('curso cloud: abre primero el mapa de ruta y después el contenido base de Floci', async ({ page }) => {
  await page.goto('/curso/cloud');

  await expect(page.locator('.overview-page')).toContainText('Cloud Local — AWS con Floci');
  await expect(page.locator('.module-row').first()).toContainText('Primeros pasos');
  await expect(page.locator('.module-row').nth(1)).toContainText('Archivos en S3');
  await page.locator('.module-row').first().getByRole('link', { name: /Abrir módulo 0/ }).click();
  await expect(page).toHaveURL(/\/curso\/cloud\/0$/);
  await expect(page.locator('body')).toContainText('La nube en tu computador');
});

test('ruta antigua de laboratorio vuelve al inicio nuevo', async ({ page }) => {
  await page.goto('/laboratorio/floci');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.topbar')).toContainText('FaroLab');
});

test('búsqueda: encuentra un tema real y navega a su fragmento', async ({ page }) => {
  await page.goto('/curso/angular/0');
  await page.getByRole('button', { name: 'Buscar cursos, módulos y temas' }).click();
  // Un texto que solo existe como tema (no como nombre de curso): así el primer
  // resultado es siempre un tema, aunque el índice de temas cargue tarde.
  await page.getByRole('textbox', { name: 'Buscar cursos, módulos y temas' }).fill('Decisiones claras con if');
  const result = page.locator('.palette-result').first();
  await expect(result).toBeVisible();
  await result.click();
  await expect(page).toHaveURL(/\/curso\/.+\/\d+/);
});

test('aprendizaje: presenta el proyecto integrador sin evaluación generada', async ({ page }) => {
  await page.goto('/curso/angular');
  const finalModule = await page.locator('.lesson-index-item').last().getAttribute('href');
  expect(finalModule).toBeTruthy();
  await page.goto(finalModule!);
  await expect(page.locator('.module-practice')).toHaveCount(0);
  await expect(page.locator('.module-quiz')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('XP');
  await expect(page.locator('.project-progress-card')).toContainText('Centro de control logístico');
  await expect(page.locator('.project-definition-of-done')).toBeAttached();
  // count() no espera: sin esta línea puede contar 0 títulos si la lección aún se está cargando.
  await expect(page.locator('h3.topic-heading').first()).toBeVisible();
  await expect(page.locator('.topic-step-navigation')).toHaveCount(
    await page.locator('h3.topic-heading').count(),
  );
});

test('lector: avanza entre temas y explica términos técnicos', async ({ page }) => {
  await page.goto('/curso/cloud/1');
  const navigation = page.locator('.topic-step-navigation');
  await expect(navigation).toHaveCount(4);
  await expect(navigation.locator('[data-topic-destination]').first()).toContainText('Siguiente');
  await page.goto('/curso/java/1');
  await expect(page.locator('.technical-term').first()).toHaveAttribute('aria-label', /.+: .+/);
});

test('accesibilidad: la búsqueda se puede operar con teclado', async ({ page }) => {
  await page.goto('/curso/angular/0');
  const trigger = page.getByRole('button', { name: 'Buscar cursos, módulos y temas' });
  await trigger.click();
  const input = page.getByRole('textbox', { name: 'Buscar cursos, módulos y temas' });
  await input.fill('signals');
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', /palette-result-\d+/);
  await input.press('Enter');
  await expect(page).toHaveURL(/\/curso\/.+\/\d+/);
});

test('accesibilidad móvil: Escape cierra el índice y devuelve el foco', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/curso/angular/0');
  const open = page.getByRole('button', { name: 'Abrir índice del curso' });
  await open.click();
  await expect(open).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await expect(open).toBeFocused();
});

test('lector: muestra recuadros editoriales y presentación de Floci', async ({ page }) => {
  // Nota: el formato v4 reemplazó los recuadros «Error común» por «Si no ves eso:»,
  // así que ya no hay .callout-error que comprobar. Se mantiene la presentación de Floci.
  await page.goto('/curso/cloud/0');
  await expect(page.locator('.floci-overview')).toBeVisible();
  await expect(page.locator('.lesson-markdown')).toContainText('Floci');
});

test('estructura: cada Tema se muestra como una tarjeta separada, no anidado en otro', async ({ page }) => {
  // Un bloque ``` desbalanceado llegó a atrapar varios temas dentro del primero.
  // Este caso fija que los temas se ven como topic-card independientes.
  await page.goto('/curso/java/1');
  await expect(page.locator('.topic-card')).toHaveCount(topicCount('java', 1));
  await expect(page.locator('.topic-card .topic-card')).toHaveCount(0);
  // Lectura lineal tipo libro: todos los temas abiertos.
  await expect(page.locator('.topic-card.expanded')).toHaveCount(topicCount('java', 1));
  await expect(page.locator('.lesson-error')).toHaveCount(0);
});

test('formación: electrónica incorpora ejemplos sin prompts generados en la lectura', async ({ page }) => {
  await page.goto('/curso/electronica-i/0');
  await expect(page.locator('.topic-card')).toHaveCount(topicCount('electronica-i', 0));
  const topic = page.locator('.topic-card').first();
  await expect(topic.locator('.topic-learning-prompts')).toHaveCount(0);
  await expect(topic.locator('[data-copy-learning-prompt]')).toHaveCount(0);
  await expect(topic).toContainText(topicIndex['electronica-i']['0'][0].title);
  await expect(page.locator('.lesson-error')).toHaveCount(0);
  await topic.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `/tmp/academia-electronica-${test.info().project.name}.png` });
});

test('inicio: se lee sin desbordarse en celular, tableta y escritorio', async ({ page }) => {
  for (const width of [375, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect(page.locator('.resume-card')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('biblioteca: busca cursos y temas reales y vuelve a mostrar todos', async ({ page }) => {
  const query = page.getByRole('searchbox', { name: 'Filtrar cursos y temas' });
  await query.fill('no-existe-este-curso');
  await expect(page.locator('.no-results')).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar todos los cursos', exact: true }).click();
  await expect(page.locator('.card')).toHaveCount(Object.keys(topicIndex).length);
  await query.fill('Anatomía de memoria JVM');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card')).toContainText('Java');
});

test('tema: la ruta propia enfoca un solo tema y vuelve al capítulo', async ({ page }) => {
  await page.goto('/curso/angular/0/tema/2');
  const cards = page.locator('.topic-card');
  await expect(cards.nth(0)).not.toHaveClass(/expanded/);
  await expect(cards.nth(1)).toHaveClass(/expanded/);
  const banner = page.locator('.topic-focus-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('Vista de un tema');

  await banner.getByRole('link', { name: 'Volver al capítulo completo' }).click();
  await expect(page).toHaveURL(/\/curso\/angular\/0$/);
});

test('tema: el enlace «Ver solo este tema» abre la ruta enfocada', async ({ page }) => {
  await page.goto('/curso/angular/0');
  const third = page.locator('.topic-card').nth(2);
  await expect(third).toHaveClass(/expanded/);
  await third.locator('.topic-focus-link').click();
  await expect(page).toHaveURL(/\/curso\/angular\/0\/tema\/3$/);
  await expect(page.locator('.topic-card').nth(2)).toHaveClass(/expanded/);
});

test('lector: marca un tema como leído y lo conserva al recargar', async ({ page }) => {
  await page.goto('/curso/angular/0');
  const button = page.locator('.topic-card').first().locator('.topic-complete');
  const stripCount = page.locator('.chapter-topic-strip-heading small');

  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(stripCount).toContainText('0 leídos');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.chapter-topic-strip-list a.done')).toHaveCount(1);
  await expect(stripCount).toContainText('1 leídos');

  await page.reload();
  await expect(page.locator('.topic-card').first().locator('.topic-complete')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.chapter-topic-strip-heading small')).toContainText('1 leídos');
});

test('lector: el código largo se ajusta dentro del bloque', async ({ page }) => {
  await page.goto('/curso/java/0');
  const example = page.locator('.lesson-markdown .code-example').first();
  await example.waitFor();
  const toggle = example.locator('[data-wrap-code]');
  const pre = example.locator('pre');
  const narrow = (page.viewportSize()?.width ?? 0) <= 720;

  await expect(toggle).toHaveAttribute('aria-pressed', narrow ? 'true' : 'false');
  if (narrow) {
    await expect(example).toHaveClass(/wrap-lines/);
  } else {
    await expect(example).not.toHaveClass(/wrap-lines/);
    await toggle.click();
  }

  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await pre.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

test('lector: j y k cambian de capítulo y no reaccionan al escribir', async ({ page }) => {
  await page.goto('/curso/angular/0');
  await expect(page.locator('.topic-step-navigation').first()).toBeVisible();

  await page.keyboard.press('j');
  await expect(page).toHaveURL(/\/curso\/angular\/1$/);
  await expect(page.locator('.lesson h1')).toBeVisible();
  await page.keyboard.press('k');
  await expect(page).toHaveURL(/\/curso\/angular\/0$/);
  await expect(page.locator('.lesson h1')).toBeVisible();

  await page.getByRole('button', { name: 'Buscar cursos, módulos y temas' }).click();
  const search = page.getByRole('textbox', { name: 'Buscar cursos, módulos y temas' });
  await search.fill('componente');
  await page.keyboard.press('j');
  await expect(page).toHaveURL(/\/curso\/angular\/0$/);
  await expect(search).toHaveValue('componentej');
});

test('lector: el último tema continúa al capítulo siguiente', async ({ page }) => {
  await page.goto('/curso/angular/0');
  const lastTopic = page.locator('.topic-card').last();
  const nextChapter = lastTopic.locator('[data-next-module]');

  await expect(nextChapter).toHaveAttribute('data-next-module', '1');
  await nextChapter.scrollIntoViewIfNeeded();
  await nextChapter.click();
  await expect(page).toHaveURL(/\/curso\/angular\/1$/);
  await expect(page.locator('.lesson h1')).toBeVisible();
});

test('lector: enlaza el tema con la práctica del capítulo cuando existe', async ({ page }) => {
  await page.goto('/curso/matematicas-base/0');
  const practiceLink = page.locator('[data-practice-link]').first();

  await expect(practiceLink).toBeVisible();
  await practiceLink.click();
  await expect(page).toHaveURL(/#practica-del-capitulo$/);
  await expect(page.locator('#practica-del-capitulo')).toBeInViewport();
});

// --- Modo libro (paginado, activo por defecto) -------------------------------
// El beforeEach desactiva el modo libro para el resto del archivo; estas
// pruebas lo activan y verifican la paginación editorial.

async function enableBookMode(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(() => localStorage.setItem('farolab-book-mode', 'on'));
}

test('modo libro: portada, temas y cierre conservan todo el capítulo', async ({ page }) => {
  await enableBookMode(page);
  await page.goto('/curso/angular/0');

  const pagebar = page.locator('.book-pagebar');
  await expect(pagebar).toBeVisible();
  await expect(pagebar).toContainText('Portada');
  await expect(page.locator('.lesson-hero')).toBeVisible();
  const strip = page.locator('.chapter-topic-strip-list a');
  await expect(strip).toHaveCount(4);
  await expect(page.locator('.topic-card').first()).toBeHidden();

  const topicCount = await strip.count();
  await expect(page.locator('.book-page-select option')).toHaveCount(topicCount + 2);

  await page.locator('.chapter-topic-strip-list a').first().click();
  await expect(page).toHaveURL(/pagina=tema-1/);
  await expect(page.locator('.book-topic-head h2')).toBeVisible();
  await expect(page.locator('.topic-card').first()).toBeVisible();
  await expect(page.locator('.topic-card').nth(1)).toBeHidden();

  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page).toHaveURL(/pagina=tema-2/);
  await expect(page.locator('.topic-card').nth(1)).toBeVisible();
  await expect(page.locator('.topic-card').first()).toBeHidden();

  await page.locator('.book-page-select').selectOption('cierre');
  await expect(page).toHaveURL(/pagina=cierre/);
  await expect(page.locator('.book-back-cover')).toBeVisible();
  await expect(page.locator('.project-progress-card')).toBeVisible();
  await expect(page.locator('.book-back-cover .book-summary-list li')).toHaveCount(topicCount);

  // La dirección de página es la canónica: recargar conserva el cierre.
  await page.reload();
  await expect(page.locator('.book-back-cover')).toBeVisible();

  await page.locator('.book-page-select').selectOption('portada');
  await expect(page).toHaveURL(/pagina=portada/);
  await expect(page.locator('.lesson-hero')).toBeVisible();
  await expect(page.locator('.book-topic-head')).toHaveCount(0);
});

// TODO(v4): el objetivo por tema del modo libro venía del formato viejo («Al terminar podrás»);
// el formato v4 lleva el objetivo a la cabecera del módulo. Reescribir esta prueba para v4.
test.fixme('modo libro: el objetivo viene del texto ya escrito y las flechas cambian de página', async ({ page }) => {
  await enableBookMode(page);
  await page.goto('/curso/ios/1');
  await expect(page.locator('.chapter-topic-strip-list a').first()).toBeVisible();

  await page.locator('.chapter-topic-strip-list a').first().click();
  const objective = page.locator('.book-topic-objective');
  await expect(objective).toContainText('Al terminar podrás');
  expect((await objective.innerText()).length).toBeGreaterThan(40);
  // Sin invención: el texto mostrado proviene del párrafo que ya escribió el
  // autor (oculto en la página para no repetirlo en la tarjeta del tema).
  const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
  const shown = normalize((await objective.innerText()).replace(/^al (?:terminar|finalizar)(?:\s+podrás)?\s*/i, ''));
  const source = page.locator('.topic-card').first().locator('.book-objective-source');
  await expect(source).toHaveCount(1);
  // Cuando el objetivo es una lista («Al finalizar este tema podrás:» + puntos), se muestra
  // como frase separada por «;»: cada punto mostrado debe venir del texto original.
  const original = normalize((await source.textContent()) ?? '');
  for (const punto of shown.split(';').map(part => part.replace(/…$/, '').trim()).filter(Boolean)) {
    expect(original).toContain(punto);
  }

  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/pagina=tema-2/);
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/pagina=tema-1/);
});

test('modo libro: salir del modo devuelve el capítulo completo y persiste la elección', async ({ page }) => {
  await enableBookMode(page);
  await page.goto('/curso/angular/0');
  await page.locator('.book-pagebar .book-exit').click();

  await expect(page.locator('.book-pagebar')).toHaveCount(0);
  await expect(page.locator('.topic-card').nth(1)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('farolab-book-mode'))).toBe('off');

  await page.reload();
  await expect(page.locator('.book-pagebar')).toHaveCount(0);
  // Las opciones de lectura van plegadas para no distraer.
  await expect(page.getByRole('button', { name: 'Lectura paginada' })).toBeHidden();
  await page.getByText('Opciones de lectura').click();
  await expect(page.getByRole('button', { name: 'Lectura paginada' })).toBeVisible();
});

test('lección: encabezados de tema limpios, sin nivel ni minutos', async ({ page }) => {
  await page.goto('/curso/ecuaciones-diferenciales/2');
  const first = page.locator('h3.topic-heading').first();
  await expect(first.locator('.section-number')).toHaveText('Tema 1 de 6');
  await expect(first).not.toContainText('Básico');
  await expect(first).not.toContainText('min');
  await expect(page.getByRole('heading', { name: 'Aprende construyendo' })).toBeHidden();
});

test('control 1: renderiza fórmulas TeX con KaTeX y las figuras del curso', async ({ page }) => {
  await page.goto('/curso/control-1/10');
  const firstTopic = page.locator('.topic-card').first();
  await expect(firstTopic.locator('.katex').first()).toBeVisible();
  await expect(firstTopic.locator('.math-display .katex-display').first()).toBeVisible();
  await page.goto('/curso/control-1/12');

  await expect(page.locator('.lesson-markdown .katex').first()).toBeVisible();
  // Ninguna fórmula debe quedar sin renderizar ni marcada como error de KaTeX.
  await expect(page.locator('.lesson-markdown .math:not(.math-rendered)')).toHaveCount(0);
  await expect(page.locator('.lesson-markdown .katex-error')).toHaveCount(0);
  // El TeX original solo puede quedar dentro de la anotación MathML accesible de KaTeX.
  const rawTex = await page.locator('.lesson-markdown').evaluate(root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let found = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('.katex')) continue;
      if (/\\(?:dfrac|frac|omega|zeta|\(|\[)/.test(node.textContent ?? '')) found += 1;
    }
    return found;
  });
  expect(rawTex).toBe(0);
  // Las figuras del curso (esquemas generados) existen y se sirven.
  await page.goto('/curso/control-1/14');
  const figure = page.locator('.lesson-markdown img[src*="figures/control-1/"]').first();
  await expect(figure).toHaveCount(1);
  const src = await figure.getAttribute('src');
  expect(src).toBeTruthy();
  const assetPath = src!.startsWith('/') ? src! : `/${src!}`;
  expect((await page.request.get(assetPath)).status()).toBe(200);
  expect((await page.request.get('/content/figures/control-1-segundo-orden/figure-light.html')).status()).toBe(200);
});

test('paleta: abrir por botón enfoca el campo, aísla el fondo y restaura el foco (specs/025 C2)', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Buscar cursos, módulos y temas' });
  await trigger.focus();
  await trigger.click();

  const input = page.getByRole('textbox', { name: 'Buscar cursos, módulos y temas' });
  await expect(input).toBeFocused();
  await expect(page.locator('app-root > app-course-catalog')).toHaveAttribute('inert', '');

  await input.fill('Java');
  await expect(input).toHaveValue('Java');
  await page.keyboard.press('Escape');
  await expect(page.locator('.palette')).toHaveCount(0);
  await expect(page.locator('app-root > app-course-catalog')).not.toHaveAttribute('inert', '');
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(input).toHaveValue('');
});

test('ruta desconocida: muestra 404 en lugar de redirigir al inicio (specs/025 C4)', async ({ page }) => {
  await page.goto('/esta-ruta-no-existe');
  await expect(page.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible();
  await expect(page).toHaveURL(/\/esta-ruta-no-existe$/);
  await expect(page.locator('main#main-content')).toBeVisible();
});

test('escalera: califica respuestas que son funciones y llena la barra de escalones', async ({ page }) => {
  await page.goto('/curso/ecuaciones-diferenciales/0');
  const gancho = page.locator('.practica-card').first();
  await expect(gancho).toContainText('Para arrancar');
  await gancho.locator('input').fill('2*x');
  await gancho.locator('.practica-check').click();
  await expect(gancho).toHaveClass(/is-correct/);
  await expect(page.locator('.practica-rung.is-done')).toHaveCount(1);

  const familia = page.locator('#practica-edo0-e6');
  await familia.locator('input').fill('5e^(2x)');
  await familia.locator('.practica-check').click();
  await expect(familia).toHaveClass(/is-wrong/);
  await familia.locator('input').fill('y = 5 e^(3x)');
  await familia.locator('.practica-check').click();
  await expect(familia).toHaveClass(/is-correct/);
  await expect(page.locator('.practica-rung.is-done')).toHaveCount(2);
});

test('libros: los enlaces a la biblioteca abren el PDF del NAS en la página exacta', async ({ page }) => {
  await page.goto('/curso/ecuaciones-diferenciales/2');
  const link = page.locator('a.libro-link').first();
  await expect(link).toHaveAttribute('href', /^\/libros\/Matem%C3%A1ticas\/.+Zill\.pdf#page=\d+$/);
  await expect(link).toHaveAttribute('target', '_blank');
});

test('formato nuevo: video embebido y explicación paso a paso', async ({ page }) => {
  await page.goto('/curso/ecuaciones-diferenciales/2');
  await expect(page.locator('.video-frame iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?start=\d+/);
  const pasos = page.locator('.pasos-card:not(.pasos-card--sol)').first();
  await expect(pasos.locator('.paso:visible')).toHaveCount(1);
  await pasos.locator('.pasos-next').click();
  await expect(pasos.locator('.paso:visible')).toHaveCount(2);
  await pasos.locator('.pasos-all').click();
  await expect(pasos.locator('.pasos-next')).toBeHidden();
});

test('animación RC: se reproduce, pausa, reinicia y cambia de fase con la gráfica sincronizada', async ({ page }) => {
  await page.goto('/animaciones/carga-capacitor');
  const stage = page.locator('.rc-stage');
  await expect(stage.locator('.rc-tau')).toContainText('τ = R × C = 10 kΩ × 100 µF = 1 s');
  const value = (label: string) => stage.locator('.rc-readouts > div', { has: page.locator('dt', { hasText: label }) }).locator('dd');
  await expect(value('Estado')).toHaveText('CARGANDO');
  await stage.getByRole('button', { name: /Reproducir/ }).click();
  await expect(value('Tiempo')).not.toHaveText('0,00 s');
  await stage.getByRole('button', { name: /Pausar/ }).click();
  const t = await value('Tiempo').textContent();
  const v = await value('Voltaje del capacitor').textContent();
  await page.waitForTimeout(400);
  await expect(value('Tiempo')).toHaveText(t!);
  await expect(value('Voltaje del capacitor')).toHaveText(v!);
  await stage.getByRole('button', { name: /Cambiar a descarga/ }).click();
  await expect(value('Estado')).toHaveText('DESCARGANDO');
  await expect(value('Voltaje del capacitor')).toHaveText(v!);
  await stage.getByRole('button', { name: /Reiniciar/ }).click();
  await expect(value('Estado')).toHaveText('CARGANDO');
  await expect(value('Voltaje del capacitor')).toHaveText('0,00 V');
  const box = await stage.boundingBox();
  expect(box!.height / box!.width).toBeGreaterThan(1.7);
});

test('animación RC: una lección la inserta con un bloque ```animacion', async ({ page }) => {
  await page.route('**/content/circuitos-i/modulo-0.md', async route => {
    const response = await route.fetch();
    const body = (await response.text()) + '\n\n```animacion\ncarga-capacitor\n```\n';
    await route.fulfill({ response, body });
  });
  await page.goto('/curso/circuitos-i/0');
  const stage = page.locator('.lesson-markdown .rc-stage');
  await expect(stage).toHaveCount(1);
  await stage.getByRole('button', { name: /Cambiar a descarga/ }).click();
  await expect(stage.locator('.rc-readouts .status dd')).toHaveText('DESCARGANDO');
});

test('campo de direcciones: tocar un punto dibuja la solución que pasa por él', async ({ page }) => {
  await page.goto('/curso/ecuaciones-diferenciales/2');
  const stage = page.locator('.lesson-markdown .sf-stage');
  await expect(stage).toHaveCount(1);
  await expect(stage.locator('.sf-field line')).toHaveCount(169);
  await stage.locator('.sf-plot').scrollIntoViewIfNeeded();
  const box = await stage.locator('.sf-plot svg').boundingBox();
  await page.mouse.click(box!.x + box!.width * 0.75, box!.y + box!.height * 0.3);
  await expect(stage.locator('.sf-curve')).toHaveCount(1);
  await expect(stage.locator('.sf-readouts .wide dd')).toContainText('y = A·e^(x²/2), con A =');
});

test.describe('certificado de finalización', () => {
  test('curso completo: muestra el certificado con datos y código de verificación', async ({ page }) => {
    // Sembrar progreso 100% para docker (20 capítulos) y un nombre.
    await page.evaluate(() => {
      const mods = Array.from({ length: 20 }, (_, i) => i);
      localStorage.setItem('farolab-progress-v2', JSON.stringify({ docker: { completedModules: mods, completedExercises: [], completedTopics: [] } }));
      localStorage.setItem('farolab-student-name', 'Estudiante de Prueba');
    });
    await page.goto('/curso/docker/certificado');
    await expect(page.locator('.cert-kicker')).toHaveText(/Certificado de finalización/i);
    await expect(page.locator('.cert-name')).toHaveText(/Estudiante de Prueba/);
    await expect(page.locator('.cert-course')).toContainText(/Docker/i);
    await expect(page.locator('.cert-code')).toContainText(/FARO-DOC-/);
    // Completo => sin marca de agua y botón de imprimir habilitado.
    await expect(page.locator('.cert-watermark')).toHaveCount(0);
    await expect(page.locator('.cc-print')).toBeEnabled();
  });

  test('curso sin completar: muestra vista previa con marca de agua y botón deshabilitado', async ({ page }) => {
    await page.evaluate(() => localStorage.removeItem('farolab-progress-v2'));
    await page.goto('/curso/linux/certificado');
    await expect(page.locator('.cert-watermark')).toBeVisible();
    await expect(page.locator('.cert-banner')).toContainText(/Vista previa/i);
    await expect(page.locator('.cc-print')).toBeDisabled();
  });
});
