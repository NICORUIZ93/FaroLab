import { describe, expect, it, vi } from 'vitest';
import {
  enhancePractice,
  enhanceVerifiableExercises,
  findExerciseAnswer,
  normalizeExerciseAnswer,
  paintLadder,
  showBadgeBanner,
} from './lesson-exercises';

describe('lesson-exercises', () => {
  it('normaliza respuestas eliminando espacios extra y mayúsculas', () => {
    expect(normalizeExerciseAnswer('  SELECT   *  FROM  pedidos ')).toBe('select * from pedidos');
  });

  it('encuentra el párrafo Respuesta esperada de un ejercicio', () => {
    const container = document.createElement('div');
    container.innerHTML = '<h4>Ejercicio verificable 1</h4><p>Haz esto.</p><p>Respuesta esperada: ok</p>';
    const heading = container.querySelector('h4')!;
    expect(findExerciseAnswer(heading)?.textContent).toBe('Respuesta esperada: ok');
  });

  it('construye tarjetas para ejercicios verificables de coincidencia exacta', () => {
    const container = document.createElement('div');
    container.innerHTML = '<h4>Ejercicio verificable 1</h4><p>Salida.</p><p>Respuesta esperada: 42</p>';
    enhanceVerifiableExercises(container, () => false);
    const card = container.querySelector('.verifiable-exercise');
    expect(card).not.toBeNull();
    expect(card?.querySelector('input')).not.toBeNull();
    expect(card?.querySelector('button[data-verify-exercise]')?.textContent).toBe('Verificar');
  });

  it('construye resumen y escalera en enhancePractice y actualiza con showBadgeBanner', () => {
    const container = document.createElement('div');
    container.innerHTML = [
      '<h3>Tema 1</h3>',
      '<div class="practica-card" data-spec=\'{"id":"p1","pregunta":"2+2","respuesta":4,"tolerancia":0}\'></div>',
    ].join('');
    const awardBadge = vi.fn(() => true);
    enhancePractice(container, {
      prefix: 'Test · Cap. 0',
      moduleTitle: 'Inicio',
      isPracticeOpen: () => true,
      answerPractice: vi.fn(),
      recordFailedExercise: vi.fn(),
      awardBadge,
    });
    expect(container.querySelector('.practica-summary')).not.toBeNull();
    paintLadder(container);
    expect(container.querySelectorAll('.practica-rung')).toHaveLength(1);
    showBadgeBanner(container, 'Inicio', 1);
    expect(container.querySelector('.practica-badge-banner')?.textContent).toContain('Capítulo completo');
  });
});
