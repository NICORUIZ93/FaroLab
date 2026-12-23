import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { TRACKS, findTrack } from '../course-data';
import { certVerificationCode } from '../cert-code';

type Status = 'idle' | 'ok' | 'mismatch' | 'unknown-course';

@Component({
  selector: 'app-verify-page',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './verify-page.html',
  styleUrl: './verify-page.scss',
})
export class VerifyPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly tracks = [...TRACKS].sort((a, b) => a.name.localeCompare(b.name));

  private readonly qp = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });

  readonly trackId = signal('');
  readonly name = signal('');
  readonly date = signal('');
  readonly code = signal('');

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    if (q.get('c')) this.trackId.set(q.get('c')!);
    if (q.get('n')) this.name.set(q.get('n')!);
    if (q.get('d')) this.date.set(q.get('d')!);
    if (q.get('code')) this.code.set(q.get('code')!);
  }

  readonly expected = computed(() => {
    const t = findTrack(this.trackId());
    if (!t || !this.name().trim() || !this.date()) return '';
    return certVerificationCode(t.id, this.name(), t.modules.length, this.date());
  });

  readonly status = computed<Status>(() => {
    if (!this.trackId() || !this.name().trim() || !this.date() || !this.code().trim()) return 'idle';
    if (!findTrack(this.trackId())) return 'unknown-course';
    return this.expected().toUpperCase() === this.code().trim().toUpperCase() ? 'ok' : 'mismatch';
  });

  readonly courseName = computed(() => findTrack(this.trackId())?.name ?? '');
  readonly dateLabel = computed(() => {
    const d = this.date();
    if (!d) return '';
    const parsed = new Date(d + 'T00:00:00');
    return isNaN(parsed.getTime()) ? d : parsed.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  });
}
