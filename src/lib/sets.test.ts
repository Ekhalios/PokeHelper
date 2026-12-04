import { expect, it } from 'vitest';
import { getSetInfo } from './sets';
import { fixture } from '../test/fixture';

it("fait l'union des rôles Random Battle", () => {
  const s = getSetInfo(fixture, 'garchomp');
  expect(s.inRandbats).toBe(true);
  expect(s.level).toBe(74);
  expect(s.moves.map((m) => m.id)).toEqual(['earthquake', 'firefang', 'stoneedge', 'swordsdance', 'outrage']);
  expect(s.moves[0].roles).toEqual(['Nettoyeur à boost', 'Support rapide']);
  expect(s.abilities).toEqual(['roughskin']);
  expect(s.items).toEqual(['loadeddice', 'lifeorb']);
  expect(s.teraTypes).toEqual(['Fire', 'Steel']);
  expect(s.estimated).toBe(false);
});

it('estime un Pokémon absent de Random Battle', () => {
  const s = getSetInfo(fixture, 'gible');
  expect(s).toMatchObject({ inRandbats: false, level: 100, estimated: true, items: [], teraTypes: [] });
  expect(s.moves.map((m) => m.id)).toEqual(['earthquake', 'outrage']);
  expect(s.abilities).toEqual(['sandveil', 'roughskin']);
});
