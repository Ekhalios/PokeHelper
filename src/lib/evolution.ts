import type { GameData, PokemonEntry } from './types';

export function evolutionStages(data: GameData, id: string): PokemonEntry[][] {
  let root = data.pokemon[id];
  while (root?.prevo && data.pokemon[root.prevo]) root = data.pokemon[root.prevo];
  if (!root) return [];
  const stages: PokemonEntry[][] = [];
  let current = [root];
  while (current.length) {
    stages.push(current);
    current = current.flatMap((p) => p.evos.map((e) => data.pokemon[e]).filter((p): p is PokemonEntry => !!p));
  }
  return stages;
}
