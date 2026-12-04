import { describe, expect, it } from 'vitest';
import { computeMatchup } from './matchup';
import { emptySide, initialState, type MatchupState } from './matchupState';
import { fixture } from '../test/fixture';

const state = (me: Partial<MatchupState['me']>, them: Partial<MatchupState['them']>): MatchupState =>
  ({ me: { ...emptySide(), ...me }, them: { ...emptySide(), ...them } });

describe('computeMatchup', () => {
  it('Corvaillus (moi) contre Carchacrok', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'corviknight' }, { pokemonId: 'garchomp' }));
    expect(v.theirAttacks?.damaging.map(({ moveId, multiplier }) => ({ moveId, multiplier }))).toEqual([
      { moveId: 'firefang', multiplier: 2 },
      { moveId: 'stoneedge', multiplier: 1 },
      { moveId: 'outrage', multiplier: 0.5 },
      { moveId: 'earthquake', multiplier: 0 },
    ]);
    expect(v.theirAttacks?.status).toEqual(['swordsdance']);
    expect(v.myAttacks?.damaging[0]).toMatchObject({ moveId: 'bravebird', multiplier: 1 });
    const fang = v.theirAttacks!.damaging[0].damage!;
    expect(fang.minPct).toBeGreaterThan(0);
    expect(fang.maxPct).toBeGreaterThan(fang.minPct);
    expect(v.theirAttacks!.damaging.find((l) => l.moveId === 'earthquake')!.damage).toMatchObject({ maxPct: 0 });
    expect(v.myAttacks?.status).toEqual(['bulkup', 'roost']);
    expect(v.speed).toMatchObject({ mine: 161, theirs: 194, result: 'slower', notes: [] });
    expect(v.them.activeAbility).toBe('roughskin');
    expect(v.me.activeAbility).toBeNull();
  });

  it('signale les talents possibles qui modifient les types', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp' }, { pokemonId: 'bronzong' }));
    expect(v.them.warnAbilities).toEqual(['levitate', 'heatproof']);
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'earthquake')?.multiplier).toBe(2);
    expect(v.speed?.notes).toEqual([
      'Archéodong peut tenir un Mouchoir Choix : Vitesse 162',
      'Archéodong peut frapper en premier avec Vive-Attaque (+1)',
    ]);
  });

  it('applique le talent activé', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp' }, { pokemonId: 'bronzong', activeAbility: 'levitate' }));
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'earthquake')?.multiplier).toBe(0);
    expect(v.them.warnAbilities).toEqual(['heatproof']);
  });

  it('applique le Téra défensif', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'corviknight' }, { pokemonId: 'garchomp', tera: 'Steel' }));
    expect(v.them.defTypes).toEqual(['Steel']);
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'bodypress')?.multiplier).toBe(2);
  });

  it('garde toutes mes attaques même quand certaines sont choisies (le filtrage est fait à l’affichage)', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp', pinned: ['earthquake'] }, { pokemonId: 'bronzong' }));
    expect(v.myAttacks?.damaging.map((l) => l.moveId)).toEqual(['earthquake', 'firefang', 'outrage', 'stoneedge']);
    expect(v.myAttacks?.status).toEqual(['swordsdance']);
  });

  it('gère les types manuels et les côtés vides', () => {
    const v = computeMatchup(fixture, state({ pokemonId: 'garchomp' }, { manualTypes: ['Water', 'Flying'] }));
    expect(v.them.defense?.weak).toEqual([{ type: 'Electric', mult: 4 }, { type: 'Rock', mult: 2 }]);
    expect(v.myAttacks?.damaging.find((l) => l.moveId === 'earthquake')?.multiplier).toBe(0);
    expect(v.theirAttacks).toBeNull();
    expect(v.speed).toBeNull();
    const empty = computeMatchup(fixture, initialState());
    expect(empty.me.defense).toBeNull();
    expect(empty.myAttacks).toBeNull();
  });
});
