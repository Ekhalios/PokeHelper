import { expect, it } from 'vitest';
import { calcStats } from './stats';
import { fixture } from '../test/fixture';

it('calcule les stats Random Battle (IV 31, EV 84)', () => {
  const s = calcStats(fixture.pokemon.garchomp.baseStats, 74);
  expect(s.hp).toBe(282);
  expect(s.atk).toBe(235);
  expect(s.spe).toBe(194);
  expect(calcStats(fixture.pokemon.corviknight.baseStats, 84)).toMatchObject({ hp: 302, spe: 161 });
});

it('applique les EV/IV du set', () => {
  expect(calcStats(fixture.pokemon.garchomp.baseStats, 74, { atk: 0 }).atk).toBe(220);
  expect(calcStats(fixture.pokemon.garchomp.baseStats, 74, {}, { spe: 0 }).spe).toBe(171);
});

it('Munja garde 1 PV', () => {
  expect(calcStats({ hp: 1, atk: 90, def: 45, spa: 30, spd: 30, spe: 40 }, 90).hp).toBe(1);
});
