import { Injectable } from '@angular/core';
import { marked } from 'marked';
import { urlLibro } from './libros';
import { ANIMATION_TITLES } from './animations/animation-names';
import { renderResultadoHtml, renderSalidaHtml, renderStepsHtml, renderVideoHtml } from './course/lesson-blocks';
import { parsePracticeBlock, renderPracticeHtml } from './course/practice-quiz';

// marked renderiza los bloques ```mermaid como <pre><code class="language-mermaid">.
// mermaid.run() (ver lesson-viewer.ts) busca <pre class="mermaid">, así que se
// reempaqueta la etiqueta después del parseo en vez de escribir un renderer custom.
const MERMAID_BLOCK = /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g;
// Las lecciones referencian figuras como `content/figures/...` (ruta relativa).
// Desde rutas como /curso/java/0 el navegador las resolvería mal, así que se
// normalizan a rutas absolutas servidas desde /public.
const CONTENT_FIGURE_ATTR = /(<(?:img|source|a)\b[^>]*(?:src|href)=["'])content\/figures\//g;
const LOCAL_FIGURE_ATTR = /(<(?:img|source|a)\b[^>]*(?:src|href)=["'])\.\/figures\//g;

// ```anatomy\nnombre-de-figura\n``` referencia una figura isométrica interactiva
// (skill "Anatomy") servida como HTML standalone en content/figures/<nombre>/.
// [innerHTML] sanitiza <iframe>, <script>, los atributos data-* Y el id (este
// último por riesgo de DOM clobbering) — verificado empíricamente, no solo por
// la doc. "class" sí sobrevive, así que el slug va codificado ahí; lesson-viewer.ts
// crea el <iframe> real vía DOM API después del render (mismo motivo que
// mermaid.run() se llama fuera del binding de Angular).
const ANATOMY_BLOCK = /<pre><code class="language-anatomy">([\s\S]*?)<\/code><\/pre>/g;
const PREVIEW_BLOCK = /<pre><code class="language-preview">([\s\S]*?)<\/code><\/pre>/g;
// Enlaces a la biblioteca del NAS: [texto](libro:zill-edo#60).
const LIBRO_LINK = /<a href="libro:([a-z0-9-]+)(?:#(\d+))?">/g;
const VIDEO_BLOCK = /<pre><code class="language-video">([\s\S]*?)<\/code><\/pre>/g;
const RESULTADO_BLOCK = /<pre><code class="language-resultado">([\s\S]*?)<\/code><\/pre>/g;
const SALIDA_BLOCK = /<pre><code class="language-salida">([\s\S]*?)<\/code><\/pre>/g;
const PASOS_BLOCK = /<pre><code class="language-pasos">([\s\S]*?)<\/code><\/pre>/g;
const ANIMACION_BLOCK = /<pre><code class="language-animacion">\s*([a-z0-9-]+)\s*<\/code><\/pre>/g;
const PRACTICA_BLOCK = /<pre><code class="language-practica">([\s\S]*?)<\/code><\/pre>/g;
const unescapeHtml = (value: string): string => value
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const renderInline = (md: string): string => marked.parseInline(md, { async: false }) as string;
const slugPattern = /^[a-z0-9-]+$/;
export const ANATOMY_SLUG_CLASS_PREFIX = 'anatomy-figure--';

// Fórmulas TeX: \( ... \) en línea y \[ ... \] en bloque (track Control 1).
// Se capturan antes de que marked procese escapes, '_' o '*', y se emiten como
// texto escapado dentro de un contenedor con clase; lesson-viewer.ts las
// renderiza con KaTeX después del binding, igual que mermaid.run().
const escapeTex = (tex: string): string =>
  tex.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

marked.use({
  extensions: [
    {
      name: 'mathBlock',
      level: 'block',
      start: (src: string) => src.match(/^ {0,3}(?:\\\[|\$\$)/m)?.index,
      tokenizer(src: string) {
        const match = /^ {0,3}\\\[([\s\S]+?)\\\][ \t]*(?:\n+|$)/.exec(src)
          ?? /^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n+|$)/.exec(src);
        return match ? { type: 'mathBlock', raw: match[0], text: match[1].trim() } : undefined;
      },
      renderer: (token) => `<div class="math math-display">${escapeTex(token['text'] as string)}</div>\n`,
    },
    {
      name: 'mathInline',
      level: 'inline',
      start: (src: string) => {
        const index = src.search(/\\[([]/);
        return index >= 0 ? index : undefined;
      },
      tokenizer(src: string) {
        const match = /^\\\(([\s\S]+?)\\\)/.exec(src) ?? /^\\\[([\s\S]+?)\\\]/.exec(src);
        if (!match) return undefined;
        return { type: 'mathInline', raw: match[0], text: match[1], display: match[0].startsWith('\\[') };
      },
      renderer: (token) => token['display']
        ? `<span class="math math-display">${escapeTex(token['text'] as string)}</span>`
        : `<span class="math math-inline">${escapeTex(token['text'] as string)}</span>`,
    },
  ],
});

@Injectable({ providedIn: 'root' })
export class ContentService {
  private static readonly MAX_CACHED_LESSONS = 40;
  private readonly lessonCache = new Map<string, string>();

  /** Una lección registrada debe existir. Propagar el error evita presentar como
   * contenido válido una descarga fallida o un Markdown ausente. */
  async loadLessonHtml(trackId: string, moduleId: number): Promise<string> {
    const cacheKey = `${trackId}:${moduleId}`;
    const cached = this.lessonCache.get(cacheKey);
    if (cached !== undefined) {
      // Renueva posición LRU en el Map.
      this.lessonCache.delete(cacheKey);
      this.lessonCache.set(cacheKey, cached);
      return cached;
    }

    const contentUrl = new URL(`content/${trackId}/modulo-${moduleId}.md`, document.baseURI);
    const response = await fetch(contentUrl);
    if (!response.ok) throw new Error(`No se pudo cargar ${contentUrl.pathname} (${response.status}).`);
    const raw = await response.text();
    const withoutRepeatedTitle = raw.replace(/^#{1,2}\s+[^\n]*\n+/, '');
    const html = (marked.parse(withoutRepeatedTitle, { async: false }) as string)
      .replace(MERMAID_BLOCK, '<pre class="mermaid">$1</pre>')
      .replace(PRACTICA_BLOCK, (match, body: string) => {
        const spec = parsePracticeBlock(unescapeHtml(body));
        return spec ? renderPracticeHtml(spec, renderInline) : match;
      })
      .replace(ANIMACION_BLOCK, (match, name: string) => (name in ANIMATION_TITLES ? `<div class="animacion-slot animacion--${name}"></div>` : match))
      .replace(VIDEO_BLOCK, (match, body: string) => renderVideoHtml(unescapeHtml(body), renderInline) ?? match)
      .replace(RESULTADO_BLOCK, (_m, body: string) => renderResultadoHtml(unescapeHtml(body)))
      .replace(SALIDA_BLOCK, (_m, body: string) => renderSalidaHtml(unescapeHtml(body)))
      .replace(PASOS_BLOCK, (match, body: string) => renderStepsHtml(unescapeHtml(body), renderInline) ?? match)
      .replace(PREVIEW_BLOCK, '<div class="live-preview-block"><pre class="live-preview-source"><code class="language-html">$1</code></pre></div>')
      .replace(ANATOMY_BLOCK, (match, figureName) => {
        const slug = figureName.trim();
        if (!slugPattern.test(slug)) return match;
        return `<div class="anatomy-figure ${ANATOMY_SLUG_CLASS_PREFIX}${slug}"></div>`;
      })
      .replace(CONTENT_FIGURE_ATTR, '$1/content/figures/')
      .replace(LOCAL_FIGURE_ATTR, `$1/content/${trackId}/figures/`)
      .replace(LIBRO_LINK, (match, id: string, page?: string) => {
        const url = urlLibro(id, page ? Number(page) : undefined);
        return url ? `<a class="libro-link" href="${url}">` : match;
      });

    if (this.lessonCache.size >= ContentService.MAX_CACHED_LESSONS) {
      const oldestKey = this.lessonCache.keys().next().value;
      if (oldestKey !== undefined) this.lessonCache.delete(oldestKey);
    }
    this.lessonCache.set(cacheKey, html);
    return html;
  }

  clearCache(): void {
    this.lessonCache.clear();
  }
}
