import { evalStep2ndOrder, simulateEdo2 } from './edo-segundo-orden-model';

describe('edo-segundo-orden-model', () => {
  it('calcula Mp y tp exactos en régimen subamortiguado (ζ = 0,5; ωn = 4)', () => {
    const res = simulateEdo2({ zeta: 0.5, wn: 4 });
    expect(res.regime).toBe('subamortiguado');
    const expectedMp = 100 * Math.exp((-Math.PI * 0.5) / Math.sqrt(0.75));
    expect(res.mpPct).toBeCloseTo(expectedMp, 4);
    expect(res.tpSec!).toBeCloseTo(Math.PI / (4 * Math.sqrt(0.75)), 5);
    expect(evalStep2ndOrder(0.5, 4, res.tpSec!)).toBeCloseTo(1 + expectedMp / 100, 4);
  });

  it('produce respuesta monótona sin sobrepico en amortiguamiento crítico (ζ = 1)', () => {
    const res = simulateEdo2({ zeta: 1.0, wn: 3 });
    expect(res.regime).toBe('critico');
    expect(res.mpPct).toBe(0);
    for (let i = 1; i < res.curve.length; i++) {
      expect(res.curve[i].y).toBeGreaterThanOrEqual(res.curve[i - 1].y - 1e-6);
      expect(res.curve[i].y).toBeLessThanOrEqual(1 + 1e-6);
    }
  });

  it('produce raíces reales distintas y sin sobrepico en régimen sobreamortiguado (ζ = 1,5)', () => {
    const res = simulateEdo2({ zeta: 1.5, wn: 2 });
    expect(res.regime).toBe('sobreamortiguado');
    expect(res.mpPct).toBe(0);
    expect(res.curve.every((p) => p.y <= 1 + 1e-6)).toBe(true);
  });

  it('oscila entre 0 y 2 con Mp = 100 % cuando ζ = 0 (sin amortiguamiento)', () => {
    const res = simulateEdo2({ zeta: 0, wn: 2 });
    expect(res.regime).toBe('sin-amortiguamiento');
    expect(res.mpPct).toBe(100);
    expect(evalStep2ndOrder(0, 2, Math.PI / 2)).toBeCloseTo(2, 6);
  });
});
