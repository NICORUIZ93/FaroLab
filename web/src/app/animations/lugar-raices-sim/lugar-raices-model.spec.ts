import { describe, expect, it } from 'vitest';
import { simulateRootLocus } from './lugar-raices-model';

describe('lugar-raices-model', () => {
  it('es estable para 3 polos con K < 48', () => {
    const r = simulateRootLocus('3polos', 10);
    expect(r.status).toBe('Estable');
    expect(r.maxRe).toBeLessThan(0);
    expect(r.kCrit).toBe(48);
  });

  it('cruza el eje imaginario exactamente en K = 48 para 3 polos', () => {
    const r = simulateRootLocus('3polos', 48);
    expect(r.status).toBe('Marginalmente estable');
    expect(Math.abs(r.maxRe)).toBeLessThan(0.02);
  });

  it('se vuelve inestable para 3 polos cuando K > 48', () => {
    const r = simulateRootLocus('3polos', 65);
    expect(r.status).toBe('Inestable');
    expect(r.maxRe).toBeGreaterThan(0.1);
  });

  it('con cero estabilizador permanece estable incluso con K alto', () => {
    const r = simulateRootLocus('cero', 80);
    expect(r.status).toBe('Estable');
    expect(r.maxRe).toBeLessThan(0);
  });

  it('en planta de 2 polos el punto de ruptura ocurre en s = -2 para K = 4', () => {
    const r = simulateRootLocus('2polos', 4);
    expect(r.poles[0].re).toBeCloseTo(-2, 2);
    expect(r.poles[0].im).toBeCloseTo(0, 2);
  });
});
