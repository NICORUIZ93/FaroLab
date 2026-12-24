import { CopiaProgreso, fusionarProgreso, mismoProgreso } from './fusion-progreso';
import { latestRenumberingVersion } from '../module-renumbering';

const copia = (modulos: number[], extra: Partial<CopiaProgreso> = {}): CopiaProgreso => ({
  format: 'farolab-progress', version: 1, exportedAt: '2026-12-24T00:00:00.000Z', renumberingVersion: latestRenumberingVersion(),
  tracks: { java: { completedModules: modulos, completedExercises: [], completedTopics: modulos.map(m => `${m}:tema`) } }, ...extra,
});
const modulos = (c: CopiaProgreso) => c.tracks['java'].completedModules;

describe('fusionarProgreso', () => {
  it('sin copia común conserva lo de los dos equipos', () => {
    expect(modulos(fusionarProgreso(copia([1, 2]), copia([2, 5]), null))).toEqual([1, 2, 5]);
  });

  it('respeta lo que se desmarcó en un equipo y suma lo nuevo del otro', () => {
    const r = fusionarProgreso(copia([1]), copia([1, 2, 3]), copia([1, 2]));
    expect(modulos(r)).toEqual([1, 3]);
    expect(r.tracks['java'].completedTopics.sort()).toEqual(['1:tema', '3:tema']);
  });

  it('suma los puntos ganados en cada equipo y no los cuenta dos veces', () => {
    const g = (xp: number) => ({ gamification: { xp } });
    expect(fusionarProgreso(copia([], g(130)), copia([], g(150)), copia([], g(100))).gamification?.xp).toBe(180);
    expect(fusionarProgreso(copia([], g(130)), copia([], g(150)), null).gamification?.xp).toBe(150);
  });

  it('un curso que solo está en un lado no se pierde', () => {
    const otra = copia([1]); otra.tracks['cloud'] = { completedModules: [4], completedExercises: [], completedTopics: [] };
    expect(fusionarProgreso(copia([1]), otra, copia([1])).tracks['cloud'].completedModules).toEqual([4]);
  });

  it('un repaso resuelto en un equipo no reaparece, y del repetido queda el más reciente', () => {
    const rep = (id: string, box: number, dia: string) => ({ trackId: 'java', moduleId: 1, exerciseId: id, label: id, recordedAt: `2026-12-${dia}T00:00:00Z`, box });
    const g = (reviews: ReturnType<typeof rep>[]) => ({ gamification: { reviews } });
    const r = fusionarProgreso(copia([], g([rep('b', 2, '20')])), copia([], g([rep('a', 0, '10'), rep('b', 1, '15')])), copia([], g([rep('a', 0, '10'), rep('b', 0, '10')])));
    expect(r.gamification?.reviews?.map(x => [x.exerciseId, x.box])).toEqual([['b', 2]]);
  });

  it('rechaza una copia de una versión más nueva en vez de dañarla', () => {
    expect(() => fusionarProgreso(copia([1]), copia([1], { renumberingVersion: latestRenumberingVersion() + 1 }), null)).toThrow(/Recarga/);
  });

  it('compara contenido sin mirar la fecha ni el orden', () => {
    expect(mismoProgreso(copia([1, 2]), copia([2, 1], { exportedAt: '2027-01-01T00:00:00.000Z' }))).toBe(true);
    expect(mismoProgreso(copia([1, 2]), copia([1]))).toBe(false);
  });
});
