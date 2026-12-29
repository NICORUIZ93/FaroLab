export type StabilityStatus = 'estable' | 'marginal' | 'inestable';

export interface PolosZInput {
  r: number;        // Radio |z| >= 0
  thetaDeg: number; // Ángulo en grados [0, 180]
  samples?: number; // Cantidad de muestras k = 0..samples-1
}

export interface PolosZResult {
  r: number;
  thetaDeg: number;
  re: number;
  im: number;
  isComplexPair: boolean;
  status: StabilityStatus;
  a1: number; // P(z) = z^2 + a1*z + a0
  a0: number;
  juryOk: boolean;
  y: number[];
  maxAbsY: number;
}

/**
 * Calcula la ubicación de polos z = r·e^(±jθ), el polinomio característico de 2º orden,
 * el criterio de Jury y la respuesta natural discreta y[k] = r^k · cos(kθ).
 */
export function simulatePolosZ(input: PolosZInput): PolosZResult {
  const r = Math.max(0.05, input.r);
  const thetaDeg = Math.max(0, Math.min(180, input.thetaDeg));
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const count = input.samples ?? 17;

  const re = r * Math.cos(thetaRad);
  const im = r * Math.sin(thetaRad);
  const isComplexPair = thetaDeg > 0 && thetaDeg < 180;

  let status: StabilityStatus = 'estable';
  if (Math.abs(r - 1) <= 0.005) status = 'marginal';
  else if (r > 1.005) status = 'inestable';

  // Par conjugado: z^2 + a1*z + a0. Polo real (θ = 0° o 180°): un solo polo, z + a1.
  const a1 = isComplexPair ? -2 * re : -re;
  const a0 = isComplexPair ? r * r : 0;
  // Segundo orden: Jury. Primer orden: basta con |polo| < 1.
  const juryOk = isComplexPair
    ? 1 + a1 + a0 > 1e-6 && 1 - a1 + a0 > 1e-6 && a0 < 1 - 1e-6
    : r < 1 - 1e-6;

  const y: number[] = [];
  let maxAbsY = 1;
  for (let k = 0; k < count; k++) {
    const val = Math.pow(r, k) * Math.cos(k * thetaRad);
    y.push(val);
    if (Math.abs(val) > maxAbsY) maxAbsY = Math.abs(val);
  }

  return {
    r,
    thetaDeg,
    re,
    im,
    isComplexPair,
    status,
    a1,
    a0,
    juryOk,
    y,
    maxAbsY,
  };
}
