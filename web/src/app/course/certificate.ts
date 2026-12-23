import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { findTrack } from '../course-data';
import { ProgressService } from '../progress.service';

const NAME_KEY = 'farolab-student-name';
const CERT_DATE_PREFIX = 'farolab-cert-date-';

@Component({
  selector: 'app-certificate',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './certificate.html',
  styleUrl: './certificate.scss',
})
export class CertificateComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly progress = inject(ProgressService);

  readonly trackId = toSignal(
    this.route.paramMap.pipe(map(p => p.get('trackId') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('trackId') ?? '' },
  );
  readonly track = computed(() => findTrack(this.trackId()));

  readonly name = signal<string>(this.loadName());
  readonly percent = computed(() => {
    const t = this.track();
    return t ? this.progress.percentComplete(t.id, t.modules.length) : 0;
  });
  readonly isComplete = computed(() => this.percent() === 100);

  /** Rango de niveles que abarca el curso, p. ej. "de Fundamentos a Experto". */
  readonly levelSpan = computed(() => {
    const order = ['Fundamentos', 'Aplicación', 'Integración', 'Experto'] as const;
    const mods = this.track()?.modules ?? [];
    if (!mods.length) return '';
    const present = order.filter(l => mods.some(m => m.level === l));
    const first = present[0], last = present[present.length - 1];
    return first === last ? first : `de ${first} a ${last}`;
  });

  readonly moduleCount = computed(() => this.track()?.modules.length ?? 0);
  readonly hours = computed(() => {
    const mods = this.track()?.modules ?? [];
    const total = mods.reduce((sum, m) => {
      const match = m.duration.match(/(\d+(?:[.,]\d+)?)/);
      return sum + (match ? Number(match[1].replace(',', '.')) : 0);
    }, 0);
    return Math.round(total);
  });

  readonly issueDate = computed(() => this.loadOrCreateDate(this.trackId(), this.isComplete()));
  readonly issueDateLabel = computed(() => {
    const d = this.issueDate();
    if (!d) return '';
    return new Date(d + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  });

  /** Código de verificación determinista: mismos datos ⇒ mismo código. */
  readonly verificationCode = computed(() => {
    const t = this.track();
    if (!t) return '';
    const seed = `${t.id}|${this.name().trim().toLowerCase()}|${t.modules.length}|${this.issueDate()}`;
    let h = 0;
    for (let i = 0; i < seed.length; i++) { h = (h * 31 + seed.charCodeAt(i)) | 0; }
    const base = Math.abs(h).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
    return `FARO-${t.id.slice(0, 3).toUpperCase()}-${base}`;
  });

  readonly displayName = computed(() => this.name().trim() || 'Nombre del estudiante');

  updateName(value: string): void {
    this.name.set(value);
    try { localStorage.setItem(NAME_KEY, value.trim()); } catch { /* sin almacenamiento */ }
  }

  print(): void {
    if (typeof window !== 'undefined') window.print();
  }

  private loadName(): string {
    try { return localStorage.getItem(NAME_KEY) ?? ''; } catch { return ''; }
  }

  /** Fija la fecha de emisión la primera vez que se completa; luego la reutiliza. */
  private loadOrCreateDate(trackId: string, complete: boolean): string {
    if (!trackId) return '';
    const key = CERT_DATE_PREFIX + trackId;
    try {
      const existing = localStorage.getItem(key);
      if (existing) return existing;
      if (!complete) return new Date().toISOString().slice(0, 10);
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem(key, today);
      return today;
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }
}
