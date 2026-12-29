export type DampingRegime = 'sin-amortiguamiento' | 'subamortiguado' | 'critico' | 'sobreamortiguado';

export interface Edo2Input {
  zeta: number;   // Factor de amortiguamiento >= 0
  wn: number;     // Frecuencia natural rad/s > 0
  tMax?: number;  // Horizonte de tiempo en segundos
}

export interface Edo2Point {
  t: number;
  y: number;
}

export interface Edo2Result {
  zeta: number;
  wn: number;
  regime: DampingRegime;
  rootsLabel: string;
  mpPct: number;
  tpSec: number | null;
  tsSec: number | null;
  tMax: number;
  curve: Edo2Point[];
}

export function evalStep2ndOrder(zeta: number, wn: number, t: number): number {
  if (t <= 0) return 0;
  if (zeta < 1e-6) {
    return 1 - Math.cos(wn * t);
  }
  if (Math.abs(zeta - 1) < 1e-4) {
    const u = wn * t;
    return 1 - Math.exp(-u) * (1 + u);
  }
  if (zeta < 1) {
    const sq = Math.sqrt(1 - zeta * zeta);
    const wd = wn * sq;
    const phi = Math.acos(zeta);
    return 1 - (Math.exp(-zeta * wn * t) / sq) * Math.sin(wd * t + phi);
  }
  // zeta > 1
  const sq = Math.sqrt(zeta * zeta - 1);
  const s1 = -wn * (zeta - sq);
  const s2 = -wn * (zeta + sq);
  return 1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2);
}

function fmtNum(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

export function simulateEdo2(input: Edo2Input): Edo2Result {
  const zeta = Math.max(0, input.zeta);
  const wn = Math.max(0.5, input.wn);
  const tMax = input.tMax ?? 6;

  let regime: DampingRegime;
  let rootsLabel: string;
  let mpPct = 0;
  let tpSec: number | null = null;
  let tsSec: number | null = null;

  if (zeta < 1e-6) {
    regime = 'sin-amortiguamiento';
    rootsLabel = `± j${fmtNum(wn)}`;
    mpPct = 100;
    tpSec = Math.PI / wn;
    tsSec = null;
  } else if (Math.abs(zeta - 1) < 1e-4) {
    regime = 'critico';
    rootsLabel = `${fmtNum(-wn)} (doble)`;
    mpPct = 0;
    tsSec = 5.83 / wn;
  } else if (zeta < 1) {
    regime = 'subamortiguado';
    const alpha = -zeta * wn;
    const wd = wn * Math.sqrt(1 - zeta * zeta);
    rootsLabel = `${fmtNum(alpha)} ± j${fmtNum(wd)}`;
    mpPct = 100 * Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta));
    tpSec = Math.PI / wd;
    tsSec = 4 / (zeta * wn);
  } else {
    regime = 'sobreamortiguado';
    const sq = Math.sqrt(zeta * zeta - 1);
    const s1 = -wn * (zeta - sq);
    const s2 = -wn * (zeta + sq);
    rootsLabel = `${fmtNum(s1)} y ${fmtNum(s2)}`;
    mpPct = 0;
    tsSec = 4 / Math.abs(s1);
  }

  const steps = 120;
  const curve: Edo2Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tMax;
    curve.push({ t, y: evalStep2ndOrder(zeta, wn, t) });
  }

  return { zeta, wn, regime, rootsLabel, mpPct, tpSec, tsSec, tMax, curve };
}
