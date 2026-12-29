import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ANIMATIONS } from './animations';

/** Página propia de una animación: /animaciones/:name (por ejemplo, /animaciones/carga-capacitor). */
@Component({
  selector: 'app-animation-page',
  imports: [NgComponentOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="main-content" class="animation-page" tabindex="-1">
      <nav class="nav-links" aria-label="Navegación del laboratorio">
        <a routerLink="/simuladores" class="back">← Simuladores</a>
        <a routerLink="/" class="back">Catálogo</a>
      </nav>
      @if (entry(); as e) {
        <h1 class="sr-only">{{ e.title }}</h1>
        <ng-container *ngComponentOutlet="e.component; inputs: e.inputs ?? {}" />
      } @else {
        <h1>Esta animación no existe</h1>
        <p>Revisa la dirección.</p>
      }
    </main>
  `,
  styles: [`
    .animation-page { min-height: 100vh; padding: 16px; color: var(--text); }
    .nav-links { display: flex; gap: 16px; flex-wrap: wrap; }
    .back { display: inline-block; margin-bottom: 4px; color: var(--accent); font: 600 14px/1.4 system-ui, sans-serif; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  `],
})
export class AnimationPageComponent {
  readonly name = toSignal(inject(ActivatedRoute).paramMap.pipe(map(p => p.get('name') ?? '')), { initialValue: '' });
  readonly entry = computed(() => ANIMATIONS[this.name()] ?? null);
}
