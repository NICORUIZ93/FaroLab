import { simulateRectifier } from './diodo-rectificador-model';

describe('diodo-rectificador-model', () => {
  it('reproduce el Taller 6 (12 Vrms, puente, 1000 µF, 200 mA) con Vpico ≈ 15,57 V y fr = 120 Hz', () => {
    const res = simulateRectifier({ topology: 'puente', vRms: 12, capUf: 1000, loadMa: 200 });
    expect(res.vPeakOut).toBeCloseTo(12 * Math.SQRT2 - 1.4, 2);
    expect(res.rippleFreqHz).toBe(120);
    expect(res.rippleV).toBeGreaterThan(1.0);
    expect(res.rippleV).toBeLessThan(1.75);
    expect(res.vDc).toBeGreaterThan(14.0);
  });

  it('en media onda cae un solo diodo (0,7 V), opera a 60 Hz y tiene mayor rizado que el puente', () => {
    const puente = simulateRectifier({ topology: 'puente', vRms: 12, capUf: 1000, loadMa: 200 });
    const media = simulateRectifier({ topology: 'media', vRms: 12, capUf: 1000, loadMa: 200 });
    expect(media.vPeakOut).toBeCloseTo(12 * Math.SQRT2 - 0.7, 2);
    expect(media.rippleFreqHz).toBe(60);
    expect(media.rippleV).toBeGreaterThan(puente.rippleV * 1.7);
  });

  it('sin capacitor (C = 0 µF) entrega la señal rectificada pulsante con mínimo 0 V', () => {
    const res = simulateRectifier({ topology: 'puente', vRms: 12, capUf: 0, loadMa: 200 });
    expect(res.vMinOut).toBeCloseTo(0, 4);
    expect(res.rippleV).toBeCloseTo(res.vPeakOut, 1);
  });

  it('aumentar el capacitor reduce el rizado y eleva la tensión DC media', () => {
    const smallC = simulateRectifier({ topology: 'puente', vRms: 12, capUf: 470, loadMa: 200 });
    const largeC = simulateRectifier({ topology: 'puente', vRms: 12, capUf: 2200, loadMa: 200 });
    expect(largeC.rippleV).toBeLessThan(smallC.rippleV);
    expect(largeC.vDc).toBeGreaterThan(smallC.vDc);
  });
});
