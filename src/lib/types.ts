export type TypeId =
  | 'Normal' | 'Fire' | 'Water' | 'Electric' | 'Grass' | 'Ice' | 'Fighting' | 'Poison' | 'Ground'
  | 'Flying' | 'Psychic' | 'Bug' | 'Rock' | 'Ghost' | 'Dragon' | 'Dark' | 'Steel' | 'Fairy';
export type TeraType = TypeId | 'Stellar';
export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export type Stats = Record<StatKey, number>;
export type MoveCategory = 'Physical' | 'Special' | 'Status';

export interface PokemonEntry {
  id: string;
  num: number;
  name: string;            // FR
  nameEn: string;          // recherche uniquement
  types: TypeId[];
  baseStats: Stats;
  abilities: string[];     // ids des talents normaux
  hiddenAbility: string | null;
  heightm: number;
  weightkg: number;
  genus: string;           // ex. « Pokémon Supersonic »
  gen: number;
  prevo: string | null;
  evos: string[];
  evoLabel: string | null; // condition FR pour évoluer depuis prevo, ex. « N.48 »
  formes: string[];        // ids des formes liées, forme de base en premier
  sprite: string;          // URL, de face (animé si disponible)
  spriteBack: string;      // URL, de dos
  spriteStatic: string;    // URL, sprite fixe de secours
  inRandbats: boolean;
  estimatedMoves: string[]; // attaques STAB offensives, seulement hors Random Battle
}

export interface MoveEntry {
  id: string;
  name: string;
  nameEn: string;
  type: TypeId;
  category: MoveCategory;
  power: number;           // 0 si pas de puissance fixe
  accuracy: number | null; // null = ne rate jamais
  pp: number;
  priority: number;
  tags: string[];          // FR : Contact, Morsure…
  effects: string[];       // FR générés
  description: string;     // texte officiel FR
}

export interface AbilityEntry { id: string; name: string; nameEn: string; description: string; }
export interface ItemEntry { id: string; name: string; nameEn: string; description: string; }

export interface RandbatsRole {
  name: string;            // FR
  moves: string[];
  abilities: string[];
  items: string[];
  teraTypes: TeraType[];
  evs?: Partial<Stats>;
  ivs?: Partial<Stats>;
}
export interface RandbatsEntry { level: number; roles: RandbatsRole[]; }

export interface GameData {
  pokemon: Record<string, PokemonEntry>;
  moves: Record<string, MoveEntry>;
  abilities: Record<string, AbilityEntry>;
  items: Record<string, ItemEntry>;
  randbats: Record<string, RandbatsEntry>;
}

export type Learnsets = Record<string, string[]>;
