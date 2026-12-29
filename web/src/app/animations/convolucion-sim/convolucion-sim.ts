import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ConvMode, simulateConvolution } from './convolucion-model';

@Component({
  selector: 'app-convolucion-sim',
  templateUrl: './convolucion-sim.html',
  styleUrl: './convolucion-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'convolucion-sim' },
})
export class ConvolucionSimComponent {
  readonly mode = signal<ConvMode>('pulsos');
  readonly t = signal(1.5);

  readonly sim = computed(() => simulateConvolution({ mode: this.mode(), t: this.t() }));

  // Top plot (tau in [-1, 4.5] -> x in [24, 286], y in [0, 1.15] -> [84, 20])
  readonly xPath = computed(() =>
    this.sim().samples
      .map((s, i) => `${i === 0 ? 'M' : 'L'}${this.mapX(s.tau).toFixed(1)},${this.mapTopY(s.x).toFixed(1)}`)
      .join(' ')
  );

  readonly hPath = computed(() =>
    this.sim().samples
      .map((s, i) => `${i === 0 ? 'M' : 'L'}${this.mapX(s.tau).toFixed(1)},${this.mapTopY(s.hShifted).toFixed(1)}`)
      .join(' ')
  );

  readonly overlapArea = computed(() => {
    const pts = this.sim().samples;
    const head = pts
      .map((s, i) => `${i === 0 ? 'M' : 'L'}${this.mapX(s.tau).toFixed(1)},${this.mapTopY(s.prod).toFixed(1)}`)
      .join(' ');
    return `${head} L${this.mapX(4.5).toFixed(1)},84 L${this.mapX(-1).toFixed(1)},84 Z`;
  });

  // Bottom plot (t in [-1, 4.5] -> x in [24, 286], y in [0, yMax*1.15] -> [176, 114])
  readonly yPath = computed(() => {
    const s = this.sim();
    const scale = Math.max(1, s.yMax * 1.15);
    return s.curve
      .map((p, i) => {
        const y = 176 - (p.y / scale) * 60;
        return `${i === 0 ? 'M' : 'L'}${this.mapX(p.t).toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  readonly currentDot = computed(() => {
    const s = this.sim();
    const scale = Math.max(1, s.yMax * 1.15);
    return {
      x: this.mapX(s.t),
      y: 176 - (s.yAtT / scale) * 60,
    };
  });

  setMode(m: ConvMode): void {
    this.mode.set(m);
  }

  onSlideT(event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(v)) this.t.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  private mapX(v: number): number {
    return 24 + ((v + 1) / 5.5) * 262;
  }

  private mapTopY(v: number): number {
    return 84 - (v / 1.15) * 62;
  }
}
