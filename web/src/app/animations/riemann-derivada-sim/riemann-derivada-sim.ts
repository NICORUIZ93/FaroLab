import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  CALC_FUNCTIONS,
  CalcFnId,
  RiemannRule,
  computeRiemann,
  computeSecant,
} from './riemann-derivada-model';

@Component({
  selector: 'app-riemann-derivada-sim',
  templateUrl: './riemann-derivada-sim.html',
  styleUrl: './riemann-derivada-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'riemann-derivada-sim' },
})
export class RiemannDerivadaSimComponent {
  readonly mode = signal<'riemann' | 'secant'>('riemann');
  readonly fnId = signal<CalcFnId>('quad');
  readonly n = signal(8);
  readonly rule = signal<RiemannRule>('mid');
  readonly x0Frac = signal(0.45);
  readonly h = signal(0.7);

  readonly spec = computed(() => CALC_FUNCTIONS[this.fnId()]);
  readonly riemann = computed(() => computeRiemann(this.fnId(), this.n(), this.rule()));
  readonly secant = computed(() => computeSecant(this.fnId(), this.x0Frac(), this.h()));

  readonly curvePathD = computed(() => {
    const sp = this.spec();
    const pts: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = sp.a + (i / 80) * (sp.b - sp.a);
      pts.push(`${i ? 'L' : 'M'}${this.tx(x).toFixed(1)},${this.ty(sp.f(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  });

  readonly svgRects = computed(() =>
    this.riemann().rects.map((r) => {
      const x = this.tx(r.x0);
      const x2 = this.tx(r.x0 + r.width);
      const yTop = this.ty(r.height);
      return { x, y: yTop, w: Math.max(1, x2 - x), h: Math.max(0, 184 - yTop) };
    })
  );

  readonly secantLine = computed(() => {
    const sp = this.spec();
    const s = this.secant();
    const xA = sp.a;
    const xB = sp.b;
    const yA = s.y0 + s.secantSlope * (xA - s.x0);
    const yB = s.y0 + s.secantSlope * (xB - s.x0);
    return { x1: this.tx(xA), y1: this.ty(yA), x2: this.tx(xB), y2: this.ty(yB) };
  });

  readonly tangentLine = computed(() => {
    const sp = this.spec();
    const s = this.secant();
    const xA = sp.a;
    const xB = sp.b;
    const yA = s.y0 + s.exactSlope * (xA - s.x0);
    const yB = s.y0 + s.exactSlope * (xB - s.x0);
    return { x1: this.tx(xA), y1: this.ty(yA), x2: this.tx(xB), y2: this.ty(yB) };
  });

  readonly p0 = computed(() => ({ x: this.tx(this.secant().x0), y: this.ty(this.secant().y0) }));
  readonly p1 = computed(() => ({ x: this.tx(this.secant().x0 + this.secant().h), y: this.ty(this.secant().y1) }));

  onSlide(which: 'n' | 'x0' | 'h', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'n') this.n.set(v);
    else if (which === 'x0') this.x0Frac.set(v);
    else this.h.set(v);
  }

  fmt(num: number, dec = 3): string {
    return num.toFixed(dec).replace('.', ',');
  }

  private tx(x: number): number {
    const sp = this.spec();
    return 36 + ((x - sp.a) / (sp.b - sp.a)) * 248;
  }

  private ty(y: number): number {
    const sp = this.spec();
    const clamped = Math.max(-0.4, Math.min(sp.yMax * 1.15, y));
    return 184 - (clamped / sp.yMax) * 156;
  }
}
