import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FourierWave, simulateFourier } from './fourier-model';

@Component({
  selector: 'app-fourier-sim',
  templateUrl: './fourier-sim.html',
  styleUrl: './fourier-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fourier-sim' },
})
export class FourierSimComponent {
  readonly wave = signal<FourierWave>('square');
  readonly maxN = signal(5);

  readonly sim = computed(() => simulateFourier(this.wave(), this.maxN(), 220));

  readonly idealPathD = computed(() =>
    this.sim()
      .samples.map((s, i) => `${i ? 'L' : 'M'}${this.tx(s.t).toFixed(1)},${this.yy(s.ideal).toFixed(1)}`)
      .join(' ')
  );

  readonly approxPathD = computed(() =>
    this.sim()
      .samples.map((s, i) => `${i ? 'L' : 'M'}${this.tx(s.t).toFixed(1)},${this.yy(s.approx).toFixed(1)}`)
      .join(' ')
  );

  readonly spectrumBars = computed(() => {
    const list = this.sim().harmonics.slice(0, 15);
    const maxAmp = Math.max(0.2, ...list.map((h) => h.amp));
    const slotW = 240 / list.length;
    return list.map((h, i) => {
      const barH = (h.amp / maxAmp) * 56;
      return {
        n: h.n,
        x: 40 + i * slotW + slotW * 0.18,
        w: Math.max(4, slotW * 0.64),
        y: 84 - barH,
        h: barH,
        cx: 40 + i * slotW + slotW * 0.5,
      };
    });
  });

  readonly gibbsPct = computed(() => {
    if (this.wave() !== 'square' && this.wave() !== 'sawtooth') return null;
    return Math.max(0, ((this.sim().metrics.peakApprox - 1) / 2) * 100);
  });

  setWave(w: FourierWave): void {
    this.wave.set(w);
  }

  onSlideN(event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(v)) this.maxN.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  private tx(t: number): number {
    return 36 + ((t + Math.PI) / (2 * Math.PI)) * 248;
  }

  private yy(y: number): number {
    const clamped = Math.max(-1.4, Math.min(1.4, y));
    return 94 - (clamped / 1.4) * 72;
  }
}
