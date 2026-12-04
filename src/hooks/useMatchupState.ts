import { useEffect, useReducer, type Dispatch } from 'react';
import { loadState, matchupReducer, saveState, type MatchupAction, type MatchupState } from '../lib/matchupState';
import type { GameData } from '../lib/types';

export function useMatchupState(data: GameData, storage: Storage = window.localStorage): readonly [MatchupState, Dispatch<MatchupAction>] {
  const [state, dispatch] = useReducer(matchupReducer, undefined, () => loadState(storage, data));
  useEffect(() => saveState(storage, state), [state, storage]);
  return [state, dispatch] as const;
}
