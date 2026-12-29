import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { simulateThevenin } from './thevenin-model';

@Component({
  selector: 'app-thevenin-sim',
  templateUrl: './thevenin-sim.html',
  styleUrl: './thevenin-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'thevenin-sim' },
})
export class TheveninSimComponent {
  readonly vs = signal(15);
  readonly r1 = signal(6);
  readonly r2 = signal(3);
  readonly r3 = signal(2);
  readonly rl = signal(4);

  readonly sim = computed(() =>
    simulateThevenin({
      vs: this.vs(),
      r1: this.r1(),
      r2: this.r2(),
      r3: this.r3(),
      rl: this.rl(),
    })
  );

  // SVG plot area: x in [36, 286], y in [28, 168]
  readonly powerPath = computed(() => {
    const s = this.sim();
    const pScale = Math.max(0.1, s.pMax * 1.15);
    return s.curve
      .map((pt, i) => {
        const x = 36 + (pt.rl / s.rlMaxAxis) * 250;
        const y = 168 - (pt.p / pScale) * 136;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  readonly etaPath = computed(() => {
    const s = this.sim();
    return s.curve
      .map((pt, i) => {
        const x = 36 + (pt.rl / s.rlMaxAxis) * 250;
        const y = 168 - (pt.eta / 100) * 136;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  readonly peakPoint = computed(() => {
    const s = this.sim();
    const pScale = Math.max(0.1, s.pMax * 1.15);
    return {
      x: 36 + (s.rTh / s.rlMaxAxis) * 250,
      y: 168 - (s.pMax / pScale) * 136,
    };
  });

  readonly currentPoint = computed(() => {
    const s = this.sim();
    const pScale = Math.max(0.1, s.pMax * 1.15);
    const clampedRl = Math.min(this.rl(), s.rlMaxAxis);
    return {
      x: 36 + (clampedRl / s.rlMaxAxis) * 250,
      yP: 168 - (s.pLoad / pScale) * 136,
      yEta: 168 - (s.efficiencyPct / 100) * 136,
    };
  });

  preset(kind: 'module' | 'efficiency' | 'short'): void {
    this.vs.set(15);
    this.r1.set(6);
    this.r2.set(3);
    this.r3.set(2);
    if (kind === 'module') this.rl.set(4);
    else if (kind === 'efficiency') this.rl.set(16);
    else this.rl.set(0.5);
  }

  matchLoad(): void {
    this.rl.set(Number(this.sim().rTh.toFixed(1)));
  }

  onSlide(which: 'vs' | 'r1' | 'r2' | 'r3' | 'rl', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'vs') this.vs.set(v);
    else if (which === 'r1') this.r1.set(v);
    else if (which === 'r2') this.r2.set(v);
    else if (which === 'r3') this.r3.set(v);
    else this.rl.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }
}
