import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { simulateEmCharges } from './campos-em-model';

@Component({
  selector: 'app-campos-em-sim',
  templateUrl: './campos-em-sim.html',
  styleUrl: './campos-em-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'campos-em-sim' },
})
export class CamposEmSimComponent {
  readonly q1 = signal(3);
  readonly q2 = signal(-3);
  readonly d = signal(2.0);

  readonly sim = computed(() =>
    simulateEmCharges({ q1Uc: this.q1(), q2Uc: this.q2(), dMeters: this.d() })
  );

  readonly svgArrows = computed(() =>
    this.sim().arrows.map((a) => {
      const p = this.mapPt(a.x, a.y);
      const len = 13;
      const x2 = p.x + a.ux * len;
      const y2 = p.y - a.uy * len;
      const intensity = Math.min(1, Math.log10(1 + a.mag / 4000) / 2.2);
      const color = intensity > 0.65 ? '#f59e0b' : intensity > 0.35 ? '#38bdf8' : '#64748b';
      return { x1: p.x, y1: p.y, x2, y2, color };
    })
  );

  readonly q1Pos = computed(() => this.mapPt(this.sim().x1, 0));
  readonly q2Pos = computed(() => this.mapPt(this.sim().x2, 0));
  readonly nullPos = computed(() => {
    const nx = this.sim().nullPointX;
    if (nx === null || Math.abs(nx) > 2.8) return null;
    return this.mapPt(nx, 0);
  });

  preset(kind: 'dipole' | 'same' | 'asym'): void {
    if (kind === 'dipole') { this.q1.set(3); this.q2.set(-3); this.d.set(2.0); }
    else if (kind === 'same') { this.q1.set(3); this.q2.set(3); this.d.set(2.0); }
    else { this.q1.set(4); this.q2.set(-1); this.d.set(1.6); }
  }

  onSlide(which: 'q1' | 'q2' | 'd', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'q1') this.q1.set(v);
    else if (which === 'q2') this.q2.set(v);
    else this.d.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  private mapPt(x: number, y: number): { x: number; y: number } {
    // x in [-3, 3] -> [16, 284], y in [-1.9, 1.9] -> [196, 20]
    return { x: 150 + x * 44, y: 108 - y * 44 };
  }
}
