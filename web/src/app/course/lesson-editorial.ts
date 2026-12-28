import { glossaryFor } from '../technical-glossary';
import type { IndexedTopic } from '../topic-index.service';
import { escapeHtml, highlightCodeLine } from './code-highlight';
import { slugify, slugSource } from './lesson-text';

export interface EducationalContentOptions {
  trackId: string;
  chapterNumber: number;
  chapterTopics: IndexedTopic[];
  deliverable?: string;
  groupTopics: (container: HTMLElement) => void;
}

/** Una ficha (specs/018) abre siempre por su punto 1: eso la distingue de una sección suelta. */
export function isFichaHeading(heading: HTMLHeadingElement): boolean {
  let siguiente = heading.nextElementSibling;
  while (siguiente) {
    const etiqueta = siguiente.tagName;
    if (etiqueta === 'H2' || etiqueta === 'H3') return false;
    if (etiqueta === 'H4') {
      return /^1\.\s*UBICACI[OÓ]N\b/i.test(siguiente.textContent?.trim() ?? '');
    }
    siguiente = siguiente.nextElementSibling;
  }
  return false;
}

export function enhanceEducationalContent(container: HTMLElement, options: EducationalContentOptions): void {
  groupLessonSections(container);
  addSectionGuides(container, options.deliverable);
  enhanceEditorialLayers(container);

  const indexedTopics = options.chapterTopics;
  let temaIndex = 0;
  const topicSlugSeen = new Set<string>();
  const topicTotal = Array.from(container.querySelectorAll<HTMLHeadingElement>('h3'))
    .filter(h => (h.textContent?.trim() ?? '').startsWith('Tema ') || isFichaHeading(h)).length;

  container.querySelectorAll<HTMLHeadingElement>('h2').forEach(h2 => {
    if (h2.textContent?.trim() === 'Aprende construyendo') h2.classList.add('heading-silent');
  });
  container.querySelectorAll<HTMLHeadingElement>('h3').forEach(heading => {
    const text = heading.textContent?.trim() ?? '';
    if (!text.startsWith('Tema ') && !isFichaHeading(heading)) return;
    heading.classList.add('topic-heading');
    temaIndex += 1;
    const indexedFragment = indexedTopics[temaIndex - 1]?.fragment;
    if (!heading.id) {
      heading.id = indexedFragment || slugify(slugSource(text), topicSlugSeen);
    }
    topicSlugSeen.add(heading.id);
    const title = text.replace(/^Tema\s+\d+\s*:\s*/i, '').split(/\s+·\s+/)[0].trim();
    heading.innerHTML = `<span class="section-number">Tema ${temaIndex}${topicTotal > 1 ? ` de ${topicTotal}` : ''}</span>${escapeHtml(title)}`;
  });

  container.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(link => {
    const href = link.getAttribute('href')?.trim() ?? '';
    if (/^https?:\/\//i.test(href) || href.startsWith('/libros/')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
  });

  container.querySelectorAll('p').forEach(paragraph => {
    const strong = paragraph.querySelector(':scope > strong:first-child');
    const label = strong?.textContent?.trim() ?? '';
    if (label.startsWith('Definición')) paragraph.classList.add('definition-callout');
    if (label.startsWith('Analogía:')) paragraph.classList.add('learning-callout', 'analogy-callout');
    if (label.startsWith('¿Por qué es importante?')) paragraph.classList.add('learning-callout', 'importance-callout');
    if (label.startsWith('Casos de uso reales:')) paragraph.classList.add('learning-callout', 'cases-callout');
    if (label.startsWith('Conceptos clave:')) renderKeyTerms(paragraph, label);
    if (label.startsWith('Margen:')) paragraph.classList.add('margin-note');
  });

  container.querySelectorAll<HTMLElement>('pre:not(.mermaid):not(.sal-text)').forEach((pre, index) => {
    if (pre.parentElement?.classList.contains('code-example')) return;
    const code = pre.querySelector('code');
    const languageClass = Array.from(code?.classList ?? []).find(name => name.startsWith('language-'));
    const language = languageClass?.replace('language-', '') || 'código';
    const isTerminal = /^(bash|sh|shell|console|powershell|zsh)$/i.test(language);
    const previous = pre.previousElementSibling;
    const previousText = previous?.matches('p, li') ? previous.textContent?.trim() ?? '' : '';
    const path = previousText.match(/(?:[\w.-]+\/)+(?:[\w.-]+\.[a-z0-9]+|[\w.-]+)/i)?.[0];
    const languageLabels: Record<string, string> = {
      bash: 'Terminal', sh: 'Terminal', shell: 'Terminal', console: 'Terminal', powershell: 'PowerShell', zsh: 'Terminal',
      js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', jsx: 'React JSX', tsx: 'React TSX',
      java: 'Java', kotlin: 'Kotlin', swift: 'Swift', dart: 'Dart', python: 'Python', py: 'Python', json: 'JSON', yaml: 'YAML', yml: 'YAML',
      html: 'HTML', css: 'CSS', scss: 'SCSS', sql: 'SQL', hcl: 'Terraform HCL', go: 'Go', rust: 'Rust', xml: 'XML',
    };
    const languageLabel = languageLabels[language.toLowerCase()] ?? language;
    const label = path ?? languageLabel;
    const showLanguage = Boolean(path) && languageLabel.toLowerCase() !== label.toLowerCase();
    const wrapper = document.createElement('div');
    wrapper.className = 'code-example';
    wrapper.dataset['language'] = language.toLowerCase();
    const wrapped = window.matchMedia?.('(max-width: 720px)').matches ?? false;
    if (wrapped) wrapper.classList.add('wrap-lines');
    wrapper.innerHTML = `<div class="code-example-bar"><span class="code-example-label">${escapeHtml(label)}</span>${showLanguage ? `<span class="code-example-language">${escapeHtml(languageLabel)}</span>` : ''}<button type="button" data-wrap-code aria-pressed="${wrapped}" aria-label="Ajustar líneas de ${escapeHtml(label)}">${wrapped ? 'Sin ajuste' : 'Ajustar'}</button><button type="button" data-copy-code="${index}" aria-label="Copiar ${escapeHtml(label)}">Copiar</button></div>`;
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);
    if (path && previous && previousText === path) previous.remove();
    pre.dataset['rawCode'] = code?.textContent ?? '';
    decorateCodeLines(pre);
    pre.setAttribute('tabindex', '0');
    pre.setAttribute('aria-label', `${isTerminal ? 'Comandos' : 'Código'} en ${languageLabel}: ${label}`);
  });

  buildSessionCards(container);
  collapseProjectDeepDives(container);
  options.groupTopics(container);
  numberSubsections(container, options.chapterNumber);
  enhanceTextbookBlocks(container);
  annotateTechnicalTerms(container, options.trackId);
}

