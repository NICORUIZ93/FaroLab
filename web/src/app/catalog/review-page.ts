import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { findTrack } from '../course-data';
import { ProgressService, ReviewItem } from '../progress.service';

interface ReviewGroup {
  trackId: string;
  courseName: string;
  items: ReviewItem[];
}

@Component({
  selector: 'app-review-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './review-page.html',
  styleUrl: './review-page.scss',
})
export class ReviewPageComponent {
  private readonly progress = inject(ProgressService);

  readonly level = computed(() => this.progress.levelInfo());
  readonly streak = computed(() => this.progress.currentStreak());

  readonly dueToday = computed(() => this.groupByCourse(this.progress.pendingReviews()));
  readonly upcoming = computed(() => {
    const dueKeys = new Set(this.progress.pendingReviews().map(this.keyOf));
    const later = this.progress.scheduledReviews().filter(r => !dueKeys.has(this.keyOf(r)));
    return this.groupByCourse(later);
  });

  readonly dueCount = computed(() => this.progress.pendingReviews().length);
  readonly upcomingCount = computed(() => this.upcoming().reduce((n, g) => n + g.items.length, 0));

  private keyOf(r: ReviewItem): string {
    return `${r.trackId}:${r.moduleId}:${r.exerciseId}`;
  }

  private groupByCourse(items: ReviewItem[]): ReviewGroup[] {
    const map = new Map<string, ReviewItem[]>();
    for (const item of items) {
      (map.get(item.trackId) ?? map.set(item.trackId, []).get(item.trackId)!).push(item);
    }
    return [...map.entries()]
      .map(([trackId, list]) => ({
        trackId,
        courseName: findTrack(trackId)?.name ?? trackId,
        items: list,
      }))
      .sort((a, b) => a.courseName.localeCompare(b.courseName));
  }

  dueDateLabel(item: ReviewItem): string {
    if (!item.dueAt) return '';
    const d = new Date(item.dueAt);
    return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  }

  dismiss(item: ReviewItem): void {
    this.progress.dismissReview(item.trackId, item.moduleId, item.exerciseId);
  }
}
