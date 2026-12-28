import { describe, expect, it } from 'vitest';
import {
  addTopicTroubleshooting,
  collapseProjectDeepDives,
  decorateCodeLines,
  numberSubsections,
  renderKeyTerms,
  replaceContentEmojis,
} from './lesson-editorial';

describe('lesson-editorial', () => {
  it('decora líneas de código sin repetir decoración ni resaltar bash', () => {
    const wrap = document.createElement('div');
    wrap.dataset['language'] = 'bash';
    wrap.innerHTML = '<pre><code>echo hola\necho adios</code></pre>';
    const pre = wrap.querySelector('pre')!;
    decorateCodeLines(pre);
    decorateCodeLines(pre);
    expect(pre.querySelectorAll('.code-line')).toHaveLength(2);
    expect(pre.querySelector('.code-line-number')?.textContent).toBe('1');
  });

  it('numera subsecciones dentro de .topic-card omitiendo Paso N', () => {
    const container = document.createElement('div');
    container.innerHTML = '<section class="topic-card"><div class="topic-body"><h4>Explicación</h4><h4>Paso 1 · Inicio</h4><h4>Ejemplos</h4></div></section>';
    numberSubsections(container, 4);
    const h4s = container.querySelectorAll('h4');
    expect(h4s[0].classList.contains('book-subsection')).toBe(true);
    expect(h4s[0].style.getPropertyValue('--subsection-label')).toBe('"4.1.1"');
    expect(h4s[1].classList.contains('book-subsection')).toBe(false);
    expect(h4s[2].style.getPropertyValue('--subsection-label')).toBe('"4.1.2"');
  });

  it('convierte Conceptos clave en chips', () => {
    const container = document.createElement('div');
    container.innerHTML = '<p><strong>Conceptos clave:</strong> Pod, Service (ClusterIP, NodePort), Ingress</p>';
    const p = container.querySelector('p')!;
    renderKeyTerms(p, 'Conceptos clave:');
    const chips = Array.from(container.querySelectorAll('.term-chip')).map(el => el.textContent);
    expect(chips).toEqual(['Pod', 'Service (ClusterIP, NodePort)', 'Ingress']);
  });

  it('reemplaza emojis en prosa pero no dentro de <pre>', () => {
    const container = document.createElement('div');
    container.innerHTML = '<p>✅ Listo</p><pre><code>✅ en código</code></pre>';
    replaceContentEmojis(container);
    expect(container.querySelector('p .content-ic-svg')).not.toBeNull();
    expect(container.querySelector('pre')?.textContent).toBe('✅ en código');
  });

  it('envuelve Errores comunes en un details desplegable', () => {
    const body = document.createElement('div');
    body.innerHTML = '<p>Errores comunes: puerto ocupado.</p>';
    addTopicTroubleshooting(body);
    expect(body.querySelector('details.editorial-troubleshooting summary')?.textContent)
      .toBe('Errores comunes y cómo diagnosticarlos');
  });

  it('pliega Profundización en un details de proyecto integrador', () => {
    const container = document.createElement('div');
    container.innerHTML = '<h4>Profundización · Diseño: Colas</h4><p>Texto extra.</p><h4>Siguiente</h4>';
    collapseProjectDeepDives(container);
    const details = container.querySelector('details.project-deep-dive');
    expect(details).not.toBeNull();
    expect(details?.querySelector('summary strong')?.textContent).toBe('Colas');
    expect(details?.querySelector('.project-deep-dive-body p')?.textContent).toBe('Texto extra.');
  });
});
