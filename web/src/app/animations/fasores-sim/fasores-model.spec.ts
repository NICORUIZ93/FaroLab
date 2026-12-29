import { simulatePhasors } from './fasores-model';

describe('fasores-model', () => {
  it('suma correctamente dos fasores en cuadratura (3∠0° + 4∠90° = 5∠53,13°)', () => {
    const res = simulatePhasors({ a1: 3, phi1Deg: 0, a2: 4, phi2Deg: 90 });
    expect(res.sum.re).toBeCloseTo(3, 6);
    expect(res.sum.im).toBeCloseTo(4, 6);
    expect(res.sum.mag).toBeCloseTo(5, 6);
    expect(res.sum.deg).toBeCloseTo(53.1301, 3);
    expect(res.productMag).toBeCloseTo(12, 6);
    expect(res.productDeg).toBeCloseTo(90, 6);
  });

  it('duplica la amplitud cuando dos fasores iguales están en fase', () => {
    const res = simulatePhasors({ a1: 5, phi1Deg: 30, a2: 5, phi2Deg: 30 });
    expect(res.sum.mag).toBeCloseTo(10, 6);
    expect(res.sum.deg).toBeCloseTo(30, 5);
  });

  it('cancela completamente dos fasores iguales en contrafase (180°)', () => {
    const res = simulatePhasors({ a1: 5, phi1Deg: 0, a2: 5, phi2Deg: 180 });
    expect(res.sum.mag).toBeCloseTo(0, 6);
  });

  it('cumple la superposición exacta en el dominio del tiempo v1(t) + v2(t) = As·cos(ωt + φs)', () => {
    const res = simulatePhasors({ a1: 3, phi1Deg: 25, a2: 4, phi2Deg: -65 });
    const phiSumRad = (res.sum.deg * Math.PI) / 180;
    for (const sample of res.wave) {
      const th = (sample.thetaDeg * Math.PI) / 180;
      const expected = res.sum.mag * Math.cos(th + phiSumRad);
      expect(sample.vs).toBeCloseTo(expected, 6);
    }
  });
});
