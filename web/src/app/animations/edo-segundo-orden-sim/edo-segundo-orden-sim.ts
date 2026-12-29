import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { simulateEdo2 } from './edo-segundo-orden-model';

@Component({
  selector: 'app-edo-segundo-orden-sim',
  templateUrl: './edo-segundo-orden-sim.html',
  styleUrl: './edo-segundo-orden-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'edo-segundo-orden-sim' },
})
export class EdoSegundoOrdenSimComponent {
  readonly zeta = signal(0.35);
  readonly wn = signal(3.0);

  readonly sim = computed(() =>
    simulateEdo2({ zeta: this.zeta(), wn: this.wn(), tMax: 6 })
  );

  // SVG: x in [32, 286], y in [0, 2.1] -> [172, 20]
  readonly curvePath = computed(() => {
    const s = this.sim();
    return s.curve
      .map((p, i) => {
        const x = 32 + (p.t / s.tMax) * 254;
        const y = 172 - (p.y / 2.1) * 152;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  readonly peakMarker = computed(() => {
    const s = this.sim();
    if (s.tpSec === null || s.tpSec > s.tMax) return null;
    const x = 32 + (s.tpSec / s.tMax) * 254;
    const yVal = 1 + s.mpPct / 100;
    const y = 172 - (yVal / 2.1) * 152;
    return { x, y };
  });

  readonly regimeLabel = computed(() => {
    const r = this.sim().regime;
    if (r === 'sin-amortiguamiento') return 'Sin amortiguamiento (ζ = 0)';
    if (r === 'subamortiguado') return 'Subamortiguado (0 < ζ < 1)';
    if (r === 'critico') return 'Crítico (ζ = 1)';
    return 'Sobreamortiguado (ζ > 1)';
  });

  preset(kind: 'under' | 'crit' | 'over' | 'undamped'): void {
    this.wn.set(3.0);
    if (kind === 'under') this.zeta.set(0.35);
    else if (kind === 'crit') this.zeta.set(1.0);
    else if (kind === 'over') this.zeta.set(1.6);
    else this.zeta.set(0);
  }

  onSlide(which: 'zeta' | 'wn', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'zeta') this.zeta.set(v);
    else this.wn.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }
}
