import { describe, expect, it } from 'vitest';
import { computeRiemann, computeSecant } from './riemann-derivada-model';

describe('riemann-derivada-model', () => {
  it('converges toward 8/3 for x^2 on [0, 2] with midpoint rule more accurate than left/right', () => {
    const left = computeRiemann('quad', 20, 'left');
    const mid = computeRiemann('quad', 20, 'mid');
    const right = computeRiemann('quad', 20, 'right');
    expect(left.approx).toBeLessThan(8 / 3);
    expect(right.approx).toBeGreaterThan(8 / 3);
    expect(mid.absError).toBeLessThan(left.absError);
    expect(mid.absError).toBeLessThan(0.005);
  });

  it('approximates integral of sin(x) on [0, pi] close to 2', () => {
    const res = computeRiemann('sin', 30, 'mid');
    expect(res.exact).toBe(2);
    expect(res.approx).toBeCloseTo(2, 2);
  });

  it('approximates integral of e^(0.5x) on [0, 2] close to 2*(e - 1)', () => {
    const res = computeRiemann('exp', 40, 'mid');
    expect(res.relErrorPct).toBeLessThan(0.1);
  });

  it('secant slope converges to exact derivative as h -> 0', () => {
    const coarse = computeSecant('quad', 0.5, 0.8);
    const fine = computeSecant('quad', 0.5, 0.02);
    expect(fine.exactSlope).toBeCloseTo(2, 5); // x0 = 1 -> 2*1 = 2
    expect(fine.absError).toBeLessThan(coarse.absError);
    expect(fine.secantSlope).toBeCloseTo(2.02, 2);
  });
});
