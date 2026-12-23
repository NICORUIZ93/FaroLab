import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CloudCog, Search, BookOpen, ArrowUpRight, LucideAngularModule, LucideIconData, Moon, Play, Sun } from 'lucide-angular';
import { TRACKS } from '../course-data';
import { TRACK_GUIDES } from '../track-guides';
import { CommandPaletteService } from '../command-palette.service';
import { TRACK_ICONS } from '../icon-registry';
import { ProgressService } from '../progress.service';
import { ThemeService } from '../theme.service';
import { TopicIndexService } from '../topic-index.service';
import { ACADEMY_STAGES, LEARNING_ROUTES, TRACK_PREREQUISITES, academyTrackPosition, stageCover, stageForTrack } from '../learning-paths';

interface TrackCard {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  color: string;
  icon: LucideIconData;
  moduleCount: number;
  percent: number;
  totalHours: string;
  levels: string;
  modules: string[];
  outcome: string;
  category: string;
  topicCount: number;
  nextModuleId: number;
  guide: typeof TRACK_GUIDES[string];
  stage: string;
  prerequisites: string[];
  readiness: 'complete' | 'expanding';
  readinessLabel: string;
}

/** Biblioteca de cursos: cada track es un libro progresivo de cero a máster. */
@Component({
  selector: 'app-course-catalog',
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './course-catalog.html',
  styleUrl: './course-catalog.scss',
})
export class CourseCatalogComponent {
  readonly brandIcon = CloudCog;
  readonly icons = { Sun, Moon, Search, BookOpen, ArrowUpRight, Play };
  readonly stageCount = ACADEMY_STAGES.length;
  readonly palette = inject(CommandPaletteService);
  readonly query = signal('');
  readonly category = signal('all');
  readonly readinessFilter = signal<'all' | 'complete' | 'expanding'>('all');
  readonly categories = [
    { id: 'all', label: 'Todos los cursos' }, { id: 'base', label: 'Desde cero' },
    { id: 'web', label: 'Desarrollo web' }, { id: 'backend', label: 'Backend' },
    { id: 'mobile', label: 'Aplicaciones móviles' }, { id: 'platform', label: 'Infraestructura y DevOps' },
    { id: 'security', label: 'Seguridad' }, { id: 'engineering', label: 'Ingeniería' },
    { id: 'logistics', label: 'Logística' },
  ];
  readonly themeService = inject(ThemeService);
  readonly topicIndex = inject(TopicIndexService);
  readonly backupStatus = signal('');

  constructor(private readonly progressService: ProgressService) {}

  readonly cards = computed<TrackCard[]>(() =>
    [...TRACKS].sort((a, b) => academyTrackPosition(a.id) - academyTrackPosition(b.id)).map(track => {
      const readiness: TrackCard['readiness'] = track.modules.length >= 6 ? 'complete' : 'expanding';
      return {
        id: track.id,
        name: track.name,
        shortName: track.shortName,
        tagline: track.tagline,
        color: track.color,
        icon: TRACK_ICONS[track.icon],
        moduleCount: track.modules.length,
        percent: this.percentFor(track.id, track.modules.length),
        totalHours: this.totalHours(track.modules),
        levels: [...new Set(track.modules.map(module => module.level))].join(' → '),
        modules: track.modules.map(module => module.shortTitle),
        outcome: track.modules.at(-1)?.deliverable ?? 'Proyecto final de la ruta.',
        category: TRACK_GUIDES[track.id].category,
        topicCount: Object.values(this.topicIndex.data()[track.id] ?? {}).reduce((n, topics) => n + topics.length, 0),
        nextModuleId: this.progressService.nextPendingModuleId(track.id, track.modules.map(module => module.id)),
        guide: TRACK_GUIDES[track.id],
        stage: stageForTrack(track.id)?.title ?? 'Curso',
        prerequisites: TRACK_PREREQUISITES[track.id] ?? [],
        readiness,
        readinessLabel: readiness === 'complete' ? 'Ruta Cero → Máster' : `En expansión · ${track.modules.length} mód.`,
      };
    })
  );

