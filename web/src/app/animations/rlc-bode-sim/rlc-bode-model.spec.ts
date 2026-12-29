import { describe, expect, it } from 'vitest';
import { analyzeRlc, bodeSweep, evalRlcAtFreq } from './rlc-bode-model';

describe('rlc-bode-model', () => {
  it('calcula f0, Q, zeta y ancho de banda exactos en RLC serie', () => {
    // L = 10 mH, C = 10 µF -> ω0 = 1/sqrt(1e-7) = 3162.28 rad/s -> f0 ≈ 503.29 Hz
    // sqrt(L/C) = sqrt(1000) = 31.6228 Ω; con R = 10 Ω -> Q ≈ 3.1623
    const s = analyzeRlc({ mode: 'vr-bandpass', rOhm: 10, lMh: 10, cUf: 10 });
    expect(s.omega0).toBeCloseTo(3162.28, 1);
    expect(s.f0Hz).toBeCloseTo(503.29, 1);
    expect(s.qFactor).toBeCloseTo(3.1623, 3);
    expect(s.zeta).toBeCloseTo(0.1581, 3);
    expect(s.regime).toBe('subamortiguado');
  });

  it('en resonancia f0, la salida pasa-banda (VR) tiene 0 dB y fase 0°', () => {
    const p = { mode: 'vr-bandpass' as const, rOhm: 10, lMh: 10, cUf: 10 };
    const { f0Hz } = analyzeRlc(p);
    const pt = evalRlcAtFreq(p, f0Hz);
    expect(pt.magDb).toBeCloseTo(0, 3);
    expect(pt.phaseDeg).toBeCloseTo(0, 2);
  });

  it('en resonancia f0, la salida pasa-bajas (VC) amplifica por Q (20 log10 Q dB)', () => {
    const p = { mode: 'vc-lowpass' as const, rOhm: 5, lMh: 10, cUf: 10 };
    const { f0Hz, qFactor } = analyzeRlc(p);
    const pt = evalRlcAtFreq(p, f0Hz);
    expect(pt.magDb).toBeCloseTo(20 * Math.log10(qFactor), 2);
    expect(pt.phaseDeg).toBeCloseTo(-90, 1);
  });

  it('detecta régimen sobreamortiguado cuando ζ > 1', () => {
    const s = analyzeRlc({ mode: 'vc-lowpass', rOhm: 90, lMh: 10, cUf: 10 });
    expect(s.zeta).toBeGreaterThan(1);
    expect(s.regime).toBe('sobreamortiguado');
  });

  it('genera el barrido logarítmico completo con el número pedido de puntos', () => {
    const pts = bodeSweep({ mode: 'vr-bandpass', rOhm: 10, lMh: 10, cUf: 10 }, 40);
    expect(pts.length).toBe(41);
    expect(pts[20].magDb).toBeCloseTo(0, 2);
  });
});
