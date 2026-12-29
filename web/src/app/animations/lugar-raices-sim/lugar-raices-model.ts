export type RootLocusPlant = '3polos' | '2polos' | 'cero';

export interface Complex {
  re: number;
  im: number;
}

export interface RootLocusResult {
  plant: RootLocusPlant;
  k: number;
  kCrit: number | null;
  openPoles: number[];
  openZeros: number[];
  poles: Complex[];
  maxRe: number;
  status: 'Estable' | 'Marginalmente estable' | 'Inestable';
  dominantZeta: number;
}

function cMul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

function cDiv(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im || 1e-12;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}

function evalPoly(coeffs: number[], z: Complex): Complex {
  let acc: Complex = { re: coeffs[0], im: 0 };
  for (let i = 1; i < coeffs.length; i++) {
    acc = cMul(acc, z);
    acc.re += coeffs[i];
  }
  return acc;
}

export function solvePolynomial(coeffs: number[]): Complex[] {
  const deg = coeffs.length - 1;
  if (deg === 2) {
    const [a, b, c] = coeffs;
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      return [
        { re: (-b + s) / (2 * a), im: 0 },
        { re: (-b - s) / (2 * a), im: 0 },
      ];
    }
    const s = Math.sqrt(-disc);
    return [
      { re: -b / (2 * a), im: s / (2 * a) },
      { re: -b / (2 * a), im: -s / (2 * a) },
    ];
  }

  // Durand-Kerner for monic degree 3
  const monic = coeffs.map((c) => c / coeffs[0]);
  const roots: Complex[] = [
    { re: -0.4, im: 0.9 },
    { re: -2.1, im: -0.7 },
    { re: -4.3, im: 0.2 },
  ];
  for (let iter = 0; iter < 50; iter++) {
    for (let i = 0; i < deg; i++) {
      const p = evalPoly(monic, roots[i]);
      let denom: Complex = { re: 1, im: 0 };
      for (let j = 0; j < deg; j++) {
        if (i !== j) denom = cMul(denom, cSub(roots[i], roots[j]));
      }
      const delta = cDiv(p, denom);
      roots[i] = { re: roots[i].re - delta.re, im: roots[i].im - delta.im };
    }
  }
  return roots.map((r) => ({
    re: Math.abs(r.re) < 1e-4 ? 0 : r.re,
    im: Math.abs(r.im) < 1e-3 ? 0 : r.im,
  }));
}

export function simulateRootLocus(plant: RootLocusPlant, k: number): RootLocusResult {
  let coeffs: number[];
  let openPoles: number[];
  let openZeros: number[];
  let kCrit: number | null;

  if (plant === '2polos') {
    coeffs = [1, 4, k];
    openPoles = [0, -4];
    openZeros = [];
    kCrit = null;
  } else if (plant === 'cero') {
    // s(s+1)(s+4) + K(s+3) = s^3 + 5s^2 + (4+K)s + 3K
    coeffs = [1, 5, 4 + k, 3 * k];
    openPoles = [0, -1, -4];
    openZeros = [-3];
    kCrit = null;
  } else {
    // s(s+2)(s+4) + K = s^3 + 6s^2 + 8s + K, K_crit = 48
    coeffs = [1, 6, 8, k];
    openPoles = [0, -2, -4];
    openZeros = [];
    kCrit = 48;
  }

  const poles = solvePolynomial(coeffs).sort((a, b) => b.re - a.re || b.im - a.im);
  const maxRe = Math.max(...poles.map((p) => p.re));
  let status: 'Estable' | 'Marginalmente estable' | 'Inestable';
  if (maxRe > 0.02) status = 'Inestable';
  else if (Math.abs(maxRe) <= 0.02) status = 'Marginalmente estable';
  else status = 'Estable';

  const dom = poles[0];
  const wn = Math.hypot(dom.re, dom.im);
  const dominantZeta = wn > 1e-6 ? -dom.re / wn : 0;

  return { plant, k, kCrit, openPoles, openZeros, poles, maxRe, status, dominantZeta };
}
