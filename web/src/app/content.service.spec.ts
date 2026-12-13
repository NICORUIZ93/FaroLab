import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContentService } from './content.service';

describe('ContentService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('transforma bloques mermaid, anatomy, KaTeX y rutas de figuras', async () => {
    const markdown = [
      '# Título repetido',
      '',
      'Fórmula \\(x^2\\) y bloque:',
      '',
      '```mermaid',
      'graph TD; A-->B;',
      '```',
      '',
      '```anatomy',
      'jvm-memoria',
      '```',
      '',
      '![Figura](content/figures/java/ejemplo.svg)',
      '',
      '![Captura local](./figures/captura.png)',
    ].join('\n');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(markdown, { status: 200 }),
    );

    const service = TestBed.inject(ContentService);
    service.clearCache();
    const html = await service.loadLessonHtml('java', 0);

    expect(html).not.toContain('Título repetido');
    expect(html).toContain('<pre class="mermaid">');
    expect(html).toContain('class="anatomy-figure anatomy-figure--jvm-memoria"');
    expect(html).toContain('src="/content/figures/java/ejemplo.svg"');
    expect(html).toContain('src="/content/java/figures/captura.png"');
    expect(html).toContain('class="math math-inline"');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Segunda lectura usa caché en memoria sin volver a llamar a fetch.
    const cachedHtml = await service.loadLessonHtml('java', 0);
    expect(cachedHtml).toBe(html);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('convierte un bloque animacion conocido en un hueco y deja intacto uno desconocido', async () => {
    const markdown = ['# T', '', '```animacion', 'carga-capacitor', '```', '', '```animacion', 'no-existe', '```'].join('\n');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(markdown, { status: 200 }));
    const service = TestBed.inject(ContentService);
    service.clearCache();
    const html = await service.loadLessonHtml('circuitos-i', 0);
    expect(html).toContain('<div class="animacion-slot animacion--carga-capacitor"></div>');
    expect(html).toContain('language-animacion');
  });

  it('propaga error si el archivo Markdown responde con HTTP != 200', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Not found', { status: 404 }),
    );
    const service = TestBed.inject(ContentService);
    service.clearCache();
    await expect(service.loadLessonHtml('java', 999)).rejects.toThrow('(404)');
  });
});
