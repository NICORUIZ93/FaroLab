import { escapeHtml } from './code-highlight';
import { isExactMatchExercise, normalizeExerciseAnswer, splitExerciseAnswers } from './lesson-text';
import { enhancePracticeCards } from './practice-quiz';

export { normalizeExerciseAnswer };

export interface PracticeContext {
  prefix: string;
  moduleTitle: string;
  isPracticeOpen: (id: string) => boolean;
  answerPractice: (id: string, firstTry: boolean) => void;
  recordFailedExercise: (id: string, label: string) => void;
  awardBadge: (title: string) => boolean;
}

export function findExerciseAnswer(heading: HTMLHeadingElement): HTMLParagraphElement | null {
  let node = heading.nextElementSibling;
  while (node && !/^H[234]$/.test(node.tagName)) {
    if (node instanceof HTMLParagraphElement && /^Respuesta esperada:/i.test(node.textContent?.trim() ?? '')) return node;
    node = node.nextElementSibling;
  }
  return null;
}

export function enhanceVerifiableExercises(
  container: HTMLElement,
  isExerciseComplete: (exerciseId: string) => boolean,
): void {
  const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>('h4'))
    .filter(heading => /^Ejercicio verificable\s+\d+/i.test(heading.textContent?.trim() ?? ''));
  headings.forEach((heading, index) => {
    if (heading.closest('.verifiable-exercise')) return;
    const answerParagraph = findExerciseAnswer(heading);
    const answerText = answerParagraph?.textContent?.replace(/^Respuesta esperada:\s*/i, '').trim();
    if (!answerParagraph || !answerText) return;

    const exerciseId = heading.id || `ejercicio-${index + 1}`;
    heading.id = exerciseId;
    const card = document.createElement('section');
    card.className = 'verifiable-exercise';
    card.dataset['exerciseId'] = exerciseId;
    card.dataset['answers'] = answerText;
    heading.parentNode?.insertBefore(card, heading);
    let node: Node | null = heading;
    while (node && (node === heading || !(node instanceof HTMLHeadingElement && ['H2', 'H3', 'H4'].includes(node.tagName)))) {
      const next: Node | null = node.nextSibling;
      card.appendChild(node);
      node = next;
    }
    const completed = isExerciseComplete(exerciseId);
    const exactMatch = isExactMatchExercise(splitExerciseAnswers(answerText));
    const controls = document.createElement('div');
    controls.className = 'exercise-controls';
    if (exactMatch) {
      answerParagraph.hidden = true;
      controls.innerHTML = `
      <label for="answer-${escapeHtml(exerciseId)}">Tu respuesta</label>
      <div><input id="answer-${escapeHtml(exerciseId)}" type="text" autocomplete="off" spellcheck="false" ${completed ? 'disabled' : ''}><button type="button" data-verify-exercise ${completed ? 'disabled' : ''}>${completed ? 'Completado' : 'Verificar'}</button></div>
      <p class="exercise-feedback ${completed ? 'correct' : ''}" role="status" aria-live="polite">${completed ? 'Correcto. Esta práctica ya quedó guardada.' : 'Escribe la salida o concepto solicitado y compruébalo.'}</p>`;
    } else {
      answerParagraph.hidden = !completed;
      controls.innerHTML = `
      <div class="exercise-self-actions">
        ${completed ? '' : '<button type="button" class="checkpoint-reveal" data-reveal-exercise>Mostrar solución esperada</button>'}
        <button type="button" data-complete-exercise ${completed ? 'disabled' : ''}>${completed ? 'Completado' : 'Marcar como practicado'}</button>
      </div>
      <p class="exercise-feedback ${completed ? 'correct' : ''}" role="status" aria-live="polite">${completed ? 'Práctica verificada por ti y guardada.' : 'Resuélvelo en tu entorno y compara tu resultado con la solución esperada.'}</p>`;
    }
    card.appendChild(controls);
  });
}

/** Prácticas que se califican solas (bloques ```practica): puntos, repaso espaciado e insignia del capítulo. */
export function enhancePractice(container: HTMLElement, context: PracticeContext): void {
  const updateSummary = () => {
    const summary = container.querySelector<HTMLElement>('.practica-summary');
    if (!summary) return;
    const total = container.querySelectorAll('.practica-card').length;
    const done = container.querySelectorAll('.practica-card.is-correct').length;
    const count = summary.querySelector('.practica-count');
    if (count) count.textContent = `Llevas ${done} de ${total}.`;
    paintLadder(container);
  };
  const checkBadge = () => {
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.practica-card'));
    if (!cards.length || !cards.every(card => card.classList.contains('is-correct'))) return;
    if (context.awardBadge(context.moduleTitle)) showBadgeBanner(container, context.moduleTitle, cards.length);
  };
  enhancePracticeCards(container, {
    isDone: id => !context.isPracticeOpen(id),
    onCorrect: (id, _label, firstTry) => {
      context.answerPractice(id, firstTry);
      updateSummary();
      checkBadge();
    },
    onWrong: (id, label) => context.recordFailedExercise(id, `${context.prefix}: ${label}`),
  });
  const cards = Array.from(container.querySelectorAll<HTMLElement>('.practica-card'));
  cards.forEach((card, i) => {
    const step = card.querySelector('.practica-step');
    if (step) step.textContent = `Escalón ${i + 1} de ${cards.length} · `;
  });
  const total = cards.length;
  if (total && !container.querySelector('.practica-summary')) {
    const done = container.querySelectorAll('.practica-card.is-correct').length;
    const summary = document.createElement('aside');
    summary.className = 'practica-summary';
    summary.innerHTML = `<strong>Prácticas del capítulo:</strong> `
      + `<span class="practica-count">Llevas ${done} de ${total}.</span>`
      + `<div class="practica-ladder" aria-hidden="true"></div>`;
    const first = container.querySelector('.topic-card, h3, h2');
    first?.parentElement?.insertBefore(summary, first);
    paintLadder(container);
  }
}

/** Barra de escalones: un segmento por práctica, lleno cuando está resuelta; clic para ir a ella. */
export function paintLadder(container: HTMLElement): void {
  const ladder = container.querySelector<HTMLElement>('.practica-ladder');
  if (!ladder) return;
  const cards = Array.from(container.querySelectorAll<HTMLElement>('.practica-card'));
  ladder.replaceChildren(...cards.map((card, i) => {
    const seg = document.createElement('button');
    seg.type = 'button';
    seg.className = 'practica-rung' + (card.classList.contains('is-correct') ? ' is-done' : '')
      + (card.classList.contains('practica-card--gancho') ? ' is-hook' : '')
      + (card.classList.contains('practica-card--mezcla') ? ' is-mix' : '');
    seg.title = `Escalón ${i + 1}`;
    seg.addEventListener('click', () => card.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    return seg;
  }));
  ladder.removeAttribute('aria-hidden');
  ladder.setAttribute('role', 'group');
  ladder.setAttribute('aria-label', `Escalera: ${cards.filter(c => c.classList.contains('is-correct')).length} de ${cards.length} escalones subidos`);
}

export function showBadgeBanner(container: HTMLElement, title: string, count: number): void {
  const banner = document.createElement('div');
  banner.className = 'practica-badge-banner';
  banner.setAttribute('role', 'status');
  banner.innerHTML = `<span aria-hidden="true">✓</span><div><strong>Capítulo completo.</strong> «${escapeHtml(title)}»: resolviste las ${count} prácticas.</div>`;
  container.querySelector('.practica-summary')?.replaceWith(banner);
  if (!banner.isConnected) container.prepend(banner);
}