  readonly routes = computed(() => LEARNING_ROUTES.map(route => ({
    ...route,
    steps: route.trackIds.map(id => this.cards().find(card => card.id === id)).filter((card): card is TrackCard => Boolean(card)),
  })));

  readonly filteredCards = computed(() => {
    const query = this.normalize(this.query());
    const readiness = this.readinessFilter();
    return this.cards().filter(card =>
      (this.category() === 'all' || card.category === this.category()) &&
      (readiness === 'all' || card.readiness === readiness) &&
      (!query || this.normalize([card.name, card.tagline, ...card.modules, ...card.guide.skills].join(' ')).includes(query) ||
        this.topicIndex.allTopics().some(topic => topic.trackId === card.id && this.normalize(topic.title).includes(query)))
    );
  });

  readonly completedModulesTotal = computed(() =>
    TRACKS.reduce((sum, track) => sum + this.progressService.trackProgress(track.id).completedModules.length, 0)
  );
  readonly totalModules = computed(() => this.cards().reduce((sum, card) => sum + card.moduleCount, 0));
  readonly courseCount = TRACKS.length;
  /** Primera visita (sin progreso): mostramos un hero de presentación en vez del bento de progreso. */
  readonly isNewVisitor = computed(() =>
    this.completedModulesTotal() === 0 && this.progressService.totalCompletedExercises() === 0,
  );
  readonly globalPercent = computed(() => {
    const total = this.totalModules();
    return total ? Math.round((this.completedModulesTotal() / total) * 100) : 0;
  });

  readonly areaMastery = computed(() => {
    const areas = this.categories.filter(c => c.id !== 'all');
    const cards = this.cards();
    return areas.map(area => {
      const items = cards.filter(c => c.category === area.id);
      const total = items.reduce((sum, c) => sum + c.moduleCount, 0);
      const done = items.reduce((sum, c) => sum + this.progressService.trackProgress(c.id).completedModules.length, 0);
      const percent = total ? Math.round((done / total) * 100) : 0;
      return { id: area.id, label: area.label, done, total, percent, courses: items.length };
    });
  });

  readonly activityHeatmap = computed(() => this.progressService.activityDays(56));
  readonly studyStreak = computed(() => this.progressService.currentStreak());
  readonly totalTopicsDone = computed(() => this.progressService.totalCompletedTopics());
  readonly totalExercisesDone = computed(() => this.progressService.totalCompletedExercises());
  readonly pendingReviews = computed(() => this.progressService.pendingReviews());
  readonly levelInfo = computed(() => this.progressService.levelInfo());
  readonly badges = computed(() => this.progressService.earnedBadges());
  readonly upcomingReviews = computed(() => this.progressService.scheduledReviews().length - this.pendingReviews().length);

  dismissReview(trackId: string, moduleId: number, exerciseId: string): void {
    this.progressService.dismissReview(trackId, moduleId, exerciseId);
  }

  trackGroups() {
    if (this.category() !== 'all' || this.readinessFilter() !== 'all' || this.query().trim()) {
      return [{
        number: '',
        title: this.categories.find(category => category.id === this.category())?.label ?? 'Cursos filtrados',
        description: this.query().trim() ? 'Resultados ordenados según la secuencia académica recomendada.' : 'Cursos filtrados en orden de prerrequisitos.',
        cards: this.filteredCards(),
      }];
    }
    return ACADEMY_STAGES
      .map(stage => ({ ...stage, cards: stage.trackIds.map(id => this.cards().find(card => card.id === id)).filter((card): card is TrackCard => Boolean(card)) }))
      .filter(group => group.cards.length > 0);
  }

