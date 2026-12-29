import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { simulateBjt } from './bjt-recta-carga-model';

@Component({
  selector: 'app-bjt-recta-carga-sim',
  templateUrl: './bjt-recta-carga-sim.html',
  styleUrl: './bjt-recta-carga-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'bjt-recta-carga-sim' },
})
export class BjtRectaCargaSimComponent {
  readonly vcc = signal(12);
  readonly rc = signal(1.0);
  readonly ib = signal(60);
  readonly beta = signal(100);

  readonly sim = computed(() =>
    simulateBjt({
      vcc: this.vcc(),
      rc: this.rc(),
      ib: this.ib(),
      beta: this.beta(),
    })
  );

  // SVG plot area: x in [42, 286] (Vce: 0..24V), y in [26, 168] (Ic: 0..icAxisMax)
  readonly vAxisMax = computed(() => Math.max(12, Math.ceil(this.vcc() / 4) * 4));
  readonly iAxisMax = computed(() => Math.max(12, Math.ceil(this.sim().icMaxMa / 4) * 4));

  readonly loadLine = computed(() => {
    const s = this.sim();
    const x1 = 42;
    const y1 = 168 - (s.icMaxMa / this.iAxisMax()) * 138;
    const x2 = 42 + (this.vcc() / this.vAxisMax()) * 244;
    const y2 = 168;
    return { x1, y1, x2, y2 };
  });

  readonly qPoint = computed(() => {
    const s = this.sim();
    return {
      x: 42 + (s.vceV / this.vAxisMax()) * 244,
      y: 168 - (s.icMa / this.iAxisMax()) * 138,
    };
  });

  readonly familyCurves = computed(() => {
    const iMax = this.iAxisMax();
    const vMax = this.vAxisMax();
    const b = this.beta();
    return [20, 40, 60, 80].map((ibVal) => {
      const icFlat = (b * ibVal) / 1000;
      const clampedIc = Math.min(icFlat, iMax * 0.98);
      const yFlat = 168 - (clampedIc / iMax) * 138;
      const xKnee = 42 + (0.6 / vMax) * 244;
      const d = `M42,168 Q${(42 + (0.25 / vMax) * 244).toFixed(1)},${yFlat.toFixed(1)} ${xKnee.toFixed(1)},${yFlat.toFixed(1)} L286,${yFlat.toFixed(1)}`;
      return { ibVal, d, yFlat, visible: icFlat <= iMax * 1.05 };
    });
  });

  preset(kind: 'active' | 'sat' | 'cutoff' | 'drift'): void {
    this.vcc.set(12);
    this.rc.set(1.0);
    if (kind === 'active') {
      this.ib.set(60);
      this.beta.set(100);
    } else if (kind === 'sat') {
      this.ib.set(90);
      this.beta.set(180);
    } else if (kind === 'cutoff') {
      this.ib.set(0);
      this.beta.set(100);
    } else {
      this.ib.set(60);
      this.beta.set(220);
    }
  }

  onSlide(which: 'vcc' | 'rc' | 'ib' | 'beta', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'vcc') this.vcc.set(v);
    else if (which === 'rc') this.rc.set(v);
    else if (which === 'ib') this.ib.set(v);
    else this.beta.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }
}
