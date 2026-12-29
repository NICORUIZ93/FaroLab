export interface PhasorInput {
  a1: number;     // Magnitud V1
  phi1Deg: number; // Fase V1 en grados
  a2: number;     // Magnitud V2
  phi2Deg: number; // Fase V2 en grados
}

export interface ComplexVal {
  re: number;
  im: number;
  mag: number;
  deg: number;
}

export interface WaveSample {
  thetaDeg: number;
  v1: number;
  v2: number;
  vs: number;
}

export interface PhasorResult {
  v1: ComplexVal;
  v2: ComplexVal;
  sum: ComplexVal;
  productMag: number;
  productDeg: number;
  phaseDiffDeg: number;
  wave: WaveSample[];
  maxAmp: number;
}

function wrapDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d <= -180) d += 360;
  return d;
}

function fromPolar(mag: number, deg: number): ComplexVal {
  const rad = (deg * Math.PI) / 180;
  return {
    re: mag * Math.cos(rad),
    im: mag * Math.sin(rad),
    mag,
    deg: wrapDeg(deg),
  };
}

export function simulatePhasors(input: PhasorInput): PhasorResult {
  const a1 = Math.max(0, input.a1);
  const a2 = Math.max(0, input.a2);
  const v1 = fromPolar(a1, input.phi1Deg);
  const v2 = fromPolar(a2, input.phi2Deg);

  const re = v1.re + v2.re;
  const im = v1.im + v2.im;
  const mag = Math.hypot(re, im);
  const deg = mag < 1e-9 ? 0 : (Math.atan2(im, re) * 180) / Math.PI;
  const sum: ComplexVal = { re, im, mag, deg };

  const productMag = a1 * a2;
  const productDeg = wrapDeg(input.phi1Deg + input.phi2Deg);
  const phaseDiffDeg = wrapDeg(input.phi2Deg - input.phi1Deg);

  const steps = 72;
  const wave: WaveSample[] = [];
  const p1 = (input.phi1Deg * Math.PI) / 180;
  const p2 = (input.phi2Deg * Math.PI) / 180;
  for (let i = 0; i <= steps; i++) {
    const thetaDeg = (i / steps) * 360;
    const th = (thetaDeg * Math.PI) / 180;
    const w1 = a1 * Math.cos(th + p1);
    const w2 = a2 * Math.cos(th + p2);
    wave.push({ thetaDeg, v1: w1, v2: w2, vs: w1 + w2 });
  }

  const maxAmp = Math.max(1, a1, a2, sum.mag);

  return {
    v1,
    v2,
    sum,
    productMag,
    productDeg,
    phaseDiffDeg,
    wave,
    maxAmp,
  };
}
