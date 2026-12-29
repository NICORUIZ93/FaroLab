import { describe, expect, it } from 'vitest';
import { simulateEmCharges } from './campos-em-model';

describe('campos-em-model', () => {
  it('computes zero midpoint potential and non-zero field for a symmetric dipole', () => {
    const sim = simulateEmCharges({ q1Uc: 3, q2Uc: -3, dMeters: 2 });
    expect(sim.forceType).toBe('atracción');
    expect(sim.vMidKv).toBeCloseTo(0, 5);
    expect(sim.eMidKvM).toBeGreaterThan(50);
    expect(sim.nullPointX).toBeNull();
  });

  it('places null field point at midpoint for equal positive charges', () => {
    const sim = simulateEmCharges({ q1Uc: 4, q2Uc: 4, dMeters: 2 });
    expect(sim.forceType).toBe('repulsión');
    expect(sim.eMidKvM).toBeCloseTo(0, 5);
    expect(sim.nullPointX).toBeCloseTo(0, 5);
    expect(sim.vMidKv).toBeGreaterThan(0);
  });

  it('places null field point outside the smaller charge for opposite asymmetric charges', () => {
    const sim = simulateEmCharges({ q1Uc: 4, q2Uc: -1, dMeters: 2 });
    // |q1/q2| = 4 -> sqrt = 2 -> (x - (-1))/(x - 1) = 2 -> x = 3
    expect(sim.nullPointX).toBeCloseTo(3, 4);
  });

  it('scales Coulomb force as 1/d^2 when distance doubles', () => {
    const near = simulateEmCharges({ q1Uc: 2, q2Uc: 2, dMeters: 1 });
    const far = simulateEmCharges({ q1Uc: 2, q2Uc: 2, dMeters: 2 });
    expect(far.forceMn).toBeCloseTo(near.forceMn / 4, 4);
  });
});
