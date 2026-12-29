import { describe, expect, it } from 'vitest';
import { simulatePidStep } from './pid-model';

describe('pid-model', () => {
  it('con control proporcional puro (Kp=3, Ki=0, Kd=0) deja error estacionario 1/(1+Kp) = 0.25', () => {
    const { metrics } = simulatePidStep({ kp: 3, ki: 0, kd: 0 }, 15);
    expect(metrics.unstable).toBe(false);
    expect(metrics.steadyError).toBeCloseTo(0.25, 2);
  });

  it('al agregar acción integral (PI) elimina el error en estado estacionario', () => {
    const { metrics } = simulatePidStep({ kp: 3, ki: 2, kd: 0 }, 20);
    expect(metrics.unstable).toBe(false);
    expect(Math.abs(metrics.steadyError!)).toBeLessThan(0.01);
  });

  it('al agregar acción derivativa (Kd) reduce el sobreimpulso frente a PI solo', () => {
    const pi = simulatePidStep({ kp: 6, ki: 4, kd: 0 }, 15);
    const pid = simulatePidStep({ kp: 6, ki: 4, kd: 3 }, 15);
    expect(pid.metrics.overshootPct!).toBeLessThan(pi.metrics.overshootPct!);
  });

  it('calcula tiempo de establecimiento finito en respuesta bien amortiguada', () => {
    const { metrics } = simulatePidStep({ kp: 4, ki: 2, kd: 2.5 }, 12);
    expect(metrics.settlingTimeS).not.toBeNull();
    expect(metrics.settlingTimeS!).toBeLessThan(10);
  });

  it('marca inestable aunque la curva tarde en crecer (Kp=0, Ki=2,5, Kd=0)', () => {
    const { metrics } = simulatePidStep({ kp: 0, ki: 2.5, kd: 0 }, 10);
    expect(metrics.unstable).toBe(true);
    expect(metrics.steadyError).toBeNull();
    expect(metrics.overshootPct).toBeNull();
    expect(metrics.settlingTimeS).toBeNull();
  });

  it('el error final es el teórico aunque a los 10 s la salida aún no haya llegado', () => {
    expect(simulatePidStep({ kp: 1, ki: 0.5, kd: 0 }, 10).metrics.steadyError).toBe(0);
    expect(simulatePidStep({ kp: 4, ki: 0, kd: 0 }, 10).metrics.steadyError).toBeCloseTo(0.2, 6);
  });

  it('devuelve muestras ordenadas desde t = 0 hasta tMax', () => {
    const { samples } = simulatePidStep({ kp: 2, ki: 1, kd: 1 }, 10);
    expect(samples[0]).toEqual({ t: 0, y: 0 });
    expect(samples[samples.length - 1].t).toBeCloseTo(10, 2);
  });
});
