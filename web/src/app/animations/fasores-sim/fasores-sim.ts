import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { simulatePhasors } from './fasores-model';

@Component({
  selector: 'app-fasores-sim',
  templateUrl: './fasores-sim.html',
  styleUrl: './fasores-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fasores-sim' },
})
export class FasoresSimComponent {
  readonly a1 = signal(3);
  readonly phi1 = signal(0);
  readonly a2 = signal(4);
  readonly phi2 = signal(90);

  readonly sim = computed(() =>
    simulatePhasors({
      a1: this.a1(),
      phi1Deg: this.phi1(),
      a2: this.a2(),
      phi2Deg: this.phi2(),
    })
  );

  // Phasor diagram center (75, 75), radius 56
  readonly vec1 = computed(() => this.mapPhasor(this.sim().v1.re, this.sim().v1.im));
  readonly vec2 = computed(() => this.mapPhasor(this.sim().v2.re, this.sim().v2.im));
  readonly vecSum = computed(() => this.mapPhasor(this.sim().sum.re, this.sim().sum.im));

  // Time-domain plot: x in [12, 182], y center 75, half-height 54
  readonly path1 = computed(() => this.buildWavePath('v1'));
  readonly path2 = computed(() => this.buildWavePath('v2'));
  readonly pathSum = computed(() => this.buildWavePath('vs'));

  preset(kind: 'quad' | 'inphase' | 'anti' | 'taller'): void {
    if (kind === 'quad') {
      this.a1.set(3); this.phi1.set(0); this.a2.set(4); this.phi2.set(90);
    } else if (kind === 'inphase') {
      this.a1.set(5); this.phi1.set(0); this.a2.set(5); this.phi2.set(0);
    } else if (kind === 'anti') {
      this.a1.set(5); this.phi1.set(0); this.a2.set(5); this.phi2.set(180);
    } else {
      this.a1.set(3); this.phi1.set(0); this.a2.set(4); this.phi2.set(-90);
    }
  }

  onSlide(which: 'a1' | 'phi1' | 'a2' | 'phi2', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'a1') this.a1.set(v);
    else if (which === 'phi1') this.phi1.set(v);
    else if (which === 'a2') this.a2.set(v);
    else this.phi2.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  fmtRect(re: number, im: number): string {
    const sign = im >= 0 ? ' + ' : ' − ';
    return `${this.fmt(re, 2)}${sign}${this.fmt(Math.abs(im), 2)}j`;
  }

  private mapPhasor(re: number, im: number): { x: number; y: number } {
    const scale = 54 / Math.max(1, this.sim().maxAmp);
    return { x: 75 + re * scale, y: 75 - im * scale };
  }

  private buildWavePath(key: 'v1' | 'v2' | 'vs'): string {
    const s = this.sim();
    const scale = 52 / Math.max(1, s.maxAmp);
    return s.wave
      .map((pt, i) => {
        const x = 12 + (pt.thetaDeg / 360) * 170;
        const y = 75 - pt[key] * scale;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }
}
