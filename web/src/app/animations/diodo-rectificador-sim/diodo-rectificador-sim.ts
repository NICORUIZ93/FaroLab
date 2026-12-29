import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RectifierTopology, simulateRectifier } from './diodo-rectificador-model';

@Component({
  selector: 'app-diodo-rectificador-sim',
  templateUrl: './diodo-rectificador-sim.html',
  styleUrl: './diodo-rectificador-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'diodo-rectificador-sim' },
})
export class DiodoRectificadorSimComponent {
  readonly topology = signal<RectifierTopology>('puente');
  readonly vRms = signal(12);
  readonly capUf = signal(1000);
  readonly loadMa = signal(200);

  readonly sim = computed(() =>
    simulateRectifier({
      topology: this.topology(),
      vRms: this.vRms(),
      capUf: this.capUf(),
      loadMa: this.loadMa(),
    })
  );

  // SVG plot: x in [30, 286], y in [0, vMaxAxis] -> [166, 22]
  readonly rectPath = computed(() => this.buildPath('vRect'));
  readonly outPath = computed(() => this.buildPath('vOut'));

  readonly dcLineY = computed(() => {
    const s = this.sim();
    return 166 - (s.vDc / s.vMaxAxis) * 144;
  });

  setTopology(t: RectifierTopology): void {
    this.topology.set(t);
  }

  preset(kind: 'taller' | 'unfiltered' | 'half'): void {
    this.vRms.set(12);
    this.loadMa.set(200);
    if (kind === 'taller') {
      this.topology.set('puente');
      this.capUf.set(1000);
    } else if (kind === 'unfiltered') {
      this.topology.set('puente');
      this.capUf.set(0);
    } else {
      this.topology.set('media');
      this.capUf.set(1000);
    }
  }

  onSlide(which: 'vRms' | 'capUf' | 'loadMa', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'vRms') this.vRms.set(v);
    else if (which === 'capUf') this.capUf.set(v);
    else this.loadMa.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  private buildPath(key: 'vRect' | 'vOut'): string {
    const s = this.sim();
    const tMax = s.samples[s.samples.length - 1]?.tMs || 33.33;
    return s.samples
      .map((pt, i) => {
        const x = 30 + (pt.tMs / tMax) * 256;
        const y = 166 - (pt[key] / s.vMaxAxis) * 144;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }
}
