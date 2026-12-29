export type BjtRegion = 'Corte' | 'Activa' | 'Saturación';

export interface BjtParams {
  vcc: number;   // V (5..24)
  rc: number;    // kΩ (0.5..5)
  ib: number;    // µA (0..100)
  beta: number;  // 50..300
}

export interface BjtResult {
  icMaxMa: number;      // Vcc / Rc in mA
  icIdealMa: number;    // beta * ib (in mA)
  icMa: number;         // actual Ic in mA
  vceV: number;         // actual Vce in V
  vceSatV: number;      // 0.2 V
  powerMw: number;      // Vce * Ic in mW
  region: BjtRegion;
  swingV: number;       // max symmetric AC peak swing without clipping
}

export function simulateBjt(p: BjtParams): BjtResult {
  const vceSatV = 0.2;
  const icMaxMa = p.vcc / p.rc; // V / kΩ = mA
  const icSatMa = Math.max(0, (p.vcc - vceSatV) / p.rc);
  const icIdealMa = (p.beta * p.ib) / 1000; // µA -> mA

  let icMa: number;
  let vceV: number;
  let region: BjtRegion;

  if (p.ib <= 0.5) {
    icMa = 0;
    vceV = p.vcc;
    region = 'Corte';
  } else if (icIdealMa >= icSatMa) {
    icMa = icSatMa;
    vceV = vceSatV;
    region = 'Saturación';
  } else {
    icMa = icIdealMa;
    vceV = p.vcc - icMa * p.rc;
    region = 'Activa';
  }

  const powerMw = vceV * icMa;
  const swingV = region === 'Activa'
    ? Math.max(0, Math.min(p.vcc - vceV, vceV - vceSatV))
    : 0;

  return { icMaxMa, icIdealMa, icMa, vceV, vceSatV, powerMw, region, swingV };
}
