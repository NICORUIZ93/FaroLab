export type CalcFnId = 'quad' | 'sin' | 'exp';
export type RiemannRule = 'left' | 'mid' | 'right';

export interface CalcFnSpec {
  id: CalcFnId;
  label: string;
  a: number;
  b: number;
  yMax: number;
  f: (x: number) => number;
  df: (x: number) => number;
  exactIntegral: number;
}

export const CALC_FUNCTIONS: Record<CalcFnId, CalcFnSpec> = {
  quad: {
    id: 'quad',
    label: 'f(x) = x²  en [0, 2]',
    a: 0,
    b: 2,
    yMax: 4.4,
    f: (x) => x * x,
    df: (x) => 2 * x,
    exactIntegral: 8 / 3,
  },
  sin: {
    id: 'sin',
    label: 'f(x) = sen(x)  en [0, π]',
    a: 0,
    b: Math.PI,
    yMax: 1.25,
    f: (x) => Math.sin(x),
    df: (x) => Math.cos(x),
    exactIntegral: 2,
  },
  exp: {
    id: 'exp',
    label: 'f(x) = e^(0,5x)  en [0, 2]',
    a: 0,
    b: 2,
    yMax: 3.1,
    f: (x) => Math.exp(0.5 * x),
    df: (x) => 0.5 * Math.exp(0.5 * x),
    exactIntegral: 2 * (Math.E - 1),
  },
};

export interface RiemannRect {
  x0: number;
  width: number;
  height: number;
}

export interface RiemannResult {
  rects: RiemannRect[];
  approx: number;
  exact: number;
  absError: number;
  relErrorPct: number;
}

export function computeRiemann(fnId: CalcFnId, n: number, rule: RiemannRule): RiemannResult {
  const spec = CALC_FUNCTIONS[fnId];
  const count = Math.max(2, Math.min(40, Math.round(n)));
  const dx = (spec.b - spec.a) / count;
  const rects: RiemannRect[] = [];
  let sum = 0;

  for (let i = 0; i < count; i++) {
    const x0 = spec.a + i * dx;
    const xSample = rule === 'left' ? x0 : rule === 'right' ? x0 + dx : x0 + dx / 2;
    const h = spec.f(xSample);
    rects.push({ x0, width: dx, height: h });
    sum += h * dx;
  }

  const absError = Math.abs(sum - spec.exactIntegral);
  const relErrorPct = (absError / Math.abs(spec.exactIntegral)) * 100;
  return { rects, approx: sum, exact: spec.exactIntegral, absError, relErrorPct };
}

export interface SecantResult {
  x0: number;
  h: number;
  y0: number;
  y1: number;
  secantSlope: number;
  exactSlope: number;
  absError: number;
}

export function computeSecant(fnId: CalcFnId, x0Frac: number, h: number): SecantResult {
  const spec = CALC_FUNCTIONS[fnId];
  const x0 = spec.a + Math.max(0.1, Math.min(0.75, x0Frac)) * (spec.b - spec.a);
  const step = Math.max(0.02, Math.min(spec.b - x0, h));
  const y0 = spec.f(x0);
  const y1 = spec.f(x0 + step);
  const secantSlope = (y1 - y0) / step;
  const exactSlope = spec.df(x0);
  return { x0, h: step, y0, y1, secantSlope, exactSlope, absError: Math.abs(secantSlope - exactSlope) };
}
