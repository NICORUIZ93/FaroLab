import { exactConvY, simulateConvolution } from './convolucion-model';

describe('convolucion-model', () => {
  it('genera el trapecio exacto de soporte [0, 3] y altura 1 para dos pulsos de ancho 2 y 1', () => {
    expect(exactConvY('pulsos', -0.5)).toBe(0);
    expect(exactConvY('pulsos', 0.5)).toBeCloseTo(0.5, 6);
    expect(exactConvY('pulsos', 1.5)).toBeCloseTo(1.0, 6);
    expect(exactConvY('pulsos', 2.5)).toBeCloseTo(0.5, 6);
    expect(exactConvY('pulsos', 3.5)).toBe(0);
  });

  it('genera un triángulo simétrico con pico 1,5 en t = 1,5 para dos pulsos iguales de ancho 1,5', () => {
    const res = simulateConvolution({ mode: 'iguales', t: 1.5 });
    expect(res.yAtT).toBeCloseTo(1.5, 6);
    expect(exactConvY('iguales', 0.75)).toBeCloseTo(exactConvY('iguales', 2.25), 6);
  });

  it('calcula la carga y descarga exponencial exacta para pulso con h(t) = e^(-t)u(t)', () => {
    const atPeak = simulateConvolution({ mode: 'exponencial', t: 1.5 });
    expect(atPeak.yAtT).toBeCloseTo(1 - Math.exp(-1.5), 6);
    expect(exactConvY('exponencial', 3.0)).toBeLessThan(atPeak.yAtT);
    expect(exactConvY('exponencial', 3.0)).toBeGreaterThan(0);
  });

  it('reporta integral BIBO finita y positiva en todos los modos', () => {
    for (const mode of ['pulsos', 'iguales', 'exponencial'] as const) {
      const res = simulateConvolution({ mode, t: 1.0 });
      expect(res.biboIntegral).toBeGreaterThan(0);
      expect(Number.isFinite(res.biboIntegral)).toBe(true);
    }
  });
});
