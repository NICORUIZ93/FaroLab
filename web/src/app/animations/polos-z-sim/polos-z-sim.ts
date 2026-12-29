import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { simulatePolosZ } from './polos-z-model';

@Component({
  selector: 'app-polos-z-sim',
  templateUrl: './polos-z-sim.html',
  styleUrl: './polos-z-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'polos-z-sim' },
})
export class PolosZSimComponent {
  protected readonly Math = Math;
  readonly r = signal(0.8);
  readonly theta = signal(45);

  readonly sim = computed(() =>
    simulatePolosZ({ r: this.r(), thetaDeg: this.theta(), samples: 17 })
  );

  // Unit circle center (75, 75), radius 46 px => 1.3 fits in 60 px
  readonly pole1 = computed(() => ({
    x: 75 + this.sim().re * 46,
    y: 75 - this.sim().im * 46,
  }));

  readonly pole2 = computed(() => ({
    x: 75 + this.sim().re * 46,
    y: 75 + this.sim().im * 46,
  }));

  // Discrete stem plot: x in [18, 182], baseline y = 78, half-height 52
  readonly stems = computed(() => {
    const s = this.sim();
    const scale = 50 / Math.min(s.maxAbsY, 6);
    return s.y.map((val, k) => {
      const clamped = Math.max(-6, Math.min(6, val));
      const x = 18 + (k / (s.y.length - 1)) * 164;
      const y = 78 - clamped * scale;
      return { k, x, y };
    });
  });

  readonly statusLabel = computed(() => {
    const st = this.sim().status;
    if (st === 'estable') return 'Estable (|z| < 1)';
    if (st === 'marginal') return 'Marginal (|z| = 1)';
    return 'Inestable (|z| > 1)';
  });

  preset(kind: 'complex' | 'realPos' | 'nyquist' | 'marginal' | 'unstable'): void {
    if (kind === 'complex') { this.r.set(0.8); this.theta.set(45); }
    else if (kind === 'realPos') { this.r.set(0.6); this.theta.set(0); }
    else if (kind === 'nyquist') { this.r.set(0.8); this.theta.set(180); }
    else if (kind === 'marginal') { this.r.set(1.0); this.theta.set(30); }
    else { this.r.set(1.15); this.theta.set(35); }
  }

  onSlide(which: 'r' | 'theta', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'r') this.r.set(v);
    else this.theta.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  fmtPole(): string {
    const s = this.sim();
    if (!s.isComplexPair) return this.fmt(s.re, 2);
    return `${this.fmt(s.re, 2)} ± j${this.fmt(s.im, 2)}`;
  }
}
