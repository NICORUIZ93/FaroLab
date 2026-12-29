import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { analyzeMatrix2D } from './matriz-2d-model';

@Component({
  selector: 'app-matriz-2d-sim',
  templateUrl: './matriz-2d-sim.html',
  styleUrl: './matriz-2d-sim.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'matriz-2d-sim' },
})
export class Matriz2dSimComponent {
  readonly a = signal(1.5);
  readonly b = signal(0.6);
  readonly c = signal(0.2);
  readonly d = signal(1.0);

  readonly analysis = computed(() =>
    analyzeMatrix2D({ a: this.a(), b: this.b(), c: this.c(), d: this.d() })
  );

  /** Transformed grid lines in [-2..2] */
  readonly gridLines = computed(() => {
    const m = { a: this.a(), b: this.b(), c: this.c(), d: this.d() };
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let k = -2; k <= 2; k++) {
      // Horizontal line y = k, x in [-2.5, 2.5]
      const h1 = this.mapPt(m.a * -2.5 + m.b * k, m.c * -2.5 + m.d * k);
      const h2 = this.mapPt(m.a * 2.5 + m.b * k, m.c * 2.5 + m.d * k);
      lines.push({ x1: h1.x, y1: h1.y, x2: h2.x, y2: h2.y });
      // Vertical line x = k, y in [-2.5, 2.5]
      const v1 = this.mapPt(m.a * k + m.b * -2.5, m.c * k + m.d * -2.5);
      const v2 = this.mapPt(m.a * k + m.b * 2.5, m.c * k + m.d * 2.5);
      lines.push({ x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y });
    }
    return lines;
  });

  readonly unitSquarePoints = computed(() => {
    const o = this.mapPt(0, 0);
    const e1 = this.mapPt(this.a(), this.c());
    const sum = this.mapPt(this.a() + this.b(), this.c() + this.d());
    const e2 = this.mapPt(this.b(), this.d());
    return `${o.x},${o.y} ${e1.x},${e1.y} ${sum.x},${sum.y} ${e2.x},${e2.y}`;
  });

  readonly e1Tip = computed(() => this.mapPt(this.a(), this.c()));
  readonly e2Tip = computed(() => this.mapPt(this.b(), this.d()));

  readonly eigenLines = computed(() =>
    this.analysis().eigen.vectors.map((v) => {
      const p1 = this.mapPt(-3 * v.x, -3 * v.y);
      const p2 = this.mapPt(3 * v.x, 3 * v.y);
      return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
    })
  );

  preset(kind: 'id' | 'shear' | 'rot' | 'scale' | 'singular'): void {
    if (kind === 'id') { this.a.set(1); this.b.set(0); this.c.set(0); this.d.set(1); }
    else if (kind === 'shear') { this.a.set(1); this.b.set(1); this.c.set(0); this.d.set(1); }
    else if (kind === 'rot') { this.a.set(0.7); this.b.set(-0.7); this.c.set(0.7); this.d.set(0.7); }
    else if (kind === 'scale') { this.a.set(1.8); this.b.set(0); this.c.set(0); this.d.set(0.6); }
    else { this.a.set(1.2); this.b.set(1.8); this.c.set(0.6); this.d.set(0.9); }
  }

  onSlide(which: 'a' | 'b' | 'c' | 'd', event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(v)) return;
    if (which === 'a') this.a.set(v);
    else if (which === 'b') this.b.set(v);
    else if (which === 'c') this.c.set(v);
    else this.d.set(v);
  }

  fmt(n: number, dec = 2): string {
    return n.toFixed(dec).replace('.', ',');
  }

  eigenText(): string {
    const e = this.analysis().eigen;
    if (e.isComplex) {
      return `${this.fmt(e.l1Re, 2)} ± ${this.fmt(Math.abs(e.l1Im), 2)}i`;
    }
    return `${this.fmt(e.l1Re, 2)} , ${this.fmt(e.l2Re, 2)}`;
  }

  private mapPt(x: number, y: number): { x: number; y: number } {
    // Center (140, 120), 34 px per unit
    return { x: 140 + x * 34, y: 120 - y * 34 };
  }
}
