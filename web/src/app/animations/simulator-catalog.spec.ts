import { describe, expect, it } from 'vitest';
import { ANIMATION_TITLES } from './animation-names';
import { SIMULATOR_CATALOG } from './simulator-catalog';

describe('simulator-catalog', () => {
  it('cada simulador del catálogo está registrado como animación', () => {
    for (const sim of SIMULATOR_CATALOG) {
      expect(ANIMATION_TITLES[sim.id], sim.id).toBeTruthy();
    }
  });

  it('todos los simuladores registrados aparecen en el catálogo', () => {
    const registered = Object.keys(ANIMATION_TITLES).filter((id) => id.endsWith('-simulador'));
    const listed = new Set(SIMULATOR_CATALOG.map((s) => s.id));
    expect(registered.filter((id) => !listed.has(id))).toEqual([]);
  });

  it('no repite identificadores y cada ruta apunta a un módulo de curso', () => {
    const ids = SIMULATOR_CATALOG.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const sim of SIMULATOR_CATALOG) {
      expect(sim.courseRoute[0]).toBe('/curso');
      expect(sim.courseRoute).toHaveLength(3);
    }
  });
});
