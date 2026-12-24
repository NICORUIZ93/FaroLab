import { CommonModule } from '@angular/common';
import { Component, computed, effect, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { ArrowLeft, LucideAngularModule, Menu, Moon, Search, Sun, X } from 'lucide-angular';
import { filter, map, startWith } from 'rxjs';
import { BotonCuentaComponent } from '../cuenta/boton-cuenta';
import { findTrack } from '../course-data';
import { CommandPaletteService } from '../command-palette.service';
import { ProgressService } from '../progress.service';
import { ThemeService } from '../theme.service';
import { BookModeService } from './book-mode.service';
import { LessonIndexComponent } from './lesson-index';
import { findOfficialLearningPath } from '../official-learning-paths';
import { OfflineLibraryService } from '../offline-library.service';

@Component({
  selector: 'app-course-shell',
  imports: [CommonModule, RouterLink, RouterOutlet, LucideAngularModule, LessonIndexComponent, BotonCuentaComponent],
  templateUrl: './course-shell.html',
  styleUrl: './course-shell.scss',
})
export class CourseShellComponent {
  readonly icons = { ArrowLeft, Menu, Search, X, Sun, Moon };
  readonly progressService = inject(ProgressService);
  readonly paletteService = inject(CommandPaletteService);
  readonly themeService = inject(ThemeService);
  readonly offline = inject(OfflineLibraryService);
  private readonly bookModeService = inject(BookModeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // Reactivo (no snapshot): Angular reutiliza esta instancia al navegar entre tracks hermanos
  // (ej. desde la paleta de comandos), así que el trackId debe seguir al ActivatedRoute.
  readonly trackId = toSignal(
    this.route.paramMap.pipe(map(params => params.get('trackId') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('trackId') ?? '' },
  );
  readonly track = computed(() => findTrack(this.trackId()));
  readonly officialPath = computed(() => findOfficialLearningPath(this.trackId()));
  readonly sidebarOpen = signal(false);
  readonly isOverview = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects.endsWith('/overview')),
      startWith(this.router.url.endsWith('/overview')),
    ),
    { initialValue: this.router.url.endsWith('/overview') },
  );
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );
  // La hoja del libro ocupa la pantalla: barra superior e índice se retiran
  // mientras se lee una página. Al salir del modo libro vuelven.
  readonly bookReading = computed(() => this.bookModeService.enabled()
    && /\/curso\/[^/?#]+\/\d+/.test(this.currentUrl())
    && !this.isOverview());
  private readonly openSidebarButton = viewChild<ElementRef<HTMLButtonElement>>('openSidebarButton');
  readonly percent = computed(() => {
    const track = this.track();
    return track ? this.progressService.percentComplete(track.id, track.modules.length) : 0;
  });

  constructor() {
    effect(() => {
      // Cierra automáticamente el índice móvil al navegar a otro módulo o tema.
      this.currentUrl();
      this.sidebarOpen.set(false);
    });
  }

  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.sidebarOpen()) return;
    event.preventDefault();
    this.closeSidebar();
  }

  readonly offlineStatus = computed(() => this.offline.status(this.trackId()));

  offlineLabel(): string {
    const s = this.offlineStatus();
    switch (s.state) {
      case 'saving': return `Guardando… ${s.done} de ${s.total}`;
      case 'saved': return 'Disponible sin conexión';
      case 'error': return 'No se pudo guardar. Reintentar';
      default: return 'Guardar para leer sin conexión';
    }
  }

  saveOffline(): void {
    const track = this.track();
    if (track) void this.offline.saveTrack(track.id, track.modules);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
    requestAnimationFrame(() => this.openSidebarButton()?.nativeElement.focus());
  }
}
