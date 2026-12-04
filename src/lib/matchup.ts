import { modifiesTypes } from './abilityEffects';
import { computeDamage, type Combatant, type DamageField, type DamageResult } from './damage';
import { defenseSummary, defensiveTypes, hitMultiplier, type DefenseSummary } from './defense';
import type { LiveInfo, MatchupState, Side } from './matchupState';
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
  /** Infos lues en direct (mode extension). */
  live: LiveInfo | null;
}
export interface MoveLine { moveId: string; multiplier: number; damage?: DamageResult | null; }
export interface AttackView { damaging: MoveLine[]; status: string[]; }
export interface MatchupView {
  me: SideView;
  them: SideView;
  myAttacks: AttackView | null;
  theirAttacks: AttackView | null;
  speed: SpeedComparison | null;
}

const EMPTY_VIEW: SideView = {
  pokemon: null, set: null, stats: null, baseTypes: [], defTypes: [],
  possibleAbilities: [], activeAbility: null, warnAbilities: [], defense: null, live: null,
};

export function buildSideView(data: GameData, side: Side): SideView {
  if (side.manualTypes) {
    const types = side.manualTypes;
    return { ...EMPTY_VIEW, baseTypes: types, defTypes: types, defense: types.length ? defenseSummary(types) : null };
  }
  const pokemon = side.pokemonId ? data.pokemon[side.pokemonId] : undefined;
  if (!pokemon) return { ...EMPTY_VIEW, live: side.live ?? null };
  const set = getSetInfo(data, pokemon.id, side.live?.revealedMoves ?? []);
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
    live: side.live ?? null,
  };
}

/** Combattant pour le calculateur : objet/talent connus, sinon toutes les possibilités du set. */
function combatant(data: GameData, view: SideView, side: Side): Combatant | null {
  if (!view.pokemon || !view.set) return null;
  const knownItem = side.live?.item ?? null;
  const itemIds = knownItem ? [knownItem] : view.set.items;
  const abilityIds = view.activeAbility ? [view.activeAbility] : view.possibleAbilities;
  return {
    nameEn: view.pokemon.nameEn,
    level: view.set.level,
    evs: view.set.evs,
    ivs: view.set.ivs,
    items: itemIds.map((id) => ({ nameEn: data.items[id]?.nameEn ?? '', label: data.items[id]?.name ?? id })),
    abilities: abilityIds.map((a) => data.abilities[a]?.nameEn ?? ''),
    teraType: side.tera,
    boosts: side.live?.boosts,
    status: side.live?.status,
    hpPercent: side.live?.hpPercent ?? 100,
  };
}

function attacks(
  data: GameData, attacker: SideView, defender: SideView, atk: Combatant | null, def: Combatant | null, field?: DamageField,
): AttackView | null {
  if (!attacker.set || defender.defTypes.length === 0) return null;
  const ids = attacker.set.moves.map((m) => m.id).filter((id) => data.moves[id]);
  const damaging: MoveLine[] = [];
  const status: string[] = [];
  for (const id of ids) {
    const mv = data.moves[id];
    if (mv.category === 'Status') status.push(id);
    else damaging.push({
      moveId: id,
      multiplier: hitMultiplier({ moveId: id, type: mv.type }, defender.defTypes, defender.activeAbility, attacker.activeAbility),
      damage: atk && def ? computeDamage(atk, def, mv.nameEn, field) : undefined,
    });
  }
  damaging.sort((a, b) => b.multiplier - a.multiplier || data.moves[b.moveId].power - data.moves[a.moveId].power);
  return { damaging, status };
}

/** Conditions du terrain vues par le défenseur `defender` (ses écrans à lui). */
function fieldFor(state: MatchupState, defender: 'me' | 'them'): DamageField | undefined {
  const f = state.field;
  if (!f) return undefined;
  return { weather: f.weather, terrain: f.terrain, defenderScreens: defender === 'me' ? f.meScreens : f.themScreens };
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
  const myFighter = combatant(data, me, state.me);
  const theirFighter = combatant(data, them, state.them);
  return {
    me, them,
    myAttacks: attacks(data, me, them, myFighter, theirFighter, fieldFor(state, 'them')),
    theirAttacks: attacks(data, them, me, theirFighter, myFighter, fieldFor(state, 'me')),
    speed,
  };
}
