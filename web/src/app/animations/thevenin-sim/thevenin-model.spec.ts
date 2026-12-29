import { simulateThevenin, solveFullNetworkCurrent } from './thevenin-model';

describe('thevenin-model', () => {
  const canonical = { vs: 15, r1: 6, r2: 3, r3: 2, rl: 4 };

  it('calcula Vth, Rth, In y Pmax exactos para la red del módulo (15 V, 6 Ω, 3 Ω, 2 Ω)', () => {
    const res = simulateThevenin(canonical);
    expect(res.vTh).toBeCloseTo(5.0, 6);
    expect(res.rTh).toBeCloseTo(4.0, 6);
    expect(res.iN).toBeCloseTo(1.25, 6);
    expect(res.pMax).toBeCloseTo(1.5625, 6);
    expect(res.pLoad).toBeCloseTo(1.5625, 6);
    expect(res.efficiencyPct).toBeCloseTo(50, 6);
    expect(res.isMatched).toBe(true);
  });

  it('da exactamente la misma corriente de carga que la red completa original', () => {
    for (const rl of [1, 4, 6, 10, 18]) {
      const p = { ...canonical, rl };
      const th = simulateThevenin(p);
      const full = solveFullNetworkCurrent(p);
      expect(th.iLoad).toBeCloseTo(full, 8);
    }
  });

  it('maximiza la potencia en RL = Rth y entrega menos potencia en cualquier otra carga', () => {
    const atMatch = simulateThevenin({ ...canonical, rl: 4 });
    const lowLoad = simulateThevenin({ ...canonical, rl: 1 });
    const highLoad = simulateThevenin({ ...canonical, rl: 12 });

    expect(atMatch.pLoad).toBeCloseTo(atMatch.pMax, 6);
    expect(lowLoad.pLoad).toBeLessThan(atMatch.pMax);
    expect(highLoad.pLoad).toBeLessThan(atMatch.pMax);
  });

  it('aumenta la eficiencia de forma monótona al crecer RL', () => {
    const r1 = simulateThevenin({ ...canonical, rl: 1 });
    const r4 = simulateThevenin({ ...canonical, rl: 4 });
    const r16 = simulateThevenin({ ...canonical, rl: 16 });

    expect(r1.efficiencyPct).toBeCloseTo(20, 4);
    expect(r4.efficiencyPct).toBeCloseTo(50, 4);
    expect(r16.efficiencyPct).toBeCloseTo(80, 4);
    expect(r16.efficiencyPct).toBeGreaterThan(r4.efficiencyPct);
    expect(r4.efficiencyPct).toBeGreaterThan(r1.efficiencyPct);
  });
});
