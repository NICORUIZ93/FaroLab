// Modelo matemático puro de un lazo cerrado PID sobre planta de 2.º orden G(s) = 1 / (s² + 2s + 1).

export interface PidParams {
  kp: number;
  ki: number;
  kd: number;
}

export interface PidSample {
  t: number;
  y: number;
}

export interface PidMetrics {
  /** Sobre el valor final teórico; null si el lazo es inestable. */
  overshootPct: number | null;
  settlingTimeS: number | null;
  /** e(∞) = 1 − y(∞); null si el lazo es inestable (no hay valor final). */
  steadyError: number | null;
  /** y(∞) teórico: 1 con integral; Kp/(1+Kp) sin ella; null si es inestable. */
  finalValue: number | null;
  peakY: number;
  peakT: number;
  unstable: boolean;
}

/**
 * Simula la respuesta al escalón unitario r(t) = 1 durante tMax segundos
 * con integración RK4 (dt = 0.01 s) y derivada sobre la salida (-Kd * dy/dt) para evitar derivative kick.
 */
export function simulatePidStep(p: PidParams, tMax = 10, dt = 0.01): { samples: PidSample[]; metrics: PidMetrics } {
  const steps = Math.round(tMax / dt);
  // Estado: [y, dy, integral_e]
  let y = 0;
  let dy = 0;
  let ie = 0;

  const samples: PidSample[] = [{ t: 0, y: 0 }];
  let peakY = 0;
  let peakT = 0;
  // Lazo cerrado: s³ + (2+Kd)s² + (1+Kp)s + Ki = 0. Routh-Hurwitz: estable si (2+Kd)(1+Kp) > Ki.
  // Se decide con la ecuación, no mirando 10 s de curva: una inestabilidad lenta tarda más en verse.
  const unstable = (2 + p.kd) * (1 + p.kp) <= p.ki;
  const finalValue = unstable ? null : p.ki > 0 ? 1 : p.kp / (1 + p.kp);

  const deriv = (sy: number, sdy: number, sie: number): [number, number, number] => {
    const e = 1 - sy;
    const u = p.kp * e + p.ki * sie - p.kd * sdy;
    // Planta: y'' + 2 y' + y = u  =>  y'' = u - 2 y' - y
    const ddy = u - 2 * sdy - sy;
    return [sdy, ddy, e];
  };

  for (let i = 1; i <= steps; i++) {
    const [k1y, k1v, k1i] = deriv(y, dy, ie);
    const [k2y, k2v, k2i] = deriv(y + 0.5 * dt * k1y, dy + 0.5 * dt * k1v, ie + 0.5 * dt * k1i);
    const [k3y, k3v, k3i] = deriv(y + 0.5 * dt * k2y, dy + 0.5 * dt * k2v, ie + 0.5 * dt * k2i);
    const [k4y, k4v, k4i] = deriv(y + dt * k3y, dy + dt * k3v, ie + dt * k3i);

    y += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
    dy += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    ie += (dt / 6) * (k1i + 2 * k2i + 2 * k3i + k4i);

    if (!Number.isFinite(y) || Math.abs(y) > 20) break; // ya se salió por mucho de la gráfica
    const t = i * dt;
    if (i % 5 === 0) samples.push({ t, y });
    if (y > peakY) {
      peakY = y;
      peakT = t;
    }
  }

  const steadyError = finalValue === null ? null : 1 - finalValue;
  let overshootPct: number | null = null;
  let settlingTimeS: number | null = null;
  if (finalValue !== null) {
    overshootPct = finalValue > 0 ? Math.max(0, ((peakY - finalValue) / finalValue) * 100) : 0;
    if (finalValue > 0) {
      const tol = 0.02 * finalValue;
      let lastOut = -1;
      for (let i = 0; i < samples.length; i++) {
        if (Math.abs(samples[i].y - finalValue) > tol) lastOut = i;
      }
      if (lastOut < samples.length - 1) settlingTimeS = samples[lastOut + 1].t;
    }
  }

  return {
    samples,
    metrics: { overshootPct, settlingTimeS, steadyError, finalValue, peakY, peakT, unstable },
  };
}
