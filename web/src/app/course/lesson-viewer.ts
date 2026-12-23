import { CommonModule } from '@angular/common';
import { ApplicationRef, Component, ComponentRef, ElementRef, EnvironmentInjector, HostListener, Injector, OnDestroy, afterNextRender, computed, createComponent, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BookOpen, Boxes, Check, CircleCheck, ChevronLeft, ChevronRight, Clock3, Code2, Copy, Database, Gauge, LockKeyhole, LucideAngularModule, ShieldCheck, Zap } from 'lucide-angular';
import { map } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { readMigratedStorage } from '../brand-storage';
import { findTrack } from '../course-data';
import { courseLevelLabel } from '../course-module.model';
import { ContentService } from '../content.service';
import { ProgressService } from '../progress.service';
import { ThemeService, type Theme } from '../theme.service';
import { TRACK_GUIDES } from '../track-guides';
import { projectFor } from '../learning-activities';
import { glossaryFor } from '../technical-glossary';
import { TopicIndexService, type IndexedTopic } from '../topic-index.service';
import { BookModeService } from './book-mode.service';
import { officialSourceFor } from '../official-learning-paths';
import { TopicTitle } from '../topic-title';
import { escapeHtml, highlightCodeLine } from './code-highlight';
import { animateFlowDiagrams, enhanceSolutionCards, numberBookExhibits, prepareAnatomyFigures, prepareAnimatedFigures, prepareArchifyVisuals, prepareLazyVideos, prepareLivePreviews, prepareMermaidDiagrams } from './lesson-diagrams';
import { renderMathInContainer } from './lesson-math';
import { enhancePracticeCards } from './practice-quiz';
import { enhanceSteps, enhanceVideos } from './lesson-blocks';
import { ANIMATIONS } from '../animations/animations';
import { clipSentence, isExactMatchExercise, normalizeExerciseAnswer, pageFromParam, scrollBehaviorFor, cleanTopicTitle, slugify, slugSource, splitExerciseAnswers, TOPIC_META, type BookPageKind } from './lesson-text';


// El objetivo puede abrir el párrafo o seguir a los prerrequisitos dentro del
// mismo párrafo; en ambos casos empieza una oración después de un punto.
// Acepta también «Al finalizar este tema podrás:», la forma que usa la plantilla académica.
const TOPIC_OBJECTIVE = /(^|[.!?]\s+)(?:Al (?:finalizar|terminar)(?:\s+est[ea]\s+(?:tema|módulo|capítulo))?\s+(?:vas a|podrás)|Objetivo(?:\s+del\s+tema)?)\b/i;
// Variante escrita en futuro ("Al finalizar construirás…"). Se reconoce solo en
// el Paso 1, donde el primer párrafo es el objetivo por construcción.
const TOPIC_OBJECTIVE_FUTURE = /^Al finalizar\s+/i;

// escapeHtml y el resaltado de sintaxis viven en ./code-highlight (extraído
// para poder cubrirlo con tests). Se reimporta aquí para no cambiar el resto.

// BookPageKind se importa desde ./lesson-text (fuente de verdad única).

/** Datos de una página-tema que ya existen en el Markdown: nada se inventa. */
interface BookTopicDetail {
  index: number;
  title: string;
  fragment: string;
  level: string;
  duration: string;
  objective: string;
  objectiveLabel: string;
  summary: string;
}

/**
 * Vista de lectura tipo libro: título, teoría y navegación simple al
 * capítulo/módulo anterior y siguiente. Las prácticas verificables ofrecen
 * feedback local, sin quizzes ni paneles de gamificación.
 */
@Component({
  selector: 'app-lesson-viewer',
  imports: [CommonModule, RouterLink, LucideAngularModule, TopicTitle],
  templateUrl: './lesson-viewer.html',
  styleUrls: ['./lesson-viewer.scss', './lesson-viewer.book.scss'],
  host: { '[class.book-reading-host]': 'bookActive()' },
})
export class LessonViewerComponent implements OnDestroy {
  readonly icons = { BookOpen, Boxes, Check, ChevronLeft, ChevronRight, CircleCheck, Clock3, Code2, Copy, Database, Gauge, LockKeyhole, ShieldCheck, Zap };

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contentService = inject(ContentService);
  private readonly bookModeService = inject(BookModeService);
  readonly progressService = inject(ProgressService);
  readonly topicIndex = inject(TopicIndexService);
  readonly bookMode = this.bookModeService.enabled;

  readonly trackId = toSignal(
    this.route.parent!.paramMap.pipe(map(params => params.get('trackId') ?? '')),
    { initialValue: this.route.parent?.snapshot.paramMap.get('trackId') ?? '' },
  );
  readonly moduleId = toSignal(
    this.route.paramMap.pipe(map(params => Number(params.get('moduleId') ?? 0))),
    { initialValue: Number(this.route.snapshot.paramMap.get('moduleId') ?? 0) },
  );
  private readonly requestedFragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  private readonly topicIndexParam = toSignal(
    this.route.paramMap.pipe(map(params => params.get('topicIndex'))),
    { initialValue: this.route.snapshot.paramMap.get('topicIndex') },
  );
  /** Página del modo libro: portada, tema-N o cierre. */
  private readonly pageParam = toSignal(
    this.route.queryParamMap.pipe(map(params => params.get('pagina'))),
    { initialValue: this.route.snapshot.queryParamMap.get('pagina') },
  );
  /** Índice 0-based cuando la URL es /curso/:trackId/:moduleId/tema/:n (n = 1-based). */
  readonly focusedTopicIndex = computed(() => {
    const raw = this.topicIndexParam();
    if (raw === null) return null;
    const index = Number(raw) - 1;
    return Number.isInteger(index) && index >= 0 ? index : null;
  });

  readonly track = computed(() => findTrack(this.trackId()));
  readonly module = computed(() => this.track()?.modules.find(m => m.id === this.moduleId()));
  readonly officialSource = computed(() => officialSourceFor(this.trackId(), this.moduleId()));
  readonly courseGuide = computed(() => TRACK_GUIDES[this.trackId()]);
  readonly trackProject = computed(() => projectFor(this.trackId()));
  readonly projectStep = computed(() => {
    const project = this.trackProject();
    const track = this.track();
    if (!project || !track) return 0;
    return Math.min(project.milestones.length, Math.max(1, Math.ceil((this.moduleIndex() + 1) / Math.max(1, track.modules.length) * project.milestones.length)));
  });
  readonly projectProgress = computed(() => {
    const track = this.track();
    if (!track) return 0;
    const completed = track.modules.filter(module => this.progressService.isModuleComplete(this.trackId(), module.id)).length;
    return Math.round(completed / Math.max(1, track.modules.length) * 100);
  });
  readonly showTrackProject = computed(() => {
    const track = this.track();
    return Boolean(this.trackProject()) && this.moduleIndex() === (track?.modules.length ?? 0) - 1;
  });
  readonly moduleIndex = computed(() => this.track()?.modules.findIndex(m => m.id === this.moduleId()) ?? -1);
  readonly levelLabel = courseLevelLabel;
  readonly isCloudIntroduction = computed(() => this.trackId() === 'cloud' && this.moduleId() === 0);
  // Cifras comprobadas y citadas en README.md:34-57 (macOS, 2026-11-20).
  readonly flociMetrics = [
    { value: '4', label: 'Servicios locales', detail: 'AWS, Azure, GCP y panel' },
    { value: '4566', label: 'Puerto de AWS local', detail: 'Endpoint para CLI y SDK' },
    { value: '200', label: 'Health de AWS', detail: '/_floci/health en el Mac del proyecto' },
    { value: '15–45 s', label: 'Arranque de AWS', detail: 'Hasta responder el health' },
  ];
  readonly flociCapabilities = [
    { icon: Zap, title: 'Ciclo de trabajo inmediato', text: 'Levanta, prueba y destruye recursos dentro del mismo ciclo de edición, sin esperar una cuenta remota.' },
    { icon: LockKeyhole, title: 'Sin secretos cloud reales', text: 'Los clientes usan credenciales locales desechables. El estudiante aprende endpoints e IAM sin exponer una cuenta productiva.' },
    { icon: Boxes, title: 'Herramientas conocidas', text: 'AWS CLI, SDK, Terraform, OpenTofu y tests cambian el endpoint; no necesitas una API educativa diferente.' },
    { icon: ShieldCheck, title: 'Radio de impacto local', text: 'Un error afecta el contenedor de práctica. La validación final de seguridad y operación todavía debe ocurrir en nube real.' },
  ];
  readonly flociEngines = [
    { icon: Boxes, name: 'Lambda y ECS', detail: 'Ejecución en contenedores Docker reales' },
    { icon: Database, name: 'RDS', detail: 'PostgreSQL, MySQL y MariaDB reales' },
    { icon: Zap, name: 'MSK', detail: 'Kafka compatible mediante Redpanda' },
    { icon: Gauge, name: 'Athena', detail: 'Consultas SQL locales mediante DuckDB' },
  ];
  readonly previousModule = computed(() => {
    const track = this.track();
    const index = this.moduleIndex();
    return track && index > 0 ? track.modules[index - 1] : null;
  });
  readonly nextModule = computed(() => {
    const track = this.track();
    const index = this.moduleIndex();
    return track && index >= 0 && index < track.modules.length - 1 ? track.modules[index + 1] : null;
  });
  readonly chapterAnnouncement = computed(() => {
    const module = this.module();
    if (!module) return '';
    // Cursos como Microservicios ya numeran sus módulos en el título («Módulo 19 · Resiliencia»);
    // anteponer el número interno del archivo daría «Módulo 23: Módulo 19 · …».
    return /^(Módulo|Fase)\b/.test(module.title) ? module.title : `Módulo ${module.id}: ${module.title}`;
  });
  /** Resumen corto del capítulo para que el siguiente tema no quede escondido
   * al final del documento largo. El Markdown sigue siendo la fuente real. */
  readonly chapterTopics = computed(() => this.topicIndex.topics(this.trackId(), this.moduleId()));
  readonly focusedTopic = computed(() => {
    const index = this.focusedTopicIndex();
    return index === null ? null : (this.chapterTopics()[index] ?? null);
  });
  readonly currentTopicIndex = computed(() => {
    const focused = this.focusedTopicIndex();
    if (focused !== null) return focused;
    const fragment = this.requestedFragment();
    const topics = this.chapterTopics();
    const index = fragment ? topics.findIndex(topic => topic.fragment === fragment) : -1;
    return index >= 0 ? index : 0;
  });
  readonly completedTopicCount = computed(() => {
    const trackId = this.trackId();
    const moduleId = this.moduleId();
    return this.chapterTopics()
      .filter(topic => this.progressService.isTopicComplete(trackId, moduleId, topic.fragment))
      .length;
  });
  private static readonly PRACTICE_ANCHOR = 'practica-del-capitulo';

  readonly lessonHtml = signal<string | null>(null);
  readonly lessonLoading = signal(true);
  readonly lessonError = signal<string | null>(null);
  readonly diagramError = signal<string | null>(null);
  private readonly lessonContent = viewChild<ElementRef<HTMLElement>>('lessonContent');
  private readonly injector = inject(Injector);
  private readonly appRef = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  /** Animaciones (componentes Angular) montadas dentro del HTML de la lección. */
  private mountedAnimations: ComponentRef<unknown>[] = [];
  readonly themeService = inject(ThemeService);
  private readonly titleService = inject(Title);

  readonly fontSize = signal<number>(this.loadFontSize());
  readonly readingProgress = signal(0);
  /** Reduce la carga visual cuando el estudiante quiere leer un único tema. */
  readonly focusMode = signal(false);
  readonly copiedCode = signal<string | null>(null);
  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  // Modo libro: portada + una página por tema + cierre. La vista enfocada
  // (/tema/:n) mantiene su propio recorrido y no se pagina.
  readonly bookReady = signal(false);
  readonly bookPageKind = signal<BookPageKind>('front');
  readonly bookTopicIndex = signal(0);
  readonly chapterTopicDetails = signal<BookTopicDetail[]>([]);
  readonly bookActive = computed(() => this.bookMode() && this.focusedTopicIndex() === null);
  readonly bookTopicCount = computed(() => this.bookReady() ? this.chapterTopicDetails().length : this.chapterTopics().length);
  readonly bookPageCount = computed(() => this.bookTopicCount() + 2);
  readonly bookPageTopic = computed(() => this.chapterTopicDetails()[this.bookTopicIndex()] ?? null);
  readonly bookPagePosition = computed(() => {
    const kind = this.bookPageKind();
    if (kind === 'front') return 0;
    if (kind === 'back') return Math.max(1, this.bookPageCount() - 1);
    return Math.min(Math.max(0, this.bookPageCount() - 2), this.bookTopicIndex() + 1);
  });
  readonly bookPageLabel = computed(() => {
    const kind = this.bookPageKind();
    if (kind === 'front') return 'Portada';
    if (kind === 'back') return 'Cierre del capítulo';
    const topic = this.bookPageTopic();
    return topic ? `Tema ${topic.index + 1} · ${topic.title}` : `Tema ${this.bookTopicIndex() + 1}`;
  });
  readonly bookPageValue = computed(() => {
    const kind = this.bookPageKind();
    if (kind === 'front') return 'portada';
    if (kind === 'back') return 'cierre';
    return `tema-${this.bookTopicIndex() + 1}`;
  });
  readonly bookHasPrevious = computed(() => this.bookPagePosition() > 0);
  readonly bookHasNext = computed(() => this.bookPagePosition() < this.bookPageCount() - 1);
  readonly bookAnnouncement = computed(() => this.bookActive()
    ? `Página ${this.bookPagePosition() + 1} de ${this.bookPageCount()}: ${this.bookPageLabel()}`
    : this.chapterAnnouncement());

