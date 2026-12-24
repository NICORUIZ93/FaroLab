import { Injectable, computed, signal } from '@angular/core';
import { readMigratedStorage } from './brand-storage';
import { TRACKS } from './course-data';
import type { CopiaProgreso } from './cuenta/fusion-progreso';
import { applyRenumberings, latestRenumberingVersion, RENUMBERING_VERSION_KEY } from './module-renumbering';

export interface TrackProgress {
  completedModules: number[];
  completedExercises: string[];
  completedTopics: string[];
}

export interface ReviewItem {
  trackId: string;
  moduleId: number;
  exerciseId: string;
  label: string;
  recordedAt: string;
  /** Repaso espaciado: 0 = falló (toca ya); cada acierto sube un escalón y aplaza 1, 3 y 7 días. */
  box?: number;
  dueAt?: string;
}

export interface Badge {
  trackId: string;
  moduleId: number;
  title: string;
  earnedAt: string;
}

export interface LevelInfo {
  level: number;
  name: string;
  xp: number;
  /** Puntos dentro del nivel actual y puntos que pide el nivel. */
  into: number;
  span: number;
}

/** Días hasta el siguiente repaso según el escalón alcanzado. */
const REVIEW_INTERVALS_DAYS = [1, 3, 7];
const LEVEL_NAMES = ['Aprendiz', 'Practicante', 'Técnico', 'Analista', 'Diseñador', 'Ingeniero', 'Especialista', 'Experto', 'Maestro'];
const XP_PER_LEVEL = 150;

export interface ActivityDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3;
}

type ProgressState = Record<string, TrackProgress>;

