import { describe, expect, it } from 'vitest';
import { Dex } from '@pkmn/dex';
import { effectiveness, typeEffectiveness } from './typeChart';
import { TYPES } from './typeInfo';

describe('typeChart', () => {
  it('correspond exactement à la table de Showdown gén. 9', () => {
    const gen = Dex.forGen(9);
    const code: Record<number, number> = { 0: 1, 1: 2, 2: 0.5, 3: 0 };
    for (const def of TYPES) {
      const taken = gen.types.get(def).damageTaken as Record<string, number>;
      for (const atk of TYPES) {
        expect(typeEffectiveness(atk, def), `${atk} → ${def}`).toBe(code[taken[atk]]);
      }
    }
  });

  it('multiplie sur deux types', () => {
    expect(effectiveness('Ice', ['Dragon', 'Ground'])).toBe(4);
    expect(effectiveness('Electric', ['Dragon', 'Ground'])).toBe(0);
    expect(effectiveness('Fire', ['Flying', 'Steel'])).toBe(2);
    expect(effectiveness('Grass', ['Flying', 'Steel'])).toBe(0.25);
  });
});
