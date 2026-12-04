import { describe, expect, it } from 'vitest';
import { initialState, loadState, matchupReducer, saveState, STORAGE_KEY } from './matchupState';
import { fixture } from '../test/fixture';

describe('matchupReducer', () => {
  it('assign remet le côté à zéro', () => {
    let s = matchupReducer(initialState(), { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    s = matchupReducer(s, { type: 'setTera', side: 'them', tera: 'Steel' });
    s = matchupReducer(s, { type: 'assign', side: 'them', pokemonId: 'bronzong' });
    expect(s.them).toEqual({ pokemonId: 'bronzong', manualTypes: null, tera: null, activeAbility: null, pinned: [] });
  });
  it('toggleAbility active puis désactive', () => {
    let s = matchupReducer(initialState(), { type: 'toggleAbility', side: 'me', abilityId: 'levitate' });
    expect(s.me.activeAbility).toBe('levitate');
    s = matchupReducer(s, { type: 'toggleAbility', side: 'me', abilityId: 'levitate' });
    expect(s.me.activeAbility).toBeNull();
  });
  it('togglePin limite à 4 attaques', () => {
    let s = initialState();
    for (const m of ['a', 'b', 'c', 'd', 'e']) s = matchupReducer(s, { type: 'togglePin', moveId: m });
    expect(s.me.pinned).toEqual(['a', 'b', 'c', 'd']);
    s = matchupReducer(s, { type: 'togglePin', moveId: 'b' });
    expect(s.me.pinned).toEqual(['a', 'c', 'd']);
    expect(matchupReducer(s, { type: 'clearPins' }).me.pinned).toEqual([]);
  });
  it('setManualTypes bascule en mode types', () => {
    let s = matchupReducer(initialState(), { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    s = matchupReducer(s, { type: 'setManualTypes', side: 'them', types: ['Water'] });
    expect(s.them).toMatchObject({ pokemonId: null, manualTypes: ['Water'] });
    s = matchupReducer(s, { type: 'setManualTypes', side: 'them', types: null });
    expect(s.them.manualTypes).toBeNull();
  });
  it('swap échange les côtés et vide les épingles', () => {
    let s = matchupReducer(initialState(), { type: 'assign', side: 'me', pokemonId: 'corviknight' });
    s = matchupReducer(s, { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    s = matchupReducer(s, { type: 'togglePin', moveId: 'bravebird' });
    s = matchupReducer(s, { type: 'swap' });
    expect(s.me.pokemonId).toBe('garchomp');
    expect(s.them.pokemonId).toBe('corviknight');
    expect(s.me.pinned).toEqual([]);
  });
});

describe('persistance', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('sauvegarde puis recharge', () => {
    const st = memory();
    const s = matchupReducer(initialState(), { type: 'assign', side: 'them', pokemonId: 'garchomp' });
    saveState(st, s);
    expect(loadState(st, fixture)).toEqual(s);
  });
  it('ignore un JSON invalide ou un Pokémon inconnu', () => {
    const st = memory();
    st.setItem(STORAGE_KEY, '{oups');
    expect(loadState(st, fixture)).toEqual(initialState());
    st.setItem(STORAGE_KEY, JSON.stringify({ me: { pokemonId: 'inconnu' }, them: {} }));
    expect(loadState(st, fixture)).toEqual(initialState());
  });
});
