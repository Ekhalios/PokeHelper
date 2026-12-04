import { describe, expect, it } from 'vitest';
import { normalizeSearch, toId } from './text';

describe('toId', () => {
  it('garde seulement a-z0-9 en minuscules', () => {
    expect(toId('Fire Fang')).toBe('firefang');
    expect(toId('Farfetch’d')).toBe('farfetchd');
    expect(toId('Tauros-Paldea-Aqua')).toBe('taurospaldeaaqua');
  });
});

describe('normalizeSearch', () => {
  it('retire accents, ponctuation et majuscules', () => {
    expect(normalizeSearch("Écras'Face")).toBe('ecrasface');
    expect(normalizeSearch('  Électrik ')).toBe('electrik');
    expect(normalizeSearch('Méga-Carchacrok')).toBe('megacarchacrok');
  });
});
