import { emptySide, type BattleField, type MatchupState, type Side } from './matchupState';
import { toId } from './text';
import { TERA_TYPES } from './typeInfo';
import type { GameData, StatKey, TeraType } from './types';

/** Format envoyé par l'extension (extension/reader-core.js). Version 1. */
export interface SnapshotMon {
  species: string;
  level: number;
  hpPercent: number;
  status: string;
  boosts: Record<string, number>;
  terastallized: string;
  item: string;
  ability: string;
}
export interface SnapshotMe extends SnapshotMon { teraType: string; moves: string[]; }
export interface SnapshotThem extends SnapshotMon { revealedMoves: string[]; }
export interface SnapshotScreens { reflect: boolean; lightscreen: boolean; auroraveil: boolean; }
export interface SnapshotField {
  weather: string;
  terrain: string;
  screens: boolean;
  mySide?: SnapshotScreens;
  theirSide?: SnapshotScreens;
}
/** Un Pokémon de mon équipe (données envoyées par Showdown à mon client). */
export interface SnapshotTeamMon {
  species: string;
  level: number;
  hpPercent: number;
  status: string;
  fainted: boolean;
  active: boolean;
  item: string;
  ability: string;
  teraType: string;
  terastallized: string;
  moves: string[];
}
export interface BattleSnapshot {
  v: 1;
  roomId: string;
  turn: number;
  format: string;
  me: SnapshotMe | null;
  them: SnapshotThem | null;
  field: SnapshotField;
  /** Mon équipe complète ; null ou absent en spectateur. */
  team?: SnapshotTeamMon[] | null;
}
export interface SnapshotError { v: 1; error: 'unreadable'; }
/** `null` = aucun combat affiché. */
export type FeedPayload = BattleSnapshot | SnapshotError | null;

const BOOST_KEYS: StatKey[] = ['atk', 'def', 'spa', 'spd', 'spe'];

export function isFeedPayload(x: unknown): x is FeedPayload {
  if (x === null) return true;
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  if (o.v !== 1) return false;
  if (o.error === 'unreadable') return true;
  return typeof o.roomId === 'string' && typeof o.turn === 'number' && 'me' in o && 'them' in o && typeof o.field === 'object';
}

export function resolveSpecies(data: GameData, species: string): string | null {
  const id = toId(species);
  return data.pokemon[id] ? id : null;
}

function known<T>(table: Record<string, T>, name: string): string | null {
  const id = toId(name);
  return id && table[id] ? id : null;
}

function teraOf(terastallized: string): TeraType | null {
  return (TERA_TYPES as string[]).includes(terastallized) ? terastallized as TeraType : null;
}

function boostsOf(raw: Record<string, number>): Partial<Record<StatKey, number>> {
  const out: Partial<Record<StatKey, number>> = {};
  for (const k of BOOST_KEYS) if (raw?.[k]) out[k] = raw[k];
  return out;
}

function sideFrom(data: GameData, mon: SnapshotMon | null, revealedMoves: string[], pinned: string[]): Side {
  if (!mon || !mon.species) return emptySide();
  const pokemonId = resolveSpecies(data, mon.species);
  return {
    ...emptySide(),
    pokemonId,
    tera: teraOf(mon.terastallized),
    activeAbility: known(data.abilities, mon.ability),
    pinned,
    live: {
      hpPercent: Math.max(0, Math.min(100, mon.hpPercent ?? 100)),
      item: known(data.items, mon.item),
      boosts: boostsOf(mon.boosts),
      status: mon.status || '',
      revealedMoves,
      ...(pokemonId ? {} : { unknownSpecies: mon.species }),
    },
  };
}

const WEATHER: Record<string, string> = {
  sunnyday: 'Sun', raindance: 'Rain', sandstorm: 'Sand', snow: 'Snow', snowscape: 'Snow', hail: 'Hail',
  desolateland: 'Harsh Sunshine', primordialsea: 'Heavy Rain', deltastream: 'Strong Winds',
};
const TERRAIN: Record<string, string> = {
  electricterrain: 'Electric', grassyterrain: 'Grassy', mistyterrain: 'Misty', psychicterrain: 'Psychic',
};
const noScreens = { reflect: false, lightscreen: false, auroraveil: false };

/** Météo, terrain et écrans du combat, aux noms attendus par le calculateur. */
export function fieldFromSnapshot(f: SnapshotField | undefined): BattleField | undefined {
  if (!f) return undefined;
  return {
    weather: WEATHER[toId(f.weather)] ?? null,
    terrain: TERRAIN[toId(f.terrain)] ?? null,
    meScreens: f.mySide ?? noScreens,
    themScreens: f.theirSide ?? noScreens,
  };
}

/** Côté « moi » pour un Pokémon de mon équipe (son vrai set, ses PV, sans boosts). */
export function teamMemberSide(data: GameData, mon: SnapshotTeamMon): Side {
  const moves = mon.moves.map(toId).filter((id) => data.moves[id]).slice(0, 4);
  return sideFrom(data, { ...mon, boosts: {} }, [], moves);
}

/** Convertit un instantané Showdown en état du Matchup. */
export function snapshotToState(data: GameData, snap: BattleSnapshot): MatchupState {
  const myMoves = (snap.me?.moves ?? []).map(toId).filter((id) => data.moves[id]).slice(0, 4);
  const theirMoves = (snap.them?.revealedMoves ?? []).map(toId).filter((id) => data.moves[id]);
  return {
    me: sideFrom(data, snap.me, [], myMoves),
    them: sideFrom(data, snap.them, theirMoves, []),
    field: fieldFromSnapshot(snap.field),
  };
}
