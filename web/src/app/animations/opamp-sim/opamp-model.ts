// Modelo matemático puro del simulador de Amplificador Operacional ideal con saturación de rieles.

export type OpAmpMode = 'inversor' | 'no-inversor' | 'seguidor';

export interface OpAmpParams {
  mode: OpAmpMode;
  /** Resistencia R1 en kΩ (1..20). */
  r1KOhm: number;
  /** Resistencia Rf en kΩ (1..100). */
  rfKOhm: number;
  /** Voltaje de entrada Vi en V (-5..5). */
  vi: number;
  /** Riel simétrico de alimentación ±Vsat en V (5, 12 o 15). */
  vsat: number;
}

export interface OpAmpResult {
  gain: number;
  vOutIdeal: number;
  vOut: number;
  saturated: boolean;
  saturationSign: -1 | 0 | 1;
  /** Corriente por R1 en mA (0 en seguidor). */
  iR1Ma: number;
  /** Tensión real en el nodo inversor v- (en zona lineal coincide con v+). */
  vMinus: number;
  vPlus: number;
}

export function evaluateOpAmp(p: OpAmpParams): OpAmpResult {
  const r1 = Math.max(0.1, p.r1KOhm);
  const rf = Math.max(0, p.rfKOhm);
  const vsat = Math.max(1, p.vsat);

  let gain = 1;
  if (p.mode === 'inversor') gain = -rf / r1;
  else if (p.mode === 'no-inversor') gain = 1 + rf / r1;

  const vOutIdeal = gain * p.vi;
  let vOut = vOutIdeal;
  let saturationSign: -1 | 0 | 1 = 0;
  if (vOutIdeal > vsat) {
    vOut = vsat;
    saturationSign = 1;
  } else if (vOutIdeal < -vsat) {
    vOut = -vsat;
    saturationSign = -1;
  }
  const saturated = saturationSign !== 0;

  let vPlus = 0;
  let vMinus = 0;
  let iR1Ma = 0;

  if (p.mode === 'inversor') {
    vPlus = 0;
    // Por divisor entre Vi y Vo cuando satura, o 0 V exactos en zona lineal:
    vMinus = saturated ? (p.vi * rf + vOut * r1) / (r1 + rf) : 0;
    iR1Ma = (p.vi - vMinus) / r1;
  } else if (p.mode === 'no-inversor') {
    vPlus = p.vi;
    vMinus = saturated ? vOut * (r1 / (r1 + rf)) : p.vi;
    iR1Ma = vMinus / r1;
  } else {
    vPlus = p.vi;
    vMinus = vOut;
    iR1Ma = 0;
  }

  return { gain, vOutIdeal, vOut, saturated, saturationSign, iR1Ma, vMinus, vPlus };
}

export interface TransferPoint {
  vi: number;
  vo: number;
}

/** Genera puntos de la curva de transferencia Vo(Vi) en [-5 V, +5 V]. */
export function transferCurve(p: OpAmpParams, steps = 80): TransferPoint[] {
  const pts: TransferPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const vi = -5 + (10 * i) / steps;
    const res = evaluateOpAmp({ ...p, vi });
    pts.push({ vi, vo: res.vOut });
  }
  return pts;
}
