import { Component, computed, inject } from '@angular/core';
import { CuentaService } from './cuenta.service';

/** Botón de la barra superior: entrar, ver si el avance está guardado y volver a conectar cuando vence. */
@Component({
  selector: 'app-boton-cuenta',
  template: `
    @if (cuenta.disponible) {
      <button type="button" class="cuenta" [class.atento]="atento()" [disabled]="cuenta.estado() === 'entrando'"
        [title]="detalle()" [attr.aria-label]="detalle()" (click)="cuenta.entrar()">{{ texto() }}</button>
      <span class="solo-lector" role="status" aria-live="polite">{{ cuenta.mensaje() }}</span>
    }`,
  styles: `
    :host { display: contents; }
    .cuenta { flex: none; min-height: 40px; padding: 0 14px; border: 1px solid var(--line, #cbd5e1); border-radius: 10px; background: transparent; color: inherit; font-family: inherit; font-size: 14px; font-weight: 500; line-height: 1.2; white-space: nowrap; cursor: pointer; }
    .cuenta:hover:not(:disabled) { border-color: currentColor; }
    .cuenta:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .cuenta.atento { border-color: currentColor; font-weight: 700; }
    @media (max-width: 640px) { .cuenta { min-height: 36px; padding: 0 9px; font-size: 13px; } }
    .solo-lector { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
})
export class BotonCuentaComponent {
  readonly cuenta = inject(CuentaService);
  readonly atento = computed(() => ['vencida', 'error'].includes(this.cuenta.estado()));
  readonly texto = computed(() => ({
    fuera: 'Entrar', entrando: 'Entrando…', guardando: 'Guardando…', guardado: 'Guardado',
    pendiente: 'Guardando…', vencida: 'Conectar', 'sin-conexion': 'Sin conexión', error: 'Reintentar',
  })[this.cuenta.estado()]);
  readonly detalle = computed(() => {
    const quien = this.cuenta.correo();
    switch (this.cuenta.estado()) {
      case 'fuera': return 'Entrar con Google para guardar tu avance';
      case 'vencida': return `Conectar otra vez ${quien} para seguir guardando tu avance`;
      case 'error': return this.cuenta.mensaje() || 'No se pudo guardar. Reintentar';
      case 'sin-conexion': return 'Sin conexión: tu avance está en este navegador y se subirá después';
      default: return `Tu avance se guarda en la cuenta ${quien}`;
    }
  });
}
