import { describe, expect, it } from 'vitest';
import { analyzeMatrix2D } from './matriz-2d-model';

describe('matriz-2d-model', () => {
  it('analyzes identity matrix with det=1, rank=2 and repeated eigenvalue 1', () => {
    const r = analyzeMatrix2D({ a: 1, b: 0, c: 0, d: 1 });
    expect(r.det).toBe(1);
    expect(r.trace).toBe(2);
    expect(r.rank).toBe(2);
    expect(r.invertible).toBe(true);
    expect(r.eigen.isComplex).toBe(false);
    expect(r.eigen.l1Re).toBeCloseTo(1, 5);
  });

  it('detects complex eigenvalues for a 90-degree rotation matrix', () => {
    const r = analyzeMatrix2D({ a: 0, b: -1, c: 1, d: 0 });
    expect(r.det).toBeCloseTo(1, 5);
    expect(r.eigen.isComplex).toBe(true);
    expect(r.eigen.l1Re).toBeCloseTo(0, 5);
    expect(r.eigen.l1Im).toBeCloseTo(1, 5);
    expect(r.eigen.vectors.length).toBe(0);
  });

  it('detects orientation flip for reflection matrix (det < 0)', () => {
    const r = analyzeMatrix2D({ a: -1, b: 0, c: 0, d: 1 });
    expect(r.det).toBe(-1);
    expect(r.orientationFlipped).toBe(true);
    expect(r.eigen.l1Re).toBeCloseTo(1, 5);
    expect(r.eigen.l2Re).toBeCloseTo(-1, 5);
  });

  it('detects rank-1 singular matrix (det = 0)', () => {
    const r = analyzeMatrix2D({ a: 1, b: 2, c: 0.5, d: 1 });
    expect(r.det).toBeCloseTo(0, 5);
    expect(r.rank).toBe(1);
    expect(r.invertible).toBe(false);
  });

  it('computes real eigenvectors for diagonal scaling matrix', () => {
    const r = analyzeMatrix2D({ a: 2, b: 0, c: 0, d: 0.5 });
    expect(r.det).toBeCloseTo(1, 5);
    expect(r.eigen.isComplex).toBe(false);
    expect(r.eigen.l1Re).toBeCloseTo(2, 5);
    expect(r.eigen.l2Re).toBeCloseTo(0.5, 5);
    expect(r.eigen.vectors.length).toBe(2);
  });
});