  /** Primer curso de la ruta: se ofrece cuando todavía no hay nada empezado. */
  readonly firstCourse = computed(() => ACADEMY_STAGES.flatMap(stage => stage.trackIds)
    .map(id => this.cards().find(card => card.id === id))
    .find((card): card is TrackCard => Boolean(card)) ?? this.cards()[0]);

  prerequisiteNames(card: TrackCard): string {
    if (!card.prerequisites.length) return 'nada';
    return card.prerequisites
      .map(id => this.cards().find(candidate => candidate.id === id)?.shortName ?? id)
      .join(', ');
  }

  categoryCount(id: string): number { return this.cards().filter(card => id === 'all' || card.category === id).length; }
  updateQuery(event: Event): void { this.query.set((event.target as HTMLInputElement).value); }
  clearFilters(): void { this.query.set(''); this.category.set('all'); this.readinessFilter.set('all'); }
  scrollToSection(event: Event, id: string): void {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }
  private normalize(value: string): string { return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim(); }

  readonly resumableTracks = computed(() => TRACKS.flatMap(track => {
    const completed = this.progressService.trackProgress(track.id).completedModules;
    if (!completed.length) return [];
    const module = track.modules.find(module => !completed.includes(module.id));
    return module ? [{ trackId: track.id, name: track.shortName, module }] : [];
  }));

  /** Color de portada por etapa: pocos tonos oscuros y apagados, uno por etapa. */
  coverFor(trackId: string): string {
    return stageCover(trackId);
  }

  /** Tarjeta grande de «Continúa aprendiendo» (o «Para empezar» si no hay avance). */
  readonly resumeCard = computed(() => {
    const next = this.resumableTracks()[0];
    if (next) {
      const card = this.cards().find(candidate => candidate.id === next.trackId);
      return {
        label: 'Sigue donde ibas', title: next.module.title, course: card?.name ?? next.name,
        icon: card?.icon ?? this.icons.BookOpen, percent: card?.percent ?? 0, cover: this.coverFor(next.trackId),
        cta: 'Continuar', link: ['/curso', next.trackId, next.module.id],
      };
    }
    const first = this.firstCourse();
    if (!first) return null;
    return {
      label: 'Para empezar', title: first.name, course: `${first.moduleCount} capítulos, desde cero`,
      icon: first.icon, percent: first.percent, cover: this.coverFor(first.id),
      cta: 'Empezar', link: ['/curso', first.id, first.nextModuleId],
    };
  });

  private percentFor(trackId: string, totalModules: number): number {
    return this.progressService.percentComplete(trackId, totalModules);
  }

  private totalHours(modules: { duration: string }[]): string {
    const total = modules.reduce((sum, module) => {
      const match = module.duration.match(/(\d+(?:[.,]\d+)?)/);
      return sum + (match ? Number(match[1].replace(',', '.')) : 0);
    }, 0);
    return `${Math.round(total)} h`;
  }

  downloadProgressBackup(): void {
    try {
      const blob = new Blob([this.progressService.exportProgress()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'farolab-progreso.json';
      link.click();
      URL.revokeObjectURL(url);
      this.backupStatus.set('Copia de progreso descargada.');
    } catch (error) {
      this.backupStatus.set(error instanceof Error ? `No se pudo exportar: ${error.message}` : 'No se pudo exportar la copia de progreso.');
    }
  }

  async restoreProgress(fileInput: HTMLInputElement): Promise<void> {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      if (file.size > 1_000_000) {
        throw new Error('El archivo supera el tamaño máximo de 1 MB.');
      }
      this.progressService.importProgress(await file.text());
      this.backupStatus.set('Progreso restaurado y aplicado a las rutas.');
    } catch (error) {
      this.backupStatus.set(error instanceof Error ? `No se pudo restaurar: ${error.message}` : 'No se pudo restaurar la copia de progreso.');
    } finally {
      fileInput.value = '';
    }
  }
}
