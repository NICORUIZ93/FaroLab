// Modelo matemático puro del simulador de circuito RLC serie y diagrama de Bode.

export type RlcOutputMode = 'vc-lowpass' | 'vr-bandpass' | 'vl-highpass';

export interface RlcParams {
  mode: RlcOutputMode;
  /** Resistencia R en ohmios (1..100). */
  rOhm: number;
  /** Inductancia L en mH (1..50). */
  lMh: number;
  /** Capacitancia C en µF (1..100). */
  cUf: number;
}

export interface RlcSummary {
  /** Frecuencia angular de resonancia ω0 en rad/s. */
  omega0: number;
  /** Frecuencia de resonancia f0 en Hz. */
  f0Hz: number;
  /** Factor de calidad Q = (1/R) * sqrt(L/C). */
  qFactor: number;
  /** Factor de amortiguamiento ζ = 1 / (2Q). */
  zeta: number;
  /** Ancho de banda B = f0 / Q en Hz. */
  bandwidthHz: number;
  /** Régimen transitorio según ζ. */
  regime: 'subamortiguado' | 'critico' | 'sobreamortiguado';
}

export interface BodePoint {
  freqHz: number;
  magDb: number;
  phaseDeg: number;
}

export function analyzeRlc(p: RlcParams): RlcSummary {
  const R = Math.max(0.5, p.rOhm);
  const L = Math.max(1e-6, p.lMh * 1e-3);
  const C = Math.max(1e-9, p.cUf * 1e-6);

  const omega0 = 1 / Math.sqrt(L * C);
  const f0Hz = omega0 / (2 * Math.PI);
  const qFactor = (1 / R) * Math.sqrt(L / C);
  const zeta = 1 / (2 * qFactor);
  const bandwidthHz = f0Hz / qFactor;

  let regime: RlcSummary['regime'] = 'subamortiguado';
  if (Math.abs(zeta - 1) < 0.04) regime = 'critico';
  else if (zeta > 1) regime = 'sobreamortiguado';

  return { omega0, f0Hz, qFactor, zeta, bandwidthHz, regime };
}

/** Evalúa magnitud en dB y fase en grados de H(jω) a una frecuencia dada en Hz. */
export function evalRlcAtFreq(p: RlcParams, freqHz: number): BodePoint {
  const R = Math.max(0.5, p.rOhm);
  const L = Math.max(1e-6, p.lMh * 1e-3);
  const C = Math.max(1e-9, p.cUf * 1e-6);
  const w = 2 * Math.PI * Math.max(1e-3, freqHz);

  // Denominador: Z(jω) = R + j(ωL - 1/(ωC))
  const denRe = R;
  const denIm = w * L - 1 / (w * C);
  const denMag = Math.hypot(denRe, denIm);
  const denAng = Math.atan2(denIm, denRe);

  let numMag = R;
  let numAng = 0;
  if (p.mode === 'vc-lowpass') {
    numMag = 1 / (w * C);
    numAng = -Math.PI / 2;
  } else if (p.mode === 'vl-highpass') {
    numMag = w * L;
    numAng = Math.PI / 2;
  }

  const mag = Math.max(1e-6, numMag / denMag);
  const magDb = 20 * Math.log10(mag);
  const phaseDeg = ((numAng - denAng) * 180) / Math.PI;
  return { freqHz, magDb, phaseDeg };
}

/** Genera la curva de Bode en escala logarítmica entre f0/20 y f0*20. */
export function bodeSweep(p: RlcParams, points = 90): BodePoint[] {
  const { f0Hz } = analyzeRlc(p);
  const logMin = Math.log10(f0Hz / 20);
  const logMax = Math.log10(f0Hz * 20);
  const out: BodePoint[] = [];
  for (let i = 0; i <= points; i++) {
    const lf = logMin + ((logMax - logMin) * i) / points;
    out.push(evalRlcAtFreq(p, Math.pow(10, lf)));
  }
  return out;
}
