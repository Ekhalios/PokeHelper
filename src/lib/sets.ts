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

/**
 * Set Random Battle d'un Pokémon. `revealedMoves` écarte les rôles qui ne
 * contiennent pas toutes les attaques déjà vues (sauf si aucun rôle ne colle).
 */
export function getSetInfo(data: GameData, pokemonId: string, revealedMoves: string[] = []): SetInfo {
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
  const matching = revealedMoves.length ? rb.roles.filter((r) => revealedMoves.every((m) => r.moves.includes(m))) : rb.roles;
  const roles = matching.length ? matching : rb.roles;
  const moves = new Map<string, string[]>();
  for (const r of roles) for (const m of r.moves) moves.set(m, [...(moves.get(m) ?? []), r.name]);
  const first = roles[0];
  return {
    inRandbats: true, level: rb.level, roles,
    moves: [...moves].map(([id, roles]) => ({ id, roles })),
    abilities: uniq(roles.flatMap((r) => r.abilities)),
    items: uniq(roles.flatMap((r) => r.items)),
    teraTypes: uniq(roles.flatMap((r) => r.teraTypes)),
    evs: first?.evs, ivs: first?.ivs, estimated: false,
  };
}
