export interface Matrix2D {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface EigenInfo {
  isComplex: boolean;
  l1Re: number;
  l1Im: number;
  l2Re: number;
  l2Im: number;
  /** Unit eigenvector directions when real and distinct (or diagonal). */
  vectors: Array<{ x: number; y: number }>;
}

export interface Matrix2DAnalysis {
  det: number;
  trace: number;
  rank: 0 | 1 | 2;
  invertible: boolean;
  orientationFlipped: boolean;
  eigen: EigenInfo;
}

function normVec(x: number, y: number): { x: number; y: number } | null {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return null;
  return { x: x / len, y: y / len };
}

function realEigenvector(m: Matrix2D, lambda: number): { x: number; y: number } | null {
  // Solve (A - lambda I)v = 0: row1 = (a-l, b), row2 = (c, d-l)
  const r1x = m.a - lambda;
  const r1y = m.b;
  const r2x = m.c;
  const r2y = m.d - lambda;
  if (Math.hypot(r1x, r1y) >= Math.hypot(r2x, r2y)) {
    return normVec(-r1y, r1x);
  }
  return normVec(-r2y, r2x);
}

export function analyzeMatrix2D(m: Matrix2D): Matrix2DAnalysis {
  const det = m.a * m.d - m.b * m.c;
  const trace = m.a + m.d;
  const eps = 1e-4;

  let rank: 0 | 1 | 2 = 2;
  if (Math.abs(det) < eps) {
    const maxEntry = Math.max(Math.abs(m.a), Math.abs(m.b), Math.abs(m.c), Math.abs(m.d));
    rank = maxEntry < eps ? 0 : 1;
  }

  const disc = trace * trace - 4 * det;
  let eigen: EigenInfo;
  if (disc < -1e-6) {
    const re = trace / 2;
    const im = Math.sqrt(-disc) / 2;
    eigen = { isComplex: true, l1Re: re, l1Im: im, l2Re: re, l2Im: -im, vectors: [] };
  } else {
    const sq = Math.sqrt(Math.max(0, disc));
    const l1 = (trace + sq) / 2;
    const l2 = (trace - sq) / 2;
    const vectors: Array<{ x: number; y: number }> = [];
    if (Math.abs(l1 - l2) < 1e-5) {
      // Scalar multiple of I has every direction; otherwise 1 eigenvector
      if (Math.abs(m.b) < 1e-5 && Math.abs(m.c) < 1e-5 && Math.abs(m.a - m.d) < 1e-5) {
        vectors.push({ x: 1, y: 0 }, { x: 0, y: 1 });
      } else {
        const v = realEigenvector(m, l1);
        if (v) vectors.push(v);
      }
    } else {
      const v1 = realEigenvector(m, l1);
      const v2 = realEigenvector(m, l2);
      if (v1) vectors.push(v1);
      if (v2) vectors.push(v2);
    }
    eigen = { isComplex: false, l1Re: l1, l1Im: 0, l2Re: l2, l2Im: 0, vectors };
  }

  return {
    det,
    trace,
    rank,
    invertible: rank === 2,
    orientationFlipped: det < -eps,
    eigen,
  };
}