/**
 * Sustituye los emojis decorativos de la prosa (📖 ⭐ ✅ ✔ ❌ ✘ 🎥) por iconos SVG
 * de línea monocromos, coherentes con el resto de la interfaz. No toca código ni animaciones.
 */
export function replaceContentEmojis(container: HTMLElement): void {
  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const svg = (paths: string) => `<svg class="content-ic-svg" viewBox="0 0 24 24" ${S} aria-hidden="true">${paths}</svg>`;
  const icons: Record<string, string> = {
    '📖': svg('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
    '⭐': svg('<path d="M11.5 2.3a.5.5 0 0 1 1 0l2.3 4.7 5.2.8a.5.5 0 0 1 .3.9l-3.7 3.6.9 5.1a.5.5 0 0 1-.8.6L12 16.3l-4.6 2.4a.5.5 0 0 1-.8-.6l.9-5.1L3.8 9.4a.5.5 0 0 1 .3-.9l5.2-.8z"/>'),
    '✅': svg('<path d="M20 6 9 17l-5-5"/>'),
    '✔': svg('<path d="M20 6 9 17l-5-5"/>'),
    '❌': svg('<path d="M18 6 6 18"/><path d="M6 6l12 12"/>'),
    '✘': svg('<path d="M18 6 6 18"/><path d="M6 6l12 12"/>'),
    '🎥': svg('<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'),
  };
  const re = /[📖⭐✅✔❌✘🎥]/u;
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      if (!node.nodeValue || !re.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
      if (node.parentElement?.closest('pre, code, .codigo-vivo, [class^="cv-"], [class*=" cv-"]')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const targets: Text[] = [];
  let n: Node | null;
  while ((n = walker.nextNode())) targets.push(n as Text);
  for (const textNode of targets) {
    const parts = (textNode.nodeValue ?? '').split(/([📖⭐✅✔❌✘🎥])/u);
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (icons[part]) {
        const span = document.createElement('span');
        span.className = 'content-ic';
        span.innerHTML = icons[part];
        frag.append(span);
      } else if (part) {
        frag.append(document.createTextNode(part));
      }
    }
    textNode.replaceWith(frag);
  }
}

export function numberSubsections(container: HTMLElement, chapter: number): void {
  container.querySelectorAll<HTMLElement>('.topic-card').forEach((card, index) => {
    card.style.setProperty('--chapter', String(chapter));
    card.style.setProperty('--topic', String(index + 1));
    let subsection = 0;
    card.querySelectorAll<HTMLHeadingElement>(':scope > .topic-body > h4').forEach(heading => {
      if (/^Paso\s+\d+/i.test(heading.textContent?.trim() ?? '')) return;
      subsection += 1;
      heading.classList.add('book-subsection');
      heading.style.setProperty('--subsection-label', JSON.stringify(`${chapter}.${index + 1}.${subsection}`));
    });
  });
}

export function decorateCodeLines(pre: HTMLElement): void {
  const code = pre.querySelector<HTMLElement>('code');
  if (!code || code.dataset['lineDecorated'] === 'true') return;
  const raw = code.textContent ?? '';
  code.dataset['lineDecorated'] = 'true';
  const language = (pre.parentElement?.dataset['language'] ?? '').toLowerCase();
  const highlight = !/^(bash|sh|shell|console|powershell|zsh|text|txt|plaintext|markdown|md|json|yaml|yml|código|codigo|diff|log|mermaid|anatomy)$/.test(language);
  const render = (line: string): string => (highlight ? highlightCodeLine(line) : escapeHtml(line)) || ' ';
  code.innerHTML = raw.split('\n').map((line, index) =>
    `<span class="code-line"><span class="code-line-number" aria-hidden="true">${index + 1}</span><span class="code-line-text">${render(line)}</span></span>`
  ).join('');
}

export function buildSessionCards(container: HTMLElement): void {
  container.querySelectorAll<HTMLHeadingElement>('h3.topic-heading').forEach(heading => {
    type Step = { number: string; label: string; headingEl: Element; bodyNodes: Element[] };
    const steps: Step[] = [];
    let insertAfter: Element = heading;
    let node: Element | null = heading.nextElementSibling;
    while (node && !['H2', 'H3'].includes(node.tagName)) {
      if (node.tagName === 'H4' && /^Paso\s+\d+/i.test(node.textContent?.trim() ?? '')) break;
      insertAfter = node;
      node = node.nextElementSibling;
    }
    while (node && node.tagName === 'H4') {
      const match = node.textContent?.trim().match(/^Paso\s+(\d+)\s*(?:·|-|:)?\s*(.*)$/i);
      const bodyNodes: Element[] = [];
      let sibling: Element | null = node.nextElementSibling;
      while (sibling && sibling.tagName !== 'H4' && !['H2', 'H3'].includes(sibling.tagName)) {
        bodyNodes.push(sibling);
        sibling = sibling.nextElementSibling;
      }
      if (match) {
        const [, number, label] = match;
        steps.push({ number, label, headingEl: node, bodyNodes });
      } else if (steps.length) {
        steps[steps.length - 1].bodyNodes.push(node, ...bodyNodes);
      } else {
        break;
      }
      node = sibling;
    }
    if (steps.length < 2) return;

    const card = document.createElement('div');
    card.className = 'session-card';
    const head = document.createElement('div');
    head.className = 'session-card-head';
    head.innerHTML = `<span>Ficha de la sesión</span><small>${steps.length} pasos</small>`;
    const list = document.createElement('ol');
    list.className = 'session-steps';
    steps.forEach(step => {
      const li = document.createElement('li');
      li.dataset['step'] = step.number;
      const stepHead = document.createElement('div');
      stepHead.className = 'step-head';
      stepHead.innerHTML = `<i class="step-icon" aria-hidden="true"></i><b>${step.number.padStart(2, '0')}</b><em>${escapeHtml(step.label || `Paso ${step.number}`)}</em>`;
      const body = document.createElement('div');
      body.className = 'step-body';
      step.bodyNodes.forEach(bodyNode => body.appendChild(bodyNode));
      li.append(stepHead, body);
      list.appendChild(li);
    });
    card.append(head, list);
    insertAfter.insertAdjacentElement('afterend', card);
    steps.forEach(step => step.headingEl.remove());
  });
}

export function collapseProjectDeepDives(container: HTMLElement): void {
  container.querySelectorAll<HTMLHeadingElement>('h4').forEach(heading => {
    const text = heading.textContent?.trim() ?? '';
    if (!/^Profundización\b/i.test(text) || heading.closest('.project-deep-dive')) return;
    const title = text.replace(/^Profundización\s*(?:·|:|-)?\s*(?:Diseño\s*(?:·|:|-)?\s*)?/i, '').trim() || 'Proyecto integrador';
    const details = document.createElement('details');
    details.className = 'project-deep-dive';
    const summary = document.createElement('summary');
    summary.innerHTML = `<span>Conexión con el proyecto integrador</span><strong>${escapeHtml(title)}</strong>`;
    const body = document.createElement('div');
    body.className = 'project-deep-dive-body';
    const nextSibling: Element | null = heading.nextElementSibling;
    heading.parentNode?.insertBefore(details, heading);
    details.appendChild(summary);
    heading.remove();
    let node: Element | null = nextSibling;
    while (node && !(node instanceof HTMLHeadingElement && ['H2', 'H3', 'H4'].includes(node.tagName))) {
      const next: Element | null = node.nextElementSibling;
      body.appendChild(node);
      node = next;
    }
    details.appendChild(body);
  });
}

export function enhanceTemplateBlocks(container: HTMLElement): void {
  container.querySelectorAll<HTMLParagraphElement>('p').forEach(paragraph => {
    const strong = paragraph.querySelector(':scope > strong:only-child');
    const list = paragraph.nextElementSibling;
    if (!strong || paragraph.textContent?.trim() !== strong.textContent?.trim()) return;
    if (!(list instanceof HTMLUListElement)) return;
    const items = Array.from(list.children).filter((li): li is HTMLLIElement => li instanceof HTMLLIElement);
    const label = (li: HTMLLIElement) => li.querySelector(':scope > strong:first-child')?.textContent?.trim().replace(/:$/, '') ?? '';
    if (!items.length || label(items[0]) !== 'Definición técnica') return;

    const card = document.createElement('div');
    card.className = 'term-card';
    const name = document.createElement('div');
    name.className = 'term-card-name';
    name.append(...Array.from(strong.childNodes));
    card.append(name);

    const pair = document.createElement('div');
    pair.className = 'term-card-pair';
    const extra = document.createElement('div');
    extra.className = 'term-card-extra';
    items.forEach(item => {
      const key = label(item);
      item.querySelector(':scope > strong:first-child')?.remove();
      const body = document.createElement('p');
      body.append(...Array.from(item.childNodes));
      if (body.firstChild?.nodeType === Node.TEXT_NODE) {
        const text = (body.firstChild.textContent ?? '').replace(/^\s+/, '');
        body.firstChild.textContent = text.charAt(0).toUpperCase() + text.slice(1);
      }
      if (key === 'Definición técnica' || key === 'En palabras sencillas') {
        const col = document.createElement('div');
        col.className = key === 'Definición técnica' ? 'term-card-col term-card-tech' : 'term-card-col term-card-plain';
        const small = document.createElement('small');
        small.textContent = key;
        col.append(small, body);
        pair.append(col);
      } else {
        const row = document.createElement('div');
        const b = document.createElement('b');
        b.textContent = `${key}: `;
        body.prepend(b);
        row.append(body);
        extra.append(row);
      }
    });
    card.append(pair);
    if (extra.childElementCount) card.append(extra);
    list.remove();
    paragraph.replaceWith(card);
  });

  const callouts: Record<string, string> = {
    'Error común': 'error', 'Buena práctica': 'good', 'Prevenir errores': 'prevent',
    'Rendimiento': 'performance', 'Ingeniería de software': 'engineering',
    'Problema real': 'problem', 'Modelo mental': 'mental', 'Trampa común': 'trap',
    'Regla práctica': 'good', 'En resumen': 'engineering', 'Por qué importa': 'performance',
    'Antes de seguir': 'prevent', 'Salida esperada': 'good', 'Si algo falla': 'trap',
    'Dudas frecuentes': 'mental', 'En palabras sencillas': 'mental',
    'En 60 segundos': 'quick60', 'Consejo de comunidad y producción': 'community',
    'Consejo de comunidad': 'community', 'Predice antes de ejecutar': 'predict',
    'Sí vs No': 'compare',
    'De dónde venimos': 'bridge-prev', 'Origen del ejemplo': 'origin', 'Hacia dónde vamos': 'bridge-next',
  };
  container.querySelectorAll<HTMLParagraphElement>('p').forEach(paragraph => {
    if (paragraph.closest('blockquote, li, td, .term-card')) return;
    const strong = paragraph.firstElementChild;
    if (!strong || strong.tagName !== 'STRONG' || paragraph.firstChild !== strong) return;
    const key = (strong.textContent ?? '').trim().replace(/[.:]+$/, '');
    if (!callouts[key]) return;
    if ((paragraph.textContent ?? '').trim().length <= (strong.textContent ?? '').trim().length + 1) return;
    const quote = document.createElement('blockquote');
    paragraph.replaceWith(quote);
    quote.append(paragraph);
  });
  container.querySelectorAll<HTMLQuoteElement>('blockquote').forEach(quote => {
    const strong = quote.querySelector(':scope > p:first-child > strong:first-child');
    const rawKey = strong?.textContent?.trim() ?? '';
    const key = rawKey.replace(/[.:]+$/, '');
    const kind = callouts[key];
    if (!kind || !strong) return;
    quote.classList.add('callout', `callout-${kind}`);
    const head = document.createElement('div');
    head.className = 'callout-label';
    head.textContent = key;
    strong.remove();
    const first = quote.querySelector(':scope > p:first-child');
    if (first?.firstChild?.nodeType === Node.TEXT_NODE) first.firstChild.textContent = (first.firstChild.textContent ?? '').replace(/^\s+/, '');
    quote.prepend(head);
    if (kind === 'predict') {
      const answerP = Array.from(quote.querySelectorAll('p')).find(p => /^Respuesta:/i.test(p.textContent?.trim() ?? ''));
      if (answerP && !quote.querySelector('[data-reveal-answer]')) {
        answerP.classList.add('checkpoint-answer');
        answerP.hidden = true;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'checkpoint-reveal';
        btn.dataset['revealAnswer'] = '';
        btn.textContent = 'Revelar predicción';
        answerP.insertAdjacentElement('beforebegin', btn);
      }
    }
    if (kind === 'compare') {
      const items = Array.from(quote.querySelectorAll('li'));
      const goodItem = items.find(li => /^S[íi]\b|^✓|^Haz esto/i.test(li.textContent?.trim() ?? ''));
      const badItem = items.find(li => /^No\b|^✗|^Evita/i.test(li.textContent?.trim() ?? ''));
      if (goodItem && badItem) {
        goodItem.classList.add('compare-good');
        badItem.classList.add('compare-bad');
      }
    }
  });

  const blocks: Record<string, string> = {
    'Objetivos': 'block-objectives', 'El problema': 'block-problem', 'Glosario del tema': 'block-glossary',
    'Resumen': 'block-summary', 'En el trabajo': 'block-work',
  };
  container.querySelectorAll<HTMLHeadingElement>('h4').forEach(heading => {
    const cls = blocks[heading.textContent?.trim() ?? ''];
    if (!cls) return;
    heading.classList.add('block-heading', cls);
    if (cls !== 'block-summary') return;
    const box = document.createElement('div');
    box.className = 'summary-box';
    heading.before(box);
    box.append(heading);
    let next = box.nextElementSibling;
    while (next && !/^H[1-4]$/.test(next.tagName) && next.tagName !== 'DETAILS') {
      const move = next;
      next = next.nextElementSibling;
      box.append(move);
    }
  });
}

export function renderKeyTerms(paragraph: HTMLElement, label: string): void {
  const rest = paragraph.textContent?.slice(label.length).replace(/^:/, '').trim() ?? '';
  const terms = rest.split(/,(?![^(]*\))/).map(term => term.trim()).filter(Boolean);
  if (!terms.length) {
    paragraph.classList.add('key-terms');
    return;
  }
  const box = document.createElement('div');
  box.className = 'key-terms';
  box.innerHTML = `<div class="key-terms-heading">Términos de esta sección</div><div class="key-terms-chips">${terms.map(term => `<span class="term-chip">${escapeHtml(term)}</span>`).join('')}</div>`;
  paragraph.replaceWith(box);
}

export function enhanceTextbookBlocks(container: HTMLElement): void {
  wrapLabeledBlocks(container, /^Checkpoint\s+[\d.]+/i, 'checkpoint', section => decorateCheckpoint(section));
  wrapLabeledBlocks(container, /^Problema resuelto\s+[\d.]+/i, 'sample-problem', section => decorateSampleProblem(section));
}

export function enhanceEditorialLayers(container: HTMLElement): void {
  container.querySelectorAll('details').forEach(details => {
    const summary = details.querySelector('summary');
    const text = summary?.textContent?.trim().toLowerCase() ?? '';
    if (/^capa\s*1\b/i.test(text)) {
      details.classList.add('editorial-layer', 'editorial-layer-reading');
      details.open = true;
    } else if (/^capa\s*2\b/i.test(text)) {
      details.classList.add('editorial-layer', 'editorial-layer-build');
      details.open = true;
    } else if (text.includes('solución comentada') || text.includes('solucion comentada')) {
      details.classList.add('practical-challenge-solution');
      details.open = false;
    }
  });
  container.querySelectorAll('.editorial-layer-reading h4, .editorial-layer-build h4').forEach(h => {
    const el = h as HTMLElement;
    const t = el.textContent?.trim() ?? '';
    if (t.startsWith('►')) {
      el.classList.add('editorial-marker');
      el.textContent = t.replace(/^►\s*/, '');
    }
  });
}

export function transformEditorialLayersToBookSections(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>('.topic-body').forEach(body => {
    const reading = body.querySelector<HTMLDetailsElement>(':scope > details.editorial-layer-reading');
    const build = body.querySelector<HTMLDetailsElement>(':scope > details.editorial-layer-build');
    if (!reading && !build) return;
    if (body.querySelector(':scope > .editorial-flow')) return;

    const extractContent = (layer: HTMLDetailsElement | null): HTMLElement => {
      const panel = document.createElement('div');
      if (!layer) return panel;
      Array.from(layer.childNodes).forEach(node => {
        if (node instanceof HTMLElement && node.tagName === 'SUMMARY') return;
        panel.appendChild(node);
      });
      return panel;
    };

    const theoryBody = extractContent(reading);
    const labBody = extractContent(build);
    const verifyNodes = Array.from(labBody.querySelectorAll<HTMLElement>(':scope > .verifiable-exercise, :scope > .checkpoint'));
    const verifyBody = document.createElement('div');
    verifyNodes.forEach(node => verifyBody.appendChild(node));

    const sections: { id: string; kicker: string; label: string; body: HTMLElement }[] = [];
    if (theoryBody.children.length > 0 || theoryBody.textContent?.trim()) {
      sections.push({ id: 'teoria', kicker: 'Paso 1', label: 'Concepto y guía', body: theoryBody });
    }
    if (labBody.children.length > 0 || labBody.textContent?.trim()) {
      sections.push({ id: 'lab', kicker: 'Paso 2', label: 'Manos a la obra', body: labBody });
    }
    if (verifyBody.children.length > 0) {
      sections.push({ id: 'verificacion', kicker: 'Paso 3', label: 'Ponlo a prueba', body: verifyBody });
    }
    if (!sections.length) return;

    const flow = document.createElement('div');
    flow.className = 'editorial-flow';

    sections.forEach(section => {
      const block = document.createElement('section');
      block.className = 'editorial-layer-section';
      block.dataset['layer'] = section.id;

      const header = document.createElement('div');
      header.className = 'editorial-section-kicker';
      header.innerHTML = `<span>${escapeHtml(section.kicker)}</span><strong>${escapeHtml(section.label)}</strong>`;
      block.appendChild(header);
      block.appendChild(section.body);
      flow.appendChild(block);
    });

    const anchor = reading ?? build!;
    anchor.replaceWith(flow);
    if (reading && build) build.remove();
  });

  container.querySelectorAll<HTMLDetailsElement>('details.editorial-layer').forEach(layer => {
    const wrap = document.createElement('div');
    wrap.className = 'editorial-setup-block';
    Array.from(layer.childNodes).forEach(node => {
      if (node instanceof HTMLElement && node.tagName === 'SUMMARY') return;
      wrap.appendChild(node);
    });
    layer.replaceWith(wrap);
  });
}

function wrapLabeledBlocks(container: HTMLElement, pattern: RegExp, className: string, decorate: (section: HTMLElement) => void): void {
  const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>('h4')).filter(heading => pattern.test(heading.textContent?.trim() ?? ''));
  headings.forEach(heading => {
    if (heading.closest(`.${className}`)) return;
    const section = document.createElement('section');
    section.className = className;
    heading.parentNode?.insertBefore(section, heading);
    let node: Node | null = heading;
    while (node && (node === heading || !(node instanceof HTMLHeadingElement && ['H2', 'H3', 'H4'].includes(node.tagName)))) {
      const next: Node | null = node.nextSibling;
      section.appendChild(node);
      node = next;
    }
    decorate(section);
  });
}

function decorateCheckpoint(section: HTMLElement): void {
  const answer = Array.from(section.querySelectorAll('p')).find(p => /^Respuesta:/i.test(p.textContent?.trim() ?? ''));
  if (!answer) return;
  answer.classList.add('checkpoint-answer');
  answer.hidden = true;
  const reveal = document.createElement('button');
  reveal.type = 'button';
  reveal.className = 'checkpoint-reveal';
  reveal.dataset['revealAnswer'] = '';
  reveal.textContent = 'Mostrar respuesta';
  answer.insertAdjacentElement('beforebegin', reveal);
}

function decorateSampleProblem(section: HTMLElement): void {
  const nodes = Array.from(section.childNodes);
  const reasoningStart = nodes.findIndex(node => node instanceof HTMLParagraphElement && /^Razonamiento:/i.test(node.textContent?.trim() ?? ''));
  if (reasoningStart === -1) return;
  const answerIndex = nodes.findIndex((node, index) => index > reasoningStart && node instanceof HTMLParagraphElement && /^Respuesta:/i.test(node.textContent?.trim() ?? ''));
  const end = answerIndex === -1 ? nodes.length : answerIndex;
  const wrap = document.createElement('div');
  wrap.className = 'sample-problem-reasoning';
  section.insertBefore(wrap, nodes[reasoningStart]);
  for (let i = reasoningStart; i < end; i += 1) {
    if (nodes[i].parentNode) wrap.appendChild(nodes[i]);
  }
  if (answerIndex !== -1) (nodes[answerIndex] as HTMLElement).classList.add('sample-problem-answer');
}

export function addSectionGuides(container: HTMLElement, deliverable?: string): void {
  const lab = container.querySelector<HTMLElement>('.section-laboratorio-practico');
  if (lab && !lab.querySelector('.target-demo')) {
    const target = document.createElement('aside');
    target.className = 'target-demo';
    target.innerHTML = `<small>Resultado que debes poder demostrar</small><strong>${escapeHtml(deliverable ?? 'Un incremento funcional, probado y reproducible.')}</strong>`;
    lab.querySelector(':scope > h2')?.insertAdjacentElement('afterend', target);
  }
}

export function groupLessonSections(container: HTMLElement): void {
  const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>(':scope > h2'));
  const seen = new Set<string>();
  headings.forEach(heading => {
    if (heading.parentElement?.classList.contains('lesson-section')) return;
    const section = document.createElement('section');
    const title = heading.textContent?.trim() ?? '';
    const slug = slugify(title, seen);
    if (!heading.id) heading.id = slug;
    section.className = `lesson-section section-${slug}`;
    heading.parentNode?.insertBefore(section, heading);
    let node: Node | null = heading;
    while (node && (node === heading || !(node instanceof HTMLHeadingElement && node.tagName === 'H2'))) {
      const next: Node | null = node.nextSibling;
      section.appendChild(node);
      node = next;
    }
  });
}