const EMPTY_TRACK_PROGRESS: TrackProgress = {
  completedModules: [],
  completedExercises: [],
  completedTopics: [],
};
const STORAGE_KEY = 'farolab-progress-v2';
const ACTIVITY_KEY = 'farolab-activity-v1';
const REVIEW_KEY = 'farolab-review-v1';
const XP_KEY = 'farolab-xp-v1';
const BADGES_KEY = 'farolab-badges-v1';
const LEGACY_STORAGE_KEYS = {
  progress: ['academia-progress-v2'],
  activity: ['academia-activity-v1'],
  reviews: ['academia-review-v1'],
  xp: ['academia-xp-v1'],
  badges: ['academia-badges-v1'],
  renumbering: ['imperial-book-renumbering-version'],
};
const LEGACY_CLOUD_KEY = 'cloud-local-academy-progress';
const BACKUP_FORMAT = 'farolab-progress';
const LEGACY_BACKUP_FORMATS = ['imperial-book-progress', 'academia-floci-progress'];
const BACKUP_VERSION = 1;
const MAX_BACKUP_BYTES = 1_000_000;

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private state = signal<ProgressState>(this.loadInitialState());
  private activity = signal<Record<string, number>>(this.loadActivity());
  private reviews = signal<ReviewItem[]>(this.loadReviews());
  private xp = signal<number>(this.loadNumber(XP_KEY, LEGACY_STORAGE_KEYS.xp));
  private badges = signal<Badge[]>(this.loadList<Badge>(BADGES_KEY, LEGACY_STORAGE_KEYS.badges));

  /** Cambia cada vez que cambia algo que se guarda; lo observa la sincronización con la cuenta. */
  readonly revision = computed(() => ({
    pistas: this.state(), actividad: this.activity(), repasos: this.reviews(), puntos: this.xp(), insignias: this.badges(),
  }));

  private loadNumber(key: string, legacyKeys: readonly string[]): number {
    try {
      const n = Number(readMigratedStorage(key, legacyKeys) ?? 0);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
    } catch { return 0; }
  }

  private loadList<T>(key: string, legacyKeys: readonly string[]): T[] {
    try {
      const parsed = JSON.parse(readMigratedStorage(key, legacyKeys) ?? '[]');
      return Array.isArray(parsed) ? parsed as T[] : [];
    } catch { return []; }
  }

  private loadActivity(): Record<string, number> {
    try {
      const raw = readMigratedStorage(ACTIVITY_KEY, LEGACY_STORAGE_KEYS.activity);
      if (raw) return JSON.parse(raw) as Record<string, number>;
    } catch { /* ignore */ }
    return {};
  }

  private loadReviews(): ReviewItem[] {
    try {
      const raw = readMigratedStorage(REVIEW_KEY, LEGACY_STORAGE_KEYS.reviews);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as ReviewItem[];
      }
    } catch { /* ignore */ }
    return [];
  }

  private todayKey(offsetDays = 0): string {
    const d = new Date();
    d.setDate(d.getDate() - offsetDays);
    return d.toISOString().slice(0, 10);
  }

  private bumpActivity(): void {
    const key = this.todayKey(0);
    this.activity.update(map => {
      const next = { ...map, [key]: (map[key] ?? 0) + 1 };
      this.safeWriteStorage(ACTIVITY_KEY, JSON.stringify(next));
      return next;
    });
  }

  private loadInitialState(): ProgressState {
    try {
      const raw = readMigratedStorage(STORAGE_KEY, LEGACY_STORAGE_KEYS.progress);
      if (raw) return this.applyPendingRenumberings(JSON.parse(raw) as ProgressState);
    } catch {
      // localStorage corrupto: se ignora y se continúa con estado vacío
    }
    return this.migrateLegacyCloudProgress();
  }

  private safeWriteStorage(key: string, value: string): boolean {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  /** Traduce el progreso si algún curso renumeró módulos desde la última visita (specs/020). */
  private applyPendingRenumberings(state: ProgressState): ProgressState {
    const latest = latestRenumberingVersion();
    const applied = Number(readMigratedStorage(RENUMBERING_VERSION_KEY, LEGACY_STORAGE_KEYS.renumbering) ?? '0') || 0;
    if (applied >= latest) return state;
    const translated = applyRenumberings(state, applied);
    this.safeWriteStorage(STORAGE_KEY, JSON.stringify(translated));
    this.safeWriteStorage(RENUMBERING_VERSION_KEY, String(latest));
    return translated;
  }

  /** Migra una sola vez el progreso pre-existente (solo Cloud) al nuevo esquema multi-track. */
  private migrateLegacyCloudProgress(): ProgressState {
    try {
      const legacyRaw = localStorage.getItem(LEGACY_CLOUD_KEY);
      if (!legacyRaw) return {};
      const legacy = JSON.parse(legacyRaw) as Partial<TrackProgress>;
      const migrated: ProgressState = {
        cloud: {
          completedModules: legacy.completedModules ?? [],
          completedExercises: [],
          completedTopics: [],
        },
      };
      this.safeWriteStorage(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    } catch {
      return {};
    }
  }

  private persist(): void {
    this.safeWriteStorage(STORAGE_KEY, JSON.stringify(this.state()));
    // Lo que se guarda ya está en la numeración vigente.
    this.safeWriteStorage(RENUMBERING_VERSION_KEY, String(latestRenumberingVersion()));
  }

  exportProgress(): string {
    return JSON.stringify({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      renumberingVersion: latestRenumberingVersion(),
      tracks: this.state(),
      gamification: { xp: this.xp(), badges: this.badges(), reviews: this.reviews(), activity: this.activity() },
    }, null, 2);
  }

  /** Comprueba una copia sin aplicarla y la devuelve. Lanza un error si no es válida. */
  parseBackup(raw: string): CopiaProgreso {
    let copia: CopiaProgreso;
    try { copia = JSON.parse(raw) as CopiaProgreso; } catch { throw new Error('El archivo no contiene JSON válido.'); }
    this.validateRawBackupStructure(copia);
    return copia;
  }

  importProgress(raw: string): void {
    if (new TextEncoder().encode(raw).length > MAX_BACKUP_BYTES) {
      throw new Error('El archivo supera el tamaño máximo de 1 MB.');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('El archivo no contiene JSON válido.');
    }

    const fromVersion = Number((parsed as { renumberingVersion?: unknown }).renumberingVersion ?? 0) || 0;
    const rawProgress = this.validateRawBackupStructure(parsed);
    const migrated = applyRenumberings(rawProgress, fromVersion);
    const progress = this.validateMigratedTracks(migrated);
    if (!this.safeWriteStorage(STORAGE_KEY, JSON.stringify(progress))) {
      throw new Error('No hay espacio disponible en el navegador para guardar la copia.');
    }
    this.safeWriteStorage(RENUMBERING_VERSION_KEY, String(latestRenumberingVersion()));
    this.state.set(progress);
    this.importGamification((parsed as { gamification?: unknown }).gamification);
  }

  /** Puntos, insignias y repasos de la copia, si los trae; los datos raros se ignoran. */
  private importGamification(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const g = raw as { xp?: unknown; badges?: unknown; reviews?: unknown; activity?: unknown };
    if (typeof g.xp === 'number' && Number.isFinite(g.xp) && g.xp >= 0) {
      this.xp.set(Math.floor(g.xp));
      this.safeWriteStorage(XP_KEY, String(this.xp()));
    }
    const okString = (v: unknown, max = 200) => typeof v === 'string' && v.length <= max;
    if (Array.isArray(g.badges)) {
      const badges = g.badges.filter((b): b is Badge => !!b && okString(b.trackId, 80) && Number.isSafeInteger(b.moduleId) && okString(b.title) && okString(b.earnedAt, 40)).slice(0, 500);
      this.badges.set(badges);
      this.safeWriteStorage(BADGES_KEY, JSON.stringify(badges));
    }
    if (Array.isArray(g.reviews)) {
      const reviews = g.reviews.filter((r): r is ReviewItem => !!r && okString(r.trackId, 80) && Number.isSafeInteger(r.moduleId) && okString(r.exerciseId) && okString(r.label) && okString(r.recordedAt, 40)).slice(0, 200);
      this.reviews.set(reviews);
      this.safeWriteStorage(REVIEW_KEY, JSON.stringify(reviews));
    }
    if (g.activity && typeof g.activity === 'object' && !Array.isArray(g.activity)) {
      const dias = Object.entries(g.activity).filter(([d, n]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isSafeInteger(n) && (n as number) > 0).slice(-2000);
      this.activity.set(Object.fromEntries(dias) as Record<string, number>);
      this.safeWriteStorage(ACTIVITY_KEY, JSON.stringify(this.activity()));
    }
  }

  /** Clave `módulo:identificador` usada por ejercicios y temas completados. */
  private isValidTopicKey(key: unknown, totalModules: number): boolean {
    if (typeof key !== 'string') return false;
    const match = /^(\d+):.{1,200}$/.exec(key);
    return !!match && Number.isSafeInteger(Number(match[1])) && Number(match[1]) < totalModules;
  }

  private validateRawBackupStructure(value: unknown): ProgressState {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('La copia no tiene un formato reconocido.');
    }
    const backup = value as Record<string, unknown>;
    if (
      (backup['format'] !== BACKUP_FORMAT && !LEGACY_BACKUP_FORMATS.includes(String(backup['format']))) ||
      backup['version'] !== BACKUP_VERSION ||
      typeof backup['exportedAt'] !== 'string' ||
      Number.isNaN(Date.parse(backup['exportedAt'])) ||
      !backup['tracks'] ||
      typeof backup['tracks'] !== 'object' ||
      Array.isArray(backup['tracks'])
    ) {
      throw new Error('La copia no tiene un formato o versión compatibles.');
    }

    const tracks: ProgressState = {};
    const entries = Object.entries(backup['tracks']);
    if (entries.length > 100) {
      throw new Error('La copia contiene demasiadas rutas.');
    }
    for (const [trackId, progress] of entries) {
      if (!progress || typeof progress !== 'object' || Array.isArray(progress)) {
        throw new Error('La copia contiene datos de ruta inválidos.');
      }
      const track = progress as Record<string, unknown>;
      const modules = track['completedModules'];
      const exercises = track['completedExercises'];
      // Las copias v1 anteriores al seguimiento por tema no traen este campo.
      const topics = track['completedTopics'] ?? [];
      if (
        !Array.isArray(modules) ||
        modules.length > 1000 ||
        !modules.every(id => Number.isSafeInteger(id) && id >= 0) ||
        new Set(modules).size !== modules.length ||
        !Array.isArray(exercises) ||
        exercises.length > 10_000 ||
        !exercises.every(key => typeof key === 'string' && /^\d+:.{1,200}$/.test(key)) ||
        new Set(exercises).size !== exercises.length ||
        !Array.isArray(topics) ||
        topics.length > 10_000 ||
        !topics.every(key => typeof key === 'string' && /^\d+:.{1,200}$/.test(key)) ||
        new Set(topics).size !== topics.length
      ) {
        throw new Error(`La copia contiene progreso inválido para la ruta "${trackId}".`);
      }
      tracks[trackId] = {
        completedModules: modules,
        completedExercises: exercises,
        completedTopics: topics,
      };
    }
    return tracks;
  }

  private validateMigratedTracks(state: ProgressState): ProgressState {
    const tracks: ProgressState = {};
    const modulesByTrack = new Map(TRACKS.map(track => [track.id, track.modules.length]));
    for (const [trackId, progress] of Object.entries(state)) {
      // Módulos retirados durante una reestructuración (ej. __retirados_v5__) y shells vacíos tras migrar se descartan.
      if (trackId.startsWith('__retirados')) continue;
      const totalModules = modulesByTrack.get(trackId);
      const isEmpty = progress.completedModules.length === 0
        && progress.completedExercises.length === 0
        && progress.completedTopics.length === 0;
      if (!totalModules) {
        if (isEmpty) continue;
        throw new Error('La copia contiene datos de ruta inválidos.');
      }
      if (
        progress.completedModules.length > totalModules ||
        !progress.completedModules.every(id => Number.isSafeInteger(id) && id >= 0 && id < totalModules) ||
        !progress.completedExercises.every(key => this.isValidTopicKey(key, totalModules)) ||
        !progress.completedTopics.every(key => this.isValidTopicKey(key, totalModules))
      ) {
        throw new Error(`La copia contiene progreso inválido para la ruta "${trackId}".`);
      }
      tracks[trackId] = progress;
    }
    return tracks;
  }

  trackProgress(trackId: string): TrackProgress {
    return { ...EMPTY_TRACK_PROGRESS, ...(this.state()[trackId] ?? {}) };
  }

  isModuleComplete(trackId: string, moduleId: number): boolean {
    return this.trackProgress(trackId).completedModules.includes(moduleId);
  }

  percentComplete(trackId: string, totalModules: number): number {
    if (!totalModules) return 0;
    return Math.round((this.trackProgress(trackId).completedModules.length / totalModules) * 100);
  }

  toggleModuleComplete(trackId: string, moduleId: number): void {
    const current = this.trackProgress(trackId);
    const adding = !current.completedModules.includes(moduleId);
    const completedModules = adding
      ? [...current.completedModules, moduleId]
      : current.completedModules.filter(id => id !== moduleId);
    this.state.update(s => ({ ...s, [trackId]: { ...current, completedModules } }));
    if (adding) this.bumpActivity();
    this.persist();
  }

  isExerciseComplete(trackId: string, moduleId: number, exerciseId: string): boolean {
    return this.trackProgress(trackId).completedExercises.includes(`${moduleId}:${exerciseId}`);
  }

  completeExercise(trackId: string, moduleId: number, exerciseId: string): void {
    const current = this.trackProgress(trackId);
    const key = `${moduleId}:${exerciseId}`;
    this.dismissReview(trackId, moduleId, exerciseId);
    if (current.completedExercises.includes(key)) return;
    this.state.update(state => ({
      ...state,
      [trackId]: { ...current, completedExercises: [...current.completedExercises, key] },
    }));
    this.bumpActivity();
    this.persist();
  }

  isTopicComplete(trackId: string, moduleId: number, topicKey: string): boolean {
    return this.trackProgress(trackId).completedTopics.includes(`${moduleId}:${topicKey}`);
  }

  toggleTopicComplete(trackId: string, moduleId: number, topicKey: string): void {
    const current = this.trackProgress(trackId);
    const key = `${moduleId}:${topicKey}`;
    const adding = !current.completedTopics.includes(key);
    const completedTopics = adding
      ? [...current.completedTopics, key]
      : current.completedTopics.filter(item => item !== key);
    this.state.update(state => ({ ...state, [trackId]: { ...current, completedTopics } }));
    if (adding) this.bumpActivity();
    this.persist();
  }

  recordFailedExercise(trackId: string, moduleId: number, exerciseId: string, label: string): void {
    this.reviews.update(list => {
      const filtered = list.filter(
        item => !(item.trackId === trackId && item.moduleId === moduleId && item.exerciseId === exerciseId),
      );
      const now = new Date();
      const next = [{ trackId, moduleId, exerciseId, label, recordedAt: now.toISOString(), box: 0, dueAt: now.toISOString() }, ...filtered].slice(0, 200);
      this.safeWriteStorage(REVIEW_KEY, JSON.stringify(next));
      return next;
    });
  }

  dismissReview(trackId: string, moduleId: number, exerciseId: string): void {
    this.reviews.update(list => {
      const next = list.filter(
        item => !(item.trackId === trackId && item.moduleId === moduleId && item.exerciseId === exerciseId),
      );
      if (next.length !== list.length) this.safeWriteStorage(REVIEW_KEY, JSON.stringify(next));
      return next;
    });
  }

  /** Repasos que ya tocan (los antiguos, sin fecha, tocan siempre). */
  pendingReviews(): ReviewItem[] {
    const now = Date.now();
    return this.reviews().filter(item => !item.dueAt || Date.parse(item.dueAt) <= now);
  }

  /** Todos los repasos programados, toquen hoy o no. */
  scheduledReviews(): ReviewItem[] {
    return this.reviews();
  }

  private addDays(from: Date, days: number): string {
    const d = new Date(from);
    d.setDate(d.getDate() + days);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }

  private findReview(trackId: string, moduleId: number, exerciseId: string): ReviewItem | undefined {
    return this.reviews().find(item => item.trackId === trackId && item.moduleId === moduleId && item.exerciseId === exerciseId);
  }

  /** Una práctica que toca repasar se puede volver a responder aunque ya esté resuelta. */
  isPracticeOpen(trackId: string, moduleId: number, exerciseId: string): boolean {
    const review = this.findReview(trackId, moduleId, exerciseId);
    if (review && (!review.dueAt || Date.parse(review.dueAt) <= Date.now())) return true;
    return !this.isExerciseComplete(trackId, moduleId, exerciseId);
  }

  /**
   * Respuesta correcta en una práctica: primera vez da 10 puntos (5 si hubo errores);
   * en repaso da 3. Cada acierto aplaza el repaso 1, 3 y 7 días; el siguiente acierto lo saca del repaso.
   */
  answerPractice(trackId: string, moduleId: number, exerciseId: string, firstTry: boolean): number {
    const key = `${moduleId}:${exerciseId}`;
    const current = this.trackProgress(trackId);
    const review = this.findReview(trackId, moduleId, exerciseId);
    let points = 0;
    if (!current.completedExercises.includes(key)) {
      points = firstTry ? 10 : 5;
      this.state.update(state => ({ ...state, [trackId]: { ...current, completedExercises: [...current.completedExercises, key] } }));
      this.persist();
    } else if (review) {
      points = 3;
    }
    if (review) {
      const box = (review.box ?? 0) + 1;
      this.reviews.update(list => {
        const next = box > REVIEW_INTERVALS_DAYS.length
          ? list.filter(item => item !== review)
          : list.map(item => item === review ? { ...item, box, dueAt: this.addDays(new Date(), REVIEW_INTERVALS_DAYS[box - 1]) } : item);
        this.safeWriteStorage(REVIEW_KEY, JSON.stringify(next));
        return next;
      });
    }
    if (points) this.addXp(points);
    this.bumpActivity();
    return points;
  }

  addXp(points: number): void {
    this.xp.update(v => v + points);
    this.safeWriteStorage(XP_KEY, String(this.xp()));
  }

  levelInfo(): LevelInfo {
    const xp = this.xp();
    const level = Math.floor(xp / XP_PER_LEVEL) + 1;
    return { level, name: LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)], xp, into: xp % XP_PER_LEVEL, span: XP_PER_LEVEL };
  }

  earnedBadges(): Badge[] {
    return this.badges();
  }

  hasBadge(trackId: string, moduleId: number): boolean {
    return this.badges().some(b => b.trackId === trackId && b.moduleId === moduleId);
  }

  /** Insignia de capítulo dominado (todas sus prácticas resueltas). Da 25 puntos una sola vez. */
  awardBadge(trackId: string, moduleId: number, title: string): boolean {
    if (this.hasBadge(trackId, moduleId)) return false;
    this.badges.update(list => {
      const next = [...list, { trackId, moduleId, title, earnedAt: new Date().toISOString() }];
      this.safeWriteStorage(BADGES_KEY, JSON.stringify(next));
      return next;
    });
    this.addXp(25);
    return true;
  }

  activityDays(days = 56): ActivityDay[] {
    const map = this.activity();
    const result: ActivityDay[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const date = this.todayKey(i);
      const count = map[date] ?? 0;
      const level: 0 | 1 | 2 | 3 = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
      result.push({ date, count, level });
    }
    return result;
  }

  currentStreak(): number {
    const map = this.activity();
    let streak = 0;
    const startOffset = (map[this.todayKey(0)] ?? 0) > 0 ? 0 : 1;
    for (let i = startOffset; i < 365; i += 1) {
      if ((map[this.todayKey(i)] ?? 0) > 0) streak += 1;
      else break;
    }
    return streak;
  }

  totalCompletedExercises(): number {
    return Object.values(this.state()).reduce((sum, item) => sum + (item.completedExercises?.length ?? 0), 0);
  }

  /**
   * Primer módulo pendiente. Con la lista de ids del track se respeta su orden de estudio, que puede no
   * coincidir con la numeración (Control 1 estudia Bode, módulo 20, antes que el módulo 19).
   */
  nextPendingModuleId(trackId: string, modules: number | number[]): number {
    const ids = Array.isArray(modules) ? modules : Array.from({ length: modules }, (_, id) => id);
    const completed = this.trackProgress(trackId).completedModules;
    return ids.find(id => !completed.includes(id)) ?? ids[ids.length - 1] ?? 0;
  }
}
