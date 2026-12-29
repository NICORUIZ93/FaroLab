import { describe, expect, it } from 'vitest';
import { evaluateOpAmp, transferCurve } from './opamp-model';

describe('opamp-model', () => {
  it('calcula ganancia y salida lineal en modo inversor', () => {
    const res = evaluateOpAmp({ mode: 'inversor', r1KOhm: 2, rfKOhm: 10, vi: 1.5, vsat: 12 });
    expect(res.gain).toBe(-5);
    expect(res.vOut).toBe(-7.5);
    expect(res.saturated).toBe(false);
    expect(res.vMinus).toBe(0);
    expect(res.iR1Ma).toBeCloseTo(0.75, 4);
  });

  it('detecta saturación negativa y pérdida de tierra virtual en inversor', () => {
    const res = evaluateOpAmp({ mode: 'inversor', r1KOhm: 2, rfKOhm: 30, vi: 1.2, vsat: 12 });
    expect(res.gain).toBe(-15);
    expect(res.vOutIdeal).toBeCloseTo(-18, 4);
    expect(res.vOut).toBe(-12);
    expect(res.saturated).toBe(true);
    expect(res.saturationSign).toBe(-1);
    expect(res.vMinus).toBeCloseTo(0.375, 4);
  });

  it('calcula ganancia 1 + Rf/R1 en modo no inversor', () => {
    const res = evaluateOpAmp({ mode: 'no-inversor', r1KOhm: 1, rfKOhm: 9, vi: 0.8, vsat: 12 });
    expect(res.gain).toBe(10);
    expect(res.vOut).toBeCloseTo(8, 4);
    expect(res.saturated).toBe(false);
    expect(res.vMinus).toBeCloseTo(0.8, 4);
  });

  it('mantiene ganancia unitaria y corriente cero en modo seguidor', () => {
    const res = evaluateOpAmp({ mode: 'seguidor', r1KOhm: 10, rfKOhm: 50, vi: 3.3, vsat: 12 });
    expect(res.gain).toBe(1);
    expect(res.vOut).toBeCloseTo(3.3, 4);
    expect(res.iR1Ma).toBe(0);
  });

  it('genera curva de transferencia recortada dentro de ±Vsat', () => {
    const pts = transferCurve({ mode: 'inversor', r1KOhm: 2, rfKOhm: 20, vi: 0, vsat: 12 }, 20);
    expect(pts.length).toBe(21);
    expect(pts.every(pt => pt.vo >= -12 && pt.vo <= 12)).toBe(true);
    expect(pts[0].vo).toBe(12);
    expect(pts[20].vo).toBe(-12);
  });
});
