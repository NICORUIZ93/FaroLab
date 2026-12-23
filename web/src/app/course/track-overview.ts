import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Award, Check, LucideAngularModule } from 'lucide-angular';
import { map } from 'rxjs';
import { CourseModule, findTrack } from '../course-data';
import { courseLevelLabel } from '../course-module.model';
import { TRACK_GUIDES } from '../track-guides';
import { ProgressService } from '../progress.service';
import { IndexedTopic, TopicIndexService } from '../topic-index.service';
import { TopicTitle, plainTitle } from '../topic-title';
import { TRACK_PREREQUISITES, stageCover } from '../learning-paths';

type ModuleStatus = 'next' | 'in-progress' | 'done' | 'available';
type StackFilter = 'all' | 'spring' | 'node';

interface ModuleGroup {
  level: CourseModule['level'];
  modules: CourseModule[];
}

@Component({
  selector: 'app-track-overview',
  imports: [CommonModule, RouterLink, LucideAngularModule, TopicTitle],
  templateUrl: './track-overview.html',
  styleUrl: './track-overview.scss',
})
export class TrackOverviewComponent {
  readonly icons = { Check, Award };
  readonly levelLabel = courseLevelLabel;
  readonly topicIndex = inject(TopicIndexService);
  readonly progressService = inject(ProgressService);
  private readonly route = inject(ActivatedRoute);

  readonly trackId = toSignal(
    this.route.parent!.paramMap.pipe(map(params => params.get('trackId') ?? '')),
    { initialValue: this.route.parent?.snapshot.paramMap.get('trackId') ?? '' },
  );
  readonly track = computed(() => findTrack(this.trackId()));
  readonly guide = computed(() => TRACK_GUIDES[this.trackId()]);
  readonly prerequisites = computed(() => (TRACK_PREREQUISITES[this.trackId()] ?? [])
    .map(id => findTrack(id))
    .filter((track): track is NonNullable<typeof track> => Boolean(track)));
  readonly stackFilter = signal<StackFilter>('all');
  readonly hasDualStack = computed(() => {
    const modules = this.track()?.modules ?? [];
    return modules.some(m => m.title.startsWith('Ruta Spring')) && modules.some(m => m.title.startsWith('Ruta Node'));
  });
  readonly percent = computed(() => {
    const track = this.track();
    return track ? this.progressService.percentComplete(track.id, track.modules.length) : 0;
  });
  readonly nextModuleId = computed(() => {
    const track = this.track();
    return track ? this.progressService.nextPendingModuleId(track.id, track.modules.map(module => module.id)) : 0;
  });
  readonly groups = computed<ModuleGroup[]>(() => {
    const track = this.track();
    if (!track) return [];
    const filter = this.stackFilter();
    const visible = track.modules.filter(module => {
      if (!this.hasDualStack() || filter === 'all') return true;
      return filter === 'spring' ? module.title.startsWith('Ruta Spring') : module.title.startsWith('Ruta Node');
    });
    const order: CourseModule['level'][] = ['Fundamentos', 'Aplicación', 'Integración', 'Experto'];
    return order
      .map(level => ({ level, modules: visible.filter(module => module.level === level).sort((a, b) => a.id - b.id) }))
      .filter(group => group.modules.length > 0);
  });

  readonly completedCount = computed(() => {
    const track = this.track();
    return track ? track.modules.filter(module => this.progressService.isModuleComplete(track.id, module.id)).length : 0;
  });

  /** Mismo color de portada que la tarjeta del curso en el inicio. */
  readonly cover = computed(() => stageCover(this.trackId()));

  prerequisiteNames(): string {
    return this.prerequisites().map(track => track.shortName).join(', ');
  }

  setStackFilter(filter: StackFilter): void {
    this.stackFilter.set(filter);
  }

  scrollToModules(event: Event): void {
    event.preventDefault();
    const target = document.getElementById('module-list');
    if (!target) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  stackLabel(module: CourseModule): 'Spring Boot' | 'Node.js' | null {
    if (module.title.startsWith('Ruta Spring')) return 'Spring Boot';
    if (module.title.startsWith('Ruta Node')) return 'Node.js';
    return null;
  }

  topicCount(moduleId: number): number {
    return this.topicIndex.topics(this.trackId(), moduleId).length;
  }

  moduleTopics(moduleId: number): IndexedTopic[] {
    return this.topicIndex.topics(this.trackId(), moduleId);
  }

  protected readonly plainTitle = plainTitle;

  status(moduleId: number): ModuleStatus {
    const track = this.track();
    if (!track) return 'available';
    if (this.progressService.isModuleComplete(track.id, moduleId)) return 'done';
    if (moduleId === this.nextModuleId()) return 'next';
    const modulePosition = track.modules.findIndex(module => module.id === moduleId);
    const nextPosition = track.modules.findIndex(module => module.id === this.nextModuleId());
    if (modulePosition >= 0 && nextPosition >= 0 && modulePosition < nextPosition) return 'in-progress';
    return 'available';
  }

  statusLabel(moduleId: number): string {
    return {
      next: 'Siguiente',
      'in-progress': 'En curso',
      done: 'Completado',
      available: 'Disponible',
    }[this.status(moduleId)];
  }

  totalTopics(): number {
    return this.track()?.modules.reduce((total, module) => total + this.topicCount(module.id), 0) ?? 0;
  }

  private durationValue(duration: string): number {
    const match = duration.match(/(\d+(?:[.,]\d+)?)/);
    return match ? Number(match[1].replace(',', '.')) : 0;
  }

  moduleHours(modules: CourseModule[]): string {
    const hours = modules.reduce((total, module) => total + this.durationValue(module.duration), 0);
    return `${Math.round(hours)} h`;
  }

  groupCompletedCount(modules: CourseModule[]): number {
    const track = this.track();
    if (!track) return 0;
    return modules.filter(m => this.progressService.isModuleComplete(track.id, m.id)).length;
  }

  groupPercent(modules: CourseModule[]): number {
    if (!modules.length) return 0;
    return Math.round((this.groupCompletedCount(modules) / modules.length) * 100);
  }
}
