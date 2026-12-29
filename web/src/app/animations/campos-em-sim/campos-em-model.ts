export const KE = 8.9875517923e9; // N·m²/C²

export interface EmChargesParams {
  q1Uc: number; // µC
  q2Uc: number; // µC
  dMeters: number; // separation in meters
}

export interface FieldArrow {
  x: number;
  y: number;
  ux: number;
  uy: number;
  mag: number;
}

export interface EmSimulation {
  x1: number;
  x2: number;
  forceMn: number; // magnitude in mN
  forceType: 'atracción' | 'repulsión' | 'nula';
  eMidKvM: number; // signed Ex at midpoint (0,0) in kV/m
  vMidKv: number;  // V at midpoint (0,0) in kV
  nullPointX: number | null; // x-coordinate where E=0 on axis, if any
  arrows: FieldArrow[];
}

export function fieldAt(p: EmChargesParams, x: number, y: number): { ex: number; ey: number; v: number } {
  const x1 = -p.dMeters / 2;
  const x2 = p.dMeters / 2;
  const q1 = p.q1Uc * 1e-6;
  const q2 = p.q2Uc * 1e-6;

  const dx1 = x - x1;
  const dy1 = y;
  const r1Sq = dx1 * dx1 + dy1 * dy1;
  const r1 = Math.sqrt(r1Sq);

  const dx2 = x - x2;
  const dy2 = y;
  const r2Sq = dx2 * dx2 + dy2 * dy2;
  const r2 = Math.sqrt(r2Sq);

  let ex = 0;
  let ey = 0;
  let v = 0;
  if (r1 > 0.15) {
    const f1 = (KE * q1) / (r1Sq * r1);
    ex += f1 * dx1;
    ey += f1 * dy1;
    v += (KE * q1) / r1;
  }
  if (r2 > 0.15) {
    const f2 = (KE * q2) / (r2Sq * r2);
    ex += f2 * dx2;
    ey += f2 * dy2;
    v += (KE * q2) / r2;
  }
  return { ex, ey, v };
}

export function simulateEmCharges(p: EmChargesParams): EmSimulation {
  const d = Math.max(0.6, p.dMeters);
  const x1 = -d / 2;
  const x2 = d / 2;
  const q1 = p.q1Uc * 1e-6;
  const q2 = p.q2Uc * 1e-6;

  const forceN = (KE * Math.abs(q1 * q2)) / (d * d);
  const forceMn = forceN * 1e3;
  const prod = p.q1Uc * p.q2Uc;
  const forceType = prod < 0 ? 'atracción' : prod > 0 ? 'repulsión' : 'nula';

  const mid = fieldAt(p, 0, 0);
  const eMidKvM = mid.ex / 1e3;
  const vMidKv = mid.v / 1e3;

  let nullPointX: number | null = null;
  if (Math.abs(p.q1Uc) > 1e-6 && Math.abs(p.q2Uc) > 1e-6) {
    const ratio = Math.sqrt(Math.abs(p.q1Uc / p.q2Uc));
    if (prod > 0) {
      // Between x1 and x2: (x - x1) / (x2 - x) = ratio
      nullPointX = (x1 + ratio * x2) / (1 + ratio);
    } else if (Math.abs(ratio - 1) > 1e-4) {
      // Outside the smaller charge
      if (Math.abs(p.q1Uc) > Math.abs(p.q2Uc)) {
        // Right of x2: (x - x1)/(x - x2) = ratio
        nullPointX = (ratio * x2 - x1) / (ratio - 1);
      } else {
        // Left of x1: (x2 - x)/(x1 - x) = 1/ratio
        nullPointX = (x1 - ratio * x2) / (1 - ratio);
      }
    }
  }

  const arrows: FieldArrow[] = [];
  const xs = [-2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4];
  const ys = [-1.5, -0.9, -0.35, 0.35, 0.9, 1.5];
  for (const x of xs) {
    for (const y of ys) {
      if (Math.hypot(x - x1, y) < 0.42 || Math.hypot(x - x2, y) < 0.42) continue;
      const { ex, ey } = fieldAt(p, x, y);
      const mag = Math.hypot(ex, ey);
      if (mag > 1e-3) {
        arrows.push({ x, y, ux: ex / mag, uy: ey / mag, mag });
      }
    }
  }

  return { x1, x2, forceMn, forceType, eMidKvM, vMidKv, nullPointX, arrows };
}
