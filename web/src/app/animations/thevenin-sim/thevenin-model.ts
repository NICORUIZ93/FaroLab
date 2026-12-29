export interface TheveninParams {
  vs: number;  // Fuente original (V)
  r1: number;  // Resistencia serie superior (Ω)
  r2: number;  // Resistencia en derivación (Ω)
  r3: number;  // Resistencia serie hacia terminal a (Ω)
  rl: number;  // Resistencia de carga (Ω)
}

export interface PowerPoint {
  rl: number;
  p: number;
  eta: number; // 0..100
}

export interface TheveninResult {
  vTh: number;
  rTh: number;
  iN: number;
  iLoad: number;
  vLoad: number;
  pLoad: number;
  pMax: number;
  efficiencyPct: number;
  isMatched: boolean;
  curve: PowerPoint[];
  rlMaxAxis: number;
}

/**
 * Resuelve la red lineal clásica (Vs -> R1 -> nodo -> R3 -> terminal a, con R2 del nodo a tierra)
 * y su equivalente de Thévenin/Norton frente a una carga RL.
 */
export function simulateThevenin(params: TheveninParams): TheveninResult {
  const vs = Math.max(0.1, params.vs);
  const r1 = Math.max(0.1, params.r1);
  const r2 = Math.max(0.1, params.r2);
  const r3 = Math.max(0, params.r3);
  const rl = Math.max(0.1, params.rl);

  const vTh = vs * (r2 / (r1 + r2));
  const rTh = (r1 * r2) / (r1 + r2) + r3;
  const iN = vTh / rTh;

  const iLoad = vTh / (rTh + rl);
  const vLoad = iLoad * rl;
  const pLoad = iLoad * iLoad * rl;
  const pMax = (vTh * vTh) / (4 * rTh);
  const efficiencyPct = (rl / (rTh + rl)) * 100;
  const isMatched = Math.abs(rl - rTh) / rTh < 0.03;

  const rlMaxAxis = Math.max(20, Math.ceil(rTh * 4));
  const steps = 64;
  const curve: PowerPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const r = (i / steps) * rlMaxAxis;
    const iPt = vTh / (rTh + r);
    const pPt = iPt * iPt * r;
    const etaPt = (r / (rTh + r)) * 100;
    curve.push({ rl: r, p: pPt, eta: etaPt });
  }

  return {
    vTh,
    rTh,
    iN,
    iLoad,
    vLoad,
    pLoad,
    pMax,
    efficiencyPct,
    isMatched,
    curve,
    rlMaxAxis,
  };
}

/**
 * Resuelve la red completa original por análisis nodal para verificar la equivalencia exacta
 * con el modelo de Thévenin.
 */
export function solveFullNetworkCurrent(params: TheveninParams): number {
  const { vs, r1, r2, r3, rl } = params;
  // (vNodo - vs)/r1 + vNodo/r2 + vNodo/(r3 + rl) = 0
  const gTotal = 1 / r1 + 1 / r2 + 1 / (r3 + rl);
  const vNode = (vs / r1) / gTotal;
  return vNode / (r3 + rl);
}
