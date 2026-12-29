import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RlcOutputMode, analyzeRlc, bodeSweep, evalRlcAtFreq } from './rlc-bode-model';

@Component({
  selector: 'app-rlc-bode-sim',
  templateUrl: './rlc-bode-sim.html',
  styleUrl: './rlc-bode-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'rlc-bode-sim' },
})
export class RlcBodeSimComponent {
  readonly mode = signal<RlcOutputMode>('vr-bandpass');
  readonly rOhm = signal(10);
  readonly lMh = signal(10);
  readonly cUf = signal(10);

  readonly params = computed(() => ({
    mode: this.mode(),
    rOhm: this.rOhm(),
    lMh: this.lMh(),
    cUf: this.cUf(),
  }));

  readonly summary = computed(() => analyzeRlc(this.params()));

  readonly sweep = computed(() => bodeSweep(this.params(), 90));

  readonly magPath = computed(() => {
    const pts = this.sweep();
    const { f0Hz } = this.summary();
    const lMin = Math.log10(f0Hz / 20);
    const lMax = Math.log10(f0Hz * 20);
    return pts.map((pt, i) => {
      const x = 40 + ((Math.log10(pt.freqHz) - lMin) / (lMax - lMin)) * 240;
      const y = this.dbToY(pt.magDb);
      return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  });

  readonly resPoint = computed(() => {
    const p = this.params();
    const { f0Hz } = this.summary();
    const atF0 = evalRlcAtFreq(p, f0Hz);
    return { x: 160, y: this.dbToY(atF0.magDb), db: atF0.magDb };
  });

  readonly zeroDbY = computed(() => this.dbToY(0));
  readonly minus3DbY = computed(() => this.dbToY(-3));

  setMode(m: RlcOutputMode): void {
    this.mode.set(m);
  }

  onSlide(which: 'r' | 'l' | 'c', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'r') this.rOhm.set(v);
    else if (which === 'l') this.lMh.set(v);
    else this.cUf.set(v);
  }

  fmt(n: number, dec = 1): string {
    return n.toFixed(dec).replace('.', ',');
  }

  /** Tope de la escala: +25 dB, o más si el pico de resonancia lo supera. */
  private readonly topDb = computed(() =>
    Math.max(25, Math.ceil((Math.max(...this.sweep().map((pt) => pt.magDb)) + 3) / 10) * 10),
  );

  /** Mapeo dB ∈ [-40, tope] -> Y ∈ [184, 24] */
  private dbToY(db: number): number {
    const clamped = Math.max(-40, Math.min(this.topDb(), db));
    return 184 - ((clamped + 40) / (this.topDb() + 40)) * 160;
  }
}
