import { applyRenumberings, latestRenumberingVersion } from '../module-renumbering';
import type { Badge, ReviewItem, TrackProgress } from '../progress.service';

/** La misma copia que produce `ProgressService.exportProgress()`. */
export interface CopiaProgreso {
  format: string;
  version: number;
  exportedAt: string;
  renumberingVersion?: number;
  tracks: Record<string, TrackProgress>;
  gamification?: { xp?: number; badges?: Badge[]; reviews?: ReviewItem[]; activity?: Record<string, number> };
}

const VACIO: TrackProgress = { completedModules: [], completedExercises: [], completedTopics: [] };

/** Une dos listas; lo que estaba en la base y uno de los lados quitó, se quita. */
function unir<T>(local: readonly T[], nube: readonly T[], base: readonly T[], clave: (x: T) => unknown = x => x): T[] {
  const enLocal = new Set(local.map(clave));
  const enNube = new Set(nube.map(clave));
  const quitado = new Set(base.map(clave).filter(k => !enLocal.has(k) || !enNube.has(k)));
  const salida = new Map<unknown, T>();
  for (const x of [...nube, ...local]) if (!quitado.has(clave(x))) salida.set(clave(x), x);
  return [...salida.values()];
}

function aVersionActual(copia: CopiaProgreso): Record<string, TrackProgress> {
  const version = copia.renumberingVersion ?? 0;
  if (version > latestRenumberingVersion()) {
    throw new Error('Tu avance se guardó con una versión más nueva de la página. Recarga e inténtalo de nuevo.');
  }
  return applyRenumberings(copia.tracks, version);
}

/**
 * Fusión de tres vías: lo de este equipo, lo de la nube y la última copia que ambos compartieron (`base`).
 * Sin base se conserva todo lo de los dos lados: nunca se pierde avance por entrar en otro equipo.
 */
export function fusionarProgreso(local: CopiaProgreso, nube: CopiaProgreso, base: CopiaProgreso | null): CopiaProgreso {
  const l = aVersionActual(local);
  const n = aVersionActual(nube);
  const b = base ? aVersionActual(base) : {};
  const tracks: Record<string, TrackProgress> = {};
  for (const id of new Set([...Object.keys(n), ...Object.keys(l)])) {
    const [tl, tn, tb] = [l[id] ?? VACIO, n[id] ?? VACIO, b[id] ?? VACIO];
    tracks[id] = {
      completedModules: unir(tl.completedModules, tn.completedModules, tb.completedModules).sort((x, y) => x - y),
      completedExercises: unir(tl.completedExercises, tn.completedExercises, tb.completedExercises),
      completedTopics: unir(tl.completedTopics, tn.completedTopics, tb.completedTopics),
    };
  }
  const [gl, gn, gb] = [local.gamification ?? {}, nube.gamification ?? {}, base?.gamification ?? {}];
  const claveInsignia = (x: Badge) => `${x.trackId}:${x.moduleId}`;
  const claveRepaso = (x: ReviewItem) => `${x.trackId}:${x.moduleId}:${x.exerciseId}`;
  const masReciente = (lista: ReviewItem[]) => [...lista].sort((x, y) => x.recordedAt.localeCompare(y.recordedAt));
  const activity: Record<string, number> = { ...(gn.activity ?? {}) };
  for (const [dia, veces] of Object.entries(gl.activity ?? {})) activity[dia] = Math.max(activity[dia] ?? 0, veces);
  // Los puntos ganados en cada equipo desde la última vez se suman; sin base, cuenta el mayor.
  const xpBase = gb.xp ?? 0;
  const [xl, xn] = [gl.xp ?? 0, gn.xp ?? 0];
  const xp = base ? xpBase + Math.max(0, xl - xpBase) + Math.max(0, xn - xpBase) : Math.max(xl, xn);

  return {
    format: local.format,
    version: local.version,
    exportedAt: new Date().toISOString(),
    renumberingVersion: latestRenumberingVersion(),
    tracks,
    gamification: {
      xp,
      badges: unir(gl.badges ?? [], gn.badges ?? [], [], claveInsignia),
      reviews: unir(masReciente([...(gn.reviews ?? []), ...(gl.reviews ?? [])]), gn.reviews ?? [], [], claveRepaso)
        .filter(r => {
          const estaba = (gb.reviews ?? []).some(x => claveRepaso(x) === claveRepaso(r));
          const en = (lista?: ReviewItem[]) => (lista ?? []).some(x => claveRepaso(x) === claveRepaso(r));
          return !estaba || (en(gl.reviews) && en(gn.reviews));
        }),
      activity,
    },
  };
}

/** Compara el contenido, sin la fecha de exportación. */
export function mismoProgreso(a: CopiaProgreso, b: CopiaProgreso): boolean {
  const limpio = (c: CopiaProgreso) => {
    const orden = (v: unknown): unknown =>
      Array.isArray(v) ? v.map(orden).sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y)))
      : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => x.localeCompare(y)).map(([k, x]) => [k, orden(x)]))
      : v;
    const tracks = Object.fromEntries(Object.entries(c.tracks).filter(([, t]) =>
      t.completedModules.length + t.completedExercises.length + t.completedTopics.length > 0));
    return JSON.stringify(orden({ tracks, g: c.gamification ?? {} }));
  };
  return limpio(a) === limpio(b);
}
