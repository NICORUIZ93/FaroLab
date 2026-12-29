export type FourierWave = 'square' | 'sawtooth' | 'triangle' | 'rectified';

export interface FourierHarmonic {
  n: number;
  an: number;
  bn: number;
  amp: number;
}

export interface FourierSample {
  t: number; // in [-pi, pi]
  ideal: number;
  approx: number;
}

export interface FourierMetrics {
  dc: number;
  rmsIdeal: number;
  rmsApprox: number;
  energyCapturedPct: number;
  thdPct: number | null;
  peakApprox: number;
}

export interface FourierSimulation {
  wave: FourierWave;
  maxN: number;
  harmonics: FourierHarmonic[];
  samples: FourierSample[];
  metrics: FourierMetrics;
}

export function idealValue(wave: FourierWave, t: number): number {
  const w = ((t + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  if (wave === 'square') return w >= 0 ? 1 : -1;
  if (wave === 'sawtooth') return w / Math.PI;
  if (wave === 'triangle') {
    const absW = Math.abs(w);
    const sign = w >= 0 ? 1 : -1;
    return sign * (absW <= Math.PI / 2 ? absW / (Math.PI / 2) : (Math.PI - absW) / (Math.PI / 2));
  }
  return Math.abs(Math.sin(w));
}

export function idealRms(wave: FourierWave): number {
  if (wave === 'square') return 1;
  if (wave === 'sawtooth' || wave === 'triangle') return 1 / Math.sqrt(3);
  return 1 / Math.sqrt(2);
}

export function simulateFourier(wave: FourierWave, maxN: number, numPoints = 200): FourierSimulation {
  const clampedN = Math.max(1, Math.min(25, Math.round(maxN)));
  const dc = wave === 'rectified' ? 2 / Math.PI : 0;
  const harmonics: FourierHarmonic[] = [];

  for (let n = 1; n <= clampedN; n++) {
    let an = 0;
    let bn = 0;
    if (wave === 'square') {
      if (n % 2 === 1) bn = 4 / (n * Math.PI);
    } else if (wave === 'sawtooth') {
      bn = (2 / (n * Math.PI)) * (n % 2 === 1 ? 1 : -1);
    } else if (wave === 'triangle') {
      if (n % 2 === 1) {
        const sign = ((n - 1) / 2) % 2 === 0 ? 1 : -1;
        bn = (8 / (n * n * Math.PI * Math.PI)) * sign;
      }
    } else {
      // |sin(t)| = 2/pi - (4/pi) sum_{k=1..} cos(2kt)/(4k^2 - 1)
      if (n % 2 === 0) {
        an = -4 / (Math.PI * (n * n - 1));
      }
    }
    harmonics.push({ n, an, bn, amp: Math.hypot(an, bn) });
  }

  // Parseval RMS^2 = dc^2 + 0.5 * sum(amp^2)
  const acPower = harmonics.reduce((acc, h) => acc + 0.5 * h.amp * h.amp, 0);
  const rmsApprox = Math.sqrt(dc * dc + acPower);
  const rmsTarget = idealRms(wave);
  const energyCapturedPct = Math.min(100, ((rmsApprox * rmsApprox) / (rmsTarget * rmsTarget)) * 100);

  // THD relative to fundamental (n=1 for odd/saw, n=2 for rectified)
  const fundIndex = wave === 'rectified' ? 1 : 0;
  const fundAmp = harmonics[fundIndex]?.amp ?? 0;
  let thdPct: number | null = null;
  if (fundAmp > 1e-9) {
    const restSq = harmonics
      .filter((_, idx) => idx > fundIndex)
      .reduce((acc, h) => acc + h.amp * h.amp, 0);
    thdPct = (Math.sqrt(restSq) / fundAmp) * 100;
  }

  const samples: FourierSample[] = [];
  let peakApprox = 0;
  for (let i = 0; i <= numPoints; i++) {
    const t = -Math.PI + (i / numPoints) * (2 * Math.PI);
    let approx = dc;
    for (const h of harmonics) {
      if (h.an !== 0) approx += h.an * Math.cos(h.n * t);
      if (h.bn !== 0) approx += h.bn * Math.sin(h.n * t);
    }
    if (Math.abs(approx) > peakApprox) peakApprox = Math.abs(approx);
    samples.push({ t, ideal: idealValue(wave, t), approx });
  }

  return {
    wave,
    maxN: clampedN,
    harmonics,
    samples,
    metrics: {
      dc,
      rmsIdeal: rmsTarget,
      rmsApprox,
      energyCapturedPct,
      thdPct,
      peakApprox,
    },
  };
}
