import { modifiesTypes } from './abilityEffects';
import { defenseSummary, defensiveTypes, hitMultiplier, type DefenseSummary } from './defense';
import type { MatchupState, Side } from './matchupState';
import { getSetInfo, type SetInfo } from './sets';
import { compareSpeed, type SpeedComparison } from './speed';
import { calcStats } from './stats';
import type { GameData, PokemonEntry, Stats, TypeId } from './types';

export interface SideView {
  pokemon: PokemonEntry | null;
  set: SetInfo | null;
  stats: Stats | null;
  baseTypes: TypeId[];
  defTypes: TypeId[];
  possibleAbilities: string[];
  activeAbility: string | null;
  warnAbilities: string[];
  defense: DefenseSummary | null;
}
export interface MoveLine { moveId: string; multiplier: number; }
export interface AttackView { damaging: MoveLine[]; status: string[]; hiddenCount: number; }
export interface MatchupView {
  me: SideView;
  them: SideView;
  myAttacks: AttackView | null;
  theirAttacks: AttackView | null;
  speed: SpeedComparison | null;
}

const EMPTY_VIEW: SideView = {
  pokemon: null, set: null, stats: null, baseTypes: [], defTypes: [],
  possibleAbilities: [], activeAbility: null, warnAbilities: [], defense: null,
};

export function buildSideView(data: GameData, side: Side): SideView {
  if (side.manualTypes) {
    const types = side.manualTypes;
    return { ...EMPTY_VIEW, baseTypes: types, defTypes: types, defense: types.length ? defenseSummary(types) : null };
  }
  const pokemon = side.pokemonId ? data.pokemon[side.pokemonId] : undefined;
  if (!pokemon) return EMPTY_VIEW;
  const set = getSetInfo(data, pokemon.id);
  const possible = set.abilities;
  const active = side.activeAbility ?? (possible.length === 1 ? possible[0] : null);
  const defTypes = defensiveTypes(pokemon.types, side.tera);
  return {
    pokemon, set,
    stats: calcStats(pokemon.baseStats, set.level, set.evs, set.ivs),
    baseTypes: pokemon.types, defTypes,
    possibleAbilities: possible, activeAbility: active,
    warnAbilities: possible.filter((a) => a !== active && modifiesTypes(a)),
    defense: defenseSummary(defTypes, active),
  };
}

function attacks(data: GameData, attacker: SideView, defender: SideView, pinned: string[]): AttackView | null {
  if (!attacker.set || defender.defTypes.length === 0) return null;
  let ids = attacker.set.moves.map((m) => m.id).filter((id) => data.moves[id]);
  let hiddenCount = 0;
  if (pinned.length) {
    const kept = ids.filter((id) => pinned.includes(id));
    hiddenCount = ids.length - kept.length;
    ids = kept;
  }
  const damaging: MoveLine[] = [];
  const status: string[] = [];
  for (const id of ids) {
    const mv = data.moves[id];
    if (mv.category === 'Status') status.push(id);
    else damaging.push({
      moveId: id,
      multiplier: hitMultiplier({ moveId: id, type: mv.type }, defender.defTypes, defender.activeAbility, attacker.activeAbility),
    });
  }
  damaging.sort((a, b) => b.multiplier - a.multiplier || data.moves[b.moveId].power - data.moves[a.moveId].power);
  return { damaging, status, hiddenCount };
}

export function computeMatchup(data: GameData, state: MatchupState): MatchupView {
  const me = buildSideView(data, state.me);
  const them = buildSideView(data, state.them);
  let speed: SpeedComparison | null = null;
  if (me.stats && them.stats && me.set && them.set && me.pokemon && them.pokemon) {
    const priority = (set: NonNullable<SideView['set']>) => set.moves
      .map((m) => data.moves[m.id])
      .filter((m) => m && m.priority > 0 && m.category !== 'Status')
      .map((m) => ({ name: m.name, priority: m.priority }));
    speed = compareSpeed(me.stats.spe, them.stats.spe, {
      meName: me.pokemon.name,
      themName: them.pokemon.name,
      theirItems: them.set.items,
      theirPriority: priority(them.set),
      myPriority: priority(me.set),
    });
  }
  return {
    me, them,
    myAttacks: attacks(data, me, them, state.me.pinned),
    theirAttacks: attacks(data, them, me, []),
    speed,
  };
}
