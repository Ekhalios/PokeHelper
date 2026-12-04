import { describe, expect, it } from 'vitest';
import { Dex } from '@pkmn/dex';
import { assemble, type RawRandbats } from './assemble';
import type { French } from './french';

const fakeFr = (overrides: Partial<French> = {}): French => ({
  speciesName: (n) => ({ 443: 'Griknot', 444: 'Carmache', 445: 'Carchacrok' } as Record<number, string>)[n] ?? `FR${n}`,
  genus: () => 'Pokémon Test',
  formName: (id) => `FR-${id}`,
  moveName: (id) => `fr-${id}`,
  moveDesc: () => 'desc',
  abilityName: (id) => `fr-${id}`,
  abilityDesc: () => 'desc',
  itemName: (id) => `fr-${id}`,
  itemDesc: () => 'desc',
  heightm: () => 1.9,
  ...overrides,
});

const rb: RawRandbats = {
  Garchomp: {
    level: 74, abilities: ['Rough Skin'], items: ['Loaded Dice'],
    roles: {
      'Setup Sweeper': { abilities: ['Rough Skin'], items: ['Loaded Dice'], teraTypes: ['Fire', 'Steel'], moves: ['Earthquake', 'Fire Fang', 'Scale Shot', 'Swords Dance'] },
      'Fast Support': { teraTypes: ['Steel'], moves: ['Earthquake', 'Outrage', 'Stealth Rock'], evs: { atk: 0 } },
    },
  },
};

const dex = Dex.forGen(9);
const sprite = (name: string) => ({ front: `front:${name}`, back: `back:${name}`, static: `static:${name}` });

describe('assemble', () => {
  it('produit des données FR cohérentes', async () => {
    const { data, learnsets, report } = await assemble(dex, fakeFr(), rb, sprite);
    expect(report.errors).toEqual([]);
    const g = data.pokemon.garchomp;
    expect(g).toMatchObject({
      name: 'Carchacrok', nameEn: 'Garchomp', types: ['Dragon', 'Ground'], hiddenAbility: 'roughskin',
      abilities: ['sandveil'], prevo: 'gabite', evoLabel: 'N.48', inRandbats: true, gen: 4, sprite: 'front:Garchomp', spriteBack: 'back:Garchomp', spriteStatic: 'static:Garchomp',
    });
    expect(g.formes[0]).toBe('garchomp');
    expect(data.pokemon.gabite.evos).toEqual(['garchomp']);
    expect(data.randbats.garchomp.level).toBe(74);
    expect(data.randbats.garchomp.roles.map((r) => r.name)).toEqual(['Nettoyeur à boost', 'Support rapide']);
    expect(data.randbats.garchomp.roles[1]).toMatchObject({ abilities: ['roughskin'], items: ['loadeddice'], evs: { atk: 0 } });
    expect(data.moves.firefang).toMatchObject({ name: 'fr-firefang', type: 'Fire', category: 'Physical', power: 65, accuracy: 95, tags: ['Contact', 'Morsure'] });
    expect(data.moves.swordsdance.accuracy).toBeNull();
    expect(learnsets.garchomp).toContain('earthquake');
    const gible = data.pokemon.gible;
    expect(gible.inRandbats).toBe(false);
    expect(gible.estimatedMoves.length).toBeGreaterThan(0);
    for (const id of gible.estimatedMoves) {
      const mv = data.moves[id];
      expect(['Dragon', 'Ground']).toContain(mv.type);
      expect(mv.category).not.toBe('Status');
    }
  });

  it('échoue si un élément Random Battle manque de traduction', async () => {
    const fr = fakeFr({ moveName: (id) => (id === 'outrage' ? undefined : `fr-${id}`) });
    const { report } = await assemble(dex, fr, rb, sprite);
    expect(report.errors.some((e) => e.includes('outrage'))).toBe(true);
  });

  it('échoue sur un rôle inconnu', async () => {
    const bad: RawRandbats = { Garchomp: { ...rb.Garchomp, roles: { 'Rôle Mystère': { moves: ['Earthquake'], teraTypes: [] } } } };
    const { report } = await assemble(dex, fakeFr(), bad, sprite);
    expect(report.errors.some((e) => e.includes('Rôle Mystère'))).toBe(true);
  });
});
