import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, Injector, OnDestroy, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule, Search, X } from 'lucide-angular';
import { SIMULATOR_CATALOG } from './animations/simulator-catalog';
import { TRACKS } from './course-data';
import { CommandPaletteService } from './command-palette.service';
import { TopicIndexService } from './topic-index.service';
import { plainTitle } from './topic-title';

interface SearchEntry {
  label: string;
  sublabel: string;
  keywords: string;
  route: string[];
  fragment?: string;
}

const SIMULATOR_ENTRIES: SearchEntry[] = SIMULATOR_CATALOG.map((sim) => ({
  label: `Simulador de ${sim.title}`,
  sublabel: `Simulador interactivo · ${sim.courseLabel}`,
  keywords: sim.keywords,
  route: sim.courseRoute,
}));

@Component({
  selector: 'app-command-palette',
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './command-palette.html',
  styleUrl: './command-palette.scss',
})
export class CommandPaletteComponent implements OnDestroy {
  readonly icons = { Search, X };
  readonly query = signal('');
  readonly activeIndex = signal(0);
  readonly activeResultId = computed(() => this.results().length ? `palette-result-${this.activeIndex()}` : null);
  private readonly paletteInput = viewChild<ElementRef<HTMLInputElement>>('paletteInput');
  private readonly paletteDialog = viewChild<ElementRef<HTMLElement>>('paletteDialog');
  private previousFocus: HTMLElement | null = null;

  private readonly topicIndex = inject(TopicIndexService);
  private readonly injector = inject(Injector);
  private readonly index = computed<SearchEntry[]>(() => [
    ...TRACKS.flatMap(track => {
      const modules = track.modules.map(module => ({
        label: module.title,
        sublabel: `${track.name} · ${module.level}`,
        keywords: module.concepts.join(' '),
        route: ['/curso', track.id, String(module.id)],
      }));
      const topics = this.topicIndex.allTopics()
        .filter(topic => topic.trackId === track.id)
        .map(topic => ({
          label: plainTitle(topic.title),
          sublabel: `${track.name} · tema`,
          keywords: `${track.name} ${track.tagline}`,
          route: ['/curso', track.id, String(topic.moduleId)],
          fragment: topic.fragment,
        }));
      return [
        { label: track.name, sublabel: `Curso completo · ${track.modules.length} módulos`, keywords: track.tagline, route: ['/curso', track.id] },
        ...modules,
        ...topics,
      ];
    }),
    ...SIMULATOR_ENTRIES,
  ]);

  private normalize(value: string): string {
    return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  }

  readonly results = computed<SearchEntry[]>(() => {
    const q = this.normalize(this.query());
    if (!q) return this.index().slice(0, 8);
    const rank = (entry: SearchEntry): number => {
      const label = this.normalize(entry.label);
      const isCourse = entry.route.length === 2;
      if (label === q) return isCourse ? 0 : 1;
      if (label.startsWith(q)) return isCourse ? 2 : 3;
      if (label.includes(q)) return isCourse ? 4 : 5;
      if (this.normalize(entry.sublabel).includes(q)) return 6;
      return 7;
    };
    return this.index()
      .filter(entry => this.normalize(`${entry.label} ${entry.sublabel} ${entry.keywords}`).includes(q))
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 20);
  });

  constructor(
    readonly paletteService: CommandPaletteService,
    private readonly router: Router,
  ) {
    // Toda apertura (botón o atajo) pasa por el servicio; el efecto mantiene foco, estado y fondo.
    let wasOpen = false;
    effect(() => {
      const open = this.paletteService.isOpen();
      if (open === wasOpen) return;
      wasOpen = open;
      if (open) {
        this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        this.query.set('');
        this.activeIndex.set(0);
        this.setBackgroundInert(true);
        afterNextRender(() => this.paletteInput()?.nativeElement.focus(), { injector: this.injector });
      } else {
        this.setBackgroundInert(false);
        const previousFocus = this.previousFocus;
        this.previousFocus = null;
        if (previousFocus) requestAnimationFrame(() => previousFocus.focus());
      }
    });
  }

  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.paletteService.isOpen()) this.close();
      else this.paletteService.open();
    } else if (this.paletteService.isOpen() && event.key === 'ArrowDown' && this.results().length) {
      event.preventDefault();
      this.activeIndex.update(index => (index + 1) % this.results().length);
    } else if (this.paletteService.isOpen() && event.key === 'ArrowUp' && this.results().length) {
      event.preventDefault();
      this.activeIndex.update(index => (index - 1 + this.results().length) % this.results().length);
    } else if (this.paletteService.isOpen() && event.key === 'Enter' && this.results().length) {
      event.preventDefault();
      this.select(this.results()[this.activeIndex()]);
    } else if (event.key === 'Escape' && this.paletteService.isOpen()) {
      this.close();
    } else if (this.paletteService.isOpen() && event.key === 'Tab') {
      const dialog = this.paletteDialog()?.nativeElement;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('input, button:not([disabled])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  updateQuery(value: string): void {
    this.query.set(value);
    this.activeIndex.set(0);
  }

  select(entry: SearchEntry): void {
    const fragment = entry.fragment;
    this.router.navigate(entry.route, fragment ? { fragment } : undefined);
    this.close();
  }

  close(): void {
    this.paletteService.close();
  }

  /** `aria-modal` debe ir acompañado del atributo `inert` en el resto de la página. */
  private setBackgroundInert(inert: boolean): void {
    for (const child of document.querySelectorAll('app-root > :not(app-command-palette)')) {
      if (inert) child.setAttribute('inert', '');
      else child.removeAttribute('inert');
    }
  }

  ngOnDestroy(): void {
    this.setBackgroundInert(false);
  }
}
