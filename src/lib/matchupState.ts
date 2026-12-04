import type { GameData, StatKey, TeraType, TypeId } from './types';

/** Infos lues en direct dans un combat Showdown (mode extension). */
export interface LiveInfo {
  hpPercent: number;
  item: string | null;
  boosts: Partial<Record<StatKey, number>>;
  status: string;
  revealedMoves: string[];
  unknownSpecies?: string;
}

export interface Side {
  pokemonId: string | null;
  manualTypes: TypeId[] | null;
  tera: TeraType | null;
  activeAbility: string | null;
  pinned: string[];
  live?: LiveInfo;
}
export type SideKey = 'me' | 'them';
export interface Screens { reflect: boolean; lightscreen: boolean; auroraveil: boolean; }
/** Conditions du terrain (mode extension) ; noms de météo/terrain du calculateur Smogon. */
export interface BattleField {
  weather: string | null;
  terrain: string | null;
  meScreens: Screens;
  themScreens: Screens;
}
export interface MatchupState { me: Side; them: Side; field?: BattleField; }

export type MatchupAction =
  | { type: 'assign'; side: SideKey; pokemonId: string }
  | { type: 'setTera'; side: SideKey; tera: TeraType | null }
  | { type: 'toggleAbility'; side: SideKey; abilityId: string }
  | { type: 'setManualTypes'; side: SideKey; types: TypeId[] | null }
  | { type: 'togglePin'; moveId: string }
  | { type: 'clearPins' }
  | { type: 'swap' }
  | { type: 'replace'; state: MatchupState };

export const STORAGE_KEY = 'pokehelper:matchup:v1';
export const MAX_PINS = 4;

export const emptySide = (): Side => ({ pokemonId: null, manualTypes: null, tera: null, activeAbility: null, pinned: [] });
export const initialState = (): MatchupState => ({ me: emptySide(), them: emptySide() });

export function matchupReducer(state: MatchupState, action: MatchupAction): MatchupState {
  switch (action.type) {
    case 'assign':
      return { ...state, [action.side]: { ...emptySide(), pokemonId: action.pokemonId } };
    case 'setTera':
      return { ...state, [action.side]: { ...state[action.side], tera: action.tera } };
    case 'toggleAbility': {
      const side = state[action.side];
      return { ...state, [action.side]: { ...side, activeAbility: side.activeAbility === action.abilityId ? null : action.abilityId } };
    }
    case 'setManualTypes':
      return {
        ...state,
        [action.side]: action.types ? { ...emptySide(), manualTypes: action.types } : { ...state[action.side], manualTypes: null },
      };
    case 'togglePin': {
      const pinned = state.me.pinned;
      const next = pinned.includes(action.moveId)
        ? pinned.filter((m) => m !== action.moveId)
        : pinned.length >= MAX_PINS ? pinned : [...pinned, action.moveId];
      return { ...state, me: { ...state.me, pinned: next } };
    }
    case 'clearPins':
      return { ...state, me: { ...state.me, pinned: [] } };
    case 'swap':
      return { me: { ...state.them, pinned: [] }, them: { ...state.me, pinned: [] } };
    case 'replace':
      return action.state;
  }
}

function sanitizeSide(raw: unknown, data?: GameData): Side | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Side>;
  const side: Side = {
    pokemonId: typeof r.pokemonId === 'string' ? r.pokemonId : null,
    manualTypes: Array.isArray(r.manualTypes) ? r.manualTypes : null,
    tera: typeof r.tera === 'string' ? r.tera : null,
    activeAbility: typeof r.activeAbility === 'string' ? r.activeAbility : null,
    pinned: Array.isArray(r.pinned) ? r.pinned.filter((m): m is string => typeof m === 'string') : [],
  };
  if (data && side.pokemonId && !data.pokemon[side.pokemonId]) return null;
  return side;
}

export function loadState(storage: Pick<Storage, 'getItem'>, data?: GameData): MatchupState {
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    const me = sanitizeSide(raw?.me, data);
    const them = sanitizeSide(raw?.them, data);
    return me && them ? { me, them } : initialState();
  } catch {
    return initialState();
  }
}

export function saveState(storage: Pick<Storage, 'setItem'>, state: MatchupState): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // stockage plein ou indisponible : on ignore
  }
}
