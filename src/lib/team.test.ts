import { describe, expect, it } from 'vitest';
import { evaluateTeam, verdictOf } from './team';
import { snapshotToState, type SnapshotTeamMon } from './snapshot';
import { fixture } from '../test/fixture';

const mon = (species: string, over: Partial<SnapshotTeamMon> = {}): SnapshotTeamMon => ({
  species, level: 80, hpPercent: 100, status: '', fainted: false, active: false,
  item: '', ability: '', teraType: '', terastallized: '', moves: [], ...over,
});

describe('verdictOf', () => {
  it('classe les switchs', () => {
    expect(verdictOf(80, 90, true, 100)).toBe('bad');
    expect(verdictOf(40, 30, false, 35)).toBe('bad');
    expect(verdictOf(30, 60, false, 100)).toBe('good');
    expect(verdictOf(30, 20, true, 100)).toBe('good');
    expect(verdictOf(55, 70, true, 100)).toBe('ok');
    expect(verdictOf(30, 20, false, 100)).toBe('ok');
  });
});

describe('evaluateTeam', () => {
  const them = snapshotToState(fixture, {
    v: 1, roomId: 'r', turn: 1, format: '', me: null, field: { weather: '', terrain: '', screens: false },
    them: { species: 'Garchomp', level: 74, hpPercent: 100, status: '', boosts: {}, terastallized: '', item: '', ability: '', revealedMoves: [] },
  }).them;

  it('évalue chaque Pokémon de mon équipe contre l’adversaire', () => {
    const team = [
      mon('Corviknight', { active: true, item: 'leftovers', ability: 'pressure', moves: ['bravebird', 'bodypress', 'roost', 'uturn'] }),
      mon('Bronzong', { level: 88, item: 'leftovers', ability: 'levitate', moves: ['ironhead', 'earthquake', 'quickattack'] }),
      mon('Gible', { fainted: true, hpPercent: 0 }),
    ];
    const res = evaluateTeam(fixture, team, them);
    expect(res.map((r) => r.pokemonId)).toEqual(['corviknight', 'bronzong', 'gible']);
    expect(res[0].taken).toBeGreaterThan(0);
    expect(res[0].dealt).toBeGreaterThan(0);
    expect(res[0].verdict).not.toBeNull();
    // Lévitation : Séisme de Carchacrok ne le touche pas, mais ses autres attaques oui
    expect(res[1].side.activeAbility).toBe('levitate');
    expect(res[2].verdict).toBeNull();
  });

  it('ne donne pas de verdict sans adversaire', () => {
    const res = evaluateTeam(fixture, [mon('Corviknight')], { ...them, pokemonId: null });
    expect(res[0].verdict).toBeNull();
  });
});

describe('assessView', () => {
  it('ne compte que mes vraies attaques dans les dégâts infligés', async () => {
    const { computeMatchup } = await import('./matchup');
    const state = snapshotToState(fixture, {
      v: 1, roomId: 'r', turn: 1, format: '', field: { weather: '', terrain: '', screens: false },
      me: { species: 'Corviknight', level: 80, hpPercent: 100, status: '', boosts: {}, terastallized: '', item: 'leftovers', ability: 'pressure', teraType: '', moves: ['roost', 'uturn'] },
      them: { species: 'Garchomp', level: 74, hpPercent: 100, status: '', boosts: {}, terastallized: '', item: '', ability: '', revealedMoves: [] },
    });
    const { assessView } = await import('./team');
    const view = computeMatchup(fixture, state);
    const onlyUturn = assessView(view, state.me);
    const allMoves = assessView(view, { ...state.me, pinned: [] });
    expect(onlyUturn.dealt).toBeGreaterThan(0);
    expect(onlyUturn.dealt!).toBeLessThanOrEqual(allMoves.dealt!);
    expect(onlyUturn.verdict).not.toBeNull();
    expect(assessView(view, state.me).taken).toBe(allMoves.taken);
  });
});
