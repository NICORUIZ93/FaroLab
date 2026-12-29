export type ConvMode = 'pulsos' | 'iguales' | 'exponencial';

export interface ConvInput {
  mode: ConvMode;
  t: number; // Desplazamiento actual t en [-1, 4.5]
}

export interface TauSample {
  tau: number;
  x: number;
  hShifted: number;
  prod: number;
}

export interface ConvPoint {
  t: number;
  y: number;
}

export interface ConvResult {
  mode: ConvMode;
  t: number;
  yAtT: number;
  yMax: number;
  biboIntegral: number;
  samples: TauSample[];
  curve: ConvPoint[];
}

function evalX(mode: ConvMode, tau: number): number {
  const wx = mode === 'pulsos' ? 2.0 : 1.5;
  return tau >= 0 && tau <= wx ? 1 : 0;
}

function evalH(mode: ConvMode, u: number): number {
  if (mode === 'pulsos') return u >= 0 && u <= 1.0 ? 1 : 0;
  if (mode === 'iguales') return u >= 0 && u <= 1.5 ? 1 : 0;
  return u >= 0 ? Math.exp(-u) : 0;
}

/**
 * Evalúa la convolución analítica exacta y(t) = (x * h)(t) para los 3 escenarios clásicos.
 */
export function exactConvY(mode: ConvMode, t: number): number {
  if (mode === 'pulsos') {
    if (t <= 0 || t >= 3) return 0;
    if (t < 1) return t;
    if (t <= 2) return 1;
    return 3 - t;
  }
  if (mode === 'iguales') {
    if (t <= 0 || t >= 3) return 0;
    return t <= 1.5 ? t : 3 - t;
  }
  // exponencial: x en [0, 1.5], h(u) = e^-u u(u)
  if (t <= 0) return 0;
  if (t <= 1.5) return 1 - Math.exp(-t);
  return Math.exp(-(t - 1.5)) - Math.exp(-t);
}

export function simulateConvolution(input: ConvInput): ConvResult {
  const { mode } = input;
  const t = Math.max(-1, Math.min(4.5, input.t));
  const yAtT = exactConvY(mode, t);
  const biboIntegral = mode === 'pulsos' ? 1.0 : mode === 'iguales' ? 1.5 : 1.0;

  // Muestreo en tau in [-1, 4.5]
  const samples: TauSample[] = [];
  const nTau = 110;
  for (let i = 0; i <= nTau; i++) {
    const tau = -1 + (i / nTau) * 5.5;
    const x = evalX(mode, tau);
    const hShifted = evalH(mode, t - tau);
    samples.push({ tau, x, hShifted, prod: x * hShifted });
  }

  // Curva y(t) en t in [-1, 4.5]
  const curve: ConvPoint[] = [];
  let yMax = 0.01;
  const nCurve = 110;
  for (let i = 0; i <= nCurve; i++) {
    const ti = -1 + (i / nCurve) * 5.5;
    const yi = exactConvY(mode, ti);
    curve.push({ t: ti, y: yi });
    if (yi > yMax) yMax = yi;
  }

  return { mode, t, yAtT, yMax, biboIntegral, samples, curve };
}
