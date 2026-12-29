import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, Injector, OnDestroy, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LucideAngularModule, Search, X } from 'lucide-angular';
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

const SIMULATOR_ENTRIES: SearchEntry[] = [
  { label: 'Simulador de amplificador operacional (Op-Amp)', sublabel: 'Simulador interactivo · Circuitos I / Electrónica I', keywords: 'simulador laboratorio opamp inversor no inversor seguidor saturacion', route: ['/curso', 'circuitos-i', '6'] },
  { label: 'Simulador RLC serie y diagrama de Bode', sublabel: 'Simulador interactivo · Circuitos I / II', keywords: 'simulador laboratorio rlc bode resonancia filtro ancho de banda Q', route: ['/curso', 'circuitos-i', '7'] },
  { label: 'Simulador de equivalente de Thévenin y Norton', sublabel: 'Simulador interactivo · Circuitos I', keywords: 'simulador laboratorio thevenin norton maxima transferencia potencia carga', route: ['/curso', 'circuitos-i', '3'] },
  { label: 'Simulador de fasores y números complejos', sublabel: 'Simulador interactivo · Matemáticas base / Circuitos II', keywords: 'simulador laboratorio fasores complejos plano polar senoide impedancia', route: ['/curso', 'circuitos-ii', '1'] },
  { label: 'Simulador de series de Fourier y espectro armónico', sublabel: 'Simulador interactivo · Señales / Circuitos II', keywords: 'simulador laboratorio fourier armonicos gibbs parseval thd onda cuadrada', route: ['/curso', 'senales-sistemas', '9'] },
  { label: 'Simulador de convolución gráfica deslizante', sublabel: 'Simulador interactivo · Señales y sistemas', keywords: 'simulador laboratorio convolucion traslape respuesta impulso bibo', route: ['/curso', 'senales-sistemas', '3'] },
  { label: 'Simulador de controlador PID en lazo cerrado', sublabel: 'Simulador interactivo · Control I / II', keywords: 'simulador laboratorio pid kp ki kd sobrepico tiempo establecimiento control', route: ['/curso', 'control-1', '14'] },
  { label: 'Simulador de lugar de las raíces y criterio de Routh', sublabel: 'Simulador interactivo · Control I', keywords: 'simulador laboratorio lugar raices root locus routh hurwitz estabilidad ganancia k plano s', route: ['/curso', 'control-1', '11'] },
  { label: 'Simulador de polos en el plano z y criterio de Jury', sublabel: 'Simulador interactivo · Control II', keywords: 'simulador laboratorio polos z circulo unitario jury discreto digital', route: ['/curso', 'control-2', '1'] },
  { label: 'Simulador de convertidores DC-DC (Buck / Boost)', sublabel: 'Simulador interactivo · Electrónica de potencia', keywords: 'simulador laboratorio buck boost dc-dc ciclo trabajo rizado ccm dcm', route: ['/curso', 'electronica-potencia', '4'] },
  { label: 'Simulador de rectificador con diodos y filtro RC', sublabel: 'Simulador interactivo · Electrónica I', keywords: 'simulador laboratorio diodo rectificador puente media onda rizado capacitor', route: ['/curso', 'electronica-i', '6'] },
  { label: 'Simulador de BJT: recta de carga DC y punto Q', sublabel: 'Simulador interactivo · Electrónica I', keywords: 'simulador laboratorio bjt transistor recta carga punto q corte activa saturacion beta', route: ['/curso', 'electronica-i', '7'] },
  { label: 'Simulador de transformaciones lineales y matriz 2×2', sublabel: 'Simulador interactivo · Álgebra lineal', keywords: 'simulador laboratorio matriz determinante autovectores eigenvalores rango transformacion', route: ['/curso', 'algebra-lineal', '3'] },
  { label: 'Simulador de sumas de Riemann y derivada', sublabel: 'Simulador interactivo · Cálculo', keywords: 'simulador laboratorio riemann integral derivada secante tangente area', route: ['/curso', 'calculo', '1'] },
  { label: 'Simulador de campo eléctrico y potencial (Coulomb)', sublabel: 'Simulador interactivo · Física EM', keywords: 'simulador laboratorio campo electrico potencial coulomb dipolo cargas', route: ['/curso', 'fisica-em', '2'] },
  { label: 'Simulador de EDO de segundo orden (ζ y ωn)', sublabel: 'Simulador interactivo · Ecuaciones diferenciales', keywords: 'simulador laboratorio edo segundo orden amortiguamiento subamortiguado critico sobreamortiguado', route: ['/curso', 'ecuaciones-diferenciales', '5'] },
];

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
