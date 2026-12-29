import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ConverterTopology, simulateConverter } from './buck-boost-model';

@Component({
  selector: 'app-buck-boost-sim',
  templateUrl: './buck-boost-sim.html',
  styleUrl: './buck-boost-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'buck-boost-sim' },
})
export class BuckBoostSimComponent {
  readonly topology = signal<ConverterTopology>('buck');
  readonly vin = signal(24);
  readonly duty = signal(0.5);
  readonly inductanceUh = signal(100);
  readonly loadOhm = signal(10);
  readonly freqKhz = signal(50);

  readonly sim = computed(() =>
    simulateConverter({
      topology: this.topology(),
      vin: this.vin(),
      duty: this.duty(),
      inductanceUh: this.inductanceUh(),
      loadOhm: this.loadOhm(),
      freqKhz: this.freqKhz(),
    })
  );

  readonly yMax = computed(() => Math.max(2, this.sim().iLmax * 1.25));

  readonly pathD = computed(() =>
    this.sim()
      .samples.map((s, i) => `${i ? 'L' : 'M'}${this.tx(s.tau).toFixed(1)},${this.yi(s.iL).toFixed(1)}`)
      .join(' ')
  );

  readonly avgY = computed(() => this.yi(this.sim().iLavg));
  readonly onWidthPx = computed(() => this.duty() * 124);

  setTopology(t: ConverterTopology): void {
    this.topology.set(t);
  }

  onSlide(which: 'vin' | 'duty' | 'L' | 'R' | 'f', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'vin') this.vin.set(v);
    else if (which === 'duty') this.duty.set(v);
    else if (which === 'L') this.inductanceUh.set(v);
    else if (which === 'R') this.loadOhm.set(v);
    else this.freqKhz.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  private tx(tau: number): number {
    return 36 + (tau / 2) * 248;
  }

  private yi(iL: number): number {
    const clamped = Math.max(0, Math.min(this.yMax(), iL));
    return 184 - (clamped / this.yMax()) * 156;
  }
}
