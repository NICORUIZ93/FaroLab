import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RootLocusPlant, simulateRootLocus } from './lugar-raices-model';

@Component({
  selector: 'app-lugar-raices-sim',
  templateUrl: './lugar-raices-sim.html',
  styleUrl: './lugar-raices-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'lugar-raices-sim' },
})
export class LugarRaicesSimComponent {
  readonly abs = Math.abs;
  readonly plant = signal<RootLocusPlant>('3polos');
  readonly k = signal(12);

  readonly sim = computed(() => simulateRootLocus(this.plant(), this.k()));

  // SVG s-plane: Re in [-7, +2] -> x in [24, 286], Im in [-5, +5] -> y in [178, 22]
  toX(re: number): number {
    const clamped = Math.max(-7, Math.min(2, re));
    return 24 + ((clamped + 7) / 9) * 262;
  }

  toY(im: number): number {
    const clamped = Math.max(-5, Math.min(5, im));
    return 100 - (clamped / 5) * 78;
  }

  readonly locusDots = computed(() => {
    const p = this.plant();
    const pts: Array<{ x: number; y: number }> = [];
    for (let kv = 0.5; kv <= 80; kv += 1.5) {
      const res = simulateRootLocus(p, kv);
      for (const pole of res.poles) {
        if (pole.re >= -7 && pole.re <= 2 && Math.abs(pole.im) <= 5) {
          pts.push({ x: this.toX(pole.re), y: this.toY(pole.im) });
        }
      }
    }
    return pts;
  });

  readonly plantLabel = computed(() => {
    const p = this.plant();
    if (p === '2polos') return 'G(s) = K / [s(s+4)]';
    if (p === 'cero') return 'G(s) = K(s+3) / [s(s+1)(s+4)]';
    return 'G(s) = K / [s(s+2)(s+4)]';
  });

  preset(plant: RootLocusPlant, kVal: number): void {
    this.plant.set(plant);
    this.k.set(kVal);
  }

  onKSlide(event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(v)) this.k.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }
}
