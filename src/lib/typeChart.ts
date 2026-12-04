import type { TypeId } from './types';

const CHART: Record<TypeId, { x2: TypeId[]; x05: TypeId[]; x0: TypeId[] }> = {
  Normal: { x2: [], x05: ['Rock', 'Steel'], x0: ['Ghost'] },
  Fire: { x2: ['Grass', 'Ice', 'Bug', 'Steel'], x05: ['Fire', 'Water', 'Rock', 'Dragon'], x0: [] },
  Water: { x2: ['Fire', 'Ground', 'Rock'], x05: ['Water', 'Grass', 'Dragon'], x0: [] },
  Electric: { x2: ['Water', 'Flying'], x05: ['Electric', 'Grass', 'Dragon'], x0: ['Ground'] },
  Grass: { x2: ['Water', 'Ground', 'Rock'], x05: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'], x0: [] },
  Ice: { x2: ['Grass', 'Ground', 'Flying', 'Dragon'], x05: ['Fire', 'Water', 'Ice', 'Steel'], x0: [] },
  Fighting: { x2: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'], x05: ['Poison', 'Flying', 'Psychic', 'Bug', 'Fairy'], x0: ['Ghost'] },
  Poison: { x2: ['Grass', 'Fairy'], x05: ['Poison', 'Ground', 'Rock', 'Ghost'], x0: ['Steel'] },
  Ground: { x2: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'], x05: ['Grass', 'Bug'], x0: ['Flying'] },
  Flying: { x2: ['Grass', 'Fighting', 'Bug'], x05: ['Electric', 'Rock', 'Steel'], x0: [] },
  Psychic: { x2: ['Fighting', 'Poison'], x05: ['Psychic', 'Steel'], x0: ['Dark'] },
  Bug: { x2: ['Grass', 'Psychic', 'Dark'], x05: ['Fire', 'Fighting', 'Poison', 'Flying', 'Ghost', 'Steel', 'Fairy'], x0: [] },
  Rock: { x2: ['Fire', 'Ice', 'Flying', 'Bug'], x05: ['Fighting', 'Ground', 'Steel'], x0: [] },
  Ghost: { x2: ['Psychic', 'Ghost'], x05: ['Dark'], x0: ['Normal'] },
  Dragon: { x2: ['Dragon'], x05: ['Steel'], x0: ['Fairy'] },
  Dark: { x2: ['Psychic', 'Ghost'], x05: ['Fighting', 'Dark', 'Fairy'], x0: [] },
  Steel: { x2: ['Ice', 'Rock', 'Fairy'], x05: ['Fire', 'Water', 'Electric', 'Steel'], x0: [] },
  Fairy: { x2: ['Fighting', 'Dragon', 'Dark'], x05: ['Fire', 'Poison', 'Steel'], x0: [] },
};

export function typeEffectiveness(attack: TypeId, defend: TypeId): number {
  const c = CHART[attack];
  if (c.x0.includes(defend)) return 0;
  if (c.x2.includes(defend)) return 2;
  if (c.x05.includes(defend)) return 0.5;
  return 1;
}

export function effectiveness(attack: TypeId, defTypes: TypeId[]): number {
  return defTypes.reduce((m, t) => m * typeEffectiveness(attack, t), 1);
}
