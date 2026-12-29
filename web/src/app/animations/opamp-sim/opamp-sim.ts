import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { OpAmpMode, evaluateOpAmp, transferCurve } from './opamp-model';

@Component({
  selector: 'app-opamp-sim',
  templateUrl: './opamp-sim.html',
  styleUrl: './opamp-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'opamp-sim' },
})
export class OpAmpSimComponent {
  readonly mode = signal<OpAmpMode>('inversor');
  readonly r1 = signal(2);
  readonly rf = signal(10);
  readonly vi = signal(1.5);
  readonly vsat = signal(12);

  readonly params = computed(() => ({
    mode: this.mode(),
    r1KOhm: this.r1(),
    rfKOhm: this.rf(),
    vi: this.vi(),
    vsat: this.vsat(),
  }));

  readonly result = computed(() => evaluateOpAmp(this.params()));

  readonly curvePath = computed(() => {
    const pts = transferCurve(this.params(), 80);
    return pts.map((pt, i) => `${i ? 'L' : 'M'}${this.px(pt.vi).toFixed(1)},${this.py(pt.vo).toFixed(1)}`).join(' ');
  });

  readonly opPoint = computed(() => ({
    x: this.px(this.vi()),
    y: this.py(this.result().vOut),
  }));

  readonly railPosY = computed(() => this.py(this.vsat()));
  readonly railNegY = computed(() => this.py(-this.vsat()));

  readonly formulaText = computed(() => {
    const m = this.mode();
    if (m === 'inversor') return `Vo = −(Rf / R1) · Vi = ${this.fmt(this.result().gain)} · ${this.fmt(this.vi())} V`;
    if (m === 'no-inversor') return `Vo = (1 + Rf / R1) · Vi = ${this.fmt(this.result().gain)} · ${this.fmt(this.vi())} V`;
    return `Vo = Vi = ${this.fmt(this.vi())} V (buffer unitario)`;
  });

  setMode(m: OpAmpMode): void {
    this.mode.set(m);
  }

  onNumber(sig: 'r1' | 'rf' | 'vi' | 'vsat', event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(val)) return;
    if (sig === 'r1') this.r1.set(val);
    else if (sig === 'rf') this.rf.set(val);
    else if (sig === 'vi') this.vi.set(val);
    else this.vsat.set(val);
  }

  fmt(n: number): string {
    return n.toFixed(2).replace('.', ',');
  }

  /** Mapeo Vi ∈ [-5, 5] -> X ∈ [36, 264] */
  private px(vi: number): number {
    return 36 + ((vi + 5) / 10) * 228;
  }

  /** Mapeo Vo ∈ [-16, 16] -> Y ∈ [184, 24] */
  private py(vo: number): number {
    const clamped = Math.max(-16, Math.min(16, vo));
    return 184 - ((clamped + 16) / 32) * 160;
  }
}
