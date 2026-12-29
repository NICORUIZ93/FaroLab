import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { simulatePidStep } from './pid-model';

@Component({
  selector: 'app-pid-sim',
  templateUrl: './pid-sim.html',
  styleUrl: './pid-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pid-sim' },
})
export class PidSimComponent {
  readonly kp = signal(4);
  readonly ki = signal(2);
  readonly kd = signal(2);

  readonly sim = computed(() => simulatePidStep({ kp: this.kp(), ki: this.ki(), kd: this.kd() }, 10));

  readonly pathD = computed(() => {
    const pts = this.sim().samples;
    return pts.map((pt, i) => `${i ? 'L' : 'M'}${this.tx(pt.t).toFixed(1)},${this.yy(pt.y).toFixed(1)}`).join(' ');
  });

  readonly refY = computed(() => this.yy(1));
  /** Banda de ±2 % alrededor del valor final (con solo P no es 1). */
  readonly bandTopY = computed(() => this.yy((this.sim().metrics.finalValue ?? 1) * 1.02));
  readonly bandBotY = computed(() => this.yy((this.sim().metrics.finalValue ?? 1) * 0.98));

  readonly peakPoint = computed(() => {
    const m = this.sim().metrics;
    return { x: this.tx(m.peakT), y: this.yy(m.peakY) };
  });

  preset(kind: 'p' | 'pi' | 'pid' | 'osc'): void {
    if (kind === 'p') { this.kp.set(3); this.ki.set(0); this.kd.set(0); }
    else if (kind === 'pi') { this.kp.set(3); this.ki.set(2); this.kd.set(0); }
    else if (kind === 'pid') { this.kp.set(6); this.ki.set(3); this.kd.set(3); }
    else { this.kp.set(10); this.ki.set(6); this.kd.set(0.3); }
  }

  onSlide(which: 'kp' | 'ki' | 'kd', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'kp') this.kp.set(v);
    else if (which === 'ki') this.ki.set(v);
    else this.kd.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  /** t ∈ [0, 10] -> X ∈ [36, 284] */
  private tx(t: number): number {
    return 36 + (t / 10) * 248;
  }

  /** y ∈ [0, 1.8] -> Y ∈ [184, 24] */
  private yy(y: number): number {
    const clamped = Math.max(-0.1, Math.min(1.85, y));
    return 184 - (clamped / 1.8) * 160;
  }
}
