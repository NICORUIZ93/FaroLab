import { describe, expect, it } from 'vitest';
import { simulateConverter } from './buck-boost-model';

describe('buck-boost-model', () => {
  it('computes exact Buck CCM output voltage and inductor ripple', () => {
    const res = simulateConverter({
      topology: 'buck',
      vin: 24,
      duty: 0.5,
      inductanceUh: 100,
      loadOhm: 5,
      freqKhz: 50,
    });
    expect(res.mode).toBe('CCM');
    expect(res.vOut).toBeCloseTo(12, 4);
    expect(res.iOut).toBeCloseTo(2.4, 4);
    expect(res.deltaIL).toBeCloseTo(1.2, 4); // (24-12)*0.5/(100u*50k) = 1.2 A
  });

  it('transitions to DCM for light load in Buck and raises Vout above D*Vin', () => {
    const res = simulateConverter({
      topology: 'buck',
      vin: 24,
      duty: 0.4,
      inductanceUh: 30,
      loadOhm: 80,
      freqKhz: 50,
    });
    expect(res.mode).toBe('DCM');
    expect(res.iLmin).toBe(0);
    expect(res.vOut).toBeGreaterThan(24 * 0.4);
    expect(res.vOut).toBeLessThan(24);
  });

  it('computes exact Boost CCM gain 1/(1-D) and higher input inductor current', () => {
    const res = simulateConverter({
      topology: 'boost',
      vin: 12,
      duty: 0.5,
      inductanceUh: 200,
      loadOhm: 12,
      freqKhz: 50,
    });
    expect(res.mode).toBe('CCM');
    expect(res.vOut).toBeCloseTo(24, 4);
    expect(res.iOut).toBeCloseTo(2, 4);
    expect(res.iLavg).toBeCloseTo(4, 4);
  });

  it('inverts output polarity in Buck-Boost CCM with Vout = -Vin*D/(1-D)', () => {
    const res = simulateConverter({
      topology: 'buck-boost',
      vin: 12,
      duty: 0.6,
      inductanceUh: 200,
      loadOhm: 10,
      freqKhz: 50,
    });
    expect(res.mode).toBe('CCM');
    expect(res.vOut).toBeCloseTo(-18, 4);
  });

  it('halves inductor ripple when switching frequency doubles in CCM', () => {
    const base = simulateConverter({
      topology: 'buck',
      vin: 24,
      duty: 0.5,
      inductanceUh: 100,
      loadOhm: 5,
      freqKhz: 50,
    });
    const fast = simulateConverter({
      topology: 'buck',
      vin: 24,
      duty: 0.5,
      inductanceUh: 100,
      loadOhm: 5,
      freqKhz: 100,
    });
    expect(fast.deltaIL).toBeCloseTo(base.deltaIL / 2, 5);
  });
});
