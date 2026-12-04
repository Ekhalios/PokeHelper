import { describe, expect, it } from 'vitest';
import { getSetInfo } from './sets';
import { isFeedPayload, snapshotToState, type BattleSnapshot } from './snapshot';
import { fixture } from '../test/fixture';

const mon = (species: string, extra: Record<string, unknown> = {}) => ({
  species, level: 80, hpPercent: 100, status: '', boosts: {}, terastallized: '', item: '', ability: '', ...extra,
});

const snap = (over: Partial<BattleSnapshot> = {}): BattleSnapshot => ({
  v: 1, roomId: 'battle-gen9randombattle-1', turn: 3, format: '[Gen 9] Random Battle',
  me: { ...mon('Corviknight', { item: 'leftovers', ability: 'mirrorarmor' }), teraType: 'Dragon', moves: ['bravebird', 'bodypress', 'roost', 'uturn'] },
  them: { ...mon('Garchomp', { hpPercent: 62.5, item: 'Loaded Dice' }), revealedMoves: ['Fire Fang'] },
  field: { weather: '', terrain: '', screens: false },
  ...over,
});

describe('snapshotToState', () => {
  it('remplit mon côté avec mon vrai set', () => {
    const s = snapshotToState(fixture, snap());
    expect(s.me.pokemonId).toBe('corviknight');
    expect(s.me.pinned).toEqual(['bravebird', 'bodypress', 'roost', 'uturn']);
    expect(s.me.activeAbility).toBe('mirrorarmor');
    expect(s.me.live).toMatchObject({ item: 'leftovers', hpPercent: 100 });
    expect(s.me.tera).toBeNull();
  });

  it('remplit le côté adverse avec ce qui est révélé', () => {
    const s = snapshotToState(fixture, snap());
    expect(s.them.pokemonId).toBe('garchomp');
    expect(s.them.live).toMatchObject({ item: 'loadeddice', hpPercent: 62.5, revealedMoves: ['firefang'] });
    expect(s.them.activeAbility).toBeNull();
  });

  it('applique le Téra actif', () => {
    const s = snapshotToState(fixture, snap({ them: { ...mon('Garchomp', { terastallized: 'Steel' }), revealedMoves: [] } }));
    expect(s.them.tera).toBe('Steel');
  });

  it('signale une espèce inconnue', () => {
    const s = snapshotToState(fixture, snap({ them: { ...mon('Missingno'), revealedMoves: [] } }));
    expect(s.them.pokemonId).toBeNull();
    expect(s.them.live?.unknownSpecies).toBe('Missingno');
  });

  it('gère le spectateur (pas de set connu) et l’absence de Pokémon', () => {
    const s = snapshotToState(fixture, snap({ me: { ...mon('Corviknight'), teraType: '', moves: [] }, them: null }));
    expect(s.me.pinned).toEqual([]);
    expect(s.them.pokemonId).toBeNull();
  });
});

it('les attaques révélées filtrent les rôles Random Battle', () => {
  expect(getSetInfo(fixture, 'garchomp', ['outrage']).roles.map((r) => r.name)).toEqual(['Support rapide']);
  expect(getSetInfo(fixture, 'garchomp', ['outrage']).items).toEqual(['lifeorb']);
  expect(getSetInfo(fixture, 'garchomp', ['earthquake']).roles).toHaveLength(2);
  expect(getSetInfo(fixture, 'garchomp', ['pound']).roles).toHaveLength(2);
});

it('isFeedPayload valide la forme des messages', () => {
  expect(isFeedPayload(null)).toBe(true);
  expect(isFeedPayload({ v: 1, error: 'unreadable' })).toBe(true);
  expect(isFeedPayload(snap())).toBe(true);
  expect(isFeedPayload({ v: 2 })).toBe(false);
  expect(isFeedPayload('coucou')).toBe(false);
});

it('fieldFromSnapshot traduit météo, terrain et écrans', async () => {
  const { fieldFromSnapshot } = await import('./snapshot');
  expect(fieldFromSnapshot({
    weather: 'snowscape', terrain: 'Electric Terrain', screens: true,
    mySide: { reflect: false, lightscreen: true, auroraveil: false },
    theirSide: { reflect: true, lightscreen: false, auroraveil: false },
  })).toEqual({
    weather: 'Snow', terrain: 'Electric',
    meScreens: { reflect: false, lightscreen: true, auroraveil: false },
    themScreens: { reflect: true, lightscreen: false, auroraveil: false },
  });
  expect(fieldFromSnapshot({ weather: '', terrain: '', screens: false })).toMatchObject({ weather: null, terrain: null });
  expect(fieldFromSnapshot(undefined)).toBeUndefined();
});
