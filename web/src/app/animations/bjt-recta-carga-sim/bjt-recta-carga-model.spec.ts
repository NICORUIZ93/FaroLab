import { describe, expect, it } from 'vitest';
import { simulateBjt } from './bjt-recta-carga-model';

describe('bjt-recta-carga-model', () => {
  it('detecta región de corte cuando Ib = 0', () => {
    const r = simulateBjt({ vcc: 12, rc: 1, ib: 0, beta: 100 });
    expect(r.region).toBe('Corte');
    expect(r.icMa).toBe(0);
    expect(r.vceV).toBeCloseTo(12, 2);
    expect(r.swingV).toBe(0);
  });

  it('ubica el punto Q en región activa centrada con máxima excursión', () => {
    const r = simulateBjt({ vcc: 12, rc: 1, ib: 60, beta: 100 });
    expect(r.region).toBe('Activa');
    expect(r.icMa).toBeCloseTo(6, 2);
    expect(r.vceV).toBeCloseTo(6, 2);
    expect(r.swingV).toBeCloseTo(5.8, 1);
  });

  it('detecta saturación cuando beta*Ib supera (Vcc - Vce_sat)/Rc', () => {
    const r = simulateBjt({ vcc: 12, rc: 2, ib: 80, beta: 150 });
    expect(r.region).toBe('Saturación');
    expect(r.vceV).toBeCloseTo(0.2, 2);
    expect(r.icMa).toBeCloseTo(5.9, 2);
  });

  it('calcula potencia disipada correctamente en mW', () => {
    const r = simulateBjt({ vcc: 10, rc: 1, ib: 40, beta: 100 });
    expect(r.icMa).toBeCloseTo(4, 2);
    expect(r.vceV).toBeCloseTo(6, 2);
    expect(r.powerMw).toBeCloseTo(24, 2);
  });
});
