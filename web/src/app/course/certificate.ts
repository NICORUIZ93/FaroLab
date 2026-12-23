import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { findTrack } from '../course-data';
import { ProgressService } from '../progress.service';
import { certVerificationCode } from '../cert-code';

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
    return certVerificationCode(t.id, this.name(), t.modules.length, this.issueDate());
  });

  /** Enlace a la página de verificación con los datos precargados. */
  readonly verifyPath = computed(() => {
    const t = this.track();
    if (!t) return '/verificar';
    const p = new URLSearchParams({
      c: t.id, n: this.name().trim(), d: this.issueDate(), code: this.verificationCode(),
    });
    return `/verificar?${p.toString()}`;
  });

  readonly displayName = computed(() => this.name().trim() || 'Nombre del estudiante');
  readonly busy = signal(false);

  /** URL de "Añadir al perfil" de LinkedIn con la credencial precargada. */
  readonly linkedInUrl = computed(() => {
    const t = this.track();
    if (!t) return '';
    const [year, month] = (this.issueDate() || '').split('-');
    const params = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: `${t.name} — FaroLab`,
      organizationName: 'FaroLab',
      issueYear: year ?? '',
      issueMonth: String(Number(month ?? 0)),
      certId: this.verificationCode(),
      certUrl: `https://d4jurya40mi1o.cloudfront.net${this.verifyPath()}`,
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
  });

  async downloadImage(): Promise<void> {
    if (!this.isComplete() || this.busy()) return;
    const el = document.querySelector('.certificate') as HTMLElement | null;
    if (!el) return;
    this.busy.set(true);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(el, { pixelRatio: 2, backgroundColor: '#ffffff' });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `Certificado-FaroLab-${this.track()?.id ?? 'curso'}.png`;
      a.click();
    } catch {
      /* si falla la rasterización, el usuario siempre tiene Imprimir/PDF */
    } finally {
      this.busy.set(false);
    }
  }

  openLinkedIn(): void {
    if (!this.isComplete()) return;
    const url = this.linkedInUrl();
    if (url && typeof window !== 'undefined') window.open(url, '_blank', 'noopener,noreferrer');
  }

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
