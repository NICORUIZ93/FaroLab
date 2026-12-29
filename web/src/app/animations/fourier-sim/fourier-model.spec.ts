import { describe, expect, it } from 'vitest';
import { simulateFourier } from './fourier-model';

describe('fourier-model', () => {
  it('computes exact fundamental and ~48% THD for a square wave at high N', () => {
    const sim = simulateFourier('square', 25);
    expect(sim.harmonics[0].bn).toBeCloseTo(4 / Math.PI, 5);
    expect(sim.harmonics[1].amp).toBe(0); // even harmonics vanish
    expect(sim.metrics.thdPct!).toBeGreaterThan(45);
    expect(sim.metrics.thdPct!).toBeLessThan(49);
    expect(sim.metrics.energyCapturedPct).toBeGreaterThan(96);
  });

  it('exhibits Gibbs overshoot (~9%) for a square wave at N=25', () => {
    const sim = simulateFourier('square', 25, 400);
    expect(sim.metrics.peakApprox).toBeGreaterThan(1.07);
    expect(sim.metrics.peakApprox).toBeLessThan(1.22);
  });

  it('converges rapidly (1/n^2) for a triangle wave with low THD (~12%)', () => {
    const sim = simulateFourier('triangle', 15);
    expect(sim.metrics.energyCapturedPct).toBeGreaterThan(99.9);
    expect(sim.metrics.thdPct!).toBeGreaterThan(11.5);
    expect(sim.metrics.thdPct!).toBeLessThan(12.5);
  });

  it('includes all harmonics (even and odd) for a sawtooth wave', () => {
    const sim = simulateFourier('sawtooth', 10);
    expect(sim.harmonics.every((h) => h.amp > 0)).toBe(true);
    expect(sim.metrics.rmsIdeal).toBeCloseTo(1 / Math.sqrt(3), 5);
  });

  it('computes DC component 2/pi and even cosine harmonics for full-wave rectified sine', () => {
    const sim = simulateFourier('rectified', 10);
    expect(sim.metrics.dc).toBeCloseTo(2 / Math.PI, 5);
    expect(sim.harmonics[0].amp).toBe(0); // n=1 is zero
    expect(sim.harmonics[1].an).toBeCloseTo(-4 / (3 * Math.PI), 5); // n=2
    expect(sim.metrics.energyCapturedPct).toBeGreaterThan(99.8);
  });
});
