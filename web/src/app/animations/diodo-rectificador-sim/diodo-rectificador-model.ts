export type RectifierTopology = 'puente' | 'media';

export interface RectifierInput {
  topology: RectifierTopology;
  vRms: number;       // Tensión eficaz del secundario (V)
  capUf: number;      // Capacitor de filtro (µF), 0 = sin filtro
  loadMa: number;     // Corriente de carga (mA)
  freqHz?: number;    // Frecuencia de red (Hz), default 60
}

export interface RectSample {
  tMs: number;
  vAc: number;
  vRect: number;
  vOut: number;
}

export interface RectifierResult {
  topology: RectifierTopology;
  vPeakOut: number;
  vMinOut: number;
  vDc: number;
  rippleV: number;
  rippleFreqHz: number;
  vMaxAxis: number;
  samples: RectSample[];
}

export function simulateRectifier(input: RectifierInput): RectifierResult {
  const freqHz = input.freqHz ?? 60;
  const omega = 2 * Math.PI * freqHz;
  const vPeakAc = Math.max(2, input.vRms) * Math.SQRT2;
  const vDrop = input.topology === 'puente' ? 1.4 : 0.7;
  const vPeakOut = Math.max(0, vPeakAc - vDrop);
  const capF = Math.max(0, input.capUf) * 1e-6;
  const iLoadA = Math.max(1, input.loadMa) * 1e-3;

  const period = 1 / freqHz;
  const totalCycles = 3; // 1 ciclo de estabilización + 2 ciclos mostrados
  const stepsPerCycle = 180;
  const totalSteps = totalCycles * stepsPerCycle;
  const dt = period / stepsPerCycle;

  const raw: RectSample[] = [];
  let vCap = 0;

  for (let i = 0; i <= totalSteps; i++) {
    const t = i * dt;
    const vAc = vPeakAc * Math.sin(omega * t);
    const vRect =
      input.topology === 'puente'
        ? Math.max(0, Math.abs(vAc) - vDrop)
        : Math.max(0, vAc - vDrop);

    let vOut: number;
    if (capF <= 0) {
      vOut = vRect;
    } else {
      const decayed = Math.max(0, vCap - (iLoadA / capF) * dt);
      vCap = Math.max(decayed, vRect);
      vOut = vCap;
    }

    if (i >= stepsPerCycle) {
      raw.push({
        tMs: (t - period) * 1000,
        vAc,
        vRect,
        vOut,
      });
    }
  }

  let vMinOut = Infinity;
  let vMaxOut = 0;
  let sumOut = 0;
  for (const s of raw) {
    if (s.vOut < vMinOut) vMinOut = s.vOut;
    if (s.vOut > vMaxOut) vMaxOut = s.vOut;
    sumOut += s.vOut;
  }
  const vDc = sumOut / raw.length;
  const rippleV = Math.max(0, vMaxOut - vMinOut);
  const rippleFreqHz = input.topology === 'puente' ? freqHz * 2 : freqHz;

  // Submuestreo ligero para SVG (120 puntos)
  const samples = raw.filter((_, idx) => idx % 3 === 0 || idx === raw.length - 1);

  return {
    topology: input.topology,
    vPeakOut,
    vMinOut,
    vDc,
    rippleV,
    rippleFreqHz,
    vMaxAxis: Math.max(10, Math.ceil(vPeakAc * 1.1)),
    samples,
  };
}
