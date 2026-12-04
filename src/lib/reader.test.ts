import { beforeEach, describe, expect, it } from 'vitest';
import '../../extension/reader-core.js';
import { isFeedPayload } from './snapshot';

type Reader = { readSnapshot: (app: unknown) => any; reset: () => void };
const reader = (globalThis as unknown as { PokeHelperReader: Reader }).PokeHelperReader;

/** Faux objet `app` reproduisant la structure de l'ancien client Showdown. */
function fakeApp(opts: { spectator?: boolean } = {}) {
  const myActive = {
    ident: 'p1: Corviknight', speciesForme: 'Corviknight', level: 80, hp: 230, maxhp: 288, status: '',
    boosts: { def: 1 }, terastallized: '', item: '', ability: '', moveTrack: [['Brave Bird', 1]],
  };
  const farActive = {
    ident: 'p2: Garchomp', speciesForme: 'Garchomp', level: 74, hp: 62, maxhp: 100, status: 'brn',
    boosts: {}, terastallized: 'Steel', item: 'Loaded Dice', ability: '', moveTrack: [['Fire Fang', 1], ['*Struggle', 0]],
  };
  const battle = {
    turn: 7, tier: '[Gen 9] Random Battle', weather: '', pseudoWeather: [['Electric Terrain', 3, 0]],
    mySide: { active: [myActive], sideConditions: {} },
    farSide: { active: [farActive], sideConditions: { reflect: ['Reflect', 1] } },
    myPokemon: opts.spectator ? null : [
      { ident: 'p1: Arbok', details: 'Arbok, L87, F', condition: '123/246 par', active: false, moves: ['gunkshot'], item: 'lifeorb', ability: 'intimidate', teraType: 'Dark' },
      { ident: 'p1: Corviknight', details: 'Corviknight, L80, M', condition: '230/288', active: true, moves: ['bravebird', 'bodypress', 'roost', 'uturn', 'defog'], item: 'leftovers', ability: 'mirrorarmor', baseAbility: 'mirrorarmor', teraType: 'Dragon' },
      { ident: 'p1: Pikachu', details: 'Pikachu, L93', condition: '0 fnt', active: false, moves: [], item: '', ability: 'static', teraType: 'Electric' },
    ],
  };
  return { curRoom: { id: 'battle-gen9randombattle-42', battle }, rooms: {} as Record<string, unknown> };
}

describe('reader-core', () => {
  beforeEach(() => reader.reset());

  it('lit mon Pokémon (set complet) et l’adversaire (ce qui est révélé)', () => {
    const s = reader.readSnapshot(fakeApp());
    expect(isFeedPayload(s)).toBe(true);
    expect(s).toMatchObject({ v: 1, roomId: 'battle-gen9randombattle-42', turn: 7, format: '[Gen 9] Random Battle' });
    expect(s.me).toMatchObject({
      species: 'Corviknight', level: 80, hpPercent: 79.9, boosts: { def: 1 },
      item: 'leftovers', ability: 'mirrorarmor', teraType: 'Dragon', moves: ['bravebird', 'bodypress', 'roost', 'uturn'],
    });
    expect(s.them).toMatchObject({
      species: 'Garchomp', level: 74, hpPercent: 62, status: 'brn', terastallized: 'Steel',
      item: 'Loaded Dice', revealedMoves: ['Fire Fang'],
    });
    expect(s.field).toEqual({
      weather: '', terrain: 'Electric Terrain', screens: true,
      mySide: { reflect: false, lightscreen: false, auroraveil: false },
      theirSide: { reflect: true, lightscreen: false, auroraveil: false },
    });
    expect(s.team).toEqual([
      { species: 'Arbok', level: 87, hpPercent: 50, status: 'par', fainted: false, active: false, item: 'lifeorb', ability: 'intimidate', teraType: 'Dark', terastallized: '', moves: ['gunkshot'] },
      { species: 'Corviknight', level: 80, hpPercent: 79.9, status: '', fainted: false, active: true, item: 'leftovers', ability: 'mirrorarmor', teraType: 'Dragon', terastallized: '', moves: ['bravebird', 'bodypress', 'roost', 'uturn'] },
      { species: 'Pikachu', level: 93, hpPercent: 0, status: '', fainted: true, active: false, item: '', ability: 'static', teraType: 'Electric', terastallized: '', moves: [] },
    ]);
  });

  it('en spectateur, mon côté n’a que les attaques révélées', () => {
    const s = reader.readSnapshot(fakeApp({ spectator: true }));
    expect(s.me.moves).toEqual(['Brave Bird']);
    expect(s.me.teraType).toBe('');
    expect(s.team).toBeNull();
  });

  it('renvoie null sans combat, et garde le dernier combat quand on change de salon', () => {
    expect(reader.readSnapshot({ curRoom: { id: 'lobby' }, rooms: {} })).toBeNull();
    const app = fakeApp();
    reader.readSnapshot(app);
    const elsewhere = { curRoom: { id: 'lobby' }, rooms: { 'battle-gen9randombattle-42': app.curRoom } };
    expect(reader.readSnapshot(elsewhere)?.roomId).toBe('battle-gen9randombattle-42');
  });
});
