import { simulatePolosZ } from './polos-z-model';

describe('polos-z-model', () => {
  it('identifica polos complejos dentro del círculo unitario como estables y cumple Jury', () => {
    const res = simulatePolosZ({ r: 0.8, thetaDeg: 45 });
    expect(res.status).toBe('estable');
    expect(res.isComplexPair).toBe(true);
    expect(res.juryOk).toBe(true);
    expect(res.y[0]).toBeCloseTo(1, 6);
    expect(Math.abs(res.y[16])).toBeLessThan(0.05);
  });

  it('alterna signo en cada muestra para un polo real negativo (frecuencia de Nyquist)', () => {
    const res = simulatePolosZ({ r: 0.8, thetaDeg: 180 });
    expect(res.status).toBe('estable');
    expect(res.isComplexPair).toBe(false);
    expect(res.y[0]).toBeCloseTo(1, 6);
    expect(res.y[1]).toBeCloseTo(-0.8, 6);
    expect(res.y[2]).toBeCloseTo(0.64, 6);
    expect(res.y[3]).toBeCloseTo(-0.512, 6);
  });

  it('detecta estabilidad marginal sobre la circunferencia unitaria |z| = 1', () => {
    const res = simulatePolosZ({ r: 1.0, thetaDeg: 90 });
    expect(res.status).toBe('marginal');
    expect(res.juryOk).toBe(false);
    expect(res.y[0]).toBeCloseTo(1, 6);
    expect(res.y[2]).toBeCloseTo(-1, 6);
    expect(res.y[4]).toBeCloseTo(1, 6);
  });

  it('con un polo real en z = 1 usa un polinomio de primer orden y la respuesta es constante', () => {
    const res = simulatePolosZ({ r: 1, thetaDeg: 0 });
    expect(res.status).toBe('marginal');
    expect(res.a1).toBeCloseTo(-1, 6);
    expect(res.y.every((v) => Math.abs(v - 1) < 1e-9)).toBe(true);
  });

  it('detecta inestabilidad fuera del círculo unitario |z| > 1 y falla Jury', () => {
    const res = simulatePolosZ({ r: 1.2, thetaDeg: 0 });
    expect(res.status).toBe('inestable');
    expect(res.juryOk).toBe(false);
    expect(res.a1).toBeCloseTo(-1.2, 6);
    expect(res.a0).toBe(0);
    expect(res.y[5]).toBeGreaterThan(res.y[0]);
  });
});