export function annotateTechnicalTerms(container: HTMLElement, trackId: string): void {
  const terms = glossaryFor(trackId).sort((a, b) => b.term.length - a.term.length);
  const inlineCode = Array.from(container.querySelectorAll<HTMLElement>('.topic-body code:not(pre code)'));
  inlineCode.forEach(code => {
    const value = code.textContent?.trim();
    if (!value || code.closest('.technical-term')) return;
    const match = terms.find(item => item.term.toLocaleLowerCase() === value.toLocaleLowerCase());
    if (!match) return;
    const definition = document.createElement('span');
    definition.className = 'technical-term';
    definition.tabIndex = 0;
    definition.setAttribute('role', 'definition');
    definition.setAttribute('aria-label', `${match.term}: ${match.definition}`);
    definition.dataset['definition'] = match.definition;
    code.parentNode?.insertBefore(definition, code);
    definition.appendChild(code);
  });
}

export function annotateModuleGlossary(container: HTMLElement): void {
  const entries: Array<{ term: string; definition: string }> = [];
  container.querySelectorAll<HTMLElement>('.term-card').forEach(card => {
    const term = card.querySelector('.term-card-name')?.textContent?.trim() ?? '';
    const plain = card.querySelector('.term-card-plain p')?.textContent?.trim()
      || card.querySelector('.term-card-tech p')?.textContent?.trim()
      || '';
    if (term.length >= 4 && plain) entries.push({ term, definition: plain });
  });
  if (!entries.length) return;

  entries.sort((a, b) => b.term.length - a.term.length);
  const seenTerms = new Set<string>();
  const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const candidateParagraphs = Array.from(container.querySelectorAll<HTMLParagraphElement>('.topic-body p'))
    .filter(p => !p.closest('.term-card, .checkpoint-answer, .verifiable-exercise, .practical-challenge-solution, blockquote.callout'));

  for (const entry of entries) {
    const key = entry.term.toLowerCase();
    if (seenTerms.has(key)) continue;
    const pattern = new RegExp(`\\b(${escapeRe(entry.term)})\\b`, 'i');
    for (const p of candidateParagraphs) {
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let matched = false;
      let textNode = walker.nextNode() as Text | null;
      while (textNode) {
        const parentEl = textNode.parentElement;
        if (parentEl && !parentEl.closest('code, a, strong, button, .technical-term')) {
          const val = textNode.nodeValue ?? '';
          const m = pattern.exec(val);
          if (m && m.index !== undefined) {
            const before = val.slice(0, m.index);
            const exact = m[0];
            const after = val.slice(m.index + exact.length);
            const badge = document.createElement('span');
            badge.className = 'technical-term inline-glossary-term';
            badge.tabIndex = 0;
            badge.setAttribute('role', 'definition');
            badge.setAttribute('aria-label', `${entry.term}: ${entry.definition}`);
            badge.dataset['definition'] = entry.definition;
            badge.textContent = exact;
            const frag = document.createDocumentFragment();
            if (before) frag.appendChild(document.createTextNode(before));
            frag.appendChild(badge);
            if (after) frag.appendChild(document.createTextNode(after));
            textNode.parentNode?.replaceChild(frag, textNode);
            seenTerms.add(key);
            matched = true;
            break;
          }
        }
        textNode = walker.nextNode() as Text | null;
      }
      if (matched) break;
    }
  }
}

export function addTopicTroubleshooting(body: HTMLElement): void {
  const editorialErrors = Array.from(body.querySelectorAll<HTMLParagraphElement>('p')).find(paragraph => /^(?:Errores comunes|Errores frecuentes|Fallos comunes|Fallos frecuentes):/i.test(paragraph.textContent?.trim() ?? ''));
  if (!editorialErrors) return;
  const parent = editorialErrors.parentNode;
  const details = document.createElement('details');
  details.className = 'topic-troubleshooting editorial-troubleshooting';
  const summary = document.createElement('summary');
  summary.textContent = 'Errores comunes y cómo diagnosticarlos';
  parent?.insertBefore(details, editorialErrors);
  details.append(summary, editorialErrors);
}