  // La caja de lectura limita cada diagrama a 680×360 para no romper la columna
  // de texto; los diagramas anchos o altos se leen en este diálogo, a tamaño
  // natural y con desplazamiento, en vez de encogerse hasta ser ilegibles.
  readonly diagramDialogTitle = signal('');
  readonly diagramZoom = signal(1);
  readonly diagramZoomLabel = computed(() => `${Math.round(this.diagramZoom() * 100)} %`);
  private readonly diagramDialog = viewChild<ElementRef<HTMLDialogElement>>('diagramDialog');
  private readonly diagramDialogBody = viewChild<ElementRef<HTMLElement>>('diagramDialogBody');
  private expandedSvg: SVGSVGElement | null = null;
  private expandedPre: HTMLElement | null = null;
  private expandedSvgStyle: string | null = null;
  private diagramTrigger: HTMLElement | null = null;
  private previousBodyOverflow = '';
  private static readonly DIAGRAM_ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5];
  private readonly updateReadingProgress = (): void => {
    if (this.bookActive() && this.bookReady()) {
      this.readingProgress.set(Math.round((this.bookPagePosition() + 1) / Math.max(1, this.bookPageCount()) * 100));
      return;
    }
    const article = this.lessonContent()?.nativeElement;
    if (!article) return;
    const rect = article.getBoundingClientRect();
    const total = Math.max(1, article.offsetHeight - window.innerHeight * .55);
    this.readingProgress.set(Math.max(0, Math.min(100, (-rect.top + 160) / total * 100)));
  };

  readonly isComplete = computed(() => this.progressService.isModuleComplete(this.trackId(), this.moduleId()));
  constructor() {
    effect(() => {
      const announcement = this.chapterAnnouncement();
      if (announcement) this.titleService.setTitle(`${announcement} · FaroLab`);
    });
    effect(() => {
      const trackId = this.trackId();
      const module = this.module();
      // El componente se reutiliza entre capítulos: sin esto la lectura del
      // siguiente empieza con el scroll del anterior.
      window.scrollTo({ top: 0, behavior: 'auto' });
      void this.loadLesson(trackId, module?.id);
    });

    // Diagramas Mermaid y verificación de laboratorios se aplican sobre el DOM ya
    // renderizado (no se puede enlazar Angular sobre HTML inyectado con [innerHTML]),
    // así que se espera al siguiente render tras cada cambio de lección.
    effect(() => {
      if (!this.lessonHtml()) return;
      afterNextRender(() => this.enhanceRenderedLesson(), { injector: this.injector });
    });

    effect(() => {
      const fragment = this.requestedFragment();
      if (!fragment || !this.lessonHtml()) return;
      afterNextRender(() => {
        const container = this.lessonContent()?.nativeElement;
        if (!container) return;
        if (this.bookActive() && this.bookReady()) {
          const page = this.pageForFragment(container, fragment);
          this.bookPageKind.set(page.kind);
          this.bookTopicIndex.set(page.topicIndex);
          this.applyBookPage(container);
          // Un enlace con ancla (buscador, enlaces externos) se convierte en la
          // página canónica del libro para que recargar conserve el destino.
          this.syncBookUrl(page.kind, page.topicIndex);
          return;
        }
        this.scrollToRequestedFragment(container, fragment);
      }, { injector: this.injector });
    });

    effect(() => {
      const index = this.focusedTopicIndex();
      if (index === null || !this.lessonHtml()) return;
      afterNextRender(() => {
        const container = this.lessonContent()?.nativeElement;
        if (container) this.applyTopicFocus(container);
      }, { injector: this.injector });
    });

    // El historial (atrás/adelante) y los enlaces con ?pagina= cambian la
    // página sin recargar la lección: la misma estructura ya paginada se
    // vuelve a mostrar, sin repetir Mermaid ni perder el scroll de lectura.
    effect(() => {
      const active = this.bookActive();
      const param = this.pageParam();
      const ready = this.bookReady();
      if (!this.lessonHtml() || !ready) return;
      afterNextRender(() => {
        const container = this.lessonContent()?.nativeElement;
        if (!container) return;
        if (!active) {
          if (this.bookWasActive) this.restoreChapterView(container);
          this.bookWasActive = false;
          return;
        }
        this.bookWasActive = true;
        const page = this.pageFromParam(param) ?? this.pageForUrl(container);
        this.bookPageKind.set(page.kind);
        this.bookTopicIndex.set(page.topicIndex);
        this.applyBookPage(container, true);
      }, { injector: this.injector });
    });

    // Al cambiar de tema (claro, sepia u oscuro), sincroniza figuras animadas,
    // iframes anatómicos y diagramas Mermaid ya renderizados.
    effect(() => {
      const theme = this.themeService.theme();
      const isDark = theme === 'dark';
      if (!this.lessonHtml() || this.lastRenderedTheme === null || this.lastRenderedTheme === theme) return;
      this.lastRenderedTheme = theme;
      afterNextRender(() => {
        const container = this.lessonContent()?.nativeElement;
        if (!container) return;
        prepareAnatomyFigures(container, isDark);
        prepareAnimatedFigures(container, isDark);
        prepareArchifyVisuals(container, window.location.origin, theme);
        const previewMode = (this.trackId() === 'javascript' || (this.trackId() === 'foundations' && this.moduleId() === 3)) ? 'split' : 'result';
        prepareLivePreviews(container, theme, previewMode);
        void this.renderMermaidDiagrams(container, theme, true);
      }, { injector: this.injector });
    });
  }

  private bookWasActive = false;
  private lastRenderedTheme: Theme | null = null;
  private lastMermaidTheme: Theme | null = null;

  retryLesson(): void {
    const trackId = this.trackId();
    const module = this.module();
    void this.loadLesson(trackId, module?.id);
  }

  private lessonRequest = 0;

  private async loadLesson(trackId: string, moduleId: number | undefined): Promise<void> {
    const request = ++this.lessonRequest;
    this.closeDiagram();
    this.lessonHtml.set(null);
    this.lessonError.set(null);
    this.bookReady.set(false);
    this.chapterTopicDetails.set([]);
    this.bookPageKind.set('front');
    this.bookTopicIndex.set(0);
    this.lessonLoading.set(moduleId !== undefined);
    if (moduleId === undefined) return;
    try {
      const html = await this.contentService.loadLessonHtml(trackId, moduleId);
      if (request === this.lessonRequest) this.lessonHtml.set(html);
    } catch (error) {
      if (request === this.lessonRequest) {
        // Sin conexión, «Failed to fetch» no dice nada útil: la causa real es que
        // esta página aún no está guardada en el dispositivo.
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        // En línea y aun así «Failed to fetch»: casi siempre es un service worker de una
        // versión anterior que pide archivos que ya no existen. Se limpia y se recarga una vez.
        if (!offline && typeof navigator !== 'undefined' && 'serviceWorker' in navigator
            && sessionStorage.getItem('farolab-sw-reset') !== '1') {
          sessionStorage.setItem('farolab-sw-reset', '1');
          try {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map(reg => reg.unregister()));
            if (typeof caches !== 'undefined') await Promise.all((await caches.keys()).map(key => caches.delete(key)));
          } catch { /* se muestra el error normal */ }
          document.location.reload();
          return;
        }
        this.lessonError.set(offline
          ? 'Estás sin conexión y esta lección todavía no está guardada en este dispositivo. Cuando vuelvas a tener internet, usa «Guardar para leer sin conexión» en el índice del curso.'
          : `${error instanceof Error ? error.message : 'No pudimos cargar la lección.'} Comprueba la conexión y vuelve a intentarlo.`);
      }
    } finally {
      if (request === this.lessonRequest) this.lessonLoading.set(false);
    }
  }

  private async enhanceRenderedLesson(): Promise<void> {
    const container = this.lessonContent()?.nativeElement;
    if (!container) return;

    const request = this.lessonRequest;
    this.diagramError.set(null);
    const theme = this.themeService.theme();
    const isDark = theme === 'dark';
    this.lastRenderedTheme = theme;
    await this.renderMermaidDiagrams(container, theme, false);
    if (request !== this.lessonRequest) return;

    await renderMathInContainer(container);
    if (request !== this.lessonRequest) return;
    prepareAnatomyFigures(container, isDark);
    prepareAnimatedFigures(container, isDark);
    prepareArchifyVisuals(container, window.location.origin, theme);
    const previewMode = (this.trackId() === 'javascript' || (this.trackId() === 'foundations' && this.moduleId() === 3)) ? 'split' : 'result';
    prepareLivePreviews(container, theme, previewMode);
    prepareLazyVideos(container);
    this.enhanceEducationalContent(container);
    this.replaceContentEmojis(container);
    const hasPractice = this.markChapterPractice(container);
    this.applyTopicFocus(container);
    this.enhanceVerifiableExercises(container);
    this.enhancePractice(container);
    enhanceVideos(container);
    enhanceSteps(container);
    this.mountAnimations(container);
    this.enhanceTemplateBlocks(container);
    enhanceSolutionCards(container);
    this.annotateModuleGlossary(container);
    this.transformEditorialLayersToBookSections(container);
    this.addTopicNavigation(Array.from(container.querySelectorAll<HTMLHeadingElement>('h3.topic-heading')), hasPractice);
    numberBookExhibits(container, this.module()?.id ?? 0);
    this.refreshBookStructure(container);
    this.applyInitialBookPage(container);
    const fragment = this.requestedFragment();
    if (fragment && !this.bookActive()) this.scrollToRequestedFragment(container, fragment);
    window.removeEventListener('scroll', this.updateReadingProgress);
    window.addEventListener('scroll', this.updateReadingProgress, { passive: true });
    this.updateReadingProgress();
  }

  private async renderMermaidDiagrams(container: HTMLElement, theme: Theme, rerender: boolean): Promise<void> {
    const diagrams = container.querySelectorAll<HTMLElement>('pre.mermaid');
    if (!diagrams.length) return;
    diagrams.forEach(pre => {
      if (!pre.dataset['mermaidSource']) {
        pre.dataset['mermaidSource'] = pre.textContent ?? '';
      } else if (rerender) {
        pre.removeAttribute('data-processed');
        pre.textContent = pre.dataset['mermaidSource'];
      }
    });
    if (rerender) {
      container.querySelectorAll('.diagram-motion-toggle').forEach(btn => btn.remove());
    }
    const { default: mermaid } = await import('mermaid');
    if (!this.lessonContent()?.nativeElement.isConnected) return;
    prepareMermaidDiagrams(container);
    if (this.lastMermaidTheme !== theme) {
      const vars = theme === 'dark'
        ? { primaryColor: '#101a28', primaryTextColor: '#e6edf6', primaryBorderColor: '#31435c', lineColor: '#4d8bff', secondaryColor: '#17263a', tertiaryColor: '#0d1724' }
        : theme === 'sepia'
          ? { primaryColor: '#faf7ef', primaryTextColor: '#2a2b26', primaryBorderColor: '#c7bca5', lineColor: '#2f5fb0', secondaryColor: '#e8e1d2', tertiaryColor: '#f2eee4' }
          : { primaryColor: '#ffffff', primaryTextColor: '#0d1b2a', primaryBorderColor: '#0d1b2a', lineColor: '#0b5cff', secondaryColor: '#e4ecff', tertiaryColor: '#eef1f6' };
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        fontFamily: '"Figtree Variable", "Figtree", ui-sans-serif, -apple-system, BlinkMacSystemFont, sans-serif',
        flowchart: { htmlLabels: true, curve: 'basis', padding: 16, nodeSpacing: 32, rankSpacing: 40, wrappingWidth: 260 },
        sequence: { diagramMarginX: 24, diagramMarginY: 18, actorMargin: 48 },
        theme: 'base',
        themeVariables: { ...vars, fontSize: '12px' },
      });
      this.lastMermaidTheme = theme;
    }
    try {
      if (typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready) {
        await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 400))]);
      }
      await mermaid.run({ nodes: Array.from(diagrams) });
      // Un re-render exitoso limpia cualquier error previo (p. ej. al cambiar de tema).
      this.diagramError.set(null);
      // Las coordenadas NaN solo son un fallo real cuando el contenedor ya tiene ancho;
      // durante un cambio de tema el contenedor puede medir 0 por un instante y producir
      // transforms NaN transitorios que se corrigen en el siguiente render: no alarmar.
      const laidOut = container.offsetWidth > 0;
      if (laidOut && container.querySelector('[transform*="NaN"], [transform*="undefined"]')) {
        throw new Error('Un diagrama produjo coordenadas no válidas.');
      }
    } catch (error) {
      const detail = error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
            ? error.message
            : String(error);
      this.diagramError.set(`No se pudo renderizar un diagrama: ${detail}`);
    }
    this.attachDiagramZoom(container);
    animateFlowDiagrams(container);
  }

  private attachDiagramZoom(container: HTMLElement): void {
    container.querySelectorAll<HTMLElement>('.visual-diagram').forEach(figure => {
      if (figure.querySelector('.diagram-zoom-open') || !figure.querySelector('svg')) return;
      const title = figure.querySelector('figcaption strong')?.textContent?.trim() || 'Diagrama';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'diagram-zoom-open';
      button.textContent = 'Ampliar';
      button.setAttribute('aria-label', `Ampliar el diagrama: ${title}`);
      button.addEventListener('click', () => this.openDiagram(figure, title, button));
      (figure.querySelector('figcaption') ?? figure).append(button);
      const pre = figure.querySelector<HTMLElement>('pre.mermaid');
      if (pre) {
        pre.style.cursor = 'zoom-in';
        pre.setAttribute('aria-label', `${pre.getAttribute('aria-label') ?? 'Diagrama'}. Pulsa Enter para ampliarlo.`);
        pre.addEventListener('click', () => this.openDiagram(figure, title, button));
        pre.addEventListener('keydown', event => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          this.openDiagram(figure, title, button);
        });
      }
    });
  }

  private openDiagram(figure: HTMLElement, title: string, trigger: HTMLElement): void {
    const svg = figure.querySelector<SVGSVGElement>('pre.mermaid svg');
    const dialog = this.diagramDialog()?.nativeElement;
    const body = this.diagramDialogBody()?.nativeElement;
    if (!svg || !dialog || !body) return;
    this.expandedSvg = svg;
    this.expandedPre = svg.parentElement;
    this.expandedSvgStyle = svg.getAttribute('style');
    this.diagramTrigger = trigger;
    this.diagramDialogTitle.set(title);
    this.diagramZoom.set(1);
    body.replaceChildren(svg);
    this.applyDiagramZoom();
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
  }

  closeDiagram(): void {
    const dialog = this.diagramDialog()?.nativeElement;
    if (dialog?.open) dialog.close();
  }

  closeDiagramFromBackdrop(event: MouseEvent): void {
    if (event.target === this.diagramDialog()?.nativeElement) this.closeDiagram();
  }

  stepDiagramZoom(direction: number): void {
    const steps = LessonViewerComponent.DIAGRAM_ZOOM_STEPS;
    const current = this.diagramZoom();
    const found = steps.findIndex(step => Math.abs(step - current) < 0.01);
    const index = found < 0 ? steps.indexOf(1) : found;
    const next = steps[Math.max(0, Math.min(steps.length - 1, index + direction))];
    this.diagramZoom.set(next);
    this.applyDiagramZoom();
  }

  private applyDiagramZoom(): void {
    const svg = this.expandedSvg;
    if (!svg) return;
    const naturalWidth = svg.viewBox.baseVal.width || svg.getBoundingClientRect().width;
    svg.style.width = `${Math.round(naturalWidth * this.diagramZoom())}px`;
    svg.style.maxWidth = 'none';
    svg.style.height = 'auto';
  }

  /** Devuelve el SVG a su figura original cuando el diálogo se cierra o el lector navega. */
  restoreDiagram(): void {
    const svg = this.expandedSvg;
    if (svg) {
      if (this.expandedSvgStyle === null) svg.removeAttribute('style');
      else svg.setAttribute('style', this.expandedSvgStyle);
      if (this.expandedPre?.isConnected) this.expandedPre.appendChild(svg);
    }
    this.expandedSvg = null;
    this.expandedPre = null;
    this.expandedSvgStyle = null;
    document.body.style.overflow = this.previousBodyOverflow;
    this.diagramZoom.set(1);
    const trigger = this.diagramTrigger;
    this.diagramTrigger = null;
    trigger?.focus();
  }

  /** Una ficha (specs/018) abre siempre por su punto 1: eso la distingue de una sección suelta. */
  private isFichaHeading(heading: HTMLHeadingElement): boolean {
    let siguiente = heading.nextElementSibling;
    while (siguiente) {
      const etiqueta = siguiente.tagName;
      if (etiqueta === 'H2' || etiqueta === 'H3') return false;
      if (etiqueta === 'H4') {
        return /^1\.\s*UBICACI[OÓ]N\b/i.test(siguiente.textContent?.trim() ?? '');
      }
      siguiente = siguiente.nextElementSibling;
    }
    return false;
  }

  private enhanceEducationalContent(container: HTMLElement): void {
    this.groupLessonSections(container);
    this.addSectionGuides(container);
    this.enhanceEditorialLayers(container);

    // Numeración "§ capítulo.tema" (como un libro de texto real) en vez del
    // prefijo "Tema N:" suelto — el número se calcula, no se escribe a mano
    // en el Markdown, así que no depende de que cada archivo lo lleve bien.
        const indexedTopics = this.chapterTopics();
    let temaIndex = 0;
    const topicSlugSeen = new Set<string>();
    const topicTotal = Array.from(container.querySelectorAll<HTMLHeadingElement>('h3'))
      .filter(h => (h.textContent?.trim() ?? '').startsWith('Tema ') || this.isFichaHeading(h)).length;
    // «Aprende construyendo» es un separador del Markdown que no aporta nada al leer.
    container.querySelectorAll<HTMLHeadingElement>('h2').forEach(h2 => {
      if (h2.textContent?.trim() === 'Aprende construyendo') h2.classList.add('heading-silent');
    });
    container.querySelectorAll<HTMLHeadingElement>('h3').forEach(heading => {
      const text = heading.textContent?.trim() ?? '';
      // Dos formatos de tema conviven en la academia: el encabezado con prefijo
      // «Tema N:» y la ficha (specs/018), que se reconoce por su primer punto.
      if (!text.startsWith('Tema ') && !this.isFichaHeading(heading)) return;
      heading.classList.add('topic-heading');
      temaIndex += 1;
      // Usa el fragmento canónico del índice cuando existe para garantizar que
      // cualquier enlace del menú lateral o la tira superior apunte exactamente al
      // id del DOM (incluso si el título contiene fórmulas o símbolos especiales).
      const indexedFragment = indexedTopics[temaIndex - 1]?.fragment;
      if (!heading.id) {
        heading.id = indexedFragment || slugify(slugSource(text), topicSlugSeen);
      }
      topicSlugSeen.add(heading.id);
      // «Antes necesitas · Básico · 15 min» → título «Antes necesitas»; el nivel y los
      // minutos ya no se muestran en el encabezado para que el tema se lea limpio.
      const title = text.replace(/^Tema\s+\d+\s*:\s*/i, '').split(/\s+·\s+/)[0].trim();
      heading.innerHTML = `<span class="section-number">Tema ${temaIndex}${topicTotal > 1 ? ` de ${topicTotal}` : ''}</span>${escapeHtml(title)}`;
    });

    // Asegura que enlaces externos del Markdown abran en pestaña nueva sin sacar
    // al estudiante de la lección actual.
    container.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(link => {
      const href = link.getAttribute('href')?.trim() ?? '';
      if (/^https?:\/\//i.test(href) || href.startsWith('/libros/')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    });

    container.querySelectorAll('p').forEach(paragraph => {
      const strong = paragraph.querySelector(':scope > strong:first-child');
      const label = strong?.textContent?.trim() ?? '';
      if (label.startsWith('Definición')) paragraph.classList.add('definition-callout');
      if (label.startsWith('Analogía:')) paragraph.classList.add('learning-callout', 'analogy-callout');
      if (label.startsWith('¿Por qué es importante?')) paragraph.classList.add('learning-callout', 'importance-callout');
      if (label.startsWith('Casos de uso reales:')) paragraph.classList.add('learning-callout', 'cases-callout');
      if (label.startsWith('Conceptos clave:')) this.renderKeyTerms(paragraph, label);
      // Convención "libro de texto": términos clave y referencias cruzadas ("Ver
      // Tema 3.4") viven en el margen, igual que en Stewart Calculus o Halliday.
      if (label.startsWith('Margen:')) paragraph.classList.add('margin-note');
    });

    container.querySelectorAll<HTMLElement>('pre:not(.mermaid):not(.sal-text)').forEach((pre, index) => {
      if (pre.parentElement?.classList.contains('code-example')) return;
      const code = pre.querySelector('code');
      const languageClass = Array.from(code?.classList ?? []).find(name => name.startsWith('language-'));
      const language = languageClass?.replace('language-', '') || 'código';
      const isTerminal = /^(bash|sh|shell|console|powershell|zsh)$/i.test(language);
      const previous = pre.previousElementSibling;
      const previousText = previous?.matches('p, li') ? previous.textContent?.trim() ?? '' : '';
      const path = previousText.match(/(?:[\w.-]+\/)+(?:[\w.-]+\.[a-z0-9]+|[\w.-]+)/i)?.[0];
      const languageLabels: Record<string, string> = {
        bash: 'Terminal', sh: 'Terminal', shell: 'Terminal', console: 'Terminal', powershell: 'PowerShell', zsh: 'Terminal',
        js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', jsx: 'React JSX', tsx: 'React TSX',
        java: 'Java', kotlin: 'Kotlin', swift: 'Swift', dart: 'Dart', python: 'Python', py: 'Python', json: 'JSON', yaml: 'YAML', yml: 'YAML',
        html: 'HTML', css: 'CSS', scss: 'SCSS', sql: 'SQL', hcl: 'Terraform HCL', go: 'Go', rust: 'Rust', xml: 'XML',
      };
      const languageLabel = languageLabels[language.toLowerCase()] ?? language;
      // Una sola etiqueta: si no hay ruta de archivo, el lenguaje ya es el
      // título del bloque y repetirlo ("Terminal · Terminal") solo agrega ruido.
      const label = path ?? languageLabel;
      const showLanguage = Boolean(path) && languageLabel.toLowerCase() !== label.toLowerCase();
      const wrapper = document.createElement('div');
      wrapper.className = 'code-example';
      wrapper.dataset['language'] = language.toLowerCase();
      // En pantallas estrechas el listado se ajusta desde el principio: un
      // renglón de 80 caracteres no cabe en 330 px y desplazarlo en horizontal
      // esconde justo lo que se está explicando.
      const wrapped = window.matchMedia?.('(max-width: 720px)').matches ?? false;
      if (wrapped) wrapper.classList.add('wrap-lines');
      wrapper.innerHTML = `<div class="code-example-bar"><span class="code-example-label">${escapeHtml(label)}</span>${showLanguage ? `<span class="code-example-language">${escapeHtml(languageLabel)}</span>` : ''}<button type="button" data-wrap-code aria-pressed="${wrapped}" aria-label="Ajustar líneas de ${escapeHtml(label)}">${wrapped ? 'Sin ajuste' : 'Ajustar'}</button><button type="button" data-copy-code="${index}" aria-label="Copiar ${escapeHtml(label)}">Copiar</button></div>`;
      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);
      // «`src/app/app.ts`» solo en su línea, justo antes del código, ya es el título del bloque: no se repite.
      if (path && previous && previousText === path) previous.remove();
      // Guardar el código original ANTES de decorar: decorateCodeLines añade
      // números de línea por tema, y queremos copiar solo el código.
      pre.dataset['rawCode'] = code?.textContent ?? '';
      this.decorateCodeLines(pre);
      pre.setAttribute('tabindex', '0');
      pre.setAttribute('aria-label', `${isTerminal ? 'Comandos' : 'Código'} en ${languageLabel}: ${label}`);
    });

    this.buildSessionCards(container);
    this.collapseProjectDeepDives(container);
    this.groupTopics(container);
    this.numberSubsections(container, this.module()?.id ?? 0);
    this.enhanceTextbookBlocks(container);
    this.annotateTechnicalTerms(container);
  }

  /**
   * Numeración impresa de las subsecciones (Aprende/Practica/Aplica) sin tocar
   * el Markdown: capítulo, tema y orden alimentan los contadores CSS. Los
   * encabezados que ya traen su número ("Paso 1 · …") se dejan como están.
   */
  /**
   * Sustituye los emojis decorativos de la prosa (📖 ⭐ ✅ ✔ ❌ ✘) por iconos SVG
   * de línea monocromos, coherentes con el resto de la interfaz. No toca el código
   * (dentro de <pre>/<code> el ✘ de un comentario es parte del ejemplo) ni las animaciones.
   */
  private replaceContentEmojis(container: HTMLElement): void {
    const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    const svg = (paths: string) => `<svg class="content-ic-svg" viewBox="0 0 24 24" ${S} aria-hidden="true">${paths}</svg>`;
    const icons: Record<string, string> = {
      '📖': svg('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
      '⭐': svg('<path d="M11.5 2.3a.5.5 0 0 1 1 0l2.3 4.7 5.2.8a.5.5 0 0 1 .3.9l-3.7 3.6.9 5.1a.5.5 0 0 1-.8.6L12 16.3l-4.6 2.4a.5.5 0 0 1-.8-.6l.9-5.1L3.8 9.4a.5.5 0 0 1 .3-.9l5.2-.8z"/>'),
      '✅': svg('<path d="M20 6 9 17l-5-5"/>'),
      '✔': svg('<path d="M20 6 9 17l-5-5"/>'),
      '❌': svg('<path d="M18 6 6 18"/><path d="M6 6l12 12"/>'),
      '✘': svg('<path d="M18 6 6 18"/><path d="M6 6l12 12"/>'),
      '🎥': svg('<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'),
    };
    const re = /[📖⭐✅✔❌✘🎥]/u;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        if (!node.nodeValue || !re.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        // No tocar código ni animaciones de código vivo.
        if ((node.parentElement?.closest('pre, code, .codigo-vivo, [class^="cv-"], [class*=" cv-"]'))) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const targets: Text[] = [];
    let n: Node | null;
    while ((n = walker.nextNode())) targets.push(n as Text);
    for (const textNode of targets) {
      const parts = (textNode.nodeValue ?? '').split(/([📖⭐✅✔❌✘🎥])/u);
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (icons[part]) {
          const span = document.createElement('span');
          span.className = 'content-ic';
          span.innerHTML = icons[part];
          frag.append(span);
        } else if (part) {
          frag.append(document.createTextNode(part));
        }
      }
      textNode.replaceWith(frag);
    }
  }

  private numberSubsections(container: HTMLElement, chapter: number): void {
    container.querySelectorAll<HTMLElement>('.topic-card').forEach((card, index) => {
      card.style.setProperty('--chapter', String(chapter));
      card.style.setProperty('--topic', String(index + 1));
      let subsection = 0;
      card.querySelectorAll<HTMLHeadingElement>(':scope > .topic-body > h4').forEach(heading => {
        if (/^Paso\s+\d+/i.test(heading.textContent?.trim() ?? '')) return;
        subsection += 1;
        heading.classList.add('book-subsection');
        heading.style.setProperty('--subsection-label', JSON.stringify(`${chapter}.${index + 1}.${subsection}`));
      });
    });
  }

  private decorateCodeLines(pre: HTMLElement): void {
    const code = pre.querySelector<HTMLElement>('code');
    if (!code || code.dataset['lineDecorated'] === 'true') return;
    const raw = code.textContent ?? '';
    code.dataset['lineDecorated'] = 'true';
    // El resaltado por palabras clave solo aplica a lenguajes de programación.
    // En terminal, JSON, YAML, texto plano, etc. colorear "keywords" confunde,
    // así que ahí solo escapamos.
    const language = (pre.parentElement?.dataset['language'] ?? '').toLowerCase();
    const highlight = !/^(bash|sh|shell|console|powershell|zsh|text|txt|plaintext|markdown|md|json|yaml|yml|código|codigo|diff|log|mermaid|anatomy)$/.test(language);
    const render = (line: string): string => (highlight ? highlightCodeLine(line) : escapeHtml(line)) || ' ';
    code.innerHTML = raw.split('\n').map((line, index) =>
      `<span class="code-line"><span class="code-line-number" aria-hidden="true">${index + 1}</span><span class="code-line-text">${render(line)}</span></span>`
    ).join('');
  }

  /**
   * Los "Paso N · Título" de un Tema dejan de ser encabezados sueltos y se
   * agrupan en una única ficha de sesión (checklist compacto), en vez de una
   * escalera de círculos numerados intercalada en la lectura. Solo agrupa si
   * hay 2+ pasos consecutivos tras el contenido de apertura del Tema.
   */
  private buildSessionCards(container: HTMLElement): void {
    container.querySelectorAll<HTMLHeadingElement>('h3.topic-heading').forEach(heading => {
      type Step = { number: string; label: string; headingEl: Element; bodyNodes: Element[] };
      const steps: Step[] = [];
      // El tema puede abrir con objetivo, conceptos clave, un diagrama o una
      // subsección propia ("Cómo leer @id, @default...") antes del Paso 1: ese
      // contenido se lee antes de la ficha y no pertenece a un paso, así que la
      // ficha se inserta después de él, no tras el encabezado.
      let insertAfter: Element = heading;
      let node: Element | null = heading.nextElementSibling;
      while (node && !['H2', 'H3'].includes(node.tagName)) {
        if (node.tagName === 'H4' && /^Paso\s+\d+/i.test(node.textContent?.trim() ?? '')) break;
        insertAfter = node;
        node = node.nextElementSibling;
      }
      while (node && node.tagName === 'H4') {
        const match = node.textContent?.trim().match(/^Paso\s+(\d+)\s*(?:·|-|:)?\s*(.*)$/i);
        const bodyNodes: Element[] = [];
        let sibling: Element | null = node.nextElementSibling;
        while (sibling && sibling.tagName !== 'H4' && !['H2', 'H3'].includes(sibling.tagName)) {
          bodyNodes.push(sibling);
          sibling = sibling.nextElementSibling;
        }
        if (match) {
          const [, number, label] = match;
          steps.push({ number, label, headingEl: node, bodyNodes });
        } else if (steps.length) {
          // Sección intermedia del tema ("Profundización · Diseño", notas de
          // arquitectura): se lee dentro del paso anterior en vez de cortar la
          // ficha y dejar los pasos siguientes como encabezados sueltos.
          steps[steps.length - 1].bodyNodes.push(node, ...bodyNodes);
        } else {
          break;
        }
        node = sibling;
      }
      if (steps.length < 2) return;

      const card = document.createElement('div');
      card.className = 'session-card';
      const head = document.createElement('div');
      head.className = 'session-card-head';
      head.innerHTML = `<span>Ficha de la sesión</span><small>${steps.length} pasos</small>`;
      const list = document.createElement('ol');
      list.className = 'session-steps';
      steps.forEach(step => {
        const li = document.createElement('li');
        // data-step permite que la hoja de estilos dibuje el icono de línea de
        // cada paso (objetivo, problema, solución, código...), como las
        // secciones con icono del libro de patrones.
        li.dataset['step'] = step.number;
        const stepHead = document.createElement('div');
        stepHead.className = 'step-head';
        stepHead.innerHTML = `<i class="step-icon" aria-hidden="true"></i><b>${step.number.padStart(2, '0')}</b><em>${escapeHtml(step.label || `Paso ${step.number}`)}</em>`;
        const body = document.createElement('div');
        body.className = 'step-body';
        step.bodyNodes.forEach(bodyNode => body.appendChild(bodyNode));
        li.append(stepHead, body);
        list.appendChild(li);
      });
      card.append(head, list);
      insertAfter.insertAdjacentElement('afterend', card);
      steps.forEach(step => step.headingEl.remove());
    });
  }

  /**
   * "Profundización · Diseño: ..." es lectura complementaria sobre el proyecto
   * integrador. Se conserva íntegra, pero plegada al cierre del tema: el
   * recorrido principal (objetivo → teoría → demostración → práctica) no queda
   * interrumpido por un bloque largo que se repite en cada tema.
   */
  private collapseProjectDeepDives(container: HTMLElement): void {
    container.querySelectorAll<HTMLHeadingElement>('h4').forEach(heading => {
      const text = heading.textContent?.trim() ?? '';
      if (!/^Profundización\b/i.test(text) || heading.closest('.project-deep-dive')) return;
      const title = text.replace(/^Profundización\s*(?:·|:|-)?\s*(?:Diseño\s*(?:·|:|-)?\s*)?/i, '').trim() || 'Proyecto integrador';
      const details = document.createElement('details');
      details.className = 'project-deep-dive';
      const summary = document.createElement('summary');
      summary.innerHTML = `<span>Conexión con el proyecto integrador</span><strong>${escapeHtml(title)}</strong>`;
      const body = document.createElement('div');
      body.className = 'project-deep-dive-body';
      const nextSibling: Element | null = heading.nextElementSibling;
      heading.parentNode?.insertBefore(details, heading);
      details.appendChild(summary);
      // El título ya vive en el summary; conservarlo dentro duplicaría el rótulo.
      heading.remove();
      let node: Element | null = nextSibling;
      while (node && !(node instanceof HTMLHeadingElement && ['H2', 'H3', 'H4'].includes(node.tagName))) {
        const next: Element | null = node.nextElementSibling;
        body.appendChild(node);
        node = next;
      }
      details.appendChild(body);
    });
  }

  /**
   * "Conceptos clave: A, B, C" deja de ser una línea corrida con borde y pasa
   * a una caja de glosario reconocible, con un chip por término — el mismo
   * lenguaje visual que un recuadro de "términos clave" al inicio de una
   * sección de libro de texto (OpenStax, Halliday), en vez de texto corrido
   * fácil de saltarse al leer.
   */
  /**
   * Estándar de contenido (docs/ESTANDAR.md): convierte el Markdown
   * del tema en las piezas del libro de texto sin escribir HTML a mano.
   * - Ficha de término: párrafo con solo el término en negrita + lista cuyo
   *   primer punto es «Definición técnica:» → tarjeta con técnico y sencillo
   *   lado a lado y el resto (comparación, ejemplo, error típico) debajo.
   * - Recuadros: cita que empieza por «Error común.», «Buena práctica.»,
   *   «Prevenir errores.», «Rendimiento.» o «Ingeniería de software.».
   * - Bloques: «Objetivos», «El problema», «Glosario del tema», «Resumen» y
   *   «En el trabajo» reciben su estilo de libro.
   * Solo se mueven nodos ya renderizados; no se interpreta texto como HTML.
   */
  private enhanceTemplateBlocks(container: HTMLElement): void {
    container.querySelectorAll<HTMLParagraphElement>('p').forEach(paragraph => {
      const strong = paragraph.querySelector(':scope > strong:only-child');
      const list = paragraph.nextElementSibling;
      if (!strong || paragraph.textContent?.trim() !== strong.textContent?.trim()) return;
      if (!(list instanceof HTMLUListElement)) return;
      const items = Array.from(list.children).filter((li): li is HTMLLIElement => li instanceof HTMLLIElement);
      const label = (li: HTMLLIElement) => li.querySelector(':scope > strong:first-child')?.textContent?.trim().replace(/:$/, '') ?? '';
      if (!items.length || label(items[0]) !== 'Definición técnica') return;

      const card = document.createElement('div');
      card.className = 'term-card';
      const name = document.createElement('div');
      name.className = 'term-card-name';
      name.append(...Array.from(strong.childNodes));
      card.append(name);

      const pair = document.createElement('div');
      pair.className = 'term-card-pair';
      const extra = document.createElement('div');
      extra.className = 'term-card-extra';
      items.forEach(item => {
        const key = label(item);
        item.querySelector(':scope > strong:first-child')?.remove();
        const body = document.createElement('p');
        body.append(...Array.from(item.childNodes));
        if (body.firstChild?.nodeType === Node.TEXT_NODE) {
          const text = (body.firstChild.textContent ?? '').replace(/^\s+/, '');
          body.firstChild.textContent = text.charAt(0).toUpperCase() + text.slice(1);
        }
        if (key === 'Definición técnica' || key === 'En palabras sencillas') {
          const col = document.createElement('div');
          col.className = key === 'Definición técnica' ? 'term-card-col term-card-tech' : 'term-card-col term-card-plain';
          const small = document.createElement('small');
          small.textContent = key;
          col.append(small, body);
          pair.append(col);
        } else {
          const row = document.createElement('div');
          const b = document.createElement('b');
          b.textContent = `${key}: `;
          body.prepend(b);
          row.append(body);
          extra.append(row);
        }
      });
      card.append(pair);
      if (extra.childElementCount) card.append(extra);
      list.remove();
      paragraph.replaceWith(card);
    });

    const callouts: Record<string, string> = {
      'Error común': 'error', 'Buena práctica': 'good', 'Prevenir errores': 'prevent',
      'Rendimiento': 'performance', 'Ingeniería de software': 'engineering',
      'Problema real': 'problem', 'Modelo mental': 'mental', 'Trampa común': 'trap',
      'Regla práctica': 'good', 'En resumen': 'engineering', 'Por qué importa': 'performance',
      'Antes de seguir': 'prevent', 'Salida esperada': 'good', 'Si algo falla': 'trap',
      'Dudas frecuentes': 'mental', 'En palabras sencillas': 'mental',
      'En 60 segundos': 'quick60', 'Consejo de comunidad y producción': 'community',
      'Consejo de comunidad': 'community', 'Predice antes de ejecutar': 'predict',
      'Sí vs No': 'compare',
      'De dónde venimos': 'bridge-prev', 'Origen del ejemplo': 'origin', 'Hacia dónde vamos': 'bridge-next',
    };
    // Parte del contenido escribe los recuadros sin «>» («**Error común.** …» como párrafo suelto).
    // Se envuelven en un blockquote para que reciban el mismo estilo que los recuadros citados.
    container.querySelectorAll<HTMLParagraphElement>('p').forEach(paragraph => {
      if (paragraph.closest('blockquote, li, td, .term-card')) return;
      const strong = paragraph.firstElementChild;
      if (!strong || strong.tagName !== 'STRONG' || paragraph.firstChild !== strong) return;
      const key = (strong.textContent ?? '').trim().replace(/[.:]+$/, '');
      if (!callouts[key]) return;
      // Un rótulo solo («**Salida esperada:**» antes de un bloque de código) no es un recuadro.
      if ((paragraph.textContent ?? '').trim().length <= (strong.textContent ?? '').trim().length + 1) return;
      const quote = document.createElement('blockquote');
      paragraph.replaceWith(quote);
      quote.append(paragraph);
    });
    container.querySelectorAll<HTMLQuoteElement>('blockquote').forEach(quote => {
      const strong = quote.querySelector(':scope > p:first-child > strong:first-child');
      const rawKey = strong?.textContent?.trim() ?? '';
      const key = rawKey.replace(/[.:]+$/, '');
      const kind = callouts[key];
      if (!kind || !strong) return;
      quote.classList.add('callout', `callout-${kind}`);
      const head = document.createElement('div');
      head.className = 'callout-label';
      head.textContent = key;
      strong.remove();
      const first = quote.querySelector(':scope > p:first-child');
      if (first?.firstChild?.nodeType === Node.TEXT_NODE) first.firstChild.textContent = (first.firstChild.textContent ?? '').replace(/^\s+/, '');
      quote.prepend(head);
      if (kind === 'predict') {
        const answerP = Array.from(quote.querySelectorAll('p')).find(p => /^Respuesta:/i.test(p.textContent?.trim() ?? ''));
        if (answerP && !quote.querySelector('[data-reveal-answer]')) {
          answerP.classList.add('checkpoint-answer');
          answerP.hidden = true;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'checkpoint-reveal';
          btn.dataset['revealAnswer'] = '';
          btn.textContent = 'Revelar predicción';
          answerP.insertAdjacentElement('beforebegin', btn);
        }
      }
      if (kind === 'compare') {
        const items = Array.from(quote.querySelectorAll('li'));
        const goodItem = items.find(li => /^S[íi]\b|^✓|^Haz esto/i.test(li.textContent?.trim() ?? ''));
        const badItem = items.find(li => /^No\b|^✗|^Evita/i.test(li.textContent?.trim() ?? ''));
        if (goodItem && badItem) {
          goodItem.classList.add('compare-good');
          badItem.classList.add('compare-bad');
        }
      }
    });

    const blocks: Record<string, string> = {
      'Objetivos': 'block-objectives', 'El problema': 'block-problem', 'Glosario del tema': 'block-glossary',
      'Resumen': 'block-summary', 'En el trabajo': 'block-work',
    };
    container.querySelectorAll<HTMLHeadingElement>('h4').forEach(heading => {
      const cls = blocks[heading.textContent?.trim() ?? ''];
      if (!cls) return;
      heading.classList.add('block-heading', cls);
      if (cls !== 'block-summary') return;
      const box = document.createElement('div');
      box.className = 'summary-box';
      heading.before(box);
      box.append(heading);
      let next = box.nextElementSibling;
      while (next && !/^H[1-4]$/.test(next.tagName) && next.tagName !== 'DETAILS') {
        const move = next;
        next = next.nextElementSibling;
        box.append(move);
      }
    });
  }

  private renderKeyTerms(paragraph: HTMLElement, label: string): void {
    const rest = paragraph.textContent?.slice(label.length).replace(/^:/, '').trim() ?? '';
    const terms = rest.split(/,(?![^(]*\))/).map(term => term.trim()).filter(Boolean);
    if (!terms.length) {
      paragraph.classList.add('key-terms');
      return;
    }
    const box = document.createElement('div');
    box.className = 'key-terms';
    box.innerHTML = `<div class="key-terms-heading">Términos de esta sección</div><div class="key-terms-chips">${terms.map(term => `<span class="term-chip">${escapeHtml(term)}</span>`).join('')}</div>`;
    paragraph.replaceWith(box);
  }

  /**
   * "Checkpoint N.N" (Halliday/Resnick) intercala una pregunta conceptual corta
   * directamente en el cuerpo del texto, con la respuesta oculta hasta pedirla —
   * igual que las respuestas al final del libro. "Problema resuelto N.N" (Stewart)
   * exige una sección **Razonamiento:** explícita con los pasos, no solo el
   * resultado numérico.
   */
  private enhanceTextbookBlocks(container: HTMLElement): void {
    this.wrapLabeledBlocks(container, /^Checkpoint\s+[\d.]+/i, 'checkpoint', section => this.decorateCheckpoint(section));
    this.wrapLabeledBlocks(container, /^Problema resuelto\s+[\d.]+/i, 'sample-problem', section => this.decorateSampleProblem(section));
  }

  private enhanceEditorialLayers(container: HTMLElement): void {
    container.querySelectorAll('details').forEach(details => {
      const summary = details.querySelector('summary');
      const text = summary?.textContent?.trim().toLowerCase() ?? '';
      if (/^capa\s*1\b/i.test(text)) {
        details.classList.add('editorial-layer', 'editorial-layer-reading');
        details.open = true;
      } else if (/^capa\s*2\b/i.test(text)) {
        details.classList.add('editorial-layer', 'editorial-layer-build');
        details.open = true;
      } else if (text.includes('solución comentada') || text.includes('solucion comentada')) {
        details.classList.add('practical-challenge-solution');
        details.open = false;
      }
    });
    container.querySelectorAll('.editorial-layer-reading h4, .editorial-layer-build h4').forEach(h => {
      const el = h as HTMLElement;
      const t = el.textContent?.trim() ?? '';
      if (t.startsWith('►')) {
        el.classList.add('editorial-marker');
        el.textContent = t.replace(/^►\s*/, '');
      }
    });
  }

  /**
   * Despliega las capas Capa 1 (Lectura) y Capa 2 (Construcción) como secciones
   * editoriales lineales siempre visibles dentro del capítulo, como un libro continuo
   * sin ocultar código ni ejercicios detrás de pestañas o acordeones.
   */
  private transformEditorialLayersToBookSections(container: HTMLElement): void {
    container.querySelectorAll<HTMLElement>('.topic-body').forEach(body => {
      const reading = body.querySelector<HTMLDetailsElement>(':scope > details.editorial-layer-reading');
      const build = body.querySelector<HTMLDetailsElement>(':scope > details.editorial-layer-build');
      if (!reading && !build) return;
      if (body.querySelector(':scope > .editorial-flow')) return;

      const extractContent = (layer: HTMLDetailsElement | null): HTMLElement => {
        const panel = document.createElement('div');
        if (!layer) return panel;
        Array.from(layer.childNodes).forEach(node => {
          if (node instanceof HTMLElement && node.tagName === 'SUMMARY') return;
          panel.appendChild(node);
        });
        return panel;
      };

      const theoryBody = extractContent(reading);
      const labBody = extractContent(build);
      const verifyNodes = Array.from(labBody.querySelectorAll<HTMLElement>(':scope > .verifiable-exercise, :scope > .checkpoint'));
      const verifyBody = document.createElement('div');
      verifyNodes.forEach(node => verifyBody.appendChild(node));

      const sections: { id: string; kicker: string; label: string; body: HTMLElement }[] = [];
      if (theoryBody.children.length > 0 || theoryBody.textContent?.trim()) {
        sections.push({ id: 'teoria', kicker: 'Paso 1', label: 'Concepto y guía', body: theoryBody });
      }
      if (labBody.children.length > 0 || labBody.textContent?.trim()) {
        sections.push({ id: 'lab', kicker: 'Paso 2', label: 'Manos a la obra', body: labBody });
      }
      if (verifyBody.children.length > 0) {
        sections.push({ id: 'verificacion', kicker: 'Paso 3', label: 'Ponlo a prueba', body: verifyBody });
      }
      if (!sections.length) return;

      const flow = document.createElement('div');
      flow.className = 'editorial-flow';

      sections.forEach(section => {
        const block = document.createElement('section');
        block.className = 'editorial-layer-section';
        block.dataset['layer'] = section.id;

        const header = document.createElement('div');
        header.className = 'editorial-section-kicker';
        header.innerHTML = `<span>${escapeHtml(section.kicker)}</span><strong>${escapeHtml(section.label)}</strong>`;
        block.appendChild(header);
        block.appendChild(section.body);
        flow.appendChild(block);
      });

      const anchor = reading ?? build!;
      anchor.replaceWith(flow);
      if (reading && build) build.remove();
    });

    // Desenvuelve bloques previos o auxiliares marcados como Capa 1/2 fuera de .topic-body
    // para que el término "Capa 1 / Capa 2" nunca aparezca en pantalla.
    container.querySelectorAll<HTMLDetailsElement>('details.editorial-layer').forEach(layer => {
      const wrap = document.createElement('div');
      wrap.className = 'editorial-setup-block';
      Array.from(layer.childNodes).forEach(node => {
        if (node instanceof HTMLElement && node.tagName === 'SUMMARY') return;
        wrap.appendChild(node);
      });
      layer.replaceWith(wrap);
    });
  }

  private wrapLabeledBlocks(container: HTMLElement, pattern: RegExp, className: string, decorate: (section: HTMLElement) => void): void {
    const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>('h4')).filter(heading => pattern.test(heading.textContent?.trim() ?? ''));
    headings.forEach(heading => {
      if (heading.closest(`.${className}`)) return;
      const section = document.createElement('section');
      section.className = className;
      heading.parentNode?.insertBefore(section, heading);
      let node: Node | null = heading;
      while (node && (node === heading || !(node instanceof HTMLHeadingElement && ['H2', 'H3', 'H4'].includes(node.tagName)))) {
        const next: Node | null = node.nextSibling;
        section.appendChild(node);
        node = next;
      }
      decorate(section);
    });
  }

  private decorateCheckpoint(section: HTMLElement): void {
    const answer = Array.from(section.querySelectorAll('p')).find(p => /^Respuesta:/i.test(p.textContent?.trim() ?? ''));
    if (!answer) return;
    answer.classList.add('checkpoint-answer');
    answer.hidden = true;
    const reveal = document.createElement('button');
    reveal.type = 'button';
    reveal.className = 'checkpoint-reveal';
    reveal.dataset['revealAnswer'] = '';
    reveal.textContent = 'Mostrar respuesta';
    answer.insertAdjacentElement('beforebegin', reveal);
  }

  private decorateSampleProblem(section: HTMLElement): void {
    // No inventamos un razonamiento si el autor no lo escribió: sin el párrafo
    // **Razonamiento:** explícito, el bloque se muestra sin ese realce, en vez
    // de simular una explicación que no existe en el Markdown.
    const nodes = Array.from(section.childNodes);
    const reasoningStart = nodes.findIndex(node => node instanceof HTMLParagraphElement && /^Razonamiento:/i.test(node.textContent?.trim() ?? ''));
    if (reasoningStart === -1) return;
    const answerIndex = nodes.findIndex((node, index) => index > reasoningStart && node instanceof HTMLParagraphElement && /^Respuesta:/i.test(node.textContent?.trim() ?? ''));
    const end = answerIndex === -1 ? nodes.length : answerIndex;
    const wrap = document.createElement('div');
    wrap.className = 'sample-problem-reasoning';
    section.insertBefore(wrap, nodes[reasoningStart]);
    for (let i = reasoningStart; i < end; i += 1) {
      if (nodes[i].parentNode) wrap.appendChild(nodes[i]);
    }
    if (answerIndex !== -1) (nodes[answerIndex] as HTMLElement).classList.add('sample-problem-answer');
  }

  private enhanceVerifiableExercises(container: HTMLElement): void {
    const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>('h4'))
      .filter(heading => /^Ejercicio verificable\s+\d+/i.test(heading.textContent?.trim() ?? ''));
    headings.forEach((heading, index) => {
      if (heading.closest('.verifiable-exercise')) return;
      const answerParagraph = this.findExerciseAnswer(heading);
      const answerText = answerParagraph?.textContent?.replace(/^Respuesta esperada:\s*/i, '').trim();
      if (!answerParagraph || !answerText) return;

      const exerciseId = heading.id || `ejercicio-${index + 1}`;
      heading.id = exerciseId;
      const card = document.createElement('section');
      card.className = 'verifiable-exercise';
      card.dataset['exerciseId'] = exerciseId;
      card.dataset['answers'] = answerText;
      heading.parentNode?.insertBefore(card, heading);
      let node: Node | null = heading;
      while (node && (node === heading || !(node instanceof HTMLHeadingElement && ['H2', 'H3', 'H4'].includes(node.tagName)))) {
        const next: Node | null = node.nextSibling;
        card.appendChild(node);
        node = next;
      }
      const completed = this.progressService.isExerciseComplete(this.trackId(), this.moduleId(), exerciseId);
      const exactMatch = isExactMatchExercise(splitExerciseAnswers(answerText));
      const controls = document.createElement('div');
      controls.className = 'exercise-controls';
      if (exactMatch) {
        answerParagraph.hidden = true;
        controls.innerHTML = `
        <label for="answer-${escapeHtml(exerciseId)}">Tu respuesta</label>
        <div><input id="answer-${escapeHtml(exerciseId)}" type="text" autocomplete="off" spellcheck="false" ${completed ? 'disabled' : ''}><button type="button" data-verify-exercise ${completed ? 'disabled' : ''}>${completed ? 'Completado' : 'Verificar'}</button></div>
        <p class="exercise-feedback ${completed ? 'correct' : ''}" role="status" aria-live="polite">${completed ? 'Correcto. Esta práctica ya quedó guardada.' : 'Escribe la salida o concepto solicitado y compruébalo.'}</p>`;
      } else {
        answerParagraph.hidden = !completed;
        controls.innerHTML = `
        <div class="exercise-self-actions">
          ${completed ? '' : '<button type="button" class="checkpoint-reveal" data-reveal-exercise>Mostrar solución esperada</button>'}
          <button type="button" data-complete-exercise ${completed ? 'disabled' : ''}>${completed ? 'Completado' : 'Marcar como practicado'}</button>
        </div>
        <p class="exercise-feedback ${completed ? 'correct' : ''}" role="status" aria-live="polite">${completed ? 'Práctica verificada por ti y guardada.' : 'Resuélvelo en tu entorno y compara tu resultado con la solución esperada.'}</p>`;
      }
      card.appendChild(controls);
    });
  }

  /** Prácticas que se califican solas (bloques ```practica): puntos, repaso espaciado e insignia del capítulo. */
  private enhancePractice(container: HTMLElement): void {
    const trackId = this.trackId();
    const moduleId = this.moduleId();
    const prefix = `${this.track()?.shortName ?? trackId} · Cap. ${moduleId}`;
    const updateSummary = () => {
      const summary = container.querySelector<HTMLElement>('.practica-summary');
      if (!summary) return;
      const total = container.querySelectorAll('.practica-card').length;
      const done = container.querySelectorAll('.practica-card.is-correct').length;
      const count = summary.querySelector('.practica-count');
      if (count) count.textContent = `Llevas ${done} de ${total}.`;
      this.paintLadder(container);
    };
    const checkBadge = () => {
      const cards = Array.from(container.querySelectorAll<HTMLElement>('.practica-card'));
      if (!cards.length || !cards.every(card => card.classList.contains('is-correct'))) return;
      const title = this.module()?.title ?? `Capítulo ${moduleId}`;
      if (this.progressService.awardBadge(trackId, moduleId, title)) this.showBadgeBanner(container, title, cards.length);
    };
    enhancePracticeCards(container, {
      isDone: id => !this.progressService.isPracticeOpen(trackId, moduleId, id),
      onCorrect: (id, _label, firstTry) => {
        this.progressService.answerPractice(trackId, moduleId, id, firstTry);
        updateSummary();
        checkBadge();
      },
      onWrong: (id, label) => this.progressService.recordFailedExercise(trackId, moduleId, id, `${prefix}: ${label}`),
    });
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.practica-card'));
    cards.forEach((card, i) => {
      const step = card.querySelector('.practica-step');
      if (step) step.textContent = `Escalón ${i + 1} de ${cards.length} · `;
    });
    const total = cards.length;
    if (total && !container.querySelector('.practica-summary')) {
      const done = container.querySelectorAll('.practica-card.is-correct').length;
      const summary = document.createElement('aside');
      summary.className = 'practica-summary';
      summary.innerHTML = `<strong>Prácticas del capítulo:</strong> `
        + `<span class="practica-count">Llevas ${done} de ${total}.</span>`
        + `<div class="practica-ladder" aria-hidden="true"></div>`;
      const first = container.querySelector('.topic-card, h3, h2');
      first?.parentElement?.insertBefore(summary, first);
      this.paintLadder(container);
    }
  }

  /** Barra de escalones: un segmento por práctica, lleno cuando está resuelta; clic para ir a ella. */
  private paintLadder(container: HTMLElement): void {
    const ladder = container.querySelector<HTMLElement>('.practica-ladder');
    if (!ladder) return;
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.practica-card'));
    ladder.replaceChildren(...cards.map((card, i) => {
      const seg = document.createElement('button');
      seg.type = 'button';
      seg.className = 'practica-rung' + (card.classList.contains('is-correct') ? ' is-done' : '')
        + (card.classList.contains('practica-card--gancho') ? ' is-hook' : '')
        + (card.classList.contains('practica-card--mezcla') ? ' is-mix' : '');
      seg.title = `Escalón ${i + 1}`;
      seg.addEventListener('click', () => card.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return seg;
    }));
    ladder.removeAttribute('aria-hidden');
    ladder.setAttribute('role', 'group');
    ladder.setAttribute('aria-label', `Escalera: ${cards.filter(c => c.classList.contains('is-correct')).length} de ${cards.length} escalones subidos`);
  }

  private showBadgeBanner(container: HTMLElement, title: string, count: number): void {
    const banner = document.createElement('div');
    banner.className = 'practica-badge-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = `<span aria-hidden="true">✓</span><div><strong>Capítulo completo.</strong> «${escapeHtml(title)}»: resolviste las ${count} prácticas.</div>`;
    container.querySelector('.practica-summary')?.replaceWith(banner);
    if (!banner.isConnected) container.prepend(banner);
  }

  private findExerciseAnswer(heading: HTMLHeadingElement): HTMLParagraphElement | null {
    let node = heading.nextElementSibling;
    while (node && !/^H[234]$/.test(node.tagName)) {
      if (node instanceof HTMLParagraphElement && /^Respuesta esperada:/i.test(node.textContent?.trim() ?? '')) return node;
      node = node.nextElementSibling;
    }
    return null;
  }

  private normalizeExerciseAnswer(value: string): string {
    return normalizeExerciseAnswer(value);
  }

  private addSectionGuides(container: HTMLElement): void {
    const lab = container.querySelector<HTMLElement>('.section-laboratorio-practico');
    if (lab && !lab.querySelector('.target-demo')) {
      const target = document.createElement('aside');
      target.className = 'target-demo';
      target.innerHTML = `<small>Resultado que debes poder demostrar</small><strong>${escapeHtml(this.module()?.deliverable ?? 'Un incremento funcional, probado y reproducible.')}</strong>`;
      lab.querySelector(':scope > h2')?.insertAdjacentElement('afterend', target);
    }
  }

  private groupLessonSections(container: HTMLElement): void {
    const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>(':scope > h2'));
    const seen = new Set<string>();
    headings.forEach(heading => {
      if (heading.parentElement?.classList.contains('lesson-section')) return;
      const section = document.createElement('section');
      const title = heading.textContent?.trim() ?? '';
      const slug = slugify(title, seen);
      if (!heading.id) heading.id = slug;
      section.className = `lesson-section section-${slug}`;
      heading.parentNode?.insertBefore(section, heading);
      let node: Node | null = heading;
      while (node && (node === heading || !(node instanceof HTMLHeadingElement && node.tagName === 'H2'))) {
        const next: Node | null = node.nextSibling;
        section.appendChild(node);
        node = next;
      }
    });
  }

  private groupTopics(container: HTMLElement): void {
    const headings = Array.from(container.querySelectorAll<HTMLHeadingElement>('h3.topic-heading'));
    headings.forEach((heading, index) => {
      if (heading.parentElement?.classList.contains('topic-card')) return;
      const card = document.createElement('section');
      card.className = 'topic-card';
      card.dataset['topicIndex'] = String(index);
      heading.parentNode?.insertBefore(card, heading);
      let node: Node | null = heading;
      while (node && (node === heading || !(node instanceof HTMLHeadingElement && ['H2', 'H3'].includes(node.tagName)))) {
        const next: Node | null = node.nextSibling;
        card.appendChild(node);
        node = next;
      }
      const body = document.createElement('div');
      body.className = 'topic-body';
      let bodyNode = heading.nextSibling;
      while (bodyNode) {
        const next = bodyNode.nextSibling;
        body.appendChild(bodyNode);
        bodyNode = next;
      }
      card.classList.add('expanded');
      card.appendChild(body);
      this.addTopicTroubleshooting(body);
      this.addTopicFocusLink(body, index);
    });
  }

  /** Enlace permanente al tema como página propia; solo visible al abrir el tema. */
  private addTopicFocusLink(container: HTMLElement, index: number): void {
    const link = document.createElement('a');
    link.className = 'topic-focus-link';
    link.href = `/curso/${encodeURIComponent(this.trackId())}/${this.moduleId()}/tema/${index + 1}`;
    link.dataset['topicFocus'] = String(index + 1);
    link.textContent = 'Ver solo este tema';
    container.appendChild(link);
  }

  /** Muestra únicamente el tema pedido en /tema/:n y lo trae a la vista. */
  private applyTopicFocus(container: HTMLElement): void {
    const index = this.focusedTopicIndex();
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.topic-card'));
    if (index === null) {
      cards.forEach(item => {
        item.classList.add('expanded');
        item.classList.remove('topic-unfocused');
      });
      return;
    }
    const card = cards[index];
    if (!card) return;
    cards.forEach((item, position) => {
      const focused = position === index;
      item.classList.toggle('expanded', focused);
      item.classList.toggle('topic-unfocused', !focused);
    });
    requestAnimationFrame(() => card.scrollIntoView({ behavior: this.scrollBehavior(), block: 'start' }));
  }

  toggleBookMode(): void {
    const enabled = !this.bookMode();
    this.bookModeService.setEnabled(enabled);
    const container = this.lessonContent()?.nativeElement;
    if (!container) return;
    if (enabled) {
      if (!this.bookReady()) this.refreshBookStructure(container);
      this.applyInitialBookPage(container);
    } else {
      this.restoreChapterView(container);
    }
  }

  openTopicPage(index: number): void {
    this.setBookPage('topic', index);
  }

  previousBookPage(): void {
    this.goToBookPosition(this.bookPagePosition() - 1);
  }

  nextBookPage(): void {
    this.goToBookPosition(this.bookPagePosition() + 1);
  }

  selectBookPage(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'portada') this.setBookPage('front');
    else if (value === 'cierre') this.setBookPage('back');
    else {
      const index = Number(value.replace('tema-', '')) - 1;
      if (Number.isInteger(index) && index >= 0) this.setBookPage('topic', index);
    }
  }

  private setBookPage(kind: BookPageKind, topicIndex = 0, updateUrl = true): void {
    const index = kind === 'topic'
      ? Math.min(Math.max(0, topicIndex), Math.max(0, this.bookTopicCount() - 1))
      : 0;
    this.bookPageKind.set(kind);
    this.bookTopicIndex.set(index);
    const container = this.lessonContent()?.nativeElement;
    if (container) this.applyBookPage(container);
    this.updateReadingProgress();
    if (updateUrl) this.syncBookUrl(kind, index);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  private goToBookPosition(position: number): void {
    if (position <= 0) this.setBookPage('front');
    else if (position >= this.bookPageCount() - 1) this.setBookPage('back');
    else this.setBookPage('topic', position - 1);
  }

  private syncBookUrl(kind: BookPageKind, topicIndex: number): void {
    const pagina = kind === 'front' ? 'portada' : kind === 'back' ? 'cierre' : `tema-${topicIndex + 1}`;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { pagina },
      queryParamsHandling: 'merge',
      replaceUrl: true,
      // La página reemplaza al ancla de un tema: el número de página es ahora
      // la dirección canónica de lectura.
      fragment: undefined,
    });
  }

  private applyInitialBookPage(container: HTMLElement): void {
    if (!this.bookActive()) {
      this.restoreChapterView(container);
      return;
    }
    const page = this.pageForUrl(container);
    this.bookPageKind.set(page.kind);
    this.bookTopicIndex.set(page.topicIndex);
    this.applyBookPage(container, true);
  }

  private pageFromParam(param: string | null): { kind: BookPageKind; topicIndex: number } | null {
    return pageFromParam(param);
  }

  private pageForUrl(container: HTMLElement): { kind: BookPageKind; topicIndex: number } {
    const fragment = this.requestedFragment();
    return this.pageFromParam(this.pageParam())
      ?? (fragment ? this.pageForFragment(container, fragment) : { kind: 'front' as const, topicIndex: 0 });
  }

  private pageForFragment(container: HTMLElement, fragment: string): { kind: BookPageKind; topicIndex: number } {
    const target = container.querySelector<HTMLElement>(`#${CSS.escape(fragment)}`);
    const block = target?.closest<HTMLElement>('[data-book-page]');
    if (block) {
      const kind = block.dataset['bookPage'];
      const index = Number(block.dataset['bookTopic'] ?? 0);
      if (kind === 'topic') return { kind: 'topic', topicIndex: Number.isInteger(index) ? index : 0 };
      if (kind === 'back') return { kind: 'back', topicIndex: 0 };
      if (kind === 'front') return { kind: 'front', topicIndex: 0 };
    }
    const index = this.chapterTopicDetails().findIndex(detail => detail.fragment === fragment);
    return index >= 0 ? { kind: 'topic', topicIndex: index } : { kind: 'front', topicIndex: 0 };
  }

  /**
   * Clasifica el capítulo ya enriquecido en bloques de página. Se hace sobre
   * el DOM —después de agrupar temas y secciones— porque el Markdown no
   * distingue portada, tema y cierre: esa estructura la produce el lector.
   */
  private refreshBookStructure(container: HTMLElement): void {
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.topic-card'));
    const topics = this.chapterTopics();
    this.chapterTopicDetails.set(cards.map((card, index) => {
      const source = topics[index];
      const heading = card.querySelector<HTMLElement>(':scope > .topic-heading');
      const headingText = heading?.textContent ?? '';
      const meta = headingText.match(TOPIC_META)?.[0]?.replace(/^\s*·\s*/, '').trim() ?? '';
      const [level = '', duration = ''] = meta.split(/\s*·\s*/);
      this.decorateTopicSteps(card);
      const objective = this.captureTopicObjective(card);
      return {
        index,
        title: source?.title ?? this.topicTitle(heading ?? card),
        fragment: source?.fragment ?? heading?.id ?? '',
        level,
        duration,
        objective: objective?.text ?? '',
        objectiveLabel: objective?.label ?? '',
        // El formato Aprende/Practica/Aplica no tiene Paso 7; el objetivo ya
        // escrito es el texto del autor que describe el resultado del tema.
        summary: this.captureTopicSummary(card) || objective?.text || '',
      };
    }));

    let seenTopic = false;
    const mark = (element: Element, kind: BookPageKind, topicIndex?: number): void => {
      const block = element as HTMLElement;
      block.dataset['bookPage'] = kind;
      if (topicIndex === undefined) delete block.dataset['bookTopic'];
      else block.dataset['bookTopic'] = String(topicIndex);
      block.classList.remove('book-page-hidden');
      block.removeAttribute('inert');
      block.removeAttribute('aria-hidden');
    };

    Array.from(container.children).forEach(child => {
      const directCard = cards.indexOf(child as HTMLElement);
      if (directCard >= 0) {
        seenTopic = true;
        mark(child, 'topic', directCard);
        return;
      }
      if (child.matches('.lesson-section')) {
        const innerCards = Array.from(child.querySelectorAll<HTMLElement>(':scope > .topic-card'));
        if (!innerCards.length) {
          mark(child, seenTopic ? 'back' : 'front');
          return;
        }
        let passedTopics = false;
        Array.from(child.children).forEach(grand => {
          const index = cards.indexOf(grand as HTMLElement);
          if (index >= 0) {
            passedTopics = true;
            seenTopic = true;
            mark(grand, 'topic', index);
            return;
          }
          mark(grand, passedTopics ? 'back' : 'front');
        });
        return;
      }
      mark(child, seenTopic ? 'back' : 'front');
    });

    this.bookReady.set(cards.length > 0);
  }

  private applyBookPage(container: HTMLElement, scroll = false): void {
    const active = this.bookActive();
    container.classList.toggle('book-paged', active);
    const kind = this.bookPageKind();
    const topicIndex = this.bookTopicIndex();
    container.querySelectorAll<HTMLElement>('[data-book-page]').forEach(block => {
      const visible = !active
        || (block.dataset['bookPage'] === kind
          && (kind !== 'topic' || Number(block.dataset['bookTopic']) === topicIndex));
      block.classList.toggle('book-page-hidden', !visible);
      block.toggleAttribute('inert', !visible);
      if (visible) block.removeAttribute('aria-hidden');
      else block.setAttribute('aria-hidden', 'true');
    });
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.topic-card'));
    cards.forEach((card, index) => {
      card.classList.toggle('expanded', !active || index === topicIndex);
      card.classList.remove('topic-unfocused');
    });
    if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  private restoreChapterView(container: HTMLElement): void {
    container.classList.remove('book-paged');
    container.querySelectorAll<HTMLElement>('[data-book-page]').forEach(block => {
      block.classList.remove('book-page-hidden');
      block.removeAttribute('inert');
      block.removeAttribute('aria-hidden');
    });
    const cards = Array.from(container.querySelectorAll<HTMLElement>('.topic-card'));
    const focus = this.focusedTopicIndex();
    cards.forEach((card, index) => {
      const visible = focus === null || index === focus;
      card.classList.toggle('expanded', visible);
      card.classList.toggle('topic-unfocused', !visible);
    });
  }

  private decorateTopicSteps(card: HTMLElement): void {
    const steps = Array.from(card.querySelectorAll<HTMLElement>('.session-steps > li'));
    steps.forEach(step => {
      const label = step.querySelector('.step-head em')?.textContent?.trim() ?? '';
      if (/cierre|aplica/i.test(label)) step.classList.add('step-closing');
    });
  }

  /** Objetivo ya escrito por el autor en el Paso 1 (o en "Al terminar podrás"). */
  private captureTopicObjective(card: HTMLElement): { label: string; text: string } | null {
    const stepParagraphs = Array.from(card.querySelectorAll<HTMLParagraphElement>(
      '.session-steps li[data-step="1"] .step-body p',
    ));
    const bodyParagraphs = Array.from(card.querySelectorAll<HTMLParagraphElement>(
      '.topic-body > p, .topic-body .editorial-layer-reading > p, .topic-body .editorial-layer-section > div > p',
    ));
    const candidates = [...stepParagraphs, ...bodyParagraphs];
    let source: HTMLParagraphElement | undefined;
    let leadIndex = 0;
    let label = 'Al terminar podrás';
    for (const paragraph of candidates) {
      const match = TOPIC_OBJECTIVE.exec(paragraph.textContent ?? '');
      if (match) {
        source = paragraph;
        leadIndex = match.index + match[1].length;
        break;
      }
    }
    if (!source) {
      source = stepParagraphs.find(paragraph => TOPIC_OBJECTIVE_FUTURE.test(paragraph.textContent?.trim() ?? ''));
      if (source) label = 'Al finalizar';
    }
    if (!source) return null;
    // Si los prerrequisitos abren el párrafo, se separan para que el objetivo
    // quede solo en su párrafo: la cabecera lo repite y el requisito sigue visible.
    if (leadIndex > 0) this.splitLeadingText(source, leadIndex);
    const text = source.textContent ?? '';
    // Parte del contenido escribe el objetivo y los prerrequisitos en el mismo
    // párrafo. En modo libro se oculta el objetivo porque la cabecera lo repite,
    // así que el resto del párrafo se separa para no perder esa información.
    const boundary = /(?:Prerrequisitos?|Conocimiento previo)\s*:/i.exec(text)?.index ?? -1;
    if (boundary > 0) this.splitObjectiveParagraph(source, boundary);
    let raw = (boundary > 0 ? text.slice(0, boundary) : text).trim();
    // «Al finalizar este tema podrás:» seguido de una lista: el objetivo real son los puntos de la lista.
    const list = source.nextElementSibling;
    if (raw.endsWith(':') && list && (list.tagName === 'UL' || list.tagName === 'OL')) {
      const items = Array.from(list.querySelectorAll(':scope > li'))
        .map(item => (item.textContent ?? '').replace(/\s+/g, ' ').trim().replace(/[;.]$/, ''))
        .filter(Boolean);
      if (items.length) {
        source.classList.add('book-objective-lead');
        list.classList.add('book-objective-source');
        raw = items.join('; ');
        return { label: 'Al terminar podrás', text: this.clipSentence(raw, 280) };
      }
    }
    source.classList.add('book-objective-source');
    const lead = label === 'Al finalizar'
      ? /^Al finalizar\s*:?\s*/i
      : /^(?:Al (?:finalizar|terminar)(?:\s+est[ea]\s+(?:tema|módulo|capítulo))?\s+(?:vas a|podrás)|Objetivo(?:\s+del\s+tema)?)\s*:?\s*/i;
    return {
      label,
      text: this.clipSentence(raw.replace(lead, ''), 280),
    };
  }

  /** Mueve a un párrafo aparte lo que precede al objetivo dentro del mismo párrafo. */
  private splitLeadingText(paragraph: HTMLParagraphElement, index: number): void {
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    let consumed = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const length = node.textContent?.length ?? 0;
      if (index < consumed + length) {
        const range = document.createRange();
        range.setStart(paragraph, 0);
        range.setEnd(node, index - consumed);
        const prefix = document.createElement('p');
        prefix.className = 'book-prerequisite';
        prefix.append(range.extractContents());
        paragraph.before(prefix);
        return;
      }
      consumed += length;
    }
  }

  /** Mueve a un párrafo aparte lo que sigue al objetivo dentro del mismo párrafo. */
  private splitObjectiveParagraph(paragraph: HTMLParagraphElement, boundary: number): void {
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    let consumed = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const length = node.textContent?.length ?? 0;
      if (boundary < consumed + length) {
        const range = document.createRange();
        range.setStart(node, boundary - consumed);
        range.setEnd(paragraph, paragraph.childNodes.length);
        const remainder = document.createElement('p');
        remainder.className = 'book-prerequisite';
        remainder.append(range.extractContents());
        paragraph.after(remainder);
        return;
      }
      consumed += length;
    }
  }

  /** Cierre del tema ya escrito en el Paso 7; sirve de resumen del capítulo. */
  private captureTopicSummary(card: HTMLElement): string {
    const closing = card.querySelector<HTMLElement>('.session-steps li[data-step="7"] .step-body p, .session-steps li.step-closing .step-body p');
    return closing ? this.clipSentence(closing.textContent ?? '', 240) : '';
  }

  private clipSentence(text: string, limit: number): string {
    return clipSentence(text, limit);
  }

  /** Da ancla a la sección de práctica del capítulo cuando el autor la escribió. */
  private markChapterPractice(container: HTMLElement): boolean {
    // La práctica del capítulo es el bloque final que no es un tema: «Comprueba lo construido»
    // o «Ejercicios propuestos», que es como lo titula el formato actual de los cursos.
    const heading = Array.from(container.querySelectorAll<HTMLHeadingElement>('h2, h3'))
      .find(item => !item.classList.contains('topic-heading')
        && /^(?:Comprueba lo construido|Ejercicios propuestos)\b/i.test(item.textContent?.trim() ?? ''));
    if (!heading) return false;
    heading.id = LessonViewerComponent.PRACTICE_ANCHOR;
    return true;
  }

  isTopicDone(topic: IndexedTopic): boolean {
    return this.progressService.isTopicComplete(this.trackId(), this.moduleId(), topic.fragment);
  }

  private addTopicNavigation(headings: HTMLHeadingElement[], hasPractice: boolean): void {
    const trackId = this.trackId();
    const moduleId = this.moduleId();
    headings.forEach((heading, index) => {
      const card = heading.closest<HTMLElement>('.topic-card');
      const body = card?.querySelector<HTMLElement>(':scope > .topic-body');
      if (!body || body.querySelector('.topic-step-navigation')) return;
      const navigation = document.createElement('nav');
      navigation.className = 'topic-step-navigation';
      navigation.setAttribute('aria-label', `Navegación del tema ${index + 1}`);
      const previous = index > 0 ? headings[index - 1] : null;
      const next = index < headings.length - 1 ? headings[index + 1] : null;
      // En el último tema la flecha sigue hacia el capítulo siguiente en vez
      // de quedar vacía: la lectura continúa sin volver al pie.
      const followingModule = next ? null : this.nextModule();
      const baseRoute = `/curso/${encodeURIComponent(trackId)}/${moduleId}`;
      const followingLink = next
        ? `<a class="topic-next" href="${baseRoute}#${escapeHtml(next.id)}" data-topic-destination="${escapeHtml(next.id)}"><span>Siguiente →</span><small>${escapeHtml(this.topicTitle(next))}</small></a>`
        : followingModule
          ? `<a class="topic-next topic-module-next" href="/curso/${encodeURIComponent(trackId)}/${followingModule.id}" data-next-module="${followingModule.id}"><span>Capítulo siguiente →</span><small>${escapeHtml(followingModule.shortTitle)}</small></a>`
          : '<span class="topic-next-slot"></span>';
      const done = this.progressService.isTopicComplete(trackId, moduleId, heading.id);
      navigation.innerHTML = `
        ${previous ? `<a class="topic-prev" href="${baseRoute}#${escapeHtml(previous.id)}" data-topic-destination="${escapeHtml(previous.id)}"><span>← Anterior</span><small>${escapeHtml(this.topicTitle(previous))}</small></a>` : '<span class="topic-prev-slot"></span>'}
        <div class="topic-step-center">
          <strong>Tema ${index + 1} de ${headings.length}</strong>
          <button type="button" class="topic-complete${done ? ' done' : ''}" data-topic-complete="${escapeHtml(heading.id)}" aria-pressed="${done}">${done ? 'Tema leído' : 'Marcar tema como leído'}</button>
          ${hasPractice ? `<a class="topic-practice-link" href="${baseRoute}#${LessonViewerComponent.PRACTICE_ANCHOR}" data-practice-link>Práctica del capítulo</a>` : ''}
        </div>
        ${followingLink}`;
      body.appendChild(navigation);
    });
  }

  private topicTitle(heading: HTMLElement): string {
    const copy = heading.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('button, .section-number').forEach(el => el.remove());
    return cleanTopicTitle(copy.textContent ?? '');
  }

  private annotateTechnicalTerms(container: HTMLElement): void {
    const terms = glossaryFor(this.trackId()).sort((a, b) => b.term.length - a.term.length);
    const inlineCode = Array.from(container.querySelectorAll<HTMLElement>('.topic-body code:not(pre code)'));
    inlineCode.forEach(code => {
      const value = code.textContent?.trim();
      if (!value || code.closest('.technical-term')) return;
      const match = terms.find(item => item.term.toLocaleLowerCase() === value.toLocaleLowerCase());
      if (!match) return;
      const definition = document.createElement('span');
      definition.className = 'technical-term';
      definition.tabIndex = 0;
      definition.setAttribute('role', 'definition');
      definition.setAttribute('aria-label', `${match.term}: ${match.definition}`);
      definition.dataset['definition'] = match.definition;
      code.parentNode?.insertBefore(definition, code);
      definition.appendChild(code);
    });
  }

  /** Resalta en prosa la primera aparición de términos definidos en `Glosario del tema`. */
  private annotateModuleGlossary(container: HTMLElement): void {
    const entries: Array<{ term: string; definition: string }> = [];
    container.querySelectorAll<HTMLElement>('.term-card').forEach(card => {
      const term = card.querySelector('.term-card-name')?.textContent?.trim() ?? '';
      const plain = card.querySelector('.term-card-plain p')?.textContent?.trim()
        || card.querySelector('.term-card-tech p')?.textContent?.trim()
        || '';
      if (term.length >= 4 && plain) entries.push({ term, definition: plain });
    });
    if (!entries.length) return;

    entries.sort((a, b) => b.term.length - a.term.length);
    const seenTerms = new Set<string>();
    const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const candidateParagraphs = Array.from(container.querySelectorAll<HTMLParagraphElement>('.topic-body p'))
      .filter(p => !p.closest('.term-card, .checkpoint-answer, .verifiable-exercise, .practical-challenge-solution, blockquote.callout'));

    for (const entry of entries) {
      const key = entry.term.toLowerCase();
      if (seenTerms.has(key)) continue;
      const pattern = new RegExp(`\\b(${escapeRe(entry.term)})\\b`, 'i');
      for (const p of candidateParagraphs) {
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let matched = false;
        let textNode = walker.nextNode() as Text | null;
        while (textNode) {
          const parentEl = textNode.parentElement;
          if (parentEl && !parentEl.closest('code, a, strong, button, .technical-term')) {
            const val = textNode.nodeValue ?? '';
            const m = pattern.exec(val);
            if (m && m.index !== undefined) {
              const before = val.slice(0, m.index);
              const exact = m[0];
              const after = val.slice(m.index + exact.length);
              const badge = document.createElement('span');
              badge.className = 'technical-term inline-glossary-term';
              badge.tabIndex = 0;
              badge.setAttribute('role', 'definition');
              badge.setAttribute('aria-label', `${entry.term}: ${entry.definition}`);
              badge.dataset['definition'] = entry.definition;
              badge.textContent = exact;
              const frag = document.createDocumentFragment();
              if (before) frag.appendChild(document.createTextNode(before));
              frag.appendChild(badge);
              if (after) frag.appendChild(document.createTextNode(after));
              textNode.parentNode?.replaceChild(frag, textNode);
              seenTerms.add(key);
              matched = true;
              break;
            }
          }
          textNode = walker.nextNode() as Text | null;
        }
        if (matched) break;
      }
    }
  }

  private addTopicTroubleshooting(body: HTMLElement): void {
    // No inventamos explicaciones para rellenar huecos: si el autor no escribió
    // la sección, la lección debe mostrar esa deuda editorial en la auditoría,
    // no presentar una frase genérica como si fuera contenido pedagógico.

    const editorialErrors = Array.from(body.querySelectorAll<HTMLParagraphElement>('p')).find(paragraph => /^(?:Errores comunes|Errores frecuentes|Fallos comunes|Fallos frecuentes):/i.test(paragraph.textContent?.trim() ?? ''));
    if (!editorialErrors) return;
    const parent = editorialErrors.parentNode;
    const details = document.createElement('details');
    details.className = 'topic-troubleshooting editorial-troubleshooting';
    const summary = document.createElement('summary');
    summary.textContent = 'Errores comunes y cómo diagnosticarlos';
    parent?.insertBefore(details, editorialErrors);
    details.append(summary, editorialErrors);
  }

  async copyCode(event: Event): Promise<void> {
    const revealButton = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-reveal-answer]');
    if (revealButton) {
      const answer = revealButton.nextElementSibling as HTMLElement | null;
      if (answer) answer.hidden = false;
      revealButton.remove();
      return;
    }
    const revealExerciseButton = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-reveal-exercise]');
    if (revealExerciseButton) {
      const card = revealExerciseButton.closest<HTMLElement>('.verifiable-exercise');
      const answer = card ? Array.from(card.querySelectorAll('p')).find(p => /^Respuesta esperada:/i.test(p.textContent?.trim() ?? '')) : null;
      if (answer) answer.hidden = false;
      revealExerciseButton.remove();
      return;
    }
    const completeExerciseButton = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-complete-exercise]');
    if (completeExerciseButton) {
      const card = completeExerciseButton.closest<HTMLElement>('.verifiable-exercise');
      const answer = card ? Array.from(card.querySelectorAll('p')).find(p => /^Respuesta esperada:/i.test(p.textContent?.trim() ?? '')) : null;
      if (answer) answer.hidden = false;
      card?.querySelector('[data-reveal-exercise]')?.remove();
      const feedback = card?.querySelector<HTMLElement>('.exercise-feedback');
      if (feedback) {
        feedback.classList.add('correct');
        feedback.textContent = 'Práctica verificada por ti y guardada.';
      }
      if (card) {
        this.progressService.completeExercise(this.trackId(), this.moduleId(), card.dataset['exerciseId'] ?? 'ejercicio');
      }
      completeExerciseButton.disabled = true;
      completeExerciseButton.textContent = 'Completado';
      return;
    }
    const verifyButton = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-verify-exercise]');
    if (verifyButton) {
      const card = verifyButton.closest<HTMLElement>('.verifiable-exercise');
      const input = card?.querySelector<HTMLInputElement>('input');
      const feedback = card?.querySelector<HTMLElement>('.exercise-feedback');
      const accepted = splitExerciseAnswers(card?.dataset['answers'] ?? '').map(answer => this.normalizeExerciseAnswer(answer));
      const response = this.normalizeExerciseAnswer(input?.value ?? '');
      const correct = Boolean(response) && accepted.includes(response);
      if (feedback) {
        feedback.classList.toggle('correct', correct);
        feedback.classList.toggle('incorrect', !correct);
        feedback.textContent = correct
          ? 'Correcto. Compara tu respuesta con la ejecución y continúa.'
          : 'Todavía no coincide. Ejecuta el ejemplo, observa la salida y vuelve a intentarlo.';
      }
      if (correct && card && input) {
        this.progressService.completeExercise(this.trackId(), this.moduleId(), card.dataset['exerciseId'] ?? 'ejercicio');
        input.disabled = true;
        verifyButton.disabled = true;
        verifyButton.textContent = 'Completado';
      } else if (!correct && card && response) {
        const title = `${this.track()?.shortName ?? this.trackId()} · M${this.moduleId()} (${card.querySelector('h4')?.textContent?.trim() ?? 'Ejercicio'})`;
        this.progressService.recordFailedExercise(this.trackId(), this.moduleId(), card.dataset['exerciseId'] ?? 'ejercicio', title);
      }
      return;
    }
    const topicComplete = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-topic-complete]');
    if (topicComplete) {
      const key = topicComplete.dataset['topicComplete'];
      if (!key) return;
      this.progressService.toggleTopicComplete(this.trackId(), this.moduleId(), key);
      const done = this.progressService.isTopicComplete(this.trackId(), this.moduleId(), key);
      topicComplete.setAttribute('aria-pressed', String(done));
      topicComplete.classList.toggle('done', done);
      topicComplete.textContent = done ? 'Tema leído' : 'Marcar tema como leído';
      return;
    }
    const nextModuleLink = (event.target as HTMLElement).closest<HTMLAnchorElement>('[data-next-module]');
    if (nextModuleLink) {
      event.preventDefault();
      const destination = Number(nextModuleLink.dataset['nextModule']);
      if (Number.isInteger(destination)) this.goToModule(destination);
      return;
    }
    const practiceLink = (event.target as HTMLElement).closest<HTMLAnchorElement>('[data-practice-link]');
    if (practiceLink) {
      event.preventDefault();
      const container = this.lessonContent()?.nativeElement;
      if (this.bookActive() && this.bookReady()) {
        // La práctica vive en el cierre del capítulo; se salta a ella una vez
        // mostrada la página, sin dejar un ancla vacía en la dirección.
        this.setBookPage('back');
        requestAnimationFrame(() => container
          ?.querySelector<HTMLElement>(`#${LessonViewerComponent.PRACTICE_ANCHOR}`)
          ?.scrollIntoView({ behavior: this.scrollBehavior(), block: 'start' }));
        return;
      }
      container?.querySelector<HTMLElement>(`#${LessonViewerComponent.PRACTICE_ANCHOR}`)
        ?.scrollIntoView({ behavior: this.scrollBehavior(), block: 'start' });
      void this.router.navigate([], { relativeTo: this.route, fragment: LessonViewerComponent.PRACTICE_ANCHOR, replaceUrl: true });
      return;
    }
    const focusLink = (event.target as HTMLElement).closest<HTMLAnchorElement>('[data-topic-focus]');
    if (focusLink) {
      event.preventDefault();
      const index = focusLink.dataset['topicFocus'];
      if (index) void this.router.navigate(['/curso', this.trackId(), this.moduleId(), 'tema', index]);
      return;
    }
    const topicDestination = (event.target as HTMLElement).closest<HTMLAnchorElement>('[data-topic-destination]');
    if (topicDestination) {
      event.preventDefault();
      const id = topicDestination.dataset['topicDestination'];
      if (this.bookActive() && this.bookReady() && id) {
        const index = this.chapterTopicDetails().findIndex(detail => detail.fragment === id);
        if (index >= 0) {
          this.setBookPage('topic', index);
          return;
        }
      }
      const container = this.lessonContent()?.nativeElement;
      const destination = id && container ? container.querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null;
      const card = destination?.closest<HTMLElement>('.topic-card');
      if (destination && card) {
        card.classList.add('expanded');
        card.classList.remove('topic-unfocused');
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        destination.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        this.router.navigate([], { relativeTo: this.route, fragment: id, replaceUrl: true });
      }
      return;
    }
    const tabBtn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-topic-tab]');
    if (tabBtn) {
      const shell = tabBtn.closest<HTMLElement>('.topic-tabs-shell');
      const targetId = tabBtn.dataset['topicTab'];
      if (shell && targetId) {
        const showAll = shell.querySelector<HTMLButtonElement>('[data-topic-show-all]');
        if (showAll) {
          showAll.dataset['topicShowAll'] = 'false';
          showAll.setAttribute('aria-pressed', 'false');
          showAll.textContent = 'Ver todo';
        }
        shell.querySelectorAll<HTMLButtonElement>('[data-topic-tab]').forEach(btn => {
          btn.setAttribute('aria-selected', String(btn.dataset['topicTab'] === targetId));
        });
        shell.querySelectorAll<HTMLElement>('.topic-tab-panel').forEach(panel => {
          panel.hidden = panel.dataset['tabPanel'] !== targetId;
        });
      }
      return;
    }
    const showAllBtn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-topic-show-all]');
    if (showAllBtn) {
      const shell = showAllBtn.closest<HTMLElement>('.topic-tabs-shell');
      if (shell) {
        const nextAll = showAllBtn.dataset['topicShowAll'] !== 'true';
        showAllBtn.dataset['topicShowAll'] = String(nextAll);
        showAllBtn.setAttribute('aria-pressed', String(nextAll));
        showAllBtn.textContent = nextAll ? 'Modo pestañas' : 'Ver todo';
        if (nextAll) {
          shell.querySelectorAll<HTMLButtonElement>('[data-topic-tab]').forEach(btn => btn.setAttribute('aria-selected', 'false'));
          shell.querySelectorAll<HTMLElement>('.topic-tab-panel').forEach(panel => { panel.hidden = false; });
        } else {
          const firstBtn = shell.querySelector<HTMLButtonElement>('[data-topic-tab]');
          const firstId = firstBtn?.dataset['topicTab'];
          shell.querySelectorAll<HTMLButtonElement>('[data-topic-tab]').forEach((btn, idx) => btn.setAttribute('aria-selected', String(idx === 0)));
          shell.querySelectorAll<HTMLElement>('.topic-tab-panel').forEach(panel => { panel.hidden = panel.dataset['tabPanel'] !== firstId; });
        }
      }
      return;
    }
    const wrapButton = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-wrap-code]');
    if (wrapButton) {
      const wrapper = wrapButton.closest<HTMLElement>('.code-example');
      const wrapped = wrapper?.classList.toggle('wrap-lines') ?? false;
      wrapButton.setAttribute('aria-pressed', String(wrapped));
      wrapButton.textContent = wrapped ? 'Sin ajuste' : 'Ajustar';
      return;
    }
    const internalLink = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    if (internalLink) {
      const mouseEvent = event as MouseEvent;
      const modified = mouseEvent.metaKey || mouseEvent.ctrlKey || mouseEvent.shiftKey || mouseEvent.altKey || mouseEvent.button === 1;
      const rawHref = internalLink.getAttribute('href')?.trim() ?? '';
      if (!modified && !internalLink.hasAttribute('download') && internalLink.target !== '_blank' && rawHref) {
        if (rawHref.startsWith('#')) {
          event.preventDefault();
          const fragment = decodeURIComponent(rawHref.slice(1));
          const container = this.lessonContent()?.nativeElement;
          if (fragment && container) {
            if (this.bookActive() && this.bookReady()) {
              const page = this.pageForFragment(container, fragment);
              this.setBookPage(page.kind, page.topicIndex);
              requestAnimationFrame(() => this.scrollToRequestedFragment(container, fragment));
              return;
            }
            this.scrollToRequestedFragment(container, fragment);
            void this.router.navigate([], { relativeTo: this.route, fragment, replaceUrl: true });
          }
          return;
        }
        if (/^\/(?:curso|temario|catalogo)(?:\/|$|\?|#)|^\/$/.test(rawHref)) {
          event.preventDefault();
          void this.router.navigateByUrl(rawHref);
          return;
        }
      }
    }
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-copy-code]');
    if (!button) return;
    const pre = button.closest('.code-example')?.querySelector<HTMLPreElement>('pre');
    const code = pre?.dataset['rawCode'] ?? pre?.querySelector('code')?.textContent ?? '';
    let label = 'Copiado';
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Contexto no seguro o permiso denegado: el botón lo dice en vez de dejar una promesa rechazada.
      label = 'No se pudo copiar';
    }
    const id = button.dataset['copyCode'] ?? '';
    this.copiedCode.set(id);
    button.textContent = label;
    if (this.copyTimer) clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => {
      button.textContent = 'Copiar';
      this.copiedCode.set(null);
    }, 1800);
  }

  private scrollToRequestedFragment(container: HTMLElement, fragment: string): void {
    requestAnimationFrame(() => {
      const target = container.querySelector<HTMLElement>(`#${CSS.escape(fragment)}`);
      if (!target) return;
      const card = target.closest<HTMLElement>('.topic-card');
      if (card) {
        card.classList.add('expanded');
        card.classList.remove('topic-unfocused');
      }
      let details = target.closest<HTMLDetailsElement>('details');
      while (details) {
        details.open = true;
        details = details.parentElement?.closest<HTMLDetailsElement>('details') ?? null;
      }
      target.scrollIntoView({ behavior: this.scrollBehavior(), block: 'start' });
    });
  }

  scrollToSetup(event: Event): void {
    event.preventDefault();
    const container = this.lessonContent()?.nativeElement;
    if (!container) return;
    if (this.bookActive() && this.bookReady()) {
      this.setBookPage('front');
    }
    requestAnimationFrame(() => {
      const target = container.querySelector<HTMLElement>('[id^="antes-de-comenzar"], .lesson-section, h2');
      target?.scrollIntoView({ behavior: this.scrollBehavior(), block: 'start' });
    });
  }

  private scrollBehavior(): ScrollBehavior {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return scrollBehaviorFor(reduced);
  }


  private loadFontSize(): number {
    try {
      const saved = Number(readMigratedStorage('farolab-font-size', ['imperial-book-font-size']));
      if (Number.isFinite(saved) && saved >= 15 && saved <= 22) return saved;
    } catch {
      // localStorage no disponible: se ignora
    }
    return 17;
  }

  stepFontSize(delta: number): void {
    const next = Math.min(22, Math.max(15, this.fontSize() + delta));
    this.fontSize.set(next);
    try {
      localStorage.setItem('farolab-font-size', String(next));
    } catch {
      // localStorage no disponible: se ignora
    }
  }

  toggleComplete(): void {
    this.progressService.toggleModuleComplete(this.trackId(), this.moduleId());
  }

  goToModule(moduleId: number): void {
    this.router.navigate(['/curso', this.trackId(), moduleId]);
  }

  /** j/k siguen el orden de lectura; se ignoran al escribir o con un diálogo abierto. */
  @HostListener('window:keydown', ['$event'])
  onShortcut(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (document.querySelector('dialog[open]')) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName ?? ''))) return;
    if (this.bookActive() && this.bookReady()) {
      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        this.nextBookPage();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        this.previousBookPage();
        return;
      }
    }
    const key = event.key.toLowerCase();
    const destination = key === 'j' ? this.nextModule() : key === 'k' ? this.previousModule() : null;
    if (!destination) return;
    event.preventDefault();
    this.goToModule(destination.id);
  }

  jumpToTopic(event: Event, fragment: string): void {
    event.preventDefault();
    if (this.bookActive() && this.bookReady()) {
      const index = this.chapterTopicDetails().findIndex(detail => detail.fragment === fragment);
      if (index >= 0) {
        this.setBookPage('topic', index);
        return;
      }
    }
    const container = this.lessonContent()?.nativeElement;
    const destination = container?.querySelector<HTMLElement>(`#${CSS.escape(fragment)}`);
    const card = destination?.closest<HTMLElement>('.topic-card');
    if (destination && card) {
      card.classList.add('expanded');
      card.classList.remove('topic-unfocused');
      destination.scrollIntoView({ behavior: this.scrollBehavior(), block: 'start' });
    }
    void this.router.navigate([], { relativeTo: this.route, fragment, replaceUrl: true });
  }

  /** Monta cada bloque ```animacion como su componente, dentro del hueco que dejó content.service. */
  private mountAnimations(container: HTMLElement): void {
    this.destroyAnimations();
    container.querySelectorAll<HTMLElement>('.animacion-slot').forEach(slot => {
      const name = Array.from(slot.classList).find(c => c.startsWith('animacion--'))?.slice('animacion--'.length) ?? '';
      const entry = ANIMATIONS[name];
      if (!entry) return;
      const host = document.createElement('div');
      slot.replaceChildren(host);
      const ref = createComponent(entry.component, { environmentInjector: this.environmentInjector, hostElement: host });
      for (const [key, value] of Object.entries(entry.inputs ?? {})) ref.setInput(key, value);
      this.appRef.attachView(ref.hostView);
      this.mountedAnimations.push(ref);
    });
  }

  private destroyAnimations(): void {
    for (const ref of this.mountedAnimations) {
      this.appRef.detachView(ref.hostView);
      ref.destroy();
    }
    this.mountedAnimations = [];
  }

  ngOnDestroy(): void {
    this.destroyAnimations();
    ++this.lessonRequest;
    this.closeDiagram();
    this.restoreDiagram();
    window.removeEventListener('scroll', this.updateReadingProgress);
    if (this.copyTimer) clearTimeout(this.copyTimer);
  }
}
