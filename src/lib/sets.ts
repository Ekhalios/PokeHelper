import type { GameData, RandbatsRole, Stats, TeraType } from './types';

export interface SetInfo {
  inRandbats: boolean;
  level: number;
  roles: RandbatsRole[];
  moves: { id: string; roles: string[] }[];
  abilities: string[];
  items: string[];
  teraTypes: TeraType[];
  evs?: Partial<Stats>;
  ivs?: Partial<Stats>;
  estimated: boolean;
}

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];

export function getSetInfo(data: GameData, pokemonId: string): SetInfo {
  const p = data.pokemon[pokemonId];
  const rb = data.randbats[pokemonId];
  if (!rb) {
    return {
      inRandbats: false, level: 100, roles: [],
      moves: p.estimatedMoves.map((id) => ({ id, roles: [] })),
      abilities: uniq([...p.abilities, ...(p.hiddenAbility ? [p.hiddenAbility] : [])]),
      items: [], teraTypes: [], estimated: true,
    };
  }
  const moves = new Map<string, string[]>();
  for (const r of rb.roles) for (const m of r.moves) moves.set(m, [...(moves.get(m) ?? []), r.name]);
  const first = rb.roles[0];
  return {
    inRandbats: true, level: rb.level, roles: rb.roles,
    moves: [...moves].map(([id, roles]) => ({ id, roles })),
    abilities: uniq(rb.roles.flatMap((r) => r.abilities)),
    items: uniq(rb.roles.flatMap((r) => r.items)),
    teraTypes: uniq(rb.roles.flatMap((r) => r.teraTypes)),
    evs: first?.evs, ivs: first?.ivs, estimated: false,
  };
}
