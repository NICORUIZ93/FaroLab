export type ConverterTopology = 'buck' | 'boost' | 'buck-boost';

export interface ConverterParams {
  topology: ConverterTopology;
  vin: number;        // V
  duty: number;       // 0.1..0.85
  inductanceUh: number; // µH
  loadOhm: number;    // Ω
  freqKhz: number;    // kHz
}

export interface ConverterSample {
  tau: number; // normalized cycles in [0, 2]
  iL: number;  // A
}

export interface ConverterResult {
  mode: 'CCM' | 'DCM';
  vOut: number;    // V (signed; negative for buck-boost)
  iOut: number;    // A (magnitude)
  iLavg: number;   // A
  iLmin: number;   // A
  iLmax: number;   // A
  deltaIL: number; // A
  d2: number;      // diode conduction fraction of T
  pOut: number;    // W
  samples: ConverterSample[];
}

export function simulateConverter(p: ConverterParams): ConverterResult {
  const L = p.inductanceUh * 1e-6;
  const f = p.freqKhz * 1e3;
  const T = 1 / f;
  const D = Math.max(0.05, Math.min(0.88, p.duty));
  const R = Math.max(1, p.loadOhm);
  const Vin = Math.max(1, p.vin);
  const K = (2 * L) / (R * T); // dimensionless conduction parameter

  let mode: 'CCM' | 'DCM' = 'CCM';
  let vOutAbs = 0;
  let iLavg = 0;
  let iLmin = 0;
  let iLmax = 0;
  let d2 = 1 - D;

  if (p.topology === 'buck') {
    const kCrit = 1 - D;
    if (K >= kCrit) {
      mode = 'CCM';
      vOutAbs = D * Vin;
      const iOut = vOutAbs / R;
      const dI = ((Vin - vOutAbs) * D * T) / L;
      iLavg = iOut;
      iLmin = iLavg - dI / 2;
      iLmax = iLavg + dI / 2;
      d2 = 1 - D;
    } else {
      mode = 'DCM';
      // M = 2 / (1 + sqrt(1 + 4K/D^2))
      const M = 2 / (1 + Math.sqrt(1 + (4 * K) / (D * D)));
      vOutAbs = M * Vin;
      iLmin = 0;
      iLmax = ((Vin - vOutAbs) * D * T) / L;
      d2 = Math.min(1 - D, (iLmax * L) / (Math.max(1e-6, vOutAbs) * T));
      iLavg = 0.5 * iLmax * (D + d2);
    }
  } else if (p.topology === 'boost') {
    const kCrit = D * (1 - D) * (1 - D);
    if (K >= kCrit) {
      mode = 'CCM';
      vOutAbs = Vin / (1 - D);
      const iOut = vOutAbs / R;
      iLavg = iOut / (1 - D);
      const dI = (Vin * D * T) / L;
      iLmin = iLavg - dI / 2;
      iLmax = iLavg + dI / 2;
      d2 = 1 - D;
    } else {
      mode = 'DCM';
      // M = (1 + sqrt(1 + 4 D^2 / K)) / 2
      const M = 0.5 * (1 + Math.sqrt(1 + (4 * D * D) / K));
      vOutAbs = M * Vin;
      iLmin = 0;
      iLmax = (Vin * D * T) / L;
      d2 = Math.min(1 - D, (Vin * D) / Math.max(1e-6, vOutAbs - Vin));
      iLavg = 0.5 * iLmax * (D + d2);
    }
  } else {
    // buck-boost (inverting)
    const kCrit = (1 - D) * (1 - D);
    if (K >= kCrit) {
      mode = 'CCM';
      vOutAbs = (Vin * D) / (1 - D);
      const iOut = vOutAbs / R;
      iLavg = iOut / (1 - D);
      const dI = (Vin * D * T) / L;
      iLmin = iLavg - dI / 2;
      iLmax = iLavg + dI / 2;
      d2 = 1 - D;
    } else {
      mode = 'DCM';
      const M = D / Math.sqrt(K);
      vOutAbs = M * Vin;
      iLmin = 0;
      iLmax = (Vin * D * T) / L;
      d2 = Math.min(1 - D, (Vin * D) / Math.max(1e-6, vOutAbs));
      iLavg = 0.5 * iLmax * (D + d2);
    }
  }

  const vOut = p.topology === 'buck-boost' ? -vOutAbs : vOutAbs;
  const iOut = vOutAbs / R;
  const deltaIL = iLmax - iLmin;
  const pOut = vOutAbs * iOut;

  // Build exact piecewise-linear waveform over 2 switching cycles [0, 2]
  const samples: ConverterSample[] = [];
  for (let cycle = 0; cycle < 2; cycle++) {
    samples.push({ tau: cycle, iL: iLmin });
    samples.push({ tau: cycle + D, iL: iLmax });
    if (mode === 'DCM' && D + d2 < 0.999) {
      samples.push({ tau: cycle + D + d2, iL: 0 });
    }
  }
  samples.push({ tau: 2, iL: iLmin });

  return { mode, vOut, iOut, iLavg, iLmin, iLmax, deltaIL, d2, pOut, samples };
}
