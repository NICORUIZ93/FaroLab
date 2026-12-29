import { test, expect } from '@playwright/test';

interface BigCourseCheck {
  course: string;
  modules: number[];
}

const BIG_COURSES: BigCourseCheck[] = [
  { course: 'clean-code', modules: [0, 5, 7, 10, 18] },
  { course: 'flutter', modules: [0, 6, 9, 18, 23] },
  { course: 'ciberseguridad', modules: [0, 4, 6, 9, 15, 19] },
  { course: 'ios', modules: [0, 2, 4, 6, 11, 14] },
  { course: 'control-1', modules: [0, 8, 14, 20] },
  { course: 'calculo', modules: [0, 1, 3, 8] },
  { course: 'ecuaciones-diferenciales', modules: [0, 2, 5, 11] },
  { course: 'linux', modules: [0, 3, 6, 9, 13] },
  { course: 'stack-aurora', modules: [0, 1, 2, 5, 9, 11] },
  { course: 'pruebas-carga', modules: [0, 2, 4, 6, 7] },
  { course: 'algebra-lineal', modules: [0, 3, 5] },
  { course: 'circuitos-i', modules: [0, 3, 6] },
  { course: 'circuitos-ii', modules: [0, 1, 5] },
  { course: 'control-2', modules: [0, 1, 2, 9] },
  { course: 'electronica-i', modules: [0, 1, 6] },
  { course: 'electronica-potencia', modules: [0, 4, 8] },
  { course: 'farologistica-360', modules: [0, 3, 7] },
  { course: 'fisica-em', modules: [0, 2, 7] },
  { course: 'matematicas-base', modules: [0, 5, 7, 10] },
  { course: 'senales-sistemas', modules: [0, 3, 9] },
  { course: 'react', modules: [0, 3] },
  { course: 'angular', modules: [0, 5] },
  { course: 'java', modules: [0, 3] },
  { course: 'spring-boot', modules: [0, 2] },
  { course: 'spring-microservices', modules: [0, 2] },
  { course: 'sql', modules: [0, 2] },
  { course: 'mongodb', modules: [0, 2] },
  { course: 'docker', modules: [0, 3] },
  { course: 'kubernetes', modules: [0, 2] },
  { course: 'cloud', modules: [0, 2] },
];

test.describe('cursos grandes en tiempo real (red, SVG, KaTeX y consola)', () => {
  for (const { course, modules } of BIG_COURSES) {
    test(`${course}: carga módulos clave sin errores de consola, imágenes rotas ni fallos KaTeX`, async ({ page }) => {
      test.setTimeout(60_000);
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      const failedRequests: string[] = [];

      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('response', (res) => {
        if (res.status() >= 400 && res.url().includes('/content/')) {
          failedRequests.push(`${res.status()} ${res.url()}`);
        }
      });

      for (const mod of modules) {
        await page.goto(`/curso/${course}/${mod}`, { waitUntil: 'networkidle' });
        await expect(page.locator('.lesson-markdown')).toBeVisible();
        await expect(page.locator('.lesson-markdown h3').first()).toBeVisible();

        // Verifica que todas las imágenes/SVGs de la lección cargaron con naturalWidth > 0
        const brokenImgs = await page.evaluate(async () => {
          const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('.lesson-markdown img'));
          for (const img of imgs) {
            if (img.loading === 'lazy') img.loading = 'eager';
            if (!img.complete) img.scrollIntoView();
          }
          await Promise.all(
            imgs.map((img) =>
              img.complete && img.naturalWidth > 0
                ? Promise.resolve()
                : new Promise<void>((resolve) => {
                    img.addEventListener('load', () => resolve(), { once: true });
                    img.addEventListener('error', () => resolve(), { once: true });
                    setTimeout(resolve, 4000);
                  })
            )
          );
          return imgs
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src') || img.alt);
        });
        expect(brokenImgs, `Imágenes rotas en ${course}/modulo-${mod}`).toEqual([]);

        // Verifica 0 errores de KaTeX
        const katexErrors = await page.locator('.lesson-markdown .katex-error').count();
        expect(katexErrors, `Errores KaTeX en ${course}/modulo-${mod}`).toBe(0);
      }

      expect(failedRequests, `Peticiones /content/ fallidas en ${course}`).toEqual([]);
      expect(pageErrors, `Excepciones JS en ${course}`).toEqual([]);
      expect(consoleErrors, `Errores de consola en ${course}`).toEqual([]);
    });
  }
});
